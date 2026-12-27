import { NextResponse, type NextRequest } from 'next/server';
import { API_MODE, apiUrl } from '@/lib/api/config';
import { forwardedHeaders, targetUrl } from '@/lib/api/proxy-request';

export function proxy(request: NextRequest): NextResponse {
  // Mock mode has no backend to pass this to
  if (API_MODE === 'mock') return new NextResponse(null, { status: 404 });

  const target = targetUrl(request.nextUrl, apiUrl());
  const headers = forwardedHeaders(
    request.headers,
    target,
    process.env.PROXY_SECRET,
  );
  return NextResponse.rewrite(target, { request: { headers } });
}

export const config = { matcher: '/api/:path*' };
