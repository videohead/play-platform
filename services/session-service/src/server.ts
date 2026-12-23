import { createServer } from 'node:http';
import { GameCatalog, type CatalogEntry } from './catalog.js';
import { loadFileCatalog } from './catalog-loader.js';
import { ManagerError, SessionManager } from './manager.js';
import { loadConfig } from './config.js';
import { MemoryDurableStore, MemoryEphemeralStore, newId } from './store.js';
import { attachWsServer } from './ws-server.js';
import { readFileSync } from 'node:fs';
import { createGameRegistrationHandler } from './game-registration.js';
import { createAdminHandler } from './admin.js';

const cfg = loadConfig();
const durable = new MemoryDurableStore();
const ephemeral = new MemoryEphemeralStore();
const catalog = GameCatalog.default();

const manager = new SessionManager({ durable, ephemeral, catalog, config: cfg });
const GAMES_DIR = process.env['GAMES_DIR'] ?? new URL('../../../../games/', import.meta.url).pathname;
const CLIENT_ASSETS_DIR = process.env['CLIENT_ASSETS_DIR'] ?? new URL('../../../../apps/browser-shell/public/games/', import.meta.url).pathname;
const tokenFile = process.env['GAME_REGISTRATION_TOKEN_FILE'];
const operatorToken = tokenFile ? readFileSync(tokenFile, 'utf8').trim() : process.env['GAME_REGISTRATION_TOKEN'];
const handleGames = createGameRegistrationHandler({
  gamesDir: GAMES_DIR, clientAssetsDir: CLIENT_ASSETS_DIR, operatorToken,
  getCatalog: () => manager.getCatalog(),
  replaceCatalog: next => manager.replaceCatalog(next),
  reload: reloadCatalog,
});
// Operator administration and dungeon-master narration share the
// registration credential; see docs/game-registration.md.
const handleAdmin = createAdminHandler({
  operatorToken, durable, ephemeral, manager, newMessageId: () => newId('msg'),
});

const httpServer = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
  res.setHeader('access-control-allow-origin', '*');
  res.setHeader('access-control-allow-headers', 'content-type, authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (url.pathname === '/healthz') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  if (url.pathname === '/api/games' || url.pathname === '/api/games/requirements' || url.pathname === '/api/games/conformance' || url.pathname === '/api/games/reload') {
    try { await handleGames(req, res); }
    catch { if (!res.headersSent) res.writeHead(500, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error: 'registration_failed' })); }
    return;
  }

  if (url.pathname.startsWith('/api/admin/')) {
    try { await handleAdmin(req, res); }
    catch { if (!res.headersSent) res.writeHead(500, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error: 'admin_failed' })); }
    return;
  }

  if (url.pathname === '/api/lobby' && req.method === 'GET') {
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify(await manager.listPublicRooms()));
    return;
  }

  const lobbyMatch = /^\/api\/lobby\/([^/]+)\/join$/.exec(url.pathname);
  const lobbyLeaveMatch = /^\/api\/lobby\/([^/]+)\/leave$/.exec(url.pathname);
  const assumeHostMatch = /^\/api\/session\/([^/]+)\/host$/.exec(url.pathname);
  if ((lobbyMatch || lobbyLeaveMatch || assumeHostMatch) && req.method === 'POST') {
    try {
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of req) {
        size += Buffer.byteLength(chunk);
        if (size > 16384) {
          res.writeHead(413, { 'content-type': 'application/json' });
          res.end(JSON.stringify({ error: 'Request too large.' }));
          return;
        }
        chunks.push(chunk as Buffer);
      }
      const body: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new SyntaxError('Invalid body');
      const options = body as { token?: unknown; persona?: unknown };
      if (options.token !== undefined && typeof options.token !== 'string') throw new SyntaxError('Invalid token');
      if (assumeHostMatch) {
        if (typeof options.token !== 'string') throw new ManagerError('unauthorized', 'Participant token required.', false);
        const host = await manager.assumeHost(decodeURIComponent(assumeHostMatch[1]!), options.token);
        res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
        res.end(JSON.stringify(host));
      } else if (lobbyMatch) {
        const joined = await manager.joinPublicRoom(decodeURIComponent(lobbyMatch[1]!), {
          token: options.token as string | undefined, persona: options.persona,
        });
        manager.schedulePublicDisconnect(joined.sessionId, joined.participantId);
        res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
        res.end(JSON.stringify(joined));
      } else {
        const sessionId = decodeURIComponent(lobbyLeaveMatch![1]!);
        const participant = typeof options.token === 'string' ? await manager.authenticate(sessionId, options.token) : undefined;
        if (!participant) throw new ManagerError('unauthorized', 'Invalid participant token.', false);
        await manager.leavePublicRoom(sessionId, participant.participantId);
        res.writeHead(204);
        res.end();
      }
    } catch (error) {
      const status = error instanceof SyntaxError || error instanceof URIError ? 400
        : error instanceof ManagerError ? (error.code === 'game_not_found' || error.code === 'session_not_found' ? 404 : error.code === 'switch_not_allowed' ? 409 : 401) : 500;
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: error instanceof ManagerError ? error.message : status === 400 ? 'Invalid request.' : 'Lobby unavailable.' }));
    }
    return;
  }

  if (url.pathname === '/api/session' && req.method === 'POST') {
    // Optional home-screen choice: { gameId } selects the starting game.
    let startGameId: string | undefined;
    try {
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c as Buffer);
      if (chunks.length > 0) {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as { gameId?: string };
        if (typeof body.gameId === 'string') startGameId = body.gameId;
      }
    } catch {
      // Empty or malformed body: fall back to the default game.
    }
    const created = await manager.createSession(startGameId);
    res.writeHead(201, { 'content-type': 'application/json' });
    res.end(
      JSON.stringify({
        sessionId: created.session.sessionId,
        mediaRoomId: created.session.mediaRoomId,
        gameInstanceId: created.session.gameInstanceId,
        hostToken: created.host.token,
        inviteToken: created.inviteToken,
        joinUrl: manager.joinUrl(created.session.sessionId, created.inviteToken),
      }),
    );
    return;
  }

  const inviteJoinMatch = /^\/api\/session\/([^/]+)\/join$/.exec(url.pathname);
  if (inviteJoinMatch && req.method === 'POST') {
    let body: { inviteToken?: string; kind?: 'human' | 'agent'; persona?: unknown } = {};
    try {
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c as Buffer);
      body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as typeof body;
    } catch {
      res.writeHead(400, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: 'malformed_body' }));
      return;
    }
    if (!body.inviteToken) {
      res.writeHead(400, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: 'invite_token_required' }));
      return;
    }
    try {
      const joined = await manager.join(inviteJoinMatch[1]!, { inviteToken: body.inviteToken, kind: body.kind ?? 'human', ...(body.persona !== undefined ? { persona: body.persona } : {}) });
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ participantId: joined.participantId, role: joined.role, token: joined.token }));
    } catch (err) {
      const code = err instanceof ManagerError ? err.code : 'internal_error';
      const status = code === 'session_not_found' ? 404 : 401;
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: code }));
    }
    return;
  }

  const sessionMatch = /^\/api\/session\/([^/]+)$/.exec(url.pathname);
  const graphAccess = /^\/api\/session\/([^/]+)\/graphogram-access$/.exec(url.pathname);
  if (graphAccess && req.method === 'GET') {
    const token = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : '';
    const participant = token ? await manager.authenticate(graphAccess[1]!, token) : undefined;
    const info = participant ? await durable.getSession(graphAccess[1]!) : undefined;
    const valid = info?.currentGameId === 'org.little-games.graphogram' && info.gameInstanceId === url.searchParams.get('instance') && participant?.role !== 'observer';
    res.writeHead(!participant ? 401 : valid ? 200 : 403, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify({ allowed: Boolean(valid) })); return;
  }
  if (sessionMatch && req.method === 'GET') {
    const info = await durable.getSession(sessionMatch[1]!);
    if (!info) {
      res.writeHead(404, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: 'session_not_found' }));
      return;
    }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(
      JSON.stringify({
        sessionId: info.sessionId,
        mediaRoomId: info.mediaRoomId,
        currentGameId: info.currentGameId,
        gameInstanceId: info.gameInstanceId,
        switchEpoch: info.switchEpoch,
      }),
    );
    return;
  }


  res.writeHead(404, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ error: 'not_found' }));
});

/**
 * Games tree scanned by the file loader; override with GAMES_DIR.
 * Default: the repo games/ directory, resolved from the compiled server
 * location (services/session-service/dist/src/server.js -> ../../../games).
 */
async function reloadCatalog() {
  const result = await loadFileCatalog({ gamesDir: GAMES_DIR, clientAssetsDir: CLIENT_ASSETS_DIR, requireRuntime: true });
  // Merge: file-registered games win on id collisions; the current catalog's
  // entries (compiled-in defaults plus previously loaded files) survive when
  // no directory claims their id. Runtimes come from the file loader for
  // registered games, or from the existing catalog otherwise.
  const existing = manager.getCatalog();
  const merged = new Map<string, CatalogEntry>();
  for (const id of existing.list().map((m) => m.id)) {
    const entry = existing.get(id);
    if (entry) merged.set(id, entry);
  }
  for (const entry of result.entries) merged.set(entry.manifest.id, entry);
  manager.replaceCatalog(new GameCatalog([...merged.values()]));

  for (const p of result.problems) {
    console.warn(`[session-service] catalog: skipped ${p.directory}: ${p.reason}`);
  }
  console.log(`[session-service] catalog reloaded: ${merged.size} games (${result.entries.length} from files, ${result.problems.length} skipped)`);
  return result;
}

// Initial load at boot merges file-registered games into the default catalog.
void reloadCatalog();

process.on('SIGHUP', () => {
  void reloadCatalog();
});

const ws = attachWsServer(httpServer, {
  manager,
  ephemeral,
  getSessionInfo: async (sid) => {
    const s = await durable.getSession(sid);
    return s ? { mediaRoomId: s.mediaRoomId, gameInstanceId: s.gameInstanceId } : undefined;
  },
  getManifestForSession: async (sid) => {
    const s = await durable.getSession(sid);
    return s ? manager.getCatalog().get(s.currentGameId)?.manifest : undefined;
  },
  getParticipant: async (_sid, pid) => durable.getParticipant(pid),
});

httpServer.listen(cfg.port, () => {
  console.log(`[session-service] listening on :${cfg.port} (livekit=${cfg.livekitUrl})`);
});

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, () => {
    void ws.close().then(() => manager.shutdown()).then(() => process.exit(0));
  });
}