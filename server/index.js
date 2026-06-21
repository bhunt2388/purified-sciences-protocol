require('dotenv').config();
const express = require('express');
const cors = require('cors');

const aiRoutes = require('./routes/ai');
const compoundsRoutes = require('./routes/compounds');
const doseLogsRoutes = require('./routes/doseLogs');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/ai', aiRoutes);
app.use('/api/compounds', compoundsRoutes);
app.use('/api/dose-logs', doseLogsRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, () => {
  console.log(`Purified Sciences Protocol server running on port ${PORT}`);
});

module.exports = app;
