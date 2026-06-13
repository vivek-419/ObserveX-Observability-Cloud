// Load environment variables before importing modules that depend on them.
require('dotenv').config();

const path = require('path');
const express = require('express');
const session = require('express-session');
const db = require('./config/db');
const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const serverRoutes = require('./routes/servers');
const alertRoutes = require('./routes/alerts');
const incidentRoutes = require('./routes/incidents');
const reportRoutes = require('./routes/reports');
const teamRoutes = require('./routes/team');
const settingsRoutes = require('./routes/settings');
const { exposeCurrentUser } = require('./middleware/authMiddleware');

const app = express();
const port = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

if (isProduction) {
  // Required for secure cookies when Express runs behind an AWS load balancer.
  app.set('trust proxy', 1);
}

// EJS template configuration.
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Request parsers and public assets.
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Session-based authentication configuration.
app.use(
  session({
    name: 'observex.sid',
    secret: process.env.SESSION_SECRET || 'development-only-session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 8 * 60 * 60 * 1000,
    },
  })
);

app.use(exposeCurrentUser);

// Modular routes. Mounting auth at / provides the canonical /login URL.
// The /auth mount remains available for existing form actions and bookmarks.
app.use('/', authRoutes);
app.use('/auth', authRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/servers', serverRoutes);
app.use('/alerts', alertRoutes);
app.use('/incidents', incidentRoutes);
app.use('/reports', reportRoutes);
app.use('/team', teamRoutes);
app.use('/settings', settingsRoutes);

app.get('/', (req, res) => {
  return res.redirect(req.session.user ? '/dashboard' : '/login');
});

// Handle requests that did not match an application route.
app.use((req, res) => {
  return res.status(404).render('errors/404', {
    title: 'Page not found',
  });
});

// Central Express error handler. Keep internal details out of the response.
app.use((error, req, res, next) => {
  console.error('Unhandled application error:', error);

  if (res.headersSent) {
    return next(error);
  }

  return res.status(500).render('errors/500', {
    title: 'Server error',
  });
});

const startMetricSimulator = () => {
  console.log('Background metrics simulator started (10s interval).');
  setInterval(async () => {
    try {
      const serverIds = [1, 2, 3, 4];
      const now = new Date();
      await Promise.all(
        serverIds.map((serverId) => {
          let cpu = 15 + Math.random() * 10;
          let mem = 35 + Math.random() * 5;
          let disk = 50 + Math.random() * 2;
          let net = 40 + Math.random() * 20;

          if (serverId === 2) { cpu = 70 + Math.random() * 15; mem = 78 + Math.random() * 5; }
          if (serverId === 3) { cpu = 40 + Math.random() * 10; mem = 55 + Math.random() * 8; }
          if (serverId === 4) { cpu = 4 + Math.random() * 3; mem = 12 + Math.random() * 2; }

          return db.execute(
            `INSERT INTO metrics (server_id, cpu_usage, memory_usage, disk_usage, network_usage, recorded_at)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [serverId, cpu.toFixed(2), mem.toFixed(2), disk.toFixed(2), net.toFixed(2), now]
          );
        })
      );
      // Keep only the last 24 hours of metrics
      await db.execute('DELETE FROM metrics WHERE recorded_at < NOW() - INTERVAL 1 DAY');
    } catch (err) {
      console.error('Failed to log background metrics:', err);
    }
  }, 10000);
};

const startServer = async () => {
  try {
    await db.testConnection();

    startMetricSimulator();

    return app.listen(port, () => {
      console.log(`ObserveX is running at http://localhost:${port}`);
    });
  } catch (error) {
    console.error('ObserveX could not start because MySQL is unavailable.');
    process.exitCode = 1;
    return null;
  }
};

if (require.main === module) {
  startServer();
}

module.exports = {
  app,
  startServer,
};
