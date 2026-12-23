import type { IncomingMessage, ServerResponse } from 'node:http';
import { createHash } from 'node:crypto';
import { chatPrompt, fitReply } from './graphogram-talk.mjs';

export interface GraphogramOptions {
  sessionUrl: string; baseUrl: string; apiKey: string; model: string; fetchImpl?: typeof fetch;
}
export function createGraphogramHandler(options: GraphogramOptions) {
  const request = options.fetchImpl ?? fetch;
  const busy = new Set<string>();
  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    res.setHeader('cache-control', 'no-store');
    const send = (status: number, body: object) => { if (!res.destroyed) { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); } };
    if (req.method !== 'POST') { send(405, { error: 'POST required' }); return; }
    const token = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : '';
    if (!token) { send(401, { error: 'Session authentication required' }); return; }
    let key = '';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    res.on('close', () => controller.abort());
    try {
      const chunks: Buffer[] = []; let size = 0;
      for await (const chunk of req) { size += Buffer.byteLength(chunk); if (size > 16384) { send(413, { error: 'Conversation request too large' }); return; } chunks.push(chunk as Buffer); }
      let body: any;
      try { body = JSON.parse(Buffer.concat(chunks).toString()); } catch { send(400, { error: 'Invalid JSON' }); return; }
      const input = body?.request;
      if (typeof body?.sessionId !== 'string' || typeof body?.gameInstanceId !== 'string' || !input
        || !Number.isInteger(input.character) || input.character < 0 || input.character > 7
        || typeof input.text !== 'string' || input.text.length > 1200
        || (input.previous !== undefined && (typeof input.previous !== 'string' || input.previous.length > 800))
        || (input.words !== undefined && (!Number.isInteger(input.words) || input.words < 8 || input.words > 80))
        || (input.tone !== undefined && (!Number.isInteger(input.tone) || input.tone < 1 || input.tone > 5))
        || (input.memory !== undefined && (!Array.isArray(input.memory) || input.memory.length > 6 || input.memory.some((turn: any) => !turn || typeof turn.user !== 'string' || typeof turn.assistant !== 'string' || turn.user.length > 1200 || turn.assistant.length > 800)))) {
        send(400, { error: 'Invalid character conversation' }); return;
      }
      const verified = await request(`${options.sessionUrl}/api/session/${encodeURIComponent(body.sessionId)}/graphogram-access?instance=${encodeURIComponent(body.gameInstanceId)}`, { headers: { authorization: `Bearer ${token}` }, signal: controller.signal });
      if (!verified.ok) { send(verified.status === 401 ? 401 : 403, { error: 'This Graphogram session is no longer available' }); return; }
      key = createHash('sha256').update(token).digest('hex');
      if (busy.has(key) || busy.size >= 16) { key = ''; send(429, { error: 'A character is already responding; try again shortly' }); return; }
      busy.add(key);
      if (!options.apiKey) { send(503, { error: 'Character model is not configured' }); return; }
      const words = input.words ?? 32;
      const messages: Array<{ role: string; content: string }> = [{ role: 'system', content: chatPrompt(input.character, { words, range: 2, tone: input.tone ?? 3 }) }];
      for (const turn of input.memory ?? []) messages.push({ role: 'user', content: turn.user }, { role: 'assistant', content: turn.assistant });
      if (input.previous && !(input.memory?.length)) messages.push({ role: 'assistant', content: input.previous });
      messages.push({ role: 'user', content: input.text.trim() || 'Start a short conversation with one specific, everyday question. Do not invent a shared history.' });
      const response = await request(`${options.baseUrl.replace(/\/$/, '')}/v1/chat/completions`, {
        method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${options.apiKey}` },
        body: JSON.stringify({ model: options.model, messages, max_tokens: 256, temperature: .7, stream: false }), signal: controller.signal,
      });
      if (!response.ok) { send(502, { error: 'Character model unavailable' }); return; }
      const result = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
      const text = result.choices?.[0]?.message?.content;
      if (typeof text !== 'string' || !text.trim()) { send(502, { error: 'Character returned no reply' }); return; }
      send(200, { reply: fitReply(text.trim(), words) });
    } catch { send(controller.signal.aborted ? 504 : 502, { error: controller.signal.aborted ? 'Character request cancelled or timed out' : 'Character unavailable' }); }
    finally { clearTimeout(timer); if (key) busy.delete(key); }
  };
}