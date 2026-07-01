import { NextResponse } from 'next/server';

// Simple shared HTTP Basic Auth gate for the deployed demo — not a full user system,
// just enough to stop the public URL from being a world-writable ops database.
// Skipped entirely when BASIC_AUTH_USER/PASSWORD aren't set (local dev stays frictionless).
export function middleware(request) {
  const user = process.env.BASIC_AUTH_USER;
  const pass = process.env.BASIC_AUTH_PASSWORD;
  if (!user || !pass) return NextResponse.next();

  const auth = request.headers.get('authorization');
  if (auth?.startsWith('Basic ')) {
    const decoded = atob(auth.slice(6));
    const sepIndex = decoded.indexOf(':');
    const providedUser = decoded.slice(0, sepIndex);
    const providedPass = decoded.slice(sepIndex + 1);
    if (providedUser === user && providedPass === pass) {
      return NextResponse.next();
    }
  }

  return new NextResponse('Autenticación requerida.', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Operation Inbox"' },
  });
}

export const config = {
  matcher: '/((?!_next/static|_next/image|favicon.ico).*)',
};
