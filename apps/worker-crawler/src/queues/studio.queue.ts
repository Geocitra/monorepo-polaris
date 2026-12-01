import { Queue } from 'bullmq';
import { redisConnection } from '../config/redis.connection.js';

export const STUDIO_GENERATION_QUEUE_NAME = 'studio-content-generation-queue';

export interface StudioGenerationJobPayload {
  taskType?: 'GENERATE_ARTICLE' | 'FULL_CAMPAIGN' | 'INFOGRAPHIC_ONLY' | 'ARTICLE_ONLY' | 'REGENERATE_POSTER' | 'POSTER_ONLY';
  jobId: string;
  tenantId: string;
  publicationId: string;
  topic: string;
  prompt?: string;
  customCopyText?: string;
  headline?: string;
  forcedBlueprintId?: string;
  forcedArchetype?: string;
  layoutVariant?: number;
  partialRevision?: boolean;
  targetAudience?: string;
  toneOverride?: string;
  comparisonRegion?: string;
  framingStance?: string;
  generateDallePoster: boolean;
  style?: string;
  visualFormat?: 'poster' | 'infographic';
  aspectRatio?: string;
  enableImg2ImgPass?: boolean;
  img2ImgDenoisingStrength?: number;
  targetLength?: string;
  writingStyle?: string;
  externalUrls?: string[];
  referencedUrls?: string[];
  attachments?: Array<{
    name: string;
    type: string;
    base64: string;
  }>;
  operatorId?: string;
  requestId?: string;
  channel?: string;
  activityType?: string;
}

export const studioGenerationQueue = new Queue<StudioGenerationJobPayload>(
  STUDIO_GENERATION_QUEUE_NAME,
  {
    connection: redisConnection,
    defaultJobOptions: {
      attempts: 2,
      backoff: {
        type: 'exponential',
        delay: 5000,
      },
      removeOnComplete: { count: 100 },
      removeOnFail: { count: 200 },
    },
  }
);
