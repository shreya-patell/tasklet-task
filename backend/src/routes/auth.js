const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createUser, getUserByUsername } = require('../db/users');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();
const SALT_ROUNDS = 10;
const TOKEN_TTL = '7d';

function issueToken(user) {
  return jwt.sign({ sub: user.id, username: user.username }, JWT_SECRET, {
    expiresIn: TOKEN_TTL,
  });
}

function validateCredentials(username, password) {
  if (typeof username !== 'string' || username.trim().length < 3) {
    return 'Username must be at least 3 characters long';
  }
  if (typeof password !== 'string' || password.length < 6) {
    return 'Password must be at least 6 characters long';
  }
  return null;
}

router.post('/register', (req, res) => {
  const { username, password } = req.body || {};
  const validationError = validateCredentials(username, password);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const normalizedUsername = username.trim();
  if (getUserByUsername(normalizedUsername)) {
    return res.status(400).json({ error: 'Username is already taken' });
  }

  const passwordHash = bcrypt.hashSync(password, SALT_ROUNDS);
  const user = createUser({ username: normalizedUsername, passwordHash });
  const token = issueToken(user);

  return res.status(201).json({ token, user: { id: user.id, username: user.username } });
});

router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const user = getUserByUsername(username.trim());
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  const token = issueToken(user);
  return res.status(200).json({ token, user: { id: user.id, username: user.username } });
});

module.exports = router;
