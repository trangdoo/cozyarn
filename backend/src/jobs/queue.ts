import { Queue } from 'bullmq';
import { env } from '../config/env';

export const COZYARN_QUEUE_NAME = 'cozyarn-jobs';

export function getRedisConnection() {
  return {
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    ...(env.REDIS_PASSWORD ? { password: env.REDIS_PASSWORD } : {}),
    maxRetriesPerRequest: null,
  };
}

let queueInstance: Queue | null = null;

export function getJobsQueue(): Queue {
  if (!queueInstance) {
    queueInstance = new Queue(COZYARN_QUEUE_NAME, {
      connection: getRedisConnection(),
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: 200,
        removeOnFail: 500,
      },
    });
  }
  return queueInstance;
}
