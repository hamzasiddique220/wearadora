import 'server-only';
import { NextResponse } from 'next/server';
import { AdminSdkConfigError } from '@/lib/server/firebaseAdmin';
import { clientIp, rateLimited } from '@/lib/server/cloudinarySign';
import { OrderRejection } from '@/lib/server/customerOrders';

const MAX_BODY_BYTES = 50_000;

interface Limit {
  key: string;
  max: number;
  windowMs: number;
}

/** Shared wrapper for the public order routes: size cap, rate limit, error mapping. */
export async function handleOrderRoute(
  req: Request,
  limit: Limit,
  handler: (body: unknown) => Promise<unknown>
) {
  try {
    if (rateLimited(`${limit.key}:${clientIp(req)}`, limit.max, limit.windowMs)) {
      throw new OrderRejection(429, 'Too many attempts. Please try again in a few minutes.');
    }
    const raw = await req.text();
    if (raw.length > MAX_BODY_BYTES) throw new OrderRejection(413, 'Request is too large');
    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      throw new OrderRejection(400, 'Invalid request');
    }
    const result = await handler(body);
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof OrderRejection) {
      return NextResponse.json(
        { error: error.message, prices: error.prices },
        { status: error.status, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    if (error instanceof AdminSdkConfigError) {
      console.error('[orders] Firebase Admin is not configured:', error.message);
    } else {
      console.error('[orders] request failed:', error);
    }
    return NextResponse.json(
      { error: 'Something went wrong. Please try again.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
