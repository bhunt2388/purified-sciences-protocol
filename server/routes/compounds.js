const express = require('express');
const { searchCompounds, getCompound } = require('../lib/compoundDB');

const router = express.Router();

/**
 * GET /search?q=query
 *
 * Case-insensitive search by compound name or alias.
 * Returns an array of matching compound objects.
 */
router.get('/search', (req, res) => {
  const query = req.query.q;

  if (!query || typeof query !== 'string' || query.trim().length === 0) {
    return res.status(400).json({ error: 'Query parameter "q" is required.' });
  }

  const results = searchCompounds(query);
  return res.json({ results, count: results.length });
});

/**
 * GET /:name
 *
 * Retrieve a single compound by name (exact or alias match).
 * Returns the compound object or 404.
 */
router.get('/:name', (req, res) => {
  const compound = getCompound(req.params.name);

  if (!compound) {
    return res.status(404).json({ error: `Compound "${req.params.name}" not found.` });
  }

  return res.json({ compound });
});

module.exports = router;
