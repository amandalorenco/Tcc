const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const SECRET = process.env.JWT_SECRET || 'change_this_secret';
const PORT = process.env.PORT || 4000;
const DB_FILE = process.env.DB_FILE || './data/db.sqlite';

if (!fs.existsSync('./data')) fs.mkdirSync('./data');
if (!fs.existsSync('./uploads')) fs.mkdirSync('./uploads');

const db = new sqlite3.Database(DB_FILE);

const upload = multer({ dest: 'uploads/' });

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Helper: run SQL with Promise
function run(sql, params=[]) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}
function all(sql, params=[]) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}
function get(sql, params=[]) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

// Auth middleware
function authenticate(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ error: 'Missing auth token' });
  const token = auth.split(' ')[1];
  try {
    const payload = jwt.verify(token, SECRET);
    req.user = payload;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

// Register
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password, size, weight, styles } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    const existing = await get('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) return res.status(400).json({ error: 'Email already exists' });
    const hash = await bcrypt.hash(password, 10);
    const stylesJSON = JSON.stringify(styles || []);
    const result = await run('INSERT INTO users (name, email, password, size, weight, styles) VALUES (?, ?, ?, ?, ?, ?)', [name||'', email, hash, size||'', weight||'', stylesJSON]);
    const id = result.lastID;
    const token = jwt.sign({ id, email }, SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id, name, email, size, weight, styles } });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

// Login
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await get('SELECT * FROM users WHERE email = ?', [email]);
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: user.id, email: user.email }, SECRET, { expiresIn: '7d' });
    user.password = undefined;
    user.styles = JSON.parse(user.styles || '[]');
    res.json({ token, user });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get profile
app.get('/api/profile', authenticate, async (req, res) => {
  const user = await get('SELECT id, name, email, size, weight, styles, avatar FROM users WHERE id = ?', [req.user.id]);
  if (!user) return res.status(404).json({ error: 'User not found' });
  user.styles = JSON.parse(user.styles || '[]');
  res.json({ user });
});

// Update profile (including avatar)
app.put('/api/profile', authenticate, upload.single('avatar'), async (req, res) => {
  try {
    const { name, size, weight, styles } = req.body;
    let stylesJSON = styles;
    if (typeof styles !== 'string') stylesJSON = JSON.stringify(styles || []);
    const avatarPath = req.file ? '/' + req.file.path.replace(/\\/g, '/') : null;
    const user = await get('SELECT * FROM users WHERE id = ?', [req.user.id]);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const updates = [];
    const params = [];
    if (name !== undefined) { updates.push('name = ?'); params.push(name); }
    if (size !== undefined) { updates.push('size = ?'); params.push(size); }
    if (weight !== undefined) { updates.push('weight = ?'); params.push(weight); }
    if (stylesJSON !== undefined) { updates.push('styles = ?'); params.push(stylesJSON); }
    if (avatarPath) { updates.push('avatar = ?'); params.push(avatarPath); }
    params.push(req.user.id);
    await run(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

// Catalog: get items filtered by styles and size from user's profile or query
app.get('/api/catalog', async (req, res) => {
  try {
    // Query params: styles (comma), size
    const stylesQ = req.query.styles ? req.query.styles.split(',') : null;
    const sizeQ = req.query.size || null;
    const rows = await all('SELECT * FROM items');
    // simple filter: match any style and size
    const filtered = rows.filter(it => {
      let okStyle = true;
      if (stylesQ) {
        const itStyles = JSON.parse(it.styles || '[]');
        okStyle = stylesQ.some(s => itStyles.includes(s));
      }
      let okSize = true;
      if (sizeQ) {
        const sizes = JSON.parse(it.sizes || '[]');
        okSize = sizes.includes(sizeQ);
      }
      return okStyle && okSize;
    });
    res.json({ items: filtered });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

// Brands (inclusive)
app.get('/api/brands', async (req, res) => {
  const rows = await all('SELECT * FROM brands');
  res.json({ brands: rows });
});

// Therapists / help resources
app.get('/api/help', async (req, res) => {
  const rows = await all('SELECT * FROM help_resources');
  res.json({ resources: rows });
});

// Messages / contact
app.post('/api/messages', async (req, res) => {
  const { name, email, message } = req.body;
  if (!message) return res.status(400).json({ error: 'Message required' });
  await run('INSERT INTO messages (name, email, message) VALUES (?, ?, ?)', [name||'', email||'', message]);
  res.json({ ok: true });
});

// Chat messages (simple)
app.post('/api/chat', authenticate, async (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: 'Text required' });
  await run('INSERT INTO chat (user_id, text) VALUES (?, ?)', [req.user.id, text]);
  res.json({ ok: true });
});
app.get('/api/chat', authenticate, async (req, res) => {
  const rows = await all('SELECT c.id, c.text, c.created_at, u.name FROM chat c LEFT JOIN users u ON u.id = c.user_id ORDER BY c.created_at DESC LIMIT 200');
  res.json({ chat: rows });
});

// Simple health
app.get('/api/ping', (req,res)=>res.json({ok:true}));

// Start
app.listen(PORT, () => {
  console.log('Server started on', PORT);
});
