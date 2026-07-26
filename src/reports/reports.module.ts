import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { REPRO_QUEUE } from '../queue/queue.constants';

@Module({
  imports: [BullModule.registerQueue({ name: REPRO_QUEUE })],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
