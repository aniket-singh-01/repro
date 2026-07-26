import { Injectable, Logger } from '@nestjs/common';
import { Agent, CursorAgentError } from '@cursor/sdk';
import { ReportStatus, RunStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { env } from '../config/env';
import { Evidence } from '../reports/evidence';
import { buildInvestigationPrompt } from './prompt';

/** Matches the PR link the agent reports back, so the dashboard can deep-link it. */
const PR_URL_PATTERN = /https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+/;

@Injectable()
export class AgentService {
  private readonly logger = new Logger(AgentService.name);

  constructor(private readonly prisma: PrismaService) {}

  async investigate(reportId: string): Promise<void> {
    const report = await this.prisma.report.findUniqueOrThrow({
      where: { id: reportId },
      include: { project: true },
    });

    const run = await this.prisma.agentRun.create({ data: { reportId } });
    await this.prisma.report.update({
      where: { id: reportId },
      data: { status: ReportStatus.INVESTIGATING },
    });
    // Reserve budget before the run starts; a crashed run should still cost a slot.
    await this.prisma.project.update({
      where: { id: report.projectId },
      data: { runsUsed: { increment: 1 } },
    });

    const prompt = buildInvestigationPrompt({
      complaint: report.complaint,
      pageUrl: report.pageUrl,
      evidence: report.evidence as unknown as Evidence,
      reportId: report.id,
    });

    try {
      await using agent = await Agent.create({
        apiKey: env.cursorApiKey(),
        model: { id: env.cursorModel },
        cloud: {
          repos: [{ url: report.project.repoUrl, startingRef: report.project.defaultRef }],
          autoCreatePR: true,
          skipReviewerRequest: true,
        },
      });

      const agentRun = await agent.send(prompt);
      this.logger.log(`report=${reportId} agent=${agent.agentId} run=${agentRun.id}`);
      await this.prisma.agentRun.update({
        where: { id: run.id },
        data: { cursorAgentId: agent.agentId, cursorRunId: agentRun.id },
      });

      let transcript = '';
      let lastFlush = 0;
      for await (const event of agentRun.stream()) {
        if (event.type !== 'assistant') continue;
        for (const block of event.message.content) {
          if (block.type === 'text') transcript += block.text;
        }
        // Flush on a timer rather than per token; the dashboard polls anyway.
        if (Date.now() - lastFlush > 2000) {
          lastFlush = Date.now();
          await this.prisma.agentRun.update({ where: { id: run.id }, data: { transcript } });
        }
      }

      const result = await agentRun.wait();
      const prUrl = transcript.match(PR_URL_PATTERN)?.[0] ?? null;

      if (result.status !== 'finished') {
        await this.fail(run.id, reportId, transcript, `Run ended as ${result.status}`);
        return;
      }

      await this.prisma.agentRun.update({
        where: { id: run.id },
        data: {
          status: RunStatus.FINISHED,
          transcript,
          prUrl,
          finishedAt: new Date(),
        },
      });
      await this.prisma.report.update({
        where: { id: reportId },
        data: { status: prUrl ? ReportStatus.PR_OPENED : ReportStatus.DIAGNOSED_ONLY },
      });
    } catch (error) {
      if (error instanceof CursorAgentError) {
        // Never started: auth, config, network. Let BullMQ retry if the backend says so.
        this.logger.error(`report=${reportId} startup failed: ${error.message}`);
        await this.fail(run.id, reportId, '', error.message);
        if (error.isRetryable) throw error;
        return;
      }
      throw error;
    }
  }

  private async fail(runId: string, reportId: string, transcript: string, reason: string) {
    await this.prisma.agentRun.update({
      where: { id: runId },
      data: {
        status: RunStatus.ERRORED,
        transcript,
        diagnosis: reason,
        finishedAt: new Date(),
      },
    });
    await this.prisma.report.update({
      where: { id: reportId },
      data: { status: ReportStatus.FAILED },
    });
  }
}
