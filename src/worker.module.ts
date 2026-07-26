import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { QueueModule } from './queue/queue.module';
import { InvestigateProcessor } from './queue/investigate.processor';
import { AgentService } from './agent/agent.service';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, QueueModule],
  providers: [InvestigateProcessor, AgentService],
})
export class WorkerModule {}
