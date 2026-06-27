/**
 * user.js
 * User Database Model
 * Supports MongoDB (via Mongoose) and transparently falls back to JSON file database.
 */

const mongoose = require('mongoose');
const { dbState, readJSONFile, writeJSONFile } = require('./db');

// --- MongoDB Schema Definition ---
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  isAdmin: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

// We register or reuse the Mongoose model
const MongoUser = mongoose.models.User || mongoose.model('User', UserSchema);

// --- Unified Data Access Object (DAO) Interface ---
const UserModel = {
  /**
   * Find a user by their email address
   */
  async findUserByEmail(email) {
    if (dbState.usingMongo) {
      return await MongoUser.findOne({ email: email.toLowerCase() });
    } else {
      const users = readJSONFile('users');
      return users.find(u => u.email.toLowerCase() === email.toLowerCase()) || null;
    }
  },

  /**
   * Find a user by their unique ID
   */
  async findUserById(id) {
    if (dbState.usingMongo) {
      return await MongoUser.findById(id);
    } else {
      const users = readJSONFile('users');
      return users.find(u => u.id === id) || null;
    }
  },

  /**
   * Create and register a new user in the database
   */
  async createUser(userData) {
    if (dbState.usingMongo) {
      const newUser = new MongoUser({
        name: userData.name,
        email: userData.email.toLowerCase(),
        password: userData.password,
        isAdmin: userData.isAdmin || false
      });
      return await newUser.save();
    } else {
      const users = readJSONFile('users');
      const newUser = {
        id: "usr_" + Math.random().toString(36).substr(2, 9),
        name: userData.name,
        email: userData.email.toLowerCase(),
        password: userData.password,
        isAdmin: userData.isAdmin || false,
        createdAt: new Date().toISOString()
      };
      users.push(newUser);
      writeJSONFile('users', users);
      return newUser;
    }
  },

  /**
   * Get all registered users in the database
   */
  async findAllUsers() {
    if (dbState.usingMongo) {
      return await MongoUser.find({}, '-password'); // Exclude password hash from lists
    } else {
      const users = readJSONFile('users');
      // Return users without passwords for security
      return users.map(({ password, ...userWithoutPassword }) => userWithoutPassword);
    }
  },

  /**
   * Delete a user by their ID
   */
  async deleteUser(id) {
    if (dbState.usingMongo) {
      return await MongoUser.findByIdAndDelete(id);
    } else {
      const users = readJSONFile('users');
      const filtered = users.filter(u => u.id !== id);
      if (users.length === filtered.length) return null;
      writeJSONFile('users', filtered);
      return { id };
    }
  }
};

module.exports = UserModel;
