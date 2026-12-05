import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { API_KEY_COOKIE } from '@/services/api';

const API_URL = process.env.WELYVRA_API_URL ?? 'http://127.0.0.1:3001';

/**
 * Latest deposits and sync status for the live feed. The browser polls this same-origin route;
 * the API key stays in the httpOnly cookie and is only ever sent from the server.
 */
export async function GET() {
  const key = (await cookies()).get(API_KEY_COOKIE)?.value;
  if (!key) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const get = (path: string) =>
    fetch(`${API_URL}${path}`, { headers: { authorization: `Bearer ${key}` }, cache: 'no-store' });
  const [deposits, sync] = await Promise.all([get('/v1/deposits?limit=8'), get('/v1/sync-status')]);
  if (!deposits.ok || !sync.ok) {
    const status = deposits.status === 401 || sync.status === 401 ? 401 : 502;
    return NextResponse.json({ error: 'upstream' }, { status });
  }
  return NextResponse.json(
    { deposits: (await deposits.json()).data, sync: (await sync.json()).data },
    { headers: { 'cache-control': 'no-store' } },
  );
}
