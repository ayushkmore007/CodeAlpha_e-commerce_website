/**
 * product.js
 * Product Database Model
 * Supports MongoDB (via Mongoose) and transparently falls back to JSON file database.
 */

const mongoose = require('mongoose');
const { dbState, readJSONFile, writeJSONFile } = require('./db');

// --- MongoDB Schemas ---
const ReviewSchema = new mongoose.Schema({
  name: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true },
  date: { type: Date, default: Date.now }
});

const ProductSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  category: { type: String, required: true },
  image: { type: String, required: true },
  stock: { type: Number, required: true, default: 0 },
  rating: { type: Number, default: 0 },
  reviews: [ReviewSchema],
  createdAt: { type: Date, default: Date.now }
});

const MongoProduct = mongoose.models.Product || mongoose.model('Product', ProductSchema);

// --- Unified Data Access Object (DAO) Interface ---
const ProductModel = {
  /**
   * Find products with optional filters (category, search query)
   */
  async findAllProducts(filters = {}) {
    if (dbState.usingMongo) {
      let query = {};
      if (filters.category && filters.category !== 'All') {
        query.category = filters.category;
      }
      if (filters.search) {
        query.name = { $regex: filters.search, $options: 'i' };
      }
      return await MongoProduct.find(query);
    } else {
      let products = readJSONFile('products');
      if (filters.category && filters.category !== 'All') {
        products = products.filter(p => p.category.toLowerCase() === filters.category.toLowerCase());
      }
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        products = products.filter(p => 
          p.name.toLowerCase().includes(searchLower) || 
          p.description.toLowerCase().includes(searchLower)
        );
      }
      return products;
    }
  },

  /**
   * Find a single product by its unique ID
   */
  async findProductById(id) {
    if (dbState.usingMongo) {
      try {
        return await MongoProduct.findById(id);
      } catch (err) {
        return null;
      }
    } else {
      const products = readJSONFile('products');
      return products.find(p => p.id === id) || null;
    }
  },

  /**
   * Create a new product (Admin feature)
   */
  async createProduct(productData) {
    if (dbState.usingMongo) {
      const newProduct = new MongoProduct({
        name: productData.name,
        description: productData.description,
        price: parseFloat(productData.price),
        category: productData.category,
        image: productData.image || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format&fit=crop&q=60",
        stock: parseInt(productData.stock || 0),
        rating: 0,
        reviews: []
      });
      return await newProduct.save();
    } else {
      const products = readJSONFile('products');
      const newProduct = {
        id: "prod_" + Math.random().toString(36).substr(2, 9),
        name: productData.name,
        description: productData.description,
        price: parseFloat(productData.price),
        category: productData.category,
        image: productData.image || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format&fit=crop&q=60",
        stock: parseInt(productData.stock || 0),
        rating: 0,
        reviews: [],
        createdAt: new Date().toISOString()
      };
      products.push(newProduct);
      writeJSONFile('products', products);
      return newProduct;
    }
  },

  /**
   * Update an existing product (Admin feature)
   */
  async updateProduct(id, updateData) {
    if (dbState.usingMongo) {
      return await MongoProduct.findByIdAndUpdate(
        id, 
        { 
          name: updateData.name,
          description: updateData.description,
          price: parseFloat(updateData.price),
          category: updateData.category,
          image: updateData.image,
          stock: parseInt(updateData.stock)
        }, 
        { new: true }
      );
    } else {
      const products = readJSONFile('products');
      const idx = products.findIndex(p => p.id === id);
      if (idx === -1) return null;
      
      products[idx] = {
        ...products[idx],
        name: updateData.name,
        description: updateData.description,
        price: parseFloat(updateData.price),
        category: updateData.category,
        image: updateData.image,
        stock: parseInt(updateData.stock)
      };
      
      writeJSONFile('products', products);
      return products[idx];
    }
  },

  /**
   * Delete a product by its ID (Admin feature)
   */
  async deleteProduct(id) {
    if (dbState.usingMongo) {
      return await MongoProduct.findByIdAndDelete(id);
    } else {
      const products = readJSONFile('products');
      const filtered = products.filter(p => p.id !== id);
      if (products.length === filtered.length) return null;
      writeJSONFile('products', filtered);
      return { id };
    }
  },

  /**
   * Add a customer review and recalculate average rating
   */
  async addReview(productId, reviewData) {
    const newReview = {
      name: reviewData.name,
      rating: parseFloat(reviewData.rating),
      comment: reviewData.comment,
      date: new Date().toISOString()
    };

    if (dbState.usingMongo) {
      const product = await MongoProduct.findById(productId);
      if (!product) return null;
      
      product.reviews.push(newReview);
      
      // Calculate average rating
      const sum = product.reviews.reduce((acc, r) => acc + r.rating, 0);
      product.rating = parseFloat((sum / product.reviews.length).toFixed(1));
      
      return await product.save();
    } else {
      const products = readJSONFile('products');
      const idx = products.findIndex(p => p.id === productId);
      if (idx === -1) return null;
      
      if (!products[idx].reviews) {
        products[idx].reviews = [];
      }
      
      products[idx].reviews.push(newReview);
      
      const sum = products[idx].reviews.reduce((acc, r) => acc + r.rating, 0);
      products[idx].rating = parseFloat((sum / products[idx].reviews.length).toFixed(1));
      
      writeJSONFile('products', products);
      return products[idx];
    }
  },

  /**
   * Update stock of a product (decrements stock by quantity when order is placed)
   */
  async updateStock(productId, quantity) {
    if (dbState.usingMongo) {
      const product = await MongoProduct.findById(productId);
      if (!product) return false;
      if (product.stock < quantity) return false;
      product.stock -= quantity;
      await product.save();
      return true;
    } else {
      const products = readJSONFile('products');
      const idx = products.findIndex(p => p.id === productId);
      if (idx === -1) return false;
      if (products[idx].stock < quantity) return false;
      
      products[idx].stock -= quantity;
      writeJSONFile('products', products);
      return true;
    }
  }
};

module.exports = ProductModel;
