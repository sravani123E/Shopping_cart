const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Database = require('better-sqlite3');

const app = express();
app.use(cors({ origin: ['http://localhost:3000', 'http://localhost:5173'] }));
app.use(express.json());

const JWT_SECRET = 'shopping-cart-secret-key';
const db = new Database(':memory:');

// Schema
db.exec(`
  CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    token TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE carts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER UNIQUE NOT NULL REFERENCES users(id),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE cart_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cart_id INTEGER NOT NULL REFERENCES carts(id),
    item_id INTEGER NOT NULL REFERENCES items(id),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    cart_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(id),
    item_id INTEGER NOT NULL REFERENCES items(id),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Seed items
const items = [
  ['Laptop', 'High-performance laptop', 999.99],
  ['Wireless Mouse', 'Ergonomic wireless mouse', 29.99],
  ['Keyboard', 'Mechanical keyboard', 89.99],
  ['Monitor', '27-inch 4K monitor', 399.99],
  ['Headphones', 'Noise-cancelling headphones', 149.99],
];
const insertItem = db.prepare('INSERT INTO items (name, description, price) VALUES (?, ?, ?)');
items.forEach(([name, desc, price]) => insertItem.run(name, desc, price));

// Auth middleware
function authRequired(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authorization header required' });
  }
  try {
    const decoded = jwt.verify(auth.slice(7), JWT_SECRET);
    req.userId = decoded.user_id;
    const row = db.prepare('SELECT token FROM users WHERE id = ?').get(decoded.user_id);
    if (!row || row.token !== auth.slice(7)) {
      return res.status(401).json({ error: 'Session expired or invalid' });
    }
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// POST /users
app.post('/users', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }
  const hash = bcrypt.hashSync(password, 10);
  try {
    const r = db.prepare('INSERT INTO users (username, password) VALUES (?, ?)').run(username, hash);
    res.status(201).json({ id: r.lastInsertRowid, username });
  } catch (e) {
    if (e.message.includes('UNIQUE')) res.status(409).json({ error: 'Username already exists' });
    else res.status(500).json({ error: e.message });
  }
});

// GET /users
app.get('/users', (req, res) => {
  const rows = db.prepare('SELECT id, username FROM users').all();
  res.json(rows);
});

// POST /users/login
app.post('/users/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }
  const user = db.prepare('SELECT id, username, password FROM users WHERE username = ?').get(username);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Invalid username/password' });
  }
  const token = jwt.sign({ user_id: user.id }, JWT_SECRET);
  db.prepare('UPDATE users SET token = ? WHERE id = ?').run(token, user.id);
  res.json({ token, user: { id: user.id, username: user.username } });
});

// POST /items
app.post('/items', (req, res) => {
  const { name, description, price } = req.body;
  if (!name || price == null) return res.status(400).json({ error: 'Name and price required' });
  const r = db.prepare('INSERT INTO items (name, description, price) VALUES (?, ?, ?)')
    .run(name, description || '', price);
  const item = db.prepare('SELECT * FROM items WHERE id = ?').get(r.lastInsertRowid);
  res.status(201).json(item);
});

// GET /items
app.get('/items', (req, res) => {
  const rows = db.prepare('SELECT * FROM items').all();
  res.json(rows);
});

// POST /carts (add to cart)
app.post('/carts', authRequired, (req, res) => {
  const { item_id } = req.body;
  if (!item_id) return res.status(400).json({ error: 'item_id required' });
  const item = db.prepare('SELECT id FROM items WHERE id = ?').get(item_id);
  if (!item) return res.status(404).json({ error: 'Item not found' });

  let cart = db.prepare('SELECT id FROM carts WHERE user_id = ?').get(req.userId);
  if (!cart) {
    db.prepare('INSERT INTO carts (user_id) VALUES (?)').run(req.userId);
    cart = db.prepare('SELECT id FROM carts WHERE user_id = ?').get(req.userId);
  }
  db.prepare('INSERT INTO cart_items (cart_id, item_id) VALUES (?, ?)').run(cart.id, item_id);

  const cartItems = db.prepare(`
    SELECT ci.id, ci.cart_id, ci.item_id, i.name, i.description, i.price
    FROM cart_items ci JOIN items i ON ci.item_id = i.id
    WHERE ci.cart_id = ?
  `).all(cart.id);
  res.status(201).json({
    id: cart.id,
    user_id: req.userId,
    cart_items: cartItems.map(ci => ({ cart_id: ci.cart_id, item_id: ci.item_id, item: { id: ci.item_id, name: ci.name, description: ci.description, price: ci.price } })),
  });
});

// GET /carts
app.get('/carts', authRequired, (req, res) => {
  const cart = db.prepare('SELECT id, user_id FROM carts WHERE user_id = ?').get(req.userId);
  if (!cart) return res.json([]);
  const cartItems = db.prepare(`
    SELECT ci.id, ci.cart_id, ci.item_id, i.name, i.description, i.price
    FROM cart_items ci JOIN items i ON ci.item_id = i.id
    WHERE ci.cart_id = ?
  `).all(cart.id);
  res.json([{
    id: cart.id,
    user_id: cart.user_id,
    cart_items: cartItems.map(ci => ({ cart_id: ci.cart_id, item_id: ci.item_id, item: { id: ci.item_id, name: ci.name, description: ci.description, price: ci.price } })),
  }]);
});

// POST /orders
app.post('/orders', authRequired, (req, res) => {
  const { cart_id } = req.body;
  if (!cart_id) return res.status(400).json({ error: 'cart_id required' });
  const cart = db.prepare('SELECT id FROM carts WHERE id = ? AND user_id = ?').get(cart_id, req.userId);
  if (!cart) return res.status(404).json({ error: 'Cart not found' });
  const items = db.prepare('SELECT item_id FROM cart_items WHERE cart_id = ?').all(cart.id);
  if (items.length === 0) return res.status(400).json({ error: 'Cart is empty' });

  db.prepare('INSERT INTO orders (user_id, cart_id) VALUES (?, ?)').run(req.userId, cart.id);
  const orderId = db.prepare('SELECT last_insert_rowid() as id').get().id;
  const ins = db.prepare('INSERT INTO order_items (order_id, item_id) VALUES (?, ?)');
  items.forEach(({ item_id }) => ins.run(orderId, item_id));
  db.prepare('DELETE FROM cart_items WHERE cart_id = ?').run(cart.id);

  const orderItems = db.prepare(`
    SELECT oi.id, oi.order_id, oi.item_id, i.name, i.description, i.price
    FROM order_items oi JOIN items i ON oi.item_id = i.id WHERE oi.order_id = ?
  `).all(orderId);
  res.status(201).json({
    id: orderId,
    user_id: req.userId,
    cart_id: cart.id,
    order_items: orderItems,
  });
});

// GET /orders
app.get('/orders', authRequired, (req, res) => {
  const rows = db.prepare('SELECT id, user_id, cart_id FROM orders WHERE user_id = ?').all(req.userId);
  res.json(rows);
});

const PORT = 8080;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
