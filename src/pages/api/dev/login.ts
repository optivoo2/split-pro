import type { NextApiRequest, NextApiResponse } from 'next';
import { nanoid } from 'nanoid';

import { env } from '~/env';
import { db } from '~/server/db';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (env.NODE_ENV !== 'development') {
    return res.status(404).json({ error: 'Not found' });
  }

  const email = (req.query.email as string) || 'devuser@example.local';
  const name = (req.query.name as string) || email.split('@')[0] || 'Dev User';
  const redirect = (req.query.redirect as string) || '';

  try {
    const user = await db.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        name,
        emailVerified: new Date(),
      },
    });

    // Create a fresh session token valid for 7 days
    const sessionToken = nanoid(48);
    const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await db.session.create({
      data: {
        sessionToken,
        userId: user.id,
        expires,
      },
    });

    // NextAuth cookie name in development (non-secure)
    const cookieName = 'next-auth.session-token';
    const cookie = [
      `${cookieName}=${sessionToken}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
      // no Secure in dev
      `Expires=${expires.toUTCString()}`,
    ].join('; ');

    res.setHeader('Set-Cookie', cookie);

    if (redirect) {
      res.writeHead(307, { Location: redirect });
      return res.end();
    }

    return res.status(200).json({ ok: true, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err) {
    console.error('Dev login failed', err);
    return res.status(500).json({ error: 'Dev login failed' });
  }
}

