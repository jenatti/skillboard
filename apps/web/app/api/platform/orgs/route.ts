import { NextRequest, NextResponse } from 'next/server';

const API_BASE = process.env.API_BASE ?? 'http://localhost:3001';

export async function POST(req: NextRequest) {
  const body = await req.text();
  
  const res = await fetch(`${API_BASE}/platform/orgs`, {
    method: 'POST',
    headers: {
      'content-type': req.headers.get('content-type') || 'application/json',
      cookie: req.headers.get('cookie') || '',
      authorization: req.headers.get('authorization') || '',
    },
    body,
    redirect: 'manual',
  });

  const txt = await res.text();
  const headers = new Headers(res.headers);
  headers.delete('content-encoding');
  
  const setCookies = (res.headers as any).getSetCookie?.() ?? res.headers.get('set-cookie')?.split(',') ?? [];
  headers.delete('set-cookie');
  for (const c of setCookies) headers.append('set-cookie', c);

  return new NextResponse(txt, { status: res.status, headers });
}
