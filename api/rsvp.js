import { randomUUID } from 'node:crypto';
import { put } from '@vercel/blob';

export async function POST(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) {
    return Response.json({ error: 'Expected JSON.' }, { status: 415 });
  }

  let payload;
  try {
    const body = await request.text();
    if (new TextEncoder().encode(body).length > 16384) {
      return Response.json({ error: 'Request is too large.' }, { status: 413 });
    }
    payload = JSON.parse(body);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return Response.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload) ||
      typeof payload.name !== 'string' || payload.name.trim().length < 1 || payload.name.length > 120 ||
      !Number.isInteger(payload.guests) || payload.guests < 1 || payload.guests > 100 ||
      !['accepting', 'declining'].includes(payload.attendance) ||
      typeof payload.message !== 'string' || payload.message.length > 1000) {
    return Response.json({ error: 'Invalid RSVP.' }, { status: 400 });
  }

  const response = {
    name: payload.name.trim(),
    guests: payload.guests,
    attendance: payload.attendance,
    message: payload.message.trim(),
    submittedAt: new Date().toISOString()
  };

  try {
    await put(`rsvps/${randomUUID()}.json`, JSON.stringify(response, null, 2), {
      access: 'private',
      contentType: 'application/json'
    });
  } catch (error) {
    console.error('Unable to save RSVP:', error);
    return Response.json({ error: 'Unable to save RSVP.' }, { status: 500 });
  }

  return Response.json({ ok: true }, { status: 201 });
}
