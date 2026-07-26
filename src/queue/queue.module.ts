import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { env } from '../config/env';

@Module({
  imports: [
    BullModule.forRoot({
      connection: { url: env.redisUrl() },
      defaultJobOptions: { removeOnComplete: 100, removeOnFail: 100 },
    }),
  ],
})
export class QueueModule {}
