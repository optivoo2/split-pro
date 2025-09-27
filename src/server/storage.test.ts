/**
 * @jest-environment node
 */
import { jest } from '@jest/globals';

process.env.SKIP_ENV_VALIDATION = '1';

describe('storage getDocumentUploadUrl', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it('throws when R2 is not configured', async () => {
    jest.resetModules();
    jest.unstable_mockModule('~/env', () => ({ env: {} }));
    const { getDocumentUploadUrl } = await import('~/server/storage');
    await expect(getDocumentUploadUrl('k', 'text/plain', 10)).rejects.toThrow('R2 is not configured');
  });

  it('returns signed URL when configured and under size limit', async () => {
    jest.resetModules();
    process.env.R2_URL = 'http://localhost:9002';
    process.env.R2_ACCESS_KEY = 'k';
    process.env.R2_SECRET_KEY = 's';
    process.env.R2_BUCKET = 'b';
    process.env.SKIP_ENV_VALIDATION = '1';
    jest.unstable_mockModule('@aws-sdk/s3-request-presigner', () => ({
      getSignedUrl: jest.fn(async () => 'https://signed/url'),
    }));
    const { getDocumentUploadUrl } = await import('~/server/storage');
    const url = await getDocumentUploadUrl('key', 'text/plain', 100);
    expect(typeof url).toBe('string');
    expect(url.length).toBeGreaterThan(10);
  });
});
