const { WebSocketServer, WebSocket } = require('ws');
const http = require('http');

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '0.0.0.0';
const MODES = {
  quick: { target: 5000 },
  survival: { target: 26666 },
  last: { target: null },
};
const queues = new Map(Object.keys(MODES).map(mode => [mode, []]));
const rooms = new Map();
// One waiting/match room per mode: a third player waits for the next match.
const activeRooms = new Map();
let nextRoomId = 1;

const server = http.createServer((_req, res) => {
  res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ service: 'tetrio-matchmaking', queues: Object.fromEntries([...queues].map(([k, v]) => [k, v.length])) }));
});
const wss = new WebSocketServer({ server });

function send(ws, message) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message));
}
function cleanState(input) {
  const board = Array.isArray(input?.board) ? input.board.slice(0, 40).map(row =>
    Array.isArray(row) ? row.slice(0, 10).map(cell => cell ? { kind: String(cell.kind || cell).slice(0, 1), pieceId: Number(cell.pieceId || 0) } : null) : Array(10).fill(null)
  ) : [];
  while (board.length < 40) board.push(Array(10).fill(null));
  return { board, score: Math.max(0, Number(input?.score) || 0), lines: Math.max(0, Number(input?.lines) || 0), gameOver: Boolean(input?.gameOver), elapsed: Math.max(0, Number(input?.elapsed) || 0) };
}
function finish(room, winner, reason) {
  if (!room || room.finished) return;
  room.finished = true;
  if (room.startTimer) clearTimeout(room.startTimer);
  for (const player of room.players) send(player.ws, { type: 'match_end', winner, reason });
  rooms.delete(room.id);
  if (activeRooms.get(room.mode) === room) activeRooms.delete(room.mode);
  setTimeout(() => pair(room.mode), 0);
}
function evaluate(room, player, state) {
  player.state = state;
  const opponent = room.players.find(p => p !== player);
  if (opponent) send(opponent.ws, { type: 'opponent_state', state });
  const target = MODES[room.mode].target;
  if (target && state.score >= target) return finish(room, player.index, 'target');
  if (state.gameOver) return finish(room, opponent ? opponent.index : null, 'game_over');
}
function pair(mode) {
  if (activeRooms.has(mode)) return;
  const queue = queues.get(mode);
  while (queue.length && queue[0].readyState !== WebSocket.OPEN) queue.shift();
  if (queue.length < 2) return;
  const a = queue.shift(); const b = queue.shift();
  const startAt = Date.now() + 3000;
  const room = { id: String(nextRoomId++), mode, startAt, started: false, finished: false, startTimer: null, players: [{ ws: a, index: 0, state: null }, { ws: b, index: 1, state: null }] };
  rooms.set(room.id, room); activeRooms.set(mode, room);
  a.room = room; b.room = room;
  const payload = { type: 'matched', roomId: room.id, mode, target: MODES[mode].target, startAt };
  send(a, { ...payload, playerIndex: 0 }); send(b, { ...payload, playerIndex: 1 });
  room.startTimer = setTimeout(() => {
    if (room.finished) return;
    room.started = true;
    for (const player of room.players) send(player.ws, { type: 'match_start', roomId: room.id, startAt });
  }, Math.max(0, startAt - Date.now()));
}
function leave(ws) {
  for (const queue of queues.values()) { const i = queue.indexOf(ws); if (i >= 0) queue.splice(i, 1); }
  const room = ws.room;
  if (!room || room.finished) return;
  const player = room.players.find(p => p.ws === ws);
  const opponent = room.players.find(p => p !== player);
  if (opponent) { send(opponent.ws, { type: 'match_end', winner: opponent.index, reason: 'disconnect' }); opponent.ws.room = null; }
  rooms.delete(room.id); if (activeRooms.get(room.mode) === room) activeRooms.delete(room.mode); room.finished = true; setTimeout(() => pair(room.mode), 0);
}
wss.on('connection', ws => {
  ws.on('message', raw => {
    let message; try { message = JSON.parse(raw.toString()); } catch { return send(ws, { type: 'error', message: 'Invalid JSON' }); }
    if (message.type === 'join') {
      const mode = String(message.mode);
      if (!MODES[mode]) return send(ws, { type: 'error', message: 'Unknown mode' });
      leave(ws); queues.get(mode).push(ws); send(ws, { type: 'queued', mode, position: queues.get(mode).length }); pair(mode); return;
    }
    if (message.type === 'state' && ws.room) {
      if (!ws.room.started) return;
      const player = ws.room.players.find(p => p.ws === ws); if (player) evaluate(ws.room, player, cleanState(message.state)); return;
    }
    if (message.type === 'leave') leave(ws);
  });
  ws.on('close', () => leave(ws));
});
setInterval(() => { for (const mode of queues.keys()) pair(mode); }, 250);
// Local-only binding avoids exposing the embedded lobby to the network and prevents firewall prompts.
server.listen(PORT, HOST, () => console.log(`[matchmaking] WebSocket server listening on ws://${HOST}:${PORT}`));
