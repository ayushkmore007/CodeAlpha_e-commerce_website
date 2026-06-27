/**
 * order.js
 * Order Database Model
 * Supports MongoDB (via Mongoose) and transparently falls back to JSON file database.
 */

const mongoose = require('mongoose');
const { dbState, readJSONFile, writeJSONFile } = require('./db');
const ProductModel = require('./product');

// --- MongoDB Schemas ---
const OrderItemSchema = new mongoose.Schema({
  productId: { type: String, required: true },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true },
  image: { type: String, required: true }
});

const OrderSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  userName: { type: String, required: true },
  items: [OrderItemSchema],
  shippingAddress: {
    address: { type: String, required: true },
    city: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, required: true }
  },
  paymentMethod: { type: String, required: true }, // "COD" or "Card"
  paymentStatus: { type: String, default: "Pending" }, // "Pending", "Completed"
  orderStatus: { type: String, default: "Processing" }, // "Processing", "Shipped", "Delivered"
  totalAmount: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now }
});

const MongoOrder = mongoose.models.Order || mongoose.model('Order', OrderSchema);

// --- Unified Data Access Object (DAO) Interface ---
const OrderModel = {
  /**
   * Create a new order (and decrement stock for items)
   */
  async createOrder(orderData) {
    // 1. Verify stock availability for all items first
    for (const item of orderData.items) {
      const product = await ProductModel.findProductById(item.productId);
      if (!product) {
        throw new Error(`Product not found: ${item.name}`);
      }
      if (product.stock < item.quantity) {
        throw new Error(`Insufficient stock for ${item.name}. Available: ${product.stock}, Requested: ${item.quantity}`);
      }
    }

    // 2. Decrement stock for all items
    for (const item of orderData.items) {
      const success = await ProductModel.updateStock(item.productId, item.quantity);
      if (!success) {
        throw new Error(`Failed to update stock for ${item.name}`);
      }
    }

    // 3. Write order to database
    if (dbState.usingMongo) {
      const newOrder = new MongoOrder({
        userId: orderData.userId,
        userName: orderData.userName,
        items: orderData.items,
        shippingAddress: orderData.shippingAddress,
        paymentMethod: orderData.paymentMethod,
        paymentStatus: orderData.paymentStatus || (orderData.paymentMethod === 'Card' ? 'Completed' : 'Pending'),
        orderStatus: 'Processing',
        totalAmount: orderData.totalAmount
      });
      return await newOrder.save();
    } else {
      const orders = readJSONFile('orders');
      const newOrder = {
        id: "ord_" + Math.random().toString(36).substr(2, 9),
        userId: orderData.userId,
        userName: orderData.userName,
        items: orderData.items,
        shippingAddress: orderData.shippingAddress,
        paymentMethod: orderData.paymentMethod,
        paymentStatus: orderData.paymentStatus || (orderData.paymentMethod === 'Card' ? 'Completed' : 'Pending'),
        orderStatus: 'Processing',
        totalAmount: orderData.totalAmount,
        createdAt: new Date().toISOString()
      };
      orders.push(newOrder);
      writeJSONFile('orders', orders);
      return newOrder;
    }
  },

  /**
   * Find orders placed by a specific user
   */
  async findOrdersByUserId(userId) {
    if (dbState.usingMongo) {
      return await MongoOrder.find({ userId }).sort({ createdAt: -1 });
    } else {
      const orders = readJSONFile('orders');
      return orders
        .filter(o => o.userId === userId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
  },

  /**
   * Find all orders in the system (Admin feature)
   */
  async findAllOrders() {
    if (dbState.usingMongo) {
      return await MongoOrder.find({}).sort({ createdAt: -1 });
    } else {
      const orders = readJSONFile('orders');
      return orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
  },

  /**
   * Update the status of an order (Admin feature)
   */
  async updateOrderStatus(orderId, status) {
    if (dbState.usingMongo) {
      return await MongoOrder.findByIdAndUpdate(
        orderId,
        { orderStatus: status },
        { new: true }
      );
    } else {
      const orders = readJSONFile('orders');
      const idx = orders.findIndex(o => o.id === orderId);
      if (idx === -1) return null;
      orders[idx].orderStatus = status;
      writeJSONFile('orders', orders);
      return orders[idx];
    }
  }
};

module.exports = OrderModel;
