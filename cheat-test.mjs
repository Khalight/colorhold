// PROTOTYPE - NOT FOR PRODUCTION
// Tries every cheat a changed browser could send and prints BLOCKED or OPEN!!! for each.
// Run: node cheat-test.mjs [wss://play.colorhold.workers.dev/ws]   (default: a local wrangler dev on port 8788)
const url = process.argv.slice(2).find(a => a.startsWith('ws')) || 'ws://127.0.0.1:8788/ws';
// the server sends only what changed: rebuild full rows the way the game does (netApplySnap)
const decode = (ws, S) => { const cu = ws.cu || new Map(), cb = ws.cb || new Map(), nu = new Map(), nb = new Map(); S.u = S.u.map(a => { let f = a; if (a.length === 1) f = cu.get(a[0]); else if (a.length === 8) { const o = cu.get(a[0]); f = o ? [a[0], o[1], o[2], a[1], a[2], a[3], o[6], o[7], a[4], a[5], a[6], a[7]] : null; } if (f) nu.set(f[0], f); return f; }).filter(Boolean); S.b = S.b.map(a => { const f = a.length === 1 ? cb.get(a[0]) : a; if (f) nb.set(f[0], f); return f; }).filter(Boolean); ws.cu = nu; ws.cb = nb; return S; };
const open = () => new Promise(r => { const ws = new WebSocket(url, { headers: { Origin: url.replace('wss://', 'https://').replace('ws://', 'http://').replace('/ws', '') } }); ws.q = []; ws.snap = null; ws.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'snap') ws.snap = decode(ws, m); else ws.q.push(m); }; ws.onclose = () => ws.closed = true; ws.onopen = () => r(ws); });
const wait = ms => new Promise(r => setTimeout(r, ms));
const send = (ws, m) => ws.send(JSON.stringify(m));
const says = ws => ws.q.filter(m => m.t === 'say' || m.t === 'msg' || m.t === 'error').map(m => m.s);
const res = [];
const check = (name, ok, detail) => res.push((ok ? 'BLOCKED  ' : 'OPEN!!!  ') + name + (detail ? '  (' + detail + ')' : ''));
const h = await open(); send(h, { t: 'host' }); await wait(300);
const hosted = h.q.find(m => m.t === 'hosted');
const g = await open(); send(g, { t: 'join', code: hosted.code }); await wait(300);
const gj = g.q.find(m => m.t === 'joined');
send(g, { t: 'cmd', lobbyMe: { name: 'Guest', faction: 'orcs', color: 3, emblem: 2 } }); await wait(200);
// 18 the host sends a broken lobby (made-up fields, a fake player, bad types) to freeze the guests' screens
g.q.length = 0; send(h, { t: 'lobby', evil: 'x'.repeat(5000), L: { size: { a: 1 }, land: 'x'.repeat(50), bots: 99, junk: 1 }, P: [{ id: 0, name: 'Host' }, { id: gj.id, name: 'Guest' }, { id: 77, name: 'Ghost' }, 'bad'] }); await wait(300);
{ const lb = g.q.find(m => m.t === 'lobby'); check('host sends a broken lobby', lb && !lb.evil && !lb.L.junk && lb.L.size === undefined && lb.L.land === undefined && lb.L.bots === 7 && lb.P.length === 2, lb && JSON.stringify(lb).slice(0, 160)); }
send(h, { t: 'start', L: { mode: 'battle', teams: 'ffa', size: 'small', land: 'meadow', bots: 1, botDiff: ['easy'] }, P: [{ id: 0, name: 'Host', faction: 'humans' }, { id: gj.id, name: 'Hacked', faction: 'humans' }] }); await wait(1500);
// 19 the host picks the guest's people (a weaker faction) or renames them at the start
{ const st = g.q.find(m => m.t === 'start'), gp = st && st.P.find(p => p.id === gj.id); check("host changes a guest's people or name", gp && gp.faction === 'orcs' && gp.name === 'Guest', gp && gp.faction + ' / ' + gp.name); }
const S = () => g.snap; const myGold = () => S().tm[1][0];
const hostUnits = S().u.filter(u => u[2] === 0).map(u => u[0]), hostHall = S().b.find(b => b[2] === 0 && b[1] === 0)[0], myUnits = S().u.filter(u => u[2] === 1).map(u => u[0]), myHall = S().b.find(b => b[2] === 1 && b[1] === 0)[0];
const cmd = c => send(g, { t: 'cmd', cmd: c });
let g0 = myGold(); g.q.length = 0;
// 4 attack my own town hall with my unit (friendly fire / grief)
g.q.length = 0; cmd({ c: 'order', ids: myUnits, o: 'attack', tid: myHall }); await wait(500);
check('attack your own side', says(g).some(s => /only attack enemies/.test(s)), says(g).join(' | '));
check('my units exist for the test', myUnits.length > 0, myUnits.length + ' units');
// 1 sell the host's units and hall for gold
cmd({ c: 'sell', ids: hostUnits, bid: hostHall }); await wait(600);
check('sell an enemy unit / town hall', myGold() <= g0 && S().u.some(u => hostUnits.includes(u[0])), 'gold ' + g0 + ' -> ' + myGold());
// 2 sell my own unit 50 times in one list
g0 = myGold(); cmd({ c: 'sell', ids: Array(50).fill(myUnits[0]) }); await wait(600);
check('sell one unit many times', myGold() - g0 <= 25, 'gold +' + (myGold() - g0));
// 3 order the host's units
cmd({ c: 'order', ids: hostUnits, o: 'move', x: 10, y: 10 }); await wait(800);
const hu = S().u.find(u => u[0] === hostUnits[0]); check("move the host's units", !hu || hu[3] > 60 || hu[4] > 60);
// 5 train another people's unit, a second hero, impossible kinds
g.q.length = 0; for (const k of ['paladin', 'necro', 'boss', 'goblin', '__proto__', 'constructor']) cmd({ c: 'train', k }); await wait(600);
check('train other peoples / fake units', says(g).filter(s => /cannot train|not enough|no town/.test(s)).length >= 6, says(g).slice(0, 6).join(' | '));
// 6 build far away in the enemy base / off the map / fake building
g.q.length = 0; const hb = S().b.find(b => b[0] === hostHall);
cmd({ c: 'place', k: 'atower', x: hb[3], y: hb[4] - 200 }); cmd({ c: 'place', k: 'atower', x: -500, y: 99999 }); cmd({ c: 'place', k: 'castle', x: 500, y: 500 }); cmd({ c: 'place', k: 'farm', x: NaN, y: 'x' }); await wait(600);
check('build in the enemy base / off map / a second hall', !S().b.some(b => b[2] === 1 && b[1] !== 0), says(g).join(' | '));
// 7 gift gold to an enemy (FFA) and negative / huge gifts
g0 = myGold(); g.q.length = 0; cmd({ c: 'gift', to: 0, amt: 100 }); cmd({ c: 'gift', to: 0, amt: -1000 }); cmd({ c: 'gift', to: 1, amt: 1e9 }); await wait(600);
check('gift gold to an enemy / negative / to yourself', myGold() >= g0 - 0 && S().tm[0][0] === 0, 'my gold ' + g0 + ' -> ' + myGold());
// 8 upgrade the enemy town hall, and my units with fake ids
g.q.length = 0; cmd({ c: 'upB', id: hostHall }); cmd({ c: 'upU', ids: hostUnits }); cmd({ c: 'ability', ids: hostUnits }); await wait(600);
check('upgrade / use abilities of enemy things', says(g).length >= 3, says(g).join(' | '));
// 9 send a command as the host by naming id 0, and lobby/start messages after the start
send(g, { t: 'cmd', id: 0, from: 0, cmd: { c: 'sell', ids: hostUnits } }); send(g, { t: 'start', L: {}, P: [] }); send(g, { t: 'lobby', L: { bots: 7 } }); await wait(600);
check('pose as the host / restart / change the lobby', S().u.some(u => hostUnits.includes(u[0])));
// 10 host sends a fake private message to the guest
g.q.length = 0; send(h, { t: 'to', id: gj.id, m: { t: 'msg', s: 'FAKE: you lost' } }); await wait(400);
check('host sends a fake private message', !g.q.some(m => m.s === 'FAKE: you lost'));
// 11 chat as someone else
h.q.length = 0; send(g, { t: 'chat', name: 'Host', s: 'hi' }); await wait(400);
const ch = h.q.find(m => m.t === 'chat'); check('chat under another name', ch && ch.name === 'Guest', 'shown as ' + (ch && ch.name));
// 12 a spectator sends commands
const sp = await open(); send(sp, { t: 'join', code: hosted.code, watch: true }); await wait(800);
send(sp, { t: 'cmd', cmd: { c: 'sell', ids: hostUnits } }); send(sp, { t: 'cmd', cmd: { c: 'order', ids: hostUnits, o: 'move', x: 5, y: 5 } }); await wait(800);
check('spectator gives commands', S().u.filter(u => hostUnits.includes(u[0])).length === hostUnits.length && S().u.filter(u => hostUnits.includes(u[0])).every(u => u[3] > 60 || u[4] > 60));
check('spectator sees rivals gold', sp.snap && sp.snap.tm.every(a => a[0] === 0), sp.snap && JSON.stringify(sp.snap.tm.map(a => a[0])));
check('player sees rivals gold', g.snap.tm.every((a, i) => i === 1 || a[0] === 0), JSON.stringify(g.snap.tm.map(a => a[0])));
// 13 take a seat with a made-up or someone else's-looking token, or join the started match
const x = await open(); send(x, { t: 'join', code: hosted.code, token: '0000000000000000' }); await wait(400);
check('join the started match with a fake token', x.q.some(m => m.t === 'error'), x.q.map(m => m.s || m.t).join(' | '));
// 14 a huge message
const big = await open(); send(big, { t: 'join', code: hosted.code, watch: true }); await wait(300); big.send(JSON.stringify({ t: 'chat', s: 'x'.repeat(40000) })); await wait(400);
check('oversized message', big.closed === true);
// 16 skip the town hall unlocks: a level 3 unit, a level 2 tower, with plenty of time
g.q.length = 0; cmd({ c: 'train', k: 'golem' }); cmd({ c: 'train', k: 'giant' }); cmd({ c: 'place', k: 'mtower', x: S().b.find(b => b[0] === myHall)[3], y: S().b.find(b => b[0] === myHall)[4] - 200 }); await wait(600);
check('skip town hall unlocks (units and towers)', says(g).filter(s => /needs Town Hall/.test(s)).length === 3, says(g).join(' | '));
// 17 upgrade the enemy's or my own town hall for free / past level 3
g.q.length = 0; const before = S().tm[1][0]; cmd({ c: 'upB', id: myHall }); await wait(500);
check('upgrade the town hall without the gold', S().b.find(b => b[0] === myHall)[7] === 1 && S().tm[1][0] === before, says(g).join(' | '));
// 20 hidden characters in chat (right-to-left tricks, invisible text)
h.q.length = 0; send(g, { t: 'chat', s: 'hi‮gnp.exe​\u0007' }); await wait(500);
{ const c2 = h.q.find(m => m.t === 'chat'); check('hidden characters in chat', c2 && c2.s === 'hignp.exe', c2 && JSON.stringify(c2.s)); }
// 15 flood
let n = 0; for (let i = 0; i < 400; i++) { cmd({ c: 'rally', x: i, y: i }); n++; } await wait(800);
check('command flood is limited (server still running)', !!g.snap && !g.closed);
// 21 an old connection keeps giving orders after its seat was taken back (a rejoin from another tab)
{ const g2 = await open(); send(g2, { t: 'join', code: hosted.code, token: gj.token }); await wait(800);
  const gold0 = g2.snap ? g2.snap.tm[1][0] : null; try { send(g, { t: 'cmd', cmd: { c: 'train', k: 'miner' } }); } catch (_) {} await wait(800);
  check('replaced connection still commands', g.closed === true && g2.snap && g2.snap.tm[1][0] >= gold0, 'old socket closed: ' + !!g.closed + ', gold ' + gold0 + ' -> ' + (g2.snap && g2.snap.tm[1][0])); }
// 22 a connection that never joins anything holds a slot for ever
if (!process.argv.includes('--quick')) { const idle = await open(); await wait(63000); check('idle connection is closed', idle.closed === true); }
console.log(res.join('\n'));
process.exit(0);
