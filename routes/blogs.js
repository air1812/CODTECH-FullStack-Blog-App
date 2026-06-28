const express = require('express');
const { all, get, run } = require('../models/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/dashboard', requireAuth, async (req, res) => {
  try {
    const posts = await all('SELECT p.*, u.username FROM posts p JOIN users u ON p.author_id = u.id WHERE p.author_id = ? ORDER BY p.created_at DESC', [req.session.user.id]);
    res.render('dashboard', { title: 'Dashboard', posts, user: req.session.user });
  } catch (error) {
    console.error(error);
    res.status(500).render('errors/500', { title: 'Server Error' });
  }
});

router.get('/posts', async (req, res) => {
  try {
    const search = req.query.search || '';
    const query = search
      ? `SELECT p.*, u.username FROM posts p JOIN users u ON p.author_id = u.id WHERE p.title LIKE ? OR p.content LIKE ? ORDER BY p.created_at DESC`
      : `SELECT p.*, u.username FROM posts p JOIN users u ON p.author_id = u.id ORDER BY p.created_at DESC`;
    const params = search ? [`%${search}%`, `%${search}%`] : [];
    const posts = await all(query, params);
    res.render('posts/index', { title: 'All Posts', posts, search });
  } catch (error) {
    console.error(error);
    res.status(500).render('errors/500', { title: 'Server Error' });
  }
});

router.get('/posts/new', requireAuth, (req, res) => {
  res.render('posts/new', { title: 'Create Post', post: {}, errors: [] });
});

router.post('/posts/new', requireAuth, async (req, res) => {
  const { title, content } = req.body;
  const errors = [];

  if (!title || title.trim().length < 3) errors.push('Title must be at least 3 characters.');
  if (!content || content.trim().length < 10) errors.push('Content must be at least 10 characters.');

  if (errors.length) {
    return res.status(400).render('posts/new', { title: 'Create Post', post: { title, content }, errors });
  }

  try {
    await run('INSERT INTO posts (title, content, author_id) VALUES (?, ?, ?)', [title.trim(), content.trim(), req.session.user.id]);
    req.session.flash = { type: 'success', message: 'Post created successfully.' };
    return res.redirect('/dashboard');
  } catch (error) {
    console.error(error);
    return res.status(500).render('errors/500', { title: 'Server Error' });
  }
});

router.get('/posts/:id', async (req, res) => {
  try {
    const post = await get('SELECT p.*, u.username FROM posts p JOIN users u ON p.author_id = u.id WHERE p.id = ?', [req.params.id]);
    if (!post) return res.status(404).render('errors/404', { title: 'Post Not Found' });
    res.render('posts/show', { title: post.title, post });
  } catch (error) {
    console.error(error);
    res.status(500).render('errors/500', { title: 'Server Error' });
  }
});

router.get('/posts/:id/edit', requireAuth, async (req, res) => {
  try {
    const post = await get('SELECT * FROM posts WHERE id = ? AND author_id = ?', [req.params.id, req.session.user.id]);
    if (!post) return res.status(404).render('errors/404', { title: 'Post Not Found' });
    res.render('posts/edit', { title: 'Edit Post', post, errors: [] });
  } catch (error) {
    console.error(error);
    res.status(500).render('errors/500', { title: 'Server Error' });
  }
});

router.post('/posts/:id/edit', requireAuth, async (req, res) => {
  const { title, content } = req.body;
  const errors = [];

  if (!title || title.trim().length < 3) errors.push('Title must be at least 3 characters.');
  if (!content || content.trim().length < 10) errors.push('Content must be at least 10 characters.');

  if (errors.length) {
    const post = { id: req.params.id, title, content };
    return res.status(400).render('posts/edit', { title: 'Edit Post', post, errors });
  }

  try {
    await run('UPDATE posts SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND author_id = ?', [title.trim(), content.trim(), req.params.id, req.session.user.id]);
    req.session.flash = { type: 'success', message: 'Post updated successfully.' };
    return res.redirect('/dashboard');
  } catch (error) {
    console.error(error);
    return res.status(500).render('errors/500', { title: 'Server Error' });
  }
});

router.post('/posts/:id/delete', requireAuth, async (req, res) => {
  try {
    await run('DELETE FROM posts WHERE id = ? AND author_id = ?', [req.params.id, req.session.user.id]);
    req.session.flash = { type: 'success', message: 'Post deleted successfully.' };
    res.redirect('/dashboard');
  } catch (error) {
    console.error(error);
    res.status(500).render('errors/500', { title: 'Server Error' });
  }
});

module.exports = router;
