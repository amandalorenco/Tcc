const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const dbFile = './data/db.sqlite';
if (fs.existsSync(dbFile)) {
  console.log('Database already exists at', dbFile);
  process.exit(0);
}
const db = new sqlite3.Database(dbFile);
db.serialize(() => {
  db.run(`CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT UNIQUE, password TEXT, size TEXT, weight TEXT, styles TEXT, avatar TEXT)`);
  db.run(`CREATE TABLE items (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, description TEXT, price REAL, sizes TEXT, styles TEXT, image TEXT)`);
  db.run(`CREATE TABLE brands (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, description TEXT, website TEXT)`);
  db.run(`CREATE TABLE messages (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT, message TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`);
  db.run(`CREATE TABLE help_resources (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, description TEXT, link TEXT)`);
  db.run(`CREATE TABLE chat (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, text TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`);
  // Seed items (example)
  db.run(`INSERT INTO items (title, description, price, sizes, styles, image) VALUES (?, ?, ?, ?, ?, ?)`, 
         ['Camiseta Flow', 'Camiseta unissex com modelagem relax', 49.9, JSON('["S","M","L","XL"]'), JSON('["casual","street","minimal"]'), '/uploads/sample1.jpg']);
  db.run(`INSERT INTO items (title, description, price, sizes, styles, image) VALUES (?, ?, ?, ?, ?, ?)`, 
         ['Calça Confort', 'Calça de tecido maleável para diferentes corpos', 99.9, JSON('["M","L","XL","2XL"]'), JSON('["casual","comfort","inclusive"]'), '/uploads/sample2.jpg']);
  // Seed brands
  db.run(`INSERT INTO brands (name, description, website) VALUES (?, ?, ?)`, ['Marca Inclusiva', 'Marca focada em diversidade de corpos', 'https://example.com']);
  // Seed help resources
  db.run(`INSERT INTO help_resources (title, description, link) VALUES (?, ?, ?)`, ['Atendimento Psicológico Gratuito', 'Linhas de apoio e recursos', 'https://example.com/ajuda']);
  console.log('Database created and seeded.');
});
db.close();
