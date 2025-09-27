#!/usr/bin/env node
import 'node-fetch-native/polyfill';

const appUrl = process.env.NEXTAUTH_URL;
if (!appUrl) {
  console.error('NEXTAUTH_URL is required');
  process.exit(1);
}

const url = `${appUrl.replace(/\/$/, '')}/api/admin/evolution/setup`;
try {
  const r = await fetch(url, { method: 'POST' });
  const text = await r.text();
  console.log(text);
  if (!r.ok) {process.exit(1);}
} catch (e) {
  console.error('Failed to call setup endpoint:', e?.message || e);
  process.exit(1);
}

