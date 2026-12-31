import { NextResponse, type NextRequest } from 'next/server';
import { OLD_HOSTS, SITE_HOST } from '@/lib/site';

/** Send anyone on an old address to www.she2stardom.org, same page, so links and installs all use one address. */
export function middleware(req: NextRequest) {
  const host = (req.headers.get('host') || '').toLowerCase().split(':')[0];
  if (!OLD_HOSTS.includes(host)) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.protocol = 'https:';
  url.host = SITE_HOST;
  url.port = '';
  return NextResponse.redirect(url, 308);
}

export const config = { matcher: '/:path*' };
