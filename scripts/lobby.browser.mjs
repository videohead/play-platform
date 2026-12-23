import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE ?? '/usr/local/lib/python3.12/site-packages/playwright/driver/package');
const base = (process.env.PLAY_PLATFORM_URL ?? 'http://127.0.0.1:18941').replace(/\/$/, '');
const artifacts = process.env.ARTIFACTS ?? '/tmp/lobby-test';
const gameId = 'org.play.movement';
const browser = await chromium.launch({ args: ['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const errors = [];
await mkdir(artifacts, { recursive: true });

async function person(name, mobile = false, url = `${base}/`) {
  const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 } });
  if (process.env.PLAY_PLATFORM_LOCAL_NETWORK === '1') await context.grantPermissions(['local-network-access'], { origin: new URL(base).origin });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url);
  await page.getByLabel('Display name', { exact: true }).fill(name);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  return page;
}

async function join(page) {
  const arrival = page.waitForResponse(response => response.url().endsWith(`/api/lobby/${gameId}/join`) && response.request().method() === 'POST');
  await page.locator(`[data-game-card="${gameId}"]`).click();
  const response = await arrival;
  assert.equal(response.status(), 200);
  const membership = await response.json();
  await page.getByRole('button', { name: 'Leave room', exact: true }).waitFor();
  await page.locator('[data-testid="game-mount"] canvas').waitFor();
  return membership;
}

async function count(expected) {
  const response = await fetch(`${base}/api/lobby`);
  assert.equal(response.status, 200);
  const rooms = await response.json();
  assert.equal(rooms.find(room => room.gameId === gameId).players, expected);
}

async function leave(page) {
  await page.getByRole('button', { name: 'Leave room', exact: true }).click();
  await page.locator(`[data-game-card="${gameId}"]`).waitFor();
}

async function assume(page, other, name) {
  const completed = page.waitForResponse(response => /\/api\/session\/[^/]+\/host$/.test(response.url()) && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Assume host', exact: true }).click();
  assert.equal((await completed).status(), 200);
  for (const current of [page, other]) {
    await current.locator('aside li').filter({ hasText: name }).filter({ hasText: '(host)' }).waitFor();
    assert.equal(await current.locator('aside li').filter({ hasText: '(host)' }).count(), 1);
  }
  await page.getByText('You are host', { exact: true }).waitFor();
  await other.getByRole('button', { name: 'Assume host', exact: true }).waitFor();
}

async function charadesTakeover(host, guest, privateRoom) {
  const charadesId = 'org.little-games.charades';
  let membership;
  if (privateRoom) {
    const creation = host.waitForResponse(response => response.url().endsWith('/api/session') && response.request().method() === 'POST');
    await host.locator(`[data-private-game-card="${gameId}"]`).click();
    membership = await (await creation).json();
    await host.getByLabel('Switch game').waitFor();
    await guest.goto(`${base}/?sessionId=${membership.sessionId}&invite=${membership.inviteToken}`);
    await guest.getByLabel('Switch game').waitFor();
    await host.getByLabel('Switch game').selectOption(charadesId);
  } else {
    const arrival = host.waitForResponse(response => response.url().endsWith(`/api/lobby/${charadesId}/join`) && response.request().method() === 'POST');
    await host.locator(`[data-game-card="${charadesId}"]`).click();
    membership = await (await arrival).json();
    await guest.locator(`[data-game-card="${charadesId}"]`).click();
  }
  for (const page of [host, guest]) {
    await page.locator('[data-game="charades"]').waitFor();
    await page.getByRole('button', { name: 'Take a seat', exact: true }).click();
    await page.getByRole('button', { name: 'Leave seat', exact: true }).waitFor();
  }
  const before = await (await host.request.get(`${base}/api/session/${membership.sessionId}`)).json();
  await assume(guest, host, 'Lobby Guest');
  await guest.getByRole('button', { name: 'Draw prompt', exact: true }).waitFor();
  await host.getByRole('button', { name: 'Draw prompt', exact: true }).waitFor({ state: 'hidden' });
  const after = await (await host.request.get(`${base}/api/session/${membership.sessionId}`)).json();
  assert.equal(after.gameInstanceId, before.gameInstanceId);
  assert.equal(after.mediaRoomId, before.mediaRoomId);
  assert.equal(after.currentGameId, charadesId);
  await guest.getByRole('button', { name: 'Draw prompt', exact: true }).click();
  await guest.getByLabel('Your guess').waitFor();
  await host.getByRole('button', { name: 'Pass', exact: true }).click();
  await guest.getByText('Passed', { exact: true }).waitFor();
  await assume(host, guest, 'Lobby Host');
  await host.getByRole('button', { name: 'Draw prompt', exact: true }).waitFor();
  await guest.getByRole('button', { name: 'Draw prompt', exact: true }).waitFor({ state: 'hidden' });
  await guest.screenshot({ path: `${artifacts}/host-takeover-${privateRoom ? 'private' : 'public'}-mobile.png`, fullPage: true });
  if (!privateRoom) { await leave(host); await leave(guest); }
  console.log(`PASS ${privateRoom ? 'switched private' : 'public'} room: host controls transfer, round starts, former host can reclaim, game/media IDs unchanged`);
}

try {
  const host = await person('Lobby Host');
  const guest = await person('Lobby Guest', true);
  const first = await join(host);
  const second = await join(guest);
  assert.equal(first.sessionId, second.sessionId);
  assert.equal(first.role, 'host');
  assert.equal(second.role, 'player');
  for (const page of [host, guest]) {
    await page.locator('aside li').filter({ hasText: 'Lobby Host' }).waitFor();
    await page.locator('aside li').filter({ hasText: 'Lobby Guest' }).waitFor();
    await page.getByRole('button', { name: 'Copy invite link', exact: true }).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  }
  await count(2);
  const invite = await host.getByLabel('Room invite link', { exact: true }).inputValue();
  assert.equal(new URL(invite).searchParams.get('room'), gameId);
  const late = await person('Direct Link Guest', false, invite);
  await late.getByRole('button', { name: 'Leave room', exact: true }).waitFor();
  await late.locator('aside li').filter({ hasText: 'Lobby Host' }).waitFor();
  await count(3);
  await leave(late);
  await count(2);

  const resumedResponse = guest.waitForResponse(response => response.url().endsWith(`/api/lobby/${gameId}/join`) && response.request().method() === 'POST');
  await guest.reload();
  const resumed = await (await resumedResponse).json();
  assert.equal(resumed.participantId, second.participantId);
  assert.equal(resumed.sessionId, first.sessionId);
  await guest.getByRole('button', { name: 'Leave room', exact: true }).waitFor();
  await count(2);

  if (process.env.LOBBY_TEST_MEDIA === '1') {
    for (const page of [host, guest]) {
      await page.locator('[data-media-connected="true"]').waitFor({ timeout: 60000 });
      await page.getByRole('button', { name: 'Turn camera on', exact: true }).click();
      await page.getByRole('button', { name: 'Unmute microphone', exact: true }).click();
    }
    for (const page of [host, guest]) {
      await page.waitForFunction(() => {
        const remote = document.querySelector('.session-media-tile:not([data-local]) video');
        return remote && remote.readyState >= 2 && remote.videoWidth > 0;
      });
      await page.locator('.session-media-tile:not([data-local]) audio').waitFor({ state: 'attached' });
    }
    console.log('PASS two-way camera frames and remote audio tracks');
  }

  await assume(guest, host, 'Lobby Guest');
  await assume(host, guest, 'Lobby Host');
  if (process.env.LOBBY_TEST_MEDIA === '1') {
    for (const page of [host, guest]) {
      await page.locator('[data-media-connected="true"][data-camera="true"][data-mic="true"]').waitFor();
      await page.waitForFunction(() => {
        const video = document.querySelector('.session-media-tile:not([data-local]) video');
        return video && video.readyState >= 2 && video.videoWidth > 0;
      });
    }
    console.log('PASS camera and microphone remain enabled through host takeover');
  }

  for (const [label, page] of [['desktop', host], ['mobile', guest]]) {
    const colors = await page.locator('[data-testid="game-mount"] canvas').evaluate(canvas => {
      const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      const unique = new Set();
      for (let offset = 0; offset < pixels.length; offset += 128) unique.add(`${pixels[offset]},${pixels[offset + 1]},${pixels[offset + 2]}`);
      return unique.size;
    });
    assert.ok(colors > 1, `${label} canvas is nonblank`);
    await page.screenshot({ path: `${artifacts}/lobby-${label}.png`, fullPage: true });
  }

  await leave(host);
  await guest.locator('aside li').filter({ hasText: 'Lobby Guest' }).filter({ hasText: '(host)' }).waitFor();
  await count(1);
  const replacement = await join(host);
  assert.equal(replacement.sessionId, first.sessionId);
  assert.equal(replacement.role, 'player');
  await leave(host);
  await leave(guest);
  await count(0);
  const fresh = await join(host);
  assert.notEqual(fresh.sessionId, first.sessionId);
  assert.equal(fresh.role, 'host');
  await leave(host);
  await count(0);
  await host.screenshot({ path: `${artifacts}/lobby-home.png`, fullPage: true });
  await charadesTakeover(host, guest, false);
  await charadesTakeover(host, guest, true);
  assert.deepEqual(errors, [], 'No uncaught browser errors');
  console.log('PASS shared card joining, direct room links, seat resume, host handoff, leave/rejoin, empty-room reset and desktop/mobile layout');
} finally {
  await browser.close();
}