const express = require('express');
const bcrypt = require('bcryptjs');
const { get, run } = require('../models/db');

const router = express.Router();

router.get('/', (req, res) => {
  res.redirect('/posts');
});

router.get('/register', (req, res) => {
  res.render('auth/register', { title: 'Register', errors: [] });
});

router.post('/register', async (req, res) => {
  const { username, email, password, confirmPassword } = req.body;
  const errors = [];

  if (!username || username.trim().length < 3) errors.push('Username must be at least 3 characters.');
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Please enter a valid email.');
  if (!password || password.length < 6) errors.push('Password must be at least 6 characters.');
  if (password !== confirmPassword) errors.push('Passwords do not match.');

  if (errors.length) {
    return res.status(400).render('auth/register', { title: 'Register', errors });
  }

  try {
    const existingUser = await get('SELECT id FROM users WHERE username = ? OR email = ?', [username.trim(), email.trim()]);
    if (existingUser) {
      errors.push('Username or email already exists.');
      return res.status(400).render('auth/register', { title: 'Register', errors });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await run('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)', [username.trim(), email.trim(), passwordHash]);

    req.session.flash = { type: 'success', message: 'Registration complete. Please log in.' };
    return res.redirect('/login');
  } catch (error) {
    console.error(error);
    return res.status(500).render('errors/500', { title: 'Server Error' });
  }
});

router.get('/login', (req, res) => {
  res.render('auth/login', { title: 'Login', errors: [] });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const errors = [];

  if (!email || !password) {
    errors.push('Email and password are required.');
    return res.status(400).render('auth/login', { title: 'Login', errors });
  }

  try {
    const user = await get('SELECT * FROM users WHERE email = ?', [email.trim()]);
    if (!user) {
      errors.push('Invalid credentials.');
      return res.status(400).render('auth/login', { title: 'Login', errors });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      errors.push('Invalid credentials.');
      return res.status(400).render('auth/login', { title: 'Login', errors });
    }

    req.session.user = { id: user.id, username: user.username, email: user.email };
    req.session.flash = { type: 'success', message: 'Welcome back!' };
    return res.redirect('/dashboard');
  } catch (error) {
    console.error(error);
    return res.status(500).render('errors/500', { title: 'Server Error' });
  }
});

router.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
});

module.exports = router;
