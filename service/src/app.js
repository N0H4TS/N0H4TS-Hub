const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');
const { initDb } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use('/static', express.static(path.join(__dirname, 'public')));

const authRoutes = require('./routes/auth');
const boardRoutes = require('./routes/board');
const writeupsRoutes = require('./routes/writeups');
const pageRoutes = require('./routes/pages');

app.use('/api/auth', authRoutes);
app.use('/api/board', boardRoutes);
app.use('/api/writeups', writeupsRoutes);
app.use('/', pageRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'n0h4ts Hub' });
});

initDb().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`n0h4ts Hub running on port ${PORT}`);
  });
});
