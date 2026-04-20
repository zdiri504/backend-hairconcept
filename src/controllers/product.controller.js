const productService = require('../services/product.service');

const getAllProducts = async (req, res, next) => {
  try {
    const products = await productService.getAllProducts();
    return res.status(200).json({ success: true, data: products });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAllProducts
};
