/**
 * auth.js
 * Authentication Routes & Protection Middlewares
 */

const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const UserModel = require('../models/user');

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtkey_for_internship_project';

// --- JWT Middleware Functions ---

/**
 * Protect Router Middleware: Decodes JWT from Authorization header and verifies user existence.
 */
async function protect(req, res, next) {
  let token;
  
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);
      
      // Load user from database (omit password)
      const user = await UserModel.findUserById(decoded.id);
      if (!user) {
        return res.status(401).json({ message: 'Authorization failed. User no longer exists.' });
      }
      
      // Attach user object to request
      req.user = user;
      next();
    } catch (error) {
      return res.status(401).json({ message: 'Authorization failed. Token is invalid or expired.' });
    }
  } else {
    return res.status(401).json({ message: 'Access denied. Authorization token is missing.' });
  }
}

/**
 * Admin Access Middleware: Rejects request if the authenticated user is not an administrator.
 */
function admin(req, res, next) {
  if (req.user && req.user.isAdmin) {
    next();
  } else {
    return res.status(403).json({ message: 'Access denied. Administrative privileges required.' });
  }
}

// --- Auth Endpoints ---

/**
 * POST /api/auth/register
 * Registers a new user
 */
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // 1. Basic Input validation
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please provide all required fields: name, email, password.' });
    }

    // Email format check
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    // 2. Password Strength Validation Rules
    // - At least 8 characters
    // - At least 1 uppercase letter
    // - At least 1 number
    // - At least 1 special character
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({ 
        message: 'Password does not meet security requirements: Must be at least 8 characters, and contain at least one uppercase letter, one number, and one special character (@$!%*?&).' 
      });
    }

    // 3. Check duplicate user
    const userExists = await UserModel.findUserByEmail(email);
    if (userExists) {
      return res.status(400).json({ message: 'A user with this email address is already registered.' });
    }

    // 4. Secure password hashing
    const hashedPassword = await bcrypt.hash(password, 10);

    // 5. Create user
    const user = await UserModel.createUser({
      name,
      email,
      password: hashedPassword,
      isAdmin: false // Users registered through web UI are default customers
    });

    // 6. Generate JWT
    const token = jwt.sign({ id: user.id || user._id }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      token,
      user: {
        id: user.id || user._id,
        name: user.name,
        email: user.email,
        isAdmin: user.isAdmin
      }
    });
  } catch (error) {
    console.error('Registration API Error:', error);
    res.status(500).json({ message: 'Server error encountered during user registration.' });
  }
});

/**
 * POST /api/auth/login
 * User login
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate request inputs
    if (!email || !password) {
      return res.status(400).json({ message: 'Please enter both email and password.' });
    }

    // Find user
    const user = await UserModel.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials. Please check your email and password.' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials. Please check your email and password.' });
    }

    // Generate JWT
    const token = jwt.sign({ id: user.id || user._id }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        id: user.id || user._id,
        name: user.name,
        email: user.email,
        isAdmin: user.isAdmin
      }
    });
  } catch (error) {
    console.error('Login API Error:', error);
    res.status(500).json({ message: 'Server error encountered during user login.' });
  }
});

/**
 * GET /api/auth/me
 * Returns currently authenticated user context
 */
router.get('/me', protect, (req, res) => {
  res.json({
    id: req.user.id || req.user._id,
    name: req.user.name,
    email: req.user.email,
    isAdmin: req.user.isAdmin
  });
});

/**
 * GET /api/auth/users
 * Returns list of all registered users (Admin-only access)
 */
router.get('/users', protect, admin, async (req, res) => {
  try {
    const users = await UserModel.findAllUsers();
    res.json(users);
  } catch (error) {
    console.error('Fetch Users API Error:', error);
    res.status(500).json({ message: 'Server error encountered while retrieving user list.' });
  }
});

/**
 * DELETE /api/auth/users/:id
 * Deletes a user (Admin-only access)
 */
router.delete('/users/:id', protect, admin, async (req, res) => {
  try {
    const userToDelete = await UserModel.findUserById(req.params.id);
    if (!userToDelete) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // Prevent admin from deleting themselves
    const activeUserId = req.user.id || req.user._id.toString();
    const targetUserId = req.params.id;
    if (activeUserId === targetUserId) {
      return res.status(400).json({ message: 'You cannot delete your own administrative account.' });
    }

    await UserModel.deleteUser(req.params.id);
    res.json({ message: 'User account has been successfully deleted.' });
  } catch (error) {
    console.error('Delete User API Error:', error);
    res.status(500).json({ message: 'Server error encountered while deleting user.' });
  }
});

module.exports = {
  router,
  protect,
  admin
};
