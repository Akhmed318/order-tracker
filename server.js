const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'change-me-123';
const DATA_FILE = path.join(__dirname, 'data', 'orders.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------- хранение заказов (простой JSON-файл на диске) ----------
function loadOrders() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (e) {
    return {};
  }
}
function saveOrders(orders) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(orders, null, 2));
}
let orders = loadOrders();

function genCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  } while (orders[code]);
  return code;
}

// ---------- авторизация админа ----------
// Токен выдаётся только после верного пароля и живёт в памяти сервера,
// пока процесс не перезапустится. Никакого пароля в самой ссылке нет.
const validTokens = new Set();

function requireAdmin(req, res, next) {
  const token = req.headers['x-admin-token'];
  if (token && validTokens.has(token)) return next();
  return res.status(401).json({ error: 'unauthorized' });
}

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body || {};
  if (password && password === ADMIN_PASSWORD) {
    const token = crypto.randomBytes(24).toString('hex');
    validTokens.add(token);
    return res.json({ ok: true, token });
  }
  res.status(401).json({ ok: false, error: 'Неверный пароль' });
});

app.post('/api/admin/logout', requireAdmin, (req, res) => {
  validTokens.delete(req.headers['x-admin-token']);
  res.json({ ok: true });
});

// ---------- API заказов ----------
app.get('/api/orders/:code', (req, res) => {
  const code = req.params.code.toUpperCase();
  const order = orders[code];
  if (!order) return res.status(404).json({ error: 'not found' });
  res.json(order);
});

app.post('/api/orders', requireAdmin, (req, res) => {
  const code = genCode();
  const order = { code, stage: 0, eta: '', review: null, updatedAt: new Date().toISOString() };
  orders[code] = order;
  saveOrders(orders);
  res.json(order);
});

app.put('/api/orders/:code', requireAdmin, (req, res) => {
  const code = req.params.code.toUpperCase();
  const order = orders[code];
  if (!order) return res.status(404).json({ error: 'not found' });
  const { stage, eta } = req.body || {};
  if (Number.isInteger(stage)) order.stage = stage;
  if (typeof eta === 'string') order.eta = eta;
  order.updatedAt = new Date().toISOString();
  saveOrders(orders);
  io.to(code).emit('order:update', order);
  res.json(order);
});

app.post('/api/orders/:code/review', (req, res) => {
  const code = req.params.code.toUpperCase();
  const order = orders[code];
  if (!order) return res.status(404).json({ error: 'not found' });
  const { stars, comment } = req.body || {};
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return res.status(400).json({ error: 'invalid stars' });
  }
  order.review = { stars, comment: String(comment || '').slice(0, 500), at: new Date().toISOString() };
  order.updatedAt = new Date().toISOString();
  saveOrders(orders);
  io.to(code).emit('order:update', order);
  res.json(order);
});

// ---------- сокеты: клиент подписывается на комнату по коду заказа ----------
io.on('connection', (socket) => {
  socket.on('subscribe', (code) => {
    if (typeof code === 'string') socket.join(code.toUpperCase());
  });
});

server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
