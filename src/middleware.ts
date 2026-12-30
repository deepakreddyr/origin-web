import { NextRequest, NextResponse } from 'next/server';
import { isRouteDisabled } from '@/utilities/featureFlags';

// Sends visitors of switched-off features (subscription box, creators) to the homepage,
// including direct, bookmarked and shared links.
export function middleware(request: NextRequest) {
  if (!isRouteDisabled(request.nextUrl.pathname)) return NextResponse.next();

  const home = request.nextUrl.clone();
  home.pathname = '/';
  home.search = '';
  return NextResponse.redirect(home);
}

export const config = {
  matcher: ['/subscriptionbox', '/subscriptionbox/:path*', '/creators', '/creators/:path*', '/ref/:path*']
};
