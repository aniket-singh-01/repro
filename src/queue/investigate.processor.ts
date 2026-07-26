import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { AgentService } from '../agent/agent.service';
import { env } from '../config/env';
import { InvestigateJobData, REPRO_QUEUE } from './queue.constants';

@Processor(REPRO_QUEUE, { concurrency: env.maxConcurrentRuns })
export class InvestigateProcessor extends WorkerHost {
  private readonly logger = new Logger(InvestigateProcessor.name);

  constructor(private readonly agent: AgentService) {
    super();
  }

  async process(job: Job<InvestigateJobData>): Promise<void> {
    this.logger.log(`Investigating report ${job.data.reportId}`);
    await this.agent.investigate(job.data.reportId);
  }
}
