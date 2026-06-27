/**
 * server.js
 * Main entry point for the e-commerce Node.js Express server.
 */

// Load environment variables
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const { connectDB } = require('./models/db');

// Import routes
const { router: authRouter } = require('./routes/auth');
const productsRouter = require('./routes/products');
const ordersRouter = require('./routes/orders');

// Initialize express app
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors()); // Allow cross-origin requests
app.use(express.json()); // Parse JSON payloads

// Log incoming API requests for debug and inspection
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Serve frontend static assets
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// API Routes mounting
app.use('/api/auth', authRouter);
app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);

// Fallback HTML page handler (redirects unknown web pages to home page index.html)
app.get('*', (req, res) => {
  // If request is looking for API endpoints, send a 404 JSON instead of HTML
  if (req.originalUrl.startsWith('/api')) {
    return res.status(404).json({ message: 'API Endpoint not found.' });
  }
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// Connect to Database and start listening
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`=========================================`);
    console.log(`  E-Commerce App Server running locally!`);
    console.log(`  Port: http://localhost:${PORT}`);
    console.log(`  Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`=========================================`);
  });
}).catch(err => {
  console.error('Fatal: Database connection/seeding failed.', err);
  process.exit(1);
});
