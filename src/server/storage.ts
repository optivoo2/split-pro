import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

// env is imported dynamically in functions to respect test-time mocks
import { FILE_SIZE_LIMIT } from '~/lib/constants';

let S3: S3Client | null = null;

export const isStorageConfigured = async () => {
  const { env } = await import('~/env');
  return !!(env.R2_URL && env.R2_ACCESS_KEY && env.R2_SECRET_KEY && env.R2_BUCKET);
};

// console.log(isStorageConfigured());

const getClient = async () => {
  const { env } = await import('~/env');
  const configured = !!(env.R2_URL && env.R2_ACCESS_KEY && env.R2_SECRET_KEY && env.R2_BUCKET);
  // If not configured, ensure cached client is cleared (helps tests that mock env)
  if (!configured) {
    S3 = null;
    return null;
  }

  if (!S3) {
    S3 = new S3Client({
      region: 'auto',
      endpoint: env.R2_URL,
      credentials: {
        accessKeyId: env.R2_ACCESS_KEY,
        secretAccessKey: env.R2_SECRET_KEY,
      },
      forcePathStyle: true, // needed for minio
    });
  }

  return S3;
};

export const getDocumentUploadUrl = async (key: string, fileType: string, fileSize: number) => {
  const { env } = await import('~/env');
  const s3Client = await getClient();

  if (!s3Client) {
    throw new Error('R2 is not configured');
  }

  if (fileSize > FILE_SIZE_LIMIT) {
    throw new Error(`File size exceeds limit of ${FILE_SIZE_LIMIT}`);
  }

  const url = await getSignedUrl(
    s3Client,
    new PutObjectCommand({
      Bucket: env.R2_BUCKET,
      Key: key,
      ContentType: fileType,
    }),
    { expiresIn: 3600 },
  );

  return url;
};
