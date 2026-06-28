const path = require('path');
const express = require('express');
const session = require('express-session');
const { initDatabase } = require('./models/db');
const authRoutes = require('./routes/auth');
const blogRoutes = require('./routes/blogs');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(
  session({
    secret: 'codtech-blog-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 24,
    },
  })
);

app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;

  const render = res.render.bind(res);
  res.render = function (view, options, callback) {
    if (typeof options === 'function') {
      callback = options;
      options = {};
    }

    const locals = {
      ...(options || {}),
      user: res.locals.user,
      flash: res.locals.flash,
    };

    if (view === 'layout') {
      return render(view, locals, callback);
    }

    return render(view, locals, (err, html) => {
      if (err) {
        if (callback) {
          return callback(err);
        }
        return res.status(500).send(err.message);
      }

      return render('layout', { ...locals, body: html, title: locals.title || 'Codtech Blog' }, callback);
    });
  };

  next();
});

app.use('/', authRoutes);
app.use('/', blogRoutes);

app.use((req, res) => {
  res.status(404).render('errors/404', { title: 'Page Not Found' });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('errors/500', { title: 'Server Error' });
});

async function startServer() {
  try {
    await initDatabase();
    app.listen(PORT, () => {
      console.log(`Blog app running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
