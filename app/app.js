const express = require('express');
const os = require('os');
const path = require('path');
const client = require('prom-client');

// Settings come from the environment (ConfigMap and Secret in Kubernetes)
const config = {
  version: process.env.APP_VERSION || 'dev',
  title: process.env.APP_TITLE || 'Cats vs Dogs',
  theme: process.env.APP_THEME || 'light',
  dbUser: process.env.DB_USER,
  dbPassword: process.env.DB_PASSWORD
};

const votes = { cats: 0, dogs: 0 }; // kept in memory, separately in each pod

// Prometheus metrics: CPU and memory of the process + our own counters
client.collectDefaultMetrics();
const requests = new client.Counter({
  name: 'http_requests_total',
  help: 'HTTP requests handled',
  labelNames: ['method', 'route', 'status']
});
const voteCounter = new client.Counter({
  name: 'votes_total',
  help: 'Votes received',
  labelNames: ['animal']
});

const app = express();

app.use((req, res, next) => {
  res.on('finish', () => {
    const route = req.route ? req.route.path : 'other';
    if (route !== '/metrics' && route !== '/health') {
      requests.inc({ method: req.method, route, status: res.statusCode });
    }
  });
  next();
});

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.get('/api/info', (req, res) => {
  res.json({
    version: config.version,
    title: config.title,
    theme: config.theme,
    pod: os.hostname(),
    // never return the credential itself, only whether it was supplied
    dbCredential: config.dbUser && config.dbPassword ? 'loaded' : 'not set',
    votes
  });
});

app.post('/api/vote/:animal', (req, res) => {
  const { animal } = req.params;
  if (!Object.hasOwn(votes, animal)) {
    return res.status(400).json({ error: 'vote for cats or dogs' });
  }
  votes[animal] += 1;
  voteCounter.inc({ animal });
  res.json({ pod: os.hostname(), votes });
});

// Burns CPU for a short time. Used only to demonstrate the high CPU alert.
app.get('/api/stress', (req, res) => {
  const end = Date.now() + 200;
  while (Date.now() < end) Math.sqrt(Math.random());
  res.json({ pod: os.hostname(), done: true });
});

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', client.register.contentType);
  res.end(await client.register.metrics());
});

module.exports = app;
