const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middlewares/auth.middleware');
const {
  addToWatchlist,
  getWatchlist,
  removeFromWatchlist,
  checkWatchlist,
  clearWatchlist,
} = require('../controllers/watchlist.controller');

// All routes require authentication
router.use(authMiddleware);

router.post('/', addToWatchlist);
router.get('/', getWatchlist);
router.get('/check/:propertyId', checkWatchlist);
router.delete('/:propertyId', removeFromWatchlist);
router.delete('/', clearWatchlist);

module.exports = router;