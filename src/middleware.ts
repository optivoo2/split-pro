/**
 * Next.js middleware for security headers and rate limiting
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Rate limiting storage (in-memory for simplicity, use Redis in production)
const rateLimit = new Map<string, { count: number; resetTime: number }>();

const RATE_LIMIT_CONFIG = {
  '/api/auth/signin': { requests: 5, windowMs: 15 * 60 * 1000 }, // 5 requests per 15 minutes
  '/api/auth/callback/email': { requests: 3, windowMs: 5 * 60 * 1000 }, // 3 requests per 5 minutes
  '/api/trpc': { requests: 100, windowMs: 60 * 1000 }, // 100 requests per minute
};

function getRateLimitKey(ip: string, path: string): string {
  return `${ip}:${path}`;
}

function checkRateLimit(key: string, config: { requests: number; windowMs: number }): boolean {
  const now = Date.now();
  const limit = rateLimit.get(key);

  if (!limit || now > limit.resetTime) {
    // Reset or initialize
    rateLimit.set(key, {
      count: 1,
      resetTime: now + config.windowMs,
    });
    return true;
  }

  if (limit.count >= config.requests) {
    return false;
  }

  limit.count++;
  return true;
}

export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  
  // Security headers
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  
  // CSP for production
  if (process.env.NODE_ENV === 'production') {
    response.headers.set(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https:; frame-ancestors 'none';"
    );
  }

  // Rate limiting for sensitive endpoints
  const pathname = request.nextUrl.pathname;
  const clientIp = request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? 'unknown';

  for (const [path, config] of Object.entries(RATE_LIMIT_CONFIG)) {
    if (pathname.startsWith(path)) {
      const key = getRateLimitKey(clientIp, path);
      
      if (!checkRateLimit(key, config)) {
        return new NextResponse('Too Many Requests', {
          status: 429,
          headers: {
            'Retry-After': Math.ceil(config.windowMs / 1000).toString(),
          },
        });
      }
      break;
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};