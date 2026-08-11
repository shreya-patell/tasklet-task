const { v4: uuid } = require('uuid');
const db = require('./index');

const insertUser = db.prepare(
  'INSERT INTO users (id, username, password_hash) VALUES (@id, @username, @passwordHash)'
);
const findByUsername = db.prepare('SELECT * FROM users WHERE username = ?');
const findById = db.prepare('SELECT * FROM users WHERE id = ?');

function createUser({ username, passwordHash }) {
  const id = uuid();
  insertUser.run({ id, username, passwordHash });
  return findById.get(id);
}

function getUserByUsername(username) {
  return findByUsername.get(username);
}

function getUserById(id) {
  return findById.get(id);
}

module.exports = { createUser, getUserByUsername, getUserById };
