import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Prisma, ReportStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReportDto } from './dto/create-report.dto';
import { Evidence, fingerprintReport } from './evidence';
import { INVESTIGATE_JOB, REPRO_QUEUE } from '../queue/queue.constants';

/** Reports older than this are not treated as duplicates of a new one. */
const DEDUPE_WINDOW_MS = 6 * 60 * 60 * 1000;

@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(REPRO_QUEUE) private readonly queue: Queue,
  ) {}

  async ingest(dto: CreateReportDto) {
    const project = await this.prisma.project.findUnique({
      where: { installKey: dto.installKey },
    });
    if (!project) {
      throw new BadRequestException('Unknown install key');
    }

    const evidence = dto.evidence as unknown as Evidence;
    const fingerprint = fingerprintReport(dto.pageUrl, evidence);

    const existing = await this.prisma.report.findFirst({
      where: {
        projectId: project.id,
        fingerprint,
        duplicateOfId: null,
        createdAt: { gte: new Date(Date.now() - DEDUPE_WINDOW_MS) },
      },
      orderBy: { createdAt: 'desc' },
    });

    const report = await this.prisma.report.create({
      data: {
        projectId: project.id,
        complaint: dto.complaint,
        pageUrl: dto.pageUrl,
        evidence: dto.evidence as unknown as Prisma.InputJsonValue,
        fingerprint,
        duplicateOfId: existing?.id ?? null,
        status: existing ? ReportStatus.DEDUPED : ReportStatus.QUEUED,
      },
    });

    if (existing) {
      this.logger.log(`Report ${report.id} deduped into ${existing.id}`);
      return { id: report.id, status: report.status, dedupedInto: existing.id };
    }

    if (project.runsUsed >= project.runBudget) {
      this.logger.warn(`Project ${project.id} is out of run budget`);
      await this.prisma.report.update({
        where: { id: report.id },
        data: { status: ReportStatus.RECEIVED },
      });
      return { id: report.id, status: ReportStatus.RECEIVED, budgetExhausted: true };
    }

    await this.queue.add(
      INVESTIGATE_JOB,
      { reportId: report.id },
      { jobId: report.id, attempts: 2, backoff: { type: 'exponential', delay: 30_000 } },
    );

    return { id: report.id, status: report.status };
  }

  findForDashboard(limit = 50) {
    return this.prisma.report.findMany({
      where: { duplicateOfId: null },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        runs: { orderBy: { startedAt: 'desc' }, take: 1 },
        project: { select: { name: true, repoUrl: true } },
        _count: { select: {} },
      },
    });
  }

  findOne(id: string) {
    return this.prisma.report.findUnique({
      where: { id },
      include: { runs: { orderBy: { startedAt: 'desc' } } },
    });
  }
}
