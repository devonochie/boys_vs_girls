require('dotenv').config();
const express = require('express');
const path = require('path');
const { connect } = require('./src/tiktok');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
let pages = [];

app.use(express.static(path.join(__dirname, 'public')));
app.get('/', (req, res) => res.redirect('/game.html'));
app.get('/events', (req, res) => {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
  res.flushHeaders();
  pages.push(res);
  req.on('close', () => { pages = pages.filter(p => p !== res); });
});
const send = event => pages.forEach(p => p.write(`data: ${JSON.stringify(event)}\n\n`));

let stop = null;
let status = 'Not connected';
const disconnect = () => { if (stop) stop(); stop = null; status = 'Not connected'; };

// the custom header stops other websites from pressing your buttons
const guard = (req, res, next) => req.get('x-game') === '1' ? next() : res.sendStatus(403);
app.get('/status', (req, res) => res.json({ status, user: process.env.TIKTOK_USERNAME || '' }));
app.post('/connect', guard, (req, res) => {
  const user = String(req.query.user || '').replace('@', '').trim();
  if (!user) return res.sendStatus(400);
  disconnect();
  stop = connect(user, (process.env.TIKTOK_SIGN_API_KEY || '').trim(), send, s => { status = s; });
  res.json({ status });
});
app.post('/disconnect', guard, (req, res) => { disconnect(); res.json({ status }); });

app.listen(PORT, '127.0.0.1', () => {
  console.log(`Control page: http://localhost:${PORT}/control.html`);
  console.log(`Game page:    http://localhost:${PORT}/game.html`);
});
