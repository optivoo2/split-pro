import type { NextApiRequest, NextApiResponse } from 'next';
import { evolutionApiClient } from '~/server/integrations/evolutionClient';
import { env } from '~/env';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const ok = await evolutionApiClient.checkConnection();
    res.status(200).json({
      ok,
      apiUrl: env.EVOLUTION_API_URL ?? null,
      instance: env.EVOLUTION_INSTANCE ?? null,
    });
  } catch (e) {
    res.status(500).json({ ok: false, error: (e as Error).message });
  }
}

