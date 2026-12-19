// PROTOTYPE - NOT FOR PRODUCTION
// Colorhold game server on Cloudflare Workers: the same job as server.py, rewritten for Cloudflare.
// It serves the game page and runs online matches. The player who makes a room (the host) picks the
// settings in the lobby; then this server runs the match itself, with the game's own rules (built
// from the page into game-sim.js), so no player's browser can change gold, units or the result.
// Every player, the host too, only sends commands, and the server checks each one.
//
// Privacy: no logs of people, no cookies, no accounts. IP addresses are never saved: while a connection is
// open the server keeps only a scrambled tag of it (salted, in memory) to stop one machine flooding the server. The only thing saved is
// the leaderboard: the nickname a player typed, with wins and games played.
//
// All rooms live in one Durable Object ("Lobby"), placed in eastern Europe so players in Turkey
// get a short trip. It is one small program for every room, which keeps the free plan's daily
// allowance far from its limit.

import { DurableObject } from 'cloudflare:workers';
import { makeGame } from './game-sim.js'; // the game's own rules, built from the page by build-sim.mjs

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I or O, which read like 1 and 0
const MAX_PLAYERS = 8;
const MAX_ROOMS = 300;
const MAX_CONNS = 2000;
const HOST_MSG_MAX = 64 * 1024;       // the room's maker sends the lobby; snapshots now come from this server
const GUEST_MSG_MAX = 32 * 1024;      // a friend only ever sends small commands
const MAX_CONNS_PER_ADDR = 30;        // one address: room for a family or a phone network sharing it, not hundreds
const MAX_ROOMS_PER_ADDR = 5;         // rooms one address may have running at once (a finished match does not count)
const MAX_SPECS = 12;                 // watchers in one room
const MIN_RANKED_T = 180;             // a match shorter than 3 minutes of play does not count on the leaderboard
const IDLE_MS = 20 * 1000;            // a connection that never hosts, joins or watches is closed (a real game sends at once)
const MAX_BOARD = 2000;               // leaderboard rows kept (the saved board must stay small)
const KEY_RE = /^[0-9a-f]{32}$/;      // a browser's own secret leaderboard key (see playerKey in the game)
const LOBBY_STR = { mode: 12, teams: 8, size: 8, land: 10 }; // the room's maker's lobby: only these choices, checked again by each guest's game
const MSGS_PER_SEC = 40;              // more than any real player sends; floods are dropped
const COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;
const CODE_RE = /^[A-Z]{4}$/;
const FILES = new Set(['/', '/index.html', '/config.js', '/preview.jpg', '/icon-48.png', '/icon-180.png', '/icon-192.png', '/icon-512.png']); // preview.jpg: the picture shown when the link is shared; icon-*: the castle icon for tabs, Google and home screens
const EMPTY_ROOM_MS = 40 * 60 * 1000;
const ABANDONED_MS = 5 * 60 * 1000;     // at the 5-game limit, only a game empty this long may be closed to make room     // a match everyone dropped out of keeps running this long for someone to rejoin
const STEP = 1 / 60;                    // the game's own step
const TICK_MS = 50;                     // the server's match moves every 50 ms (3 steps)
const MAX_MATCH_MS = 4 * 60 * 60 * 1000; // a match left running stops after 4 hours
const SAVE_EVERY_MS = 5 * 1000;          // a running match is saved this often, so a restart of the server does not end it
// gzip in and out, built into Cloudflare: a saved match shrinks to a fraction of its size
async function gzip(text) { const cs = new CompressionStream('gzip'), w = cs.writable.getWriter(); w.write(new TextEncoder().encode(text)); w.close(); return new Uint8Array(await new Response(cs.readable).arrayBuffer()); }
async function gunzip(bytes) { const ds = new DecompressionStream('gzip'), w = ds.writable.getWriter(); w.write(bytes); w.close(); return new Response(ds.readable).text(); }
const newToken = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');

// Every page goes out with rules that let it talk only to this server, so a changed copy of the
// game cannot send anything to another site, and other sites cannot show it in a frame.
const SEC_HEADERS = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Cache-Control': 'no-cache',
};

function withHeaders(res) {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(SEC_HEADERS)) out.headers.set(k, v);
  return out;
}

function lobby(env) {
  return env.LOBBY.get(env.LOBBY.idFromName('main'), { locationHint: 'eeur' });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // one address per page: https only, and / rather than /index.html (301 so search engines move to it)
    const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1'; // local testing stays on plain http
    if ((url.protocol === 'http:' && !local) || url.pathname === '/index.html') {
      if (url.pathname === '/index.html') url.pathname = '/';
      if (!local) url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname === '/ws') {
      if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
      const origin = request.headers.get('Origin');
      if (origin) { // only the game page this server sent may open a game connection
        let host = '';
        try { host = new URL(origin).host; } catch (_) {}
        if (host !== url.host) return new Response('Forbidden', { status: 403 });
      }
      return lobby(env).fetch(request);
    }
    if (url.pathname === '/leaderboard' && (request.method === 'GET' || request.method === 'HEAD')) {
      return withHeaders(await lobby(env).fetch(new Request(new URL('/leaderboard', url), { method: 'GET' })));
    }
    if (FILES.has(url.pathname) && (request.method === 'GET' || request.method === 'HEAD')) {
      return withHeaders(await env.ASSETS.fetch(request));
    }
    if (url.pathname === '/favicon.ico' && (request.method === 'GET' || request.method === 'HEAD')) { // the place browsers and Google look for an icon by default
      return withHeaders(await env.ASSETS.fetch(new Request(new URL('/icon-48.png', url), request)));
    }
    // for search engines: everything may be read, and the one page there is to find
    if (url.pathname === '/robots.txt') {
      return withHeaders(new Response(`User-agent: *\nAllow: /\nDisallow: /ws\nDisallow: /leaderboard\n\nSitemap: ${url.origin}/sitemap.xml\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
    }
    const GOOGLE_FILES = ['google2a3f34af45cab86e.html', 'google80637e91dc766758.html']; // Google Search Console's ownership checks, one per account
    if (GOOGLE_FILES.includes(url.pathname.slice(1))) {
      return withHeaders(new Response('google-site-verification: ' + url.pathname.slice(1), { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
    }
    if (url.pathname === '/sitemap.xml') {
      return withHeaders(new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${url.origin}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>\n</urlset>\n`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } }));
    }
    return withHeaders(new Response('Not found', { status: 404 }));
  },
};

export class Lobby extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(() => this.loadRooms().catch(() => {})); // matches that were running when the server restarted come back first
    this.rooms = new Map(); // code -> room
    this.conns = 0;
    this.byAddr = new Map(); // scrambled address tag -> its open connections, oldest first (memory only)
    this.board = null;      // name -> { wins, games }, loaded on first use
    this.addrs = new Map(); // scrambled address tag -> open connections (memory only, never saved)
    this.salt = newToken() + newToken();
  }
  async addrTag(request) {
    const ip = request.headers.get('CF-Connecting-IP') || '';
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(this.salt + ip));
    return [...new Uint8Array(d).slice(0, 8)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  roomsOf(addr) { let n = 0; for (const r of this.rooms.values()) if (r.addr === addr && !(r.started && !r.game)) n++; return n; }
  async keyTag(pk) { // the leaderboard keeps only a scrambled form of a browser's key
    if (typeof pk !== 'string' || !KEY_RE.test(pk)) return null;
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('colorhold-board:' + pk));
    return [...new Uint8Array(d).slice(0, 12)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  cleanLobby(msg, room) { // the room's maker's lobby, rebuilt from checked fields: nothing else reaches the guests
    const L = {}, src = msg.L && typeof msg.L === 'object' ? msg.L : {};
    for (const [k, n] of Object.entries(LOBBY_STR)) if (typeof src[k] === 'string' && src[k].length <= n) L[k] = src[k];
    if (typeof src.events === 'boolean') L.events = src.events;
    if (Number.isInteger(src.bots)) L.bots = Math.max(0, Math.min(7, src.bots));
    if (Array.isArray(src.botDiff)) L.botDiff = src.botDiff.slice(0, 8).map(d => typeof d === 'string' && d.length <= 8 ? d : 'normal');
    if (Number.isInteger(src.matchSeed)) L.matchSeed = src.matchSeed;
    const P = (Array.isArray(msg.P) ? msg.P : []).slice(0, MAX_PLAYERS).filter(p => p && typeof p === 'object' && Number.isInteger(p.id) && (p.id === 0 || room.guests.has(p.id)))
      .map(p => { const own = room.own.get(p.id) || {}; return { id: p.id, name: own.name || this.cleanName(p.name), color: Number.isInteger(p.color) ? p.color & 7 : 0, faction: own.faction ?? (typeof p.faction === 'string' ? p.faction.slice(0, 10) : 'humans'), emblem: own.emblem ?? (Number.isInteger(p.emblem) ? Math.abs(p.emblem) % 8 : 0) }; });
    return { t: 'lobby', L, P, specs: room.specs.size };
  }
  cleanName(v) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, 16).trim(); }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/leaderboard') {
      return new Response(JSON.stringify(await this.boardRows()), { headers: { 'Content-Type': 'application/json' } });
    }
    if (this.conns >= MAX_CONNS) return new Response('The server is full', { status: 503 });
    const addr = await this.addrTag(request);
    if ((this.addrs.get(addr) || 0) >= MAX_CONNS_PER_ADDR) { // at the limit: a leftover connection that is in no game (a phone's failed reconnect tries) makes room
      let spare = null; for (const c of this.byAddr.get(addr) || []) if (!c.room && !c.closed) { spare = c; break; }
      if (!spare) return new Response('Too many connections from one place', { status: 429 });
      spare.leave(); try { spare.ws.close(1000, 'replaced by a newer connection'); } catch (_) {}
    }
    this.addrs.set(addr, (this.addrs.get(addr) || 0) + 1);
    const pair = new WebSocketPair();
    const [client, ws] = Object.values(pair);
    ws.accept();
    const conn = { ws, addr, room: null, id: null, watch: false, key: null, budget: MSGS_PER_SEC * 2, budgetT: Date.now(), chatT: 0, lobbyT: 0, closed: false };
    setTimeout(() => { if (!conn.room && !conn.closed) { try { ws.close(1000, 'idle'); } catch (_) {} } }, IDLE_MS); // holding a free slot without playing
    this.conns++;
    ws.addEventListener('message', e => this.onRaw(conn, e.data).catch(() => {}));
    const leave = () => { if (conn.closed) return; conn.closed = true; this.conns--; const n = (this.addrs.get(addr) || 1) - 1; if (n > 0) this.addrs.set(addr, n); else this.addrs.delete(addr); const set = this.byAddr.get(addr); if (set) { set.delete(conn); if (!set.size) this.byAddr.delete(addr); } this.onLeave(conn); };
    conn.leave = leave; if (!this.byAddr.has(addr)) this.byAddr.set(addr, new Set()); this.byAddr.get(addr).add(conn);
    ws.addEventListener('close', leave);
    ws.addEventListener('error', leave);
    return new Response(null, { status: 101, webSocket: client });
  }

  // ---- leaderboard ----
  async loadBoard() {
    if (!this.board) this.board = (await this.ctx.storage.get('board')) || {};
    return this.board;
  }
  async boardRows() {
    const b = await this.loadBoard();
    const rows = Object.entries(b).map(([name, v]) => ({ name, wins: v.wins, games: v.games }));
    rows.sort((p, q) => q.wins - p.wins || p.games - q.games || (p.name < q.name ? -1 : 1));
    return rows.slice(0, 50).map(r => ({ name: r.name, wins: r.wins, games: r.games }));
  }
  /** players: [{ name, won, key }]. A name belongs to the browser that first finished a ranked match with it:
   *  anyone else using that name is not counted, so nobody can add wins or games to another player's row. */
  async recordResult(players, room) {
    const b = await this.loadBoard();
    for (const p of players.slice(0, MAX_PLAYERS)) {
      if (!p || typeof p !== 'object' || !p.key) continue;
      const name = String(p.name == null ? '' : p.name).slice(0, 16).trim();
      if (!name) continue;
      const row = b[name] || (b[name] = { wins: 0, games: 0 });
      if (!row.k) row.k = p.key; // the first browser to finish a ranked match with this name keeps it
      if (row.k !== p.key) { const c = this.member(room, p.id); if (c) this.send(c, { t: 'msg', s: 'Not saved on the leaderboard: the name ' + name + ' belongs to another player' }); continue; }
      row.games += 1;
      if (p.won) row.wins += 1;
    }
    const names = Object.keys(b);
    if (names.length > MAX_BOARD) { // keep the board small: the rows with the fewest wins, then games, go first
      names.sort((x, y) => b[x].wins - b[y].wins || b[x].games - b[y].games);
      for (const n of names.slice(0, names.length - MAX_BOARD)) delete b[n];
    }
    await this.ctx.storage.put('board', b);
  }

  // ---- sending ----
  send(conn, obj) { this.sendRaw(conn, JSON.stringify(obj)); }
  sendRaw(conn, text) {
    if (conn.closed) return;
    try { conn.ws.send(text); } catch (_) {}
  }
  everyone(room) { return [...(room.host ? [room.host] : []), ...room.guests.values(), ...room.specs.values()]; } // the room's maker too

  newCode() {
    for (;;) {
      let code = '';
      for (let i = 0; i < 4; i++) code += LETTERS[Math.floor(Math.random() * LETTERS.length)];
      if (!this.rooms.has(code)) return code;
    }
  }

  allow(conn) { // about MSGS_PER_SEC messages a second, with a short burst
    const now = Date.now();
    conn.budget = Math.min(MSGS_PER_SEC * 2, conn.budget + (now - conn.budgetT) / 1000 * MSGS_PER_SEC);
    conn.budgetT = now;
    if (conn.budget < 1) return false;
    conn.budget -= 1;
    return true;
  }

  async onRaw(conn, data) {
    if (typeof data !== 'string') return;
    const room = conn.room ? this.rooms.get(conn.room) : null;
    const limit = room && room.host === conn ? HOST_MSG_MAX : GUEST_MSG_MAX;
    if (data.length > limit) { try { conn.ws.close(1009, 'message too large'); } catch (_) {} return; }
    if (!this.allow(conn)) return;
    let msg;
    try { msg = JSON.parse(data); } catch (_) { return; }
    if (msg && typeof msg === 'object' && !Array.isArray(msg)) await this.onMessage(conn, msg);
  }

  async onMessage(conn, msg) {
    const t = msg.t;
    if (t === 'ping') { this.send(conn, { t: 'pong', n: Number.isInteger(msg.n) ? msg.n : 0 }); return; } // for the ping on the FPS display
    let room = conn.room ? this.rooms.get(conn.room) : null;
    if (t === 'host' && !conn.room) {
      // starting a new game while your last one was you against bots only: that old match is shut down (its
      // seat ticket proves it is yours). A match with other people in it keeps running for them.
      if (msg.prev && typeof msg.prev === 'object' && typeof msg.prev.token === 'string') {
        const pc = String(msg.prev.code == null ? '' : msg.prev.code).slice(0, 4).toUpperCase(), pr = CODE_RE.test(pc) ? this.rooms.get(pc) : null;
        if (pr && pr.started && pr.tokens.has(msg.prev.token) && pr.humans === 1) this.closeRoom(pr);
      }
      if (this.rooms.size >= MAX_ROOMS) { this.send(conn, { t: 'error', s: 'The server is full, try again soon' }); return; }
      if (this.roomsOf(conn.addr) >= MAX_ROOMS_PER_ADDR) { // at the limit: an old game everyone has left makes room, so nobody is locked out by their own dropped matches
        let old = null; for (const r of this.rooms.values()) if (r.addr === conn.addr && !r.host && r.guests.size === 0 && r.specs.size === 0 && Date.now() - (r.emptySince || Date.now()) >= ABANDONED_MS && (!old || r.emptySince < old.emptySince)) old = r; // empty for a while: a phone that only locked its screen keeps its match
        if (old) this.closeRoom(old);
        else { this.send(conn, { t: 'error', s: 'You already have ' + MAX_ROOMS_PER_ADDR + ' games running: finish or leave one first' }); return; }
      }
      const code = this.newCode(), tok = newToken();
      conn.key = await this.keyTag(msg.pk);
      this.rooms.set(code, { code, host: conn, guests: new Map(), specs: new Map(), tokens: new Map([[tok, 0]]), names: new Map(), own: new Map(), keys: new Map([[0, conn.key]]), seat: new Map([[0, conn.addr]]), addr: conn.addr, nextId: 1, started: false, reported: false, game: null, timer: null });
      conn.room = code; conn.id = 0;
      this.send(conn, { t: 'hosted', code, token: tok, server: true }); // server: this server runs the matches
    } else if (t === 'join' && !conn.room) {
      const code = String(msg.code == null ? '' : msg.code).slice(0, 4).toUpperCase();
      room = CODE_RE.test(code) ? this.rooms.get(code) : null;
      const token = typeof msg.token === 'string' ? msg.token : null;
      const gid = token && room ? room.tokens.get(token) : undefined;
      if (!room) {
        this.send(conn, { t: 'error', s: 'No game with code ' + code });
      } else if (msg.watch) { // watching is open at any time
        if (room.specs.size >= MAX_SPECS) { this.send(conn, { t: 'error', s: 'That game has enough watchers already' }); return; }
        const sid = room.nextId++;
        room.specs.set(sid, conn);
        conn.room = code; conn.id = sid; conn.watch = true;
        this.send(conn, { t: 'joined', id: sid, code, watch: true, server: true });
        if (room.game) this.gameEvent(room, { t: 'spec_join', id: sid }); else if (room.host) this.send(room.host, { t: 'spec_join', id: sid });
      } else if (gid !== undefined) { // a player coming back to their castle: their token always wins the seat
        if (room.started && !room.game) { this.send(conn, { t: 'error', s: 'That match is over' }); return; }
        const old = gid === 0 ? room.host : room.guests.get(gid);
        if (old && old !== conn) { old.replaced = true; this.send(old, { t: 'replaced' }); try { old.ws.close(1000, 'replaced'); } catch (_) {} } // a dead connection the server had not noticed yet
        if (gid === 0) room.host = conn; else room.guests.set(gid, conn);
        room.seat.set(gid, conn.addr);
        if (!room.keys.get(gid)) room.keys.set(gid, await this.keyTag(msg.pk)); // the seat keeps the key it was first taken with
        if (room.emptyTimer) { clearTimeout(room.emptyTimer); room.emptyTimer = null; }
        room.emptySince = 0; // someone is back
        conn.room = code; conn.id = gid;
        this.send(conn, { t: 'joined', id: gid, code, token, rejoin: true, server: true });
        if (room.game) this.gameEvent(room, { t: 'guest_rejoin', id: gid });
        else if (room.host && room.host !== conn) this.send(room.host, { t: 'guest_rejoin', id: gid });
      } else if (room.started) {
        this.send(conn, { t: 'error', s: 'That game has already started' });
      } else if (room.guests.size + 1 >= MAX_PLAYERS) {
        this.send(conn, { t: 'error', s: 'That game is full' });
      } else {
        const gid2 = room.nextId++, tok = newToken();
        conn.key = await this.keyTag(msg.pk); room.keys.set(gid2, conn.key);
        room.guests.set(gid2, conn);
        conn.room = code; conn.id = gid2;
        room.tokens.set(tok, gid2); room.seat.set(gid2, conn.addr);
        this.send(conn, { t: 'joined', id: gid2, code, token: tok, server: true });
        this.send(room.host, { t: 'guest_join', id: gid2 });
      }
    } else if (room && conn === room.host && !room.started) {
      // before the match the room's maker runs the lobby: settings, names and colours
      if (t === 'lobby') {
        const now = Date.now(); if (now - conn.lobbyT < 100) return; conn.lobbyT = now; // ten lobby updates a second is plenty
        const out = this.cleanLobby(msg, room);
        for (const p of out.P) room.names.set(p.id, p.name); // chat shows these names, not what a sender claims
        const raw = JSON.stringify(out);
        for (const g of this.everyone(room)) if (g !== conn) this.sendRaw(g, raw);
      } else if (t === 'start') {
        this.startMatch(room, msg);
      } // (the host can no longer send anything it likes to one player: the server sends every private message itself)
    }
    if (room && (t === 'chat' || t === 'cmd') && this.member(room, conn.id) !== conn) return; // a connection that was replaced by a rejoin speaks for nobody
    if (room && t === 'chat') { // chat and pings go to everyone else in the room
      const now = Date.now();
      if (now - conn.chatT < 400) return; // no chat floods
      conn.chatT = now;
      const col = String(msg.col == null ? '' : msg.col);
      const out = { t: 'chat', name: conn.watch ? 'Spectator' : room.names.get(conn.id) || 'Player', col: COLOR_RE.test(col) ? col : '#ccc' }; // the name is the one the server knows: nobody can chat as someone else
      if (Array.isArray(msg.ping) && msg.ping.length === 2) out.ping = msg.ping.filter(v => typeof v === 'number' && isFinite(v)).map(v => Math.trunc(v)).slice(0, 2);
      else out.s = String(msg.s == null ? '' : msg.s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, 80); // no hidden or right-to-left tricks
      const raw = JSON.stringify(out);
      for (const c of this.everyone(room)) if (c !== conn) this.sendRaw(c, raw);
    } else if (room && t === 'cmd' && !conn.watch) {
      if (room.game) { try { room.game.command(conn.id, msg); } catch (_) {} } // every player, the room's maker too, is checked by the server's match
      else if (!room.started && conn !== room.host) { // lobby choices: the name a player picks for themself is the one the match uses
        if (msg.lobbyMe && typeof msg.lobbyMe === 'object') { // what a guest picks for themself: the room's maker cannot change it
          const L = msg.lobbyMe, own = room.own.get(conn.id) || {}, nm = this.cleanName(L.name);
          if (nm) { own.name = nm; room.names.set(conn.id, nm); }
          if (typeof L.faction === 'string') own.faction = L.faction.slice(0, 10);
          if (Number.isInteger(L.emblem)) own.emblem = Math.abs(L.emblem) % 8;
          room.own.set(conn.id, own);
        }
        this.send(room.host, { t: 'from', id: conn.id, m: msg });
      }
    }
    // 'hb' (a player's "still here" during a match) needs nothing: every message keeps the server's match running
  }

  // ---- the match: it runs here, on the server, so no player's browser can change it ----
  member(room, id) { return id === 0 ? room.host : room.guests.get(id) || room.specs.get(id) || null; }
  gameEvent(room, m) { if (room.game) { try { room.game.event(m); } catch (_) {} } }
  startMatch(room, msg) {
    const ids = [0, ...room.guests.keys()];
    const order = Array.isArray(msg.P) ? msg.P.map(p => p && p.id).filter((id, k, a) => ids.includes(id) && a.indexOf(id) === k) : [];
    for (const id of ids) if (!order.includes(id)) order.push(id);
    order.splice(order.indexOf(0), 1); order.unshift(0); // the room's maker is always the first side
    if (Array.isArray(msg.P)) msg.P = msg.P.slice(0, MAX_PLAYERS).map(p => p && typeof p === 'object' && room.own.has(p.id) ? { ...p, ...room.own.get(p.id) } : p); // the room's maker cannot rename anyone else or change their people (colours it may move, so no two sides match)
    if (msg.L && typeof msg.L === 'object') msg.L = { ...msg.L, matchSeed: undefined }; // the server picks the map, so nobody can scout one beforehand
    let start;
    try {
      room.game = makeGame(m => this.fromGame(room, m));
      start = room.game.start(msg, order);
    } catch (_) {
      room.game = null; this.send(room.host, { t: 'msg', s: 'The game server could not start the match' }); return;
    }
    room.started = true; room.humans = order.length; // people in the match (bots not counted)
    if (Array.isArray(start.P)) for (const p of start.P) if (p && Number.isInteger(p.id)) room.names.set(p.id, String(p.name || '').slice(0, 16)); // the names the match really uses
    const raw = JSON.stringify(start);
    for (const c of this.everyone(room)) this.sendRaw(c, raw);
    room.last = Date.now(); room.acc = 0; room.errors = 0; room.startedAt = room.last;
    room.timer = setInterval(() => this.tick(room), TICK_MS);
  }
  tick(room) {
    if (!room.game) return;
    const now = Date.now();
    if (!room.saving && now - (room.savedAt || 0) > SAVE_EVERY_MS) this.saveRoom(room); // kept for a restart
    room.acc += Math.min(now - room.last, 250) / 1000; room.last = now;
    const n = Math.min(15, Math.floor(room.acc / STEP)); room.acc -= n * STEP;
    try { if (n) room.game.step(n); room.errors = 0; }
    catch (_) { if (++room.errors > 20) this.endMatch(room, 'The match stopped because of an error'); return; }
    if (room.game.done || now - room.startedAt > MAX_MATCH_MS) this.endMatch(room, null);
  }
  endMatch(room, why) {
    if (room.timer) clearInterval(room.timer);
    room.timer = null; room.game = null;
    this.ctx.storage.delete('room:' + room.code).catch(() => {}); // over: nothing to bring back
    if (why) for (const c of this.everyone(room)) this.send(c, { t: 'msg', s: why });
  }
  // ---- saved matches: a restart of the server (an update, or Cloudflare's own maintenance) does not end them ----
  async saveRoom(room) {
    if (!room.game || room.saving) return;
    room.saving = true; room.savedAt = Date.now();
    try {
      const data = await gzip(room.game.save());
      if (!room.game || this.rooms.get(room.code) !== room) return; // ended while it was being written
      const meta = { code: room.code, addr: room.addr, nextId: room.nextId, humans: room.humans, reported: room.reported, startedAt: room.startedAt,
        tokens: [...room.tokens], names: [...room.names], own: [...room.own], seat: [...room.seat], keys: [...room.keys] };
      await this.ctx.storage.put('room:' + room.code, { meta, data });
    } catch (_) {} finally { room.saving = false; }
  }
  async loadRooms() {
    const saved = await this.ctx.storage.list({ prefix: 'room:' });
    for (const [key, v] of saved) {
      try {
        const m = v.meta;
        if (this.rooms.has(m.code) || Date.now() - m.startedAt > MAX_MATCH_MS) { await this.ctx.storage.delete(key); continue; }
        const room = { code: m.code, host: null, guests: new Map(), specs: new Map(), tokens: new Map(m.tokens), names: new Map(m.names), own: new Map(m.own), seat: new Map(m.seat), keys: new Map(m.keys),
          addr: m.addr, nextId: m.nextId, humans: m.humans, started: true, reported: m.reported, game: null, timer: null, startedAt: m.startedAt, savedAt: Date.now() };
        room.game = makeGame(msg => this.fromGame(room, msg));
        room.game.restore(await gunzip(v.data));
        this.rooms.set(room.code, room);
        for (const id of new Set(room.tokens.values())) this.gameEvent(room, { t: 'guest_left', id }); // everyone is away until their game reconnects: castles wait for them, then bots play
        room.last = Date.now(); room.acc = 0; room.errors = 0;
        room.timer = setInterval(() => this.tick(room), TICK_MS);
        room.emptySince = Date.now();
        room.emptyTimer = setTimeout(() => { room.emptyTimer = null; if (!room.host && room.guests.size === 0) this.closeRoom(room); }, EMPTY_ROOM_MS);
      } catch (_) { await this.ctx.storage.delete(key).catch(() => {}); }
    }
  }
  fromGame(room, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'snapto' && Array.isArray(m.ids) && m.m) { // each side's own view of the match
      const raw = JSON.stringify(m.m);
      for (const id of m.ids) { const c = id === 0 ? room.host : room.guests.get(id); if (c) this.sendRaw(c, raw); }
    } else if (m.t === 'spec' && m.m) { const raw = JSON.stringify(m.m); for (const c of room.specs.values()) this.sendRaw(c, raw); }
    else if (m.t === 'to') { const c = this.member(room, m.id); if (c && m.m && typeof m.m === 'object') this.send(c, m.m); }
    else if (m.t === 'result' && !room.reported && Array.isArray(m.players)) {
      room.reported = true;
      if (!(m.T >= MIN_RANKED_T)) return; // too short to be a real match
      const won = m.players.filter(p => p && p.won).map(p => room.seat.get(p.id)), lost = m.players.filter(p => p && !p.won).map(p => room.seat.get(p.id));
      if (won.some(a => a && lost.includes(a))) return; // a winner and a loser on the same machine: someone playing against themself
      const keys = m.players.map(p => p && room.keys.get(p.id));
      const wk = m.players.filter(p => p && p.won).map(p => room.keys.get(p.id)), lk = m.players.filter(p => p && !p.won).map(p => room.keys.get(p.id));
      if (wk.some(k => k && lk.includes(k))) return; // the same browser on both sides
      this.recordResult(m.players.map((p, i) => p && { id: p.id, name: p.name, won: !!p.won, key: keys[i] }), room).catch(() => {});
    }
  }
  closeRoom(room) {
    if (room.emptyTimer) { clearTimeout(room.emptyTimer); room.emptyTimer = null; }
    if (this.rooms.get(room.code) !== room) return;
    this.endMatch(room, null);
    this.rooms.delete(room.code);
    for (const g of this.everyone(room)) { this.send(g, { t: 'host_left' }); try { g.ws.close(1000, 'room closed'); } catch (_) {} }
  }

  onLeave(conn) {
    const room = conn.room ? this.rooms.get(conn.room) : null;
    if (!room) return;
    if (conn.watch) {
      if (room.specs.get(conn.id) !== conn) return;
      room.specs.delete(conn.id);
      if (room.game) this.gameEvent(room, { t: 'spec_left', id: conn.id });
      else if (room.host && !room.started) this.send(room.host, { t: 'spec_left', id: conn.id });
    } else if (!room.started) { // the lobby: without its maker it closes
      if (conn === room.host) { room.host = null; this.closeRoom(room); }
      else if (room.guests.get(conn.id) === conn) { room.guests.delete(conn.id); this.send(room.host, { t: 'guest_left', id: conn.id }); }
    } else { // the match goes on without them (a bot holds their castle) until the last player leaves
      if (conn === room.host) room.host = null;
      else if (room.guests.get(conn.id) === conn) room.guests.delete(conn.id);
      else return;
      this.gameEvent(room, { t: 'guest_left', id: conn.id });
      // nobody left: the match keeps running a little while, so a player whose connection dropped can come back
      if (!room.host && room.guests.size === 0 && !room.game) { this.closeRoom(room); return; } // the match is over and everyone has gone
      if (!room.host && room.guests.size === 0 && !room.emptySince) room.emptySince = Date.now();
      if (!room.host && room.guests.size === 0 && !room.emptyTimer) room.emptyTimer = setTimeout(() => { room.emptyTimer = null; if (!room.host && room.guests.size === 0) this.closeRoom(room); }, EMPTY_ROOM_MS);
    }
  }
}
