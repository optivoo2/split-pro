import { PutBucketCorsCommand, PutBucketPolicyCommand, S3Client } from '@aws-sdk/client-s3';

const ACCESS_KEY = process.env.R2_ACCESS_KEY || 'splitpro';
const SECRET_KEY = process.env.R2_SECRET_KEY || 'password';
const BUCKET = process.env.R2_BUCKET || 'splitpro';
const ENDPOINT = process.env.R2_URL || 'http://localhost:9002';
const ORIGIN = process.env.NEXTAUTH_URL || 'http://localhost:3000';

async function main() {
  const s3 = new S3Client({
    endpoint: ENDPOINT,
    region: 'auto',
    credentials: { accessKeyId: ACCESS_KEY, secretAccessKey: SECRET_KEY },
    forcePathStyle: true,
  });

  const policy = {
    Version: '2012-10-17',
    Statement: [
      {
        Sid: 'PublicReadGetObject',
        Effect: 'Allow',
        Principal: '*',
        Action: 's3:GetObject',
        Resource: [`arn:aws:s3:::${BUCKET}/*`],
      },
    ],
  };

  await s3.send(
    new PutBucketPolicyCommand({
      Bucket: BUCKET,
      Policy: JSON.stringify(policy),
    }),
  );
  console.log('✔ Bucket policy set to public read');

  await s3.send(
    new PutBucketCorsCommand({
      Bucket: BUCKET,
      CORSConfiguration: {
        CORSRules: [
          {
            AllowedHeaders: ['Content-Type'],
            AllowedMethods: ['PUT', 'GET', 'HEAD'],
            AllowedOrigins: [ORIGIN, 'http://localhost:3000'],
            MaxAgeSeconds: 3000,
          },
        ],
      },
    }),
  );
  console.log('✔ CORS configured');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

