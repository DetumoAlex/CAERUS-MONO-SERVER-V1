const Watchlist = require('../models/watchlist.model');
const Property = require('../models/property.model');

/**
 * @desc Add property to watchlist
 * @route POST /api/watchlist
 * @access Private
 */
exports.addToWatchlist = async (req, res) => {
  try {
    const userId = req.user.id;
    const { propertyId } = req.body;

    if (!propertyId) {
      return res.status(400).json({
        success: false,
        message: 'Property ID is required',
      });
    }

    // Check if property exists
    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }

    // Check if already in watchlist
    const existing = await Watchlist.findOne({ userId, propertyId });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Property already in watchlist',
      });
    }

    // Add to watchlist
    const watchlistItem = await Watchlist.create({
      userId,
      propertyId,
    });

    res.status(201).json({
      success: true,
      message: 'Property added to watchlist',
      data: watchlistItem,
    });
  } catch (error) {
    console.error('Error adding to watchlist:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

/**
 * @desc Get user's watchlist
 * @route GET /api/watchlist
 * @access Private
 */
exports.getWatchlist = async (req, res) => {
  try {
    const userId = req.user.id;

    const watchlist = await Watchlist.find({ userId })
      .populate('propertyId')
      .sort({ addedAt: -1 });

    res.json({
      success: true,
      count: watchlist.length,
      data: watchlist,
    });
  } catch (error) {
    console.error('Error fetching watchlist:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

/**
 * @desc Remove property from watchlist
 * @route DELETE /api/watchlist/:propertyId
 * @access Private
 */
exports.removeFromWatchlist = async (req, res) => {
  try {
    const userId = req.user.id;
    const { propertyId } = req.params;

    const result = await Watchlist.findOneAndDelete({
      userId,
      propertyId,
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Property not found in watchlist',
      });
    }

    res.json({
      success: true,
      message: 'Property removed from watchlist',
    });
  } catch (error) {
    console.error('Error removing from watchlist:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

/**
 * @desc Check if property is in watchlist
 * @route GET /api/watchlist/check/:propertyId
 * @access Private
 */
exports.checkWatchlist = async (req, res) => {
  try {
    const userId = req.user.id;
    const { propertyId } = req.params;

    const exists = await Watchlist.findOne({ userId, propertyId });

    res.json({
      success: true,
      isInWatchlist: !!exists,
    });
  } catch (error) {
    console.error('Error checking watchlist:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

/**
 * @desc Clear entire watchlist
 * @route DELETE /api/watchlist
 * @access Private
 */
exports.clearWatchlist = async (req, res) => {
  try {
    const userId = req.user.id;

    await Watchlist.deleteMany({ userId });

    res.json({
      success: true,
      message: 'Watchlist cleared',
    });
  } catch (error) {
    console.error('Error clearing watchlist:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};