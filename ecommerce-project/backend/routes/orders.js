/**
 * orders.js
 * Order API routes
 */

const express = require('express');
const router = express.Router();
const OrderModel = require('../models/order');
const { protect, admin } = require('./auth');

/**
 * POST /api/orders
 * Create and place a new order (Protected: Logged-in Users)
 */
router.post('/', protect, async (req, res) => {
  try {
    const { items, shippingAddress, paymentMethod, totalAmount } = req.body;

    // Validate request inputs
    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'No items in the checkout cart.' });
    }

    if (!shippingAddress || !shippingAddress.address || !shippingAddress.city || !shippingAddress.postalCode || !shippingAddress.country) {
      return res.status(400).json({ message: 'Please provide complete shipping address details.' });
    }

    if (!paymentMethod || (paymentMethod !== 'COD' && paymentMethod !== 'Card')) {
      return res.status(400).json({ message: 'Please specify a valid payment method ("COD" or "Card").' });
    }

    if (totalAmount === undefined || isNaN(totalAmount) || totalAmount <= 0) {
      return res.status(400).json({ message: 'Invalid total amount for the order.' });
    }

    // Try creating the order (updates stock and fails if stock is insufficient)
    try {
      const order = await OrderModel.createOrder({
        userId: req.user.id || req.user._id,
        userName: req.user.name,
        items,
        shippingAddress,
        paymentMethod,
        totalAmount
      });
      res.status(201).json(order);
    } catch (stockError) {
      // Returns 400 with the inventory validation message
      return res.status(400).json({ message: stockError.message });
    }
  } catch (error) {
    console.error('Create Order Error:', error);
    res.status(500).json({ message: 'Server error occurred while processing the order checkout.' });
  }
});

/**
 * GET /api/orders/myorders
 * Retrieve order history for the logged-in customer (Protected: Logged-in Users)
 */
router.get('/myorders', protect, async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const orders = await OrderModel.findOrdersByUserId(userId);
    res.json(orders);
  } catch (error) {
    console.error('Fetch My Orders Error:', error);
    res.status(500).json({ message: 'Server error while fetching your order history.' });
  }
});

/**
 * GET /api/orders
 * Fetch all customer orders (Protected: Admin-only)
 */
router.get('/', protect, admin, async (req, res) => {
  try {
    const orders = await OrderModel.findAllOrders();
    res.json(orders);
  } catch (error) {
    console.error('Fetch All Orders Error:', error);
    res.status(500).json({ message: 'Server error while fetching order listings.' });
  }
});

/**
 * PUT /api/orders/:id/status
 * Update the delivery or payment status of an order (Protected: Admin-only)
 */
router.put('/:id/status', protect, admin, async (req, res) => {
  try {
    const { orderStatus } = req.body;
    
    const validStatuses = ['Processing', 'Shipped', 'Delivered', 'Cancelled'];
    if (!orderStatus || !validStatuses.includes(orderStatus)) {
      return res.status(400).json({ message: 'Please provide a valid status (' + validStatuses.join(', ') + ').' });
    }

    const updatedOrder = await OrderModel.updateOrderStatus(req.params.id, orderStatus);
    if (!updatedOrder) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    res.json(updatedOrder);
  } catch (error) {
    console.error('Update Order Status Error:', error);
    res.status(500).json({ message: 'Server error while updating order delivery state.' });
  }
});

module.exports = router;
