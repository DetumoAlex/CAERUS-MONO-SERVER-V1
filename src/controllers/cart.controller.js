const Cart = require('../models/cart.model');
const Property = require('../models/property.model');

/**
 * @desc Get user's cart
 * @route GET /api/cart
 * @access Private
 */
exports.getCart = async (req, res) => {
  try {
    const userId = req.user.id;

    let cart = await Cart.findOne({ userId }).populate('items.propertyId');

    if (!cart) {
      cart = await Cart.create({ userId, items: [] });
    }

    res.json({
      success: true,
      data: cart,
    });
  } catch (error) {
    console.error('Error fetching cart:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

/**
 * @desc Add item to cart
 * @route POST /api/cart
 * @access Private
 */
exports.addToCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const { propertyId, category, units } = req.body;

    // Validate inputs
    if (!propertyId || !category || !units) {
      return res.status(400).json({
        success: false,
        message: 'Property ID, category, and units are required',
      });
    }

    if (!['gold', 'platinum', 'diamond'].includes(category)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category. Must be gold, platinum, or diamond',
      });
    }

    if (units < 1) {
      return res.status(400).json({
        success: false,
        message: 'Units must be at least 1',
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

    // Get price per unit for the category
    const pricePerUnit = property.categoryDetails?.[category]?.pricePerUnit;
    if (!pricePerUnit) {
      return res.status(400).json({
        success: false,
        message: `Price per unit not available for ${category} category`,
      });
    }

    // Calculate total amount
    const totalAmount = pricePerUnit * units;

    // Get or create cart
    let cart = await Cart.findOne({ userId });
    if (!cart) {
      cart = new Cart({ userId, items: [] });
    }

    // Check if property with same category already in cart
    const existingItemIndex = cart.items.findIndex(
      (item) =>
        item.propertyId.toString() === propertyId &&
        item.category === category
    );

    if (existingItemIndex > -1) {
      // Update existing item
      cart.items[existingItemIndex].units += units;
      cart.items[existingItemIndex].totalAmount =
        cart.items[existingItemIndex].units * pricePerUnit;
    } else {
      // Add new item
      cart.items.push({
        propertyId,
        category,
        units,
        pricePerUnit,
        totalAmount,
      });
    }

    await cart.save();
    await cart.populate('items.propertyId');

    res.status(201).json({
      success: true,
      message: 'Item added to cart',
      data: cart,
    });
  } catch (error) {
    console.error('Error adding to cart:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

/**
 * @desc Update cart item quantity
 * @route PUT /api/cart/:itemId
 * @access Private
 */
exports.updateCartItem = async (req, res) => {
  try {
    const userId = req.user.id;
    const { itemId } = req.params;
    const { units } = req.body;

    if (!units || units < 1) {
      return res.status(400).json({
        success: false,
        message: 'Units must be at least 1',
      });
    }

    const cart = await Cart.findOne({ userId });
    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Cart not found',
      });
    }

    const item = cart.items.id(itemId);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found in cart',
      });
    }

    // Update quantity and total
    item.units = units;
    item.totalAmount = item.pricePerUnit * units;

    await cart.save();
    await cart.populate('items.propertyId');

    res.json({
      success: true,
      message: 'Cart updated',
      data: cart,
    });
  } catch (error) {
    console.error('Error updating cart:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

/**
 * @desc Remove item from cart
 * @route DELETE /api/cart/:itemId
 * @access Private
 */
exports.removeFromCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const { itemId } = req.params;

    const cart = await Cart.findOne({ userId });
    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Cart not found',
      });
    }

    // Remove item using Mongoose subdocument method
    const item = cart.items.id(itemId);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found in cart',
      });
    }

    item.deleteOne();
    await cart.save();
    await cart.populate('items.propertyId');

    res.json({
      success: true,
      message: 'Item removed from cart',
      data: cart,
    });
  } catch (error) {
    console.error('Error removing from cart:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

/**
 * @desc Clear entire cart
 * @route DELETE /api/cart
 * @access Private
 */
exports.clearCart = async (req, res) => {
  try {
    const userId = req.user.id;

    const cart = await Cart.findOne({ userId });
    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Cart not found',
      });
    }

    cart.items = [];
    await cart.save();

    res.json({
      success: true,
      message: 'Cart cleared',
      data: cart,
    });
  } catch (error) {
    console.error('Error clearing cart:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};