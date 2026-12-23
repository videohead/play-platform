import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createGraphogramHandler } from '../src/graphogram.js';

test('Graphogram verifies membership, bounds inputs and never sends tools or credentials to the browser', async () => {
  const calls: Array<{ url: string; body: any }> = [];
  const handler = createGraphogramHandler({ sessionUrl: 'http://sessions', baseUrl: 'http://models', apiKey: 'server-only', model: 'test-model', fetchImpl: async (url, init) => {
    const address = String(url); calls.push({ url: address, body: init?.body ? JSON.parse(String(init.body)) : null });
    if (address.startsWith('http://sessions')) return new Response('{}', { status: init?.headers && (init.headers as Record<string, string>).authorization === 'Bearer member' ? 200 : 401 });
    return Response.json({ choices: [{ message: { content: 'A small detail can make a room feel welcoming.' } }] });
  } });
  const server = createServer((req, res) => void handler(req, res));
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as { port: number };
  const send = (token: string, request: object) => fetch(`http://127.0.0.1:${address.port}/v1/graphogram`, { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify({ sessionId: 'session', gameInstanceId: 'game', request }) });
  try {
    assert.equal((await send('stranger', { character: 0, text: 'Hello' })).status, 401);
    assert.equal(calls.filter(call => call.url.startsWith('http://models')).length, 0);
    assert.equal((await send('member', { character: 9, text: 'Hello' })).status, 400);
    assert.equal((await send('member', { character: 0, text: 'x'.repeat(1201) })).status, 400);
    const response = await send('member', { character: 3, text: 'What makes a room welcoming?', memory: [{ user: 'Earlier', assistant: 'One detail' }] });
    assert.equal(response.status, 200); const body = await response.json(); assert.equal(typeof body.reply, 'string');
    const upstream = calls.find(call => call.url.startsWith('http://models'))!.body;
    assert.equal(upstream.tools, undefined); assert.equal(upstream.messages[0].role, 'system');
    assert.ok(upstream.messages[0].content.includes('Warm and candid'));
    assert.equal(upstream.messages[1].content, 'Earlier');
    assert.ok(!JSON.stringify(body).includes('server-only'));
  } finally { await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
});