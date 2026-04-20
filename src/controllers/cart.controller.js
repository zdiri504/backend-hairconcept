const cartService = require('../services/cart.service');

const getCart = async (req, res, next) => {
  try {
    const data = await cartService.getCart(req.user);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const addItem = async (req, res, next) => {
  try {
    const data = await cartService.addItem(req.user, req.body);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const updateItemQuantity = async (req, res, next) => {
  try {
    const data = await cartService.updateItemQuantity(req.user, req.params.productId, req.body.quantity);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const removeItem = async (req, res, next) => {
  try {
    const data = await cartService.removeItem(req.user, req.params.productId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const clearCart = async (req, res, next) => {
  try {
    const data = await cartService.clearCart(req.user);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getCart,
  addItem,
  updateItemQuantity,
  removeItem,
  clearCart
};
