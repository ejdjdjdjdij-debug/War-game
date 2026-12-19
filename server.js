// server.js: relay server for the game (Node.js + ws).
// It passes each player's position and hit messages to the others.
// Run:  npm install ws   then   node server.js   (port 8787 by default)
const { WebSocketServer } = require('ws');
const PORT = process.env.PORT || 8787;
const wss = new WebSocketServer({ port: PORT });
const clients = new Map();
let nextId = 1;

wss.on('connection', ws => {
  const id = nextId++;
  clients.set(id, ws);
  ws.send(JSON.stringify({ t: 'hello', id }));
  ws.on('message', raw => {
    let d;
    try { d = JSON.parse(raw); } catch (e) { return; }
    if (d.t === 's') {
      // position state: only these fields are relayed
      const out = JSON.stringify({
        t: 's', id, x: +d.x || 0, z: +d.z || 0, yaw: +d.yaw || 0, pitch: +d.pitch || 0,
        mv: +d.mv || 0, hp: +d.hp || 0, alive: !!d.alive, low: +d.low || 0, ch: (+d.ch | 0)
      });
      for (const [oid, o] of clients) if (oid !== id && o.readyState === 1) o.send(out);
    } else if (d.t === 'h') {
      // hit: send only to the player who was hit
      const target = clients.get(Number(d.to));
      if (target && target.readyState === 1) {
        target.send(JSON.stringify({ t: 'h', from: id, dmg: Math.min(100, +d.dmg || 0), head: !!d.head }));
      }
    }
  });
  ws.on('close', () => {
    clients.delete(id);
    const out = JSON.stringify({ t: 'bye', id });
    for (const o of clients.values()) if (o.readyState === 1) o.send(out);
  });
});
console.log('Relay running on port ' + PORT);
