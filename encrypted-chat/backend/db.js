const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const db = new Database(path.join(__dirname, 'chat.db'));

// Initialize DB
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    is_admin INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    is_banned INTEGER DEFAULT 0
  );
`);

const SALT_ROUNDS = 10;

module.exports = {
  createUser: (username, password, isAdmin = false) => {
    try {
      const hash = bcrypt.hashSync(password, SALT_ROUNDS);
      const stmt = db.prepare('INSERT INTO users (username, password_hash, is_admin) VALUES (?, ?, ?)');
      const info = stmt.run(username, hash, isAdmin ? 1 : 0);
      return { id: info.lastInsertRowid, username, is_admin: isAdmin };
    } catch (err) {
      if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new Error('Username already exists');
      }
      throw err;
    }
  },

  getUser: (username) => {
    const stmt = db.prepare('SELECT * FROM users WHERE username = ?');
    return stmt.get(username);
  },

  verifyUser: (username, password) => {
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (!user) return null;
    if (user.is_banned) throw new Error('User is banned');
    
    const valid = bcrypt.compareSync(password, user.password_hash);
    return valid ? { id: user.id, username: user.username, is_admin: user.is_admin } : null;
  },

  getAllUsers: () => {
    return db.prepare('SELECT id, username, is_admin, is_banned, created_at FROM users').all();
  },

  banUser: (id) => {
    db.prepare('UPDATE users SET is_banned = 1 WHERE id = ?').run(id);
  },
  
  unbanUser: (id) => {
    db.prepare('UPDATE users SET is_banned = 0 WHERE id = ?').run(id);
  },

  updatePassword: (username, newPassword) => {
    const hash = bcrypt.hashSync(newPassword, SALT_ROUNDS);
    db.prepare('UPDATE users SET password_hash = ? WHERE username = ?').run(hash, username);
  },

  deleteUser: (id) => {
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
  }
};
