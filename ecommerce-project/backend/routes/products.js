/**
 * products.js
 * Product API routes
 */

const express = require('express');
const router = express.Router();
const ProductModel = require('../models/product');
const { protect, admin } = require('./auth');

/**
 * GET /api/products
 * Fetch all products with search and category filters
 */
router.get('/', async (req, res) => {
  try {
    const { category, search } = req.query;
    const products = await ProductModel.findAllProducts({ category, search });
    res.json(products);
  } catch (error) {
    console.error('Get Products Error:', error);
    res.status(500).json({ message: 'Server error while fetching products.' });
  }
});

/**
 * GET /api/products/:id
 * Retrieve details for a single product by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const product = await ProductModel.findProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    res.json(product);
  } catch (error) {
    console.error('Get Product Details Error:', error);
    res.status(500).json({ message: 'Server error while fetching product details.' });
  }
});

/**
 * POST /api/products
 * Add a new product (Protected: Admin-only)
 */
router.post('/', protect, admin, async (req, res) => {
  try {
    const { name, description, price, category, image, stock } = req.body;

    // Validate input fields
    if (!name || !description || price === undefined || !category || stock === undefined) {
      return res.status(400).json({ message: 'Please provide name, description, price, category, and stock.' });
    }

    if (isNaN(price) || price < 0) {
      return res.status(400).json({ message: 'Price must be a positive number.' });
    }

    if (isNaN(stock) || stock < 0) {
      return res.status(400).json({ message: 'Stock must be a positive integer.' });
    }

    const product = await ProductModel.createProduct({
      name,
      description,
      price,
      category,
      image,
      stock
    });

    res.status(201).json(product);
  } catch (error) {
    console.error('Create Product Error:', error);
    res.status(500).json({ message: 'Server error while adding new product.' });
  }
});

/**
 * PUT /api/products/:id
 * Update product details (Protected: Admin-only)
 */
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const { name, description, price, category, image, stock } = req.body;

    // Validate fields
    if (!name || !description || price === undefined || !category || stock === undefined) {
      return res.status(400).json({ message: 'Please provide all details: name, description, price, category, and stock.' });
    }

    if (isNaN(price) || price < 0) {
      return res.status(400).json({ message: 'Price must be a positive number.' });
    }

    if (isNaN(stock) || stock < 0) {
      return res.status(400).json({ message: 'Stock must be a positive integer.' });
    }

    const product = await ProductModel.findProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const updatedProduct = await ProductModel.updateProduct(req.params.id, {
      name,
      description,
      price,
      category,
      image,
      stock
    });

    res.json(updatedProduct);
  } catch (error) {
    console.error('Update Product Error:', error);
    res.status(500).json({ message: 'Server error while updating product.' });
  }
});

/**
 * DELETE /api/products/:id
 * Delete a product (Protected: Admin-only)
 */
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const product = await ProductModel.findProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    await ProductModel.deleteProduct(req.params.id);
    res.json({ message: 'Product successfully deleted from catalog.' });
  } catch (error) {
    console.error('Delete Product Error:', error);
    res.status(500).json({ message: 'Server error while deleting product.' });
  }
});

/**
 * POST /api/products/:id/reviews
 * Write a review for a product (Protected: Logged-in Users)
 */
router.post('/:id/reviews', protect, async (req, res) => {
  try {
    const { rating, comment } = req.body;

    if (!rating || !comment) {
      return res.status(400).json({ message: 'Please provide rating and comment.' });
    }

    const ratingVal = parseFloat(rating);
    if (isNaN(ratingVal) || ratingVal < 1 || ratingVal > 5) {
      return res.status(400).json({ message: 'Rating must be a number between 1 and 5.' });
    }

    const product = await ProductModel.findProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    // Add review using user context (req.user is set by protect middleware)
    const updatedProduct = await ProductModel.addReview(req.params.id, {
      name: req.user.name,
      rating: ratingVal,
      comment
    });

    res.status(201).json(updatedProduct);
  } catch (error) {
    console.error('Add Review Error:', error);
    res.status(500).json({ message: 'Server error while saving product review.' });
  }
});

module.exports = router;
