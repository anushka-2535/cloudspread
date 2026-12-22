require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { rateLimit } = require('express-rate-limit');
const multer = require('multer');
const connectDB = require('./config/db');
const routes = require('./routes');

const app = express();
app.use(helmet());
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map(origin => origin.trim())
  .concat(['http://localhost:5173', 'http://127.0.0.1:5173']);
app.use(cors({
  origin: (origin, callback) => !origin || allowedOrigins.includes(origin)
    ? callback(null, true)
    : callback(new Error('Origin not allowed by CORS'))
}));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));
app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 }));
app.use('/api', routes);

app.use((req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` }));

app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ message: 'CSV file exceeds the 2 MB limit' });
  }
  if (error.message) return res.status(error.status || 400).json({ message: error.message });
  res.status(500).json({ message: 'Internal server error' });
});

connectDB().then(() => {
  app.listen(process.env.PORT || 5000, () => console.log(`CloudSpend API listening on port ${process.env.PORT || 5000}`));
}).catch(error => {
  console.error('Failed to start server:', error.message);
  process.exit(1);
});
