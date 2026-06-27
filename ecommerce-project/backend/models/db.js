/**
 * db.js
 * Database Connection & Seeding Logic
 * Supports MongoDB (via Mongoose) and transparently falls back to local JSON files.
 */

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Environment configurations
const useMongoDB = process.env.USE_MONGODB === 'true';
const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ecommerce_db';
const DATA_DIR = path.join(__dirname, '..', 'data');

// Database state
let dbState = {
  usingMongo: false,
  connected: false
};

// Ensure JSON data directory exists if not using MongoDB
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// JSON file helper paths
const filePaths = {
  users: path.join(DATA_DIR, 'users.json'),
  products: path.join(DATA_DIR, 'products.json'),
  orders: path.join(DATA_DIR, 'orders.json')
};

// Helper to read JSON file database
function readJSONFile(key) {
  const filePath = filePaths[key];
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify([], null, 2), 'utf8');
    return [];
  }
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data || '[]');
  } catch (err) {
    console.error(`Error reading ${key}.json:`, err);
    return [];
  }
}

// Helper to write JSON file database
function writeJSONFile(key, data) {
  const filePath = filePaths[key];
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error(`Error writing ${key}.json:`, err);
    return false;
  }
}

// Default Seed Data
const defaultProducts = [
  {
    name: "Aether Pro Wireless Headphones",
    description: "Experience ultimate sound purity with active noise cancellation, 40-hour battery life, and immersive spatial audio support.",
    price: 199.99,
    category: "Electronics",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&auto=format&fit=crop&q=60",
    stock: 15,
    rating: 4.8,
    reviews: [
      { name: "Alice Smith", rating: 5, comment: "Incredible sound quality and very comfortable for long sessions!", date: "2026-06-15" },
      { name: "Bob Johnson", rating: 4.5, comment: "ANC is great, but the companion mobile app is a bit clunky.", date: "2026-06-18" }
    ]
  },
  {
    name: "Chronos Smartwatch Series 5",
    description: "Stay connected, active, and healthy with advanced heart rate monitoring, sleep analysis, and built-in independent GPS.",
    price: 249.99,
    category: "Electronics",
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format&fit=crop&q=60",
    stock: 25,
    rating: 4.5,
    reviews: [
      { name: "Charlie Brown", rating: 4, comment: "Battery lasts about 2-3 days under heavy use. Fitness features are extremely accurate.", date: "2026-06-10" }
    ]
  },
  {
    name: "Vanguard Canvas Laptop Backpack",
    description: "Water-resistant, ultra-durable canvas backpack featuring a 15.6-inch padded laptop compartment and minimalist sleek design.",
    price: 79.99,
    category: "Fashion",
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&auto=format&fit=crop&q=60",
    stock: 30,
    rating: 4.7,
    reviews: [
      { name: "Diana Prince", rating: 5, comment: "Fits my workstation laptop perfectly. Lots of hidden organizational pockets.", date: "2026-06-20" }
    ]
  },
  {
    name: "Apex Nitro Athletic Running Shoes",
    description: "Lightweight, breathable mesh running shoes engineered with high-rebound nitro cushioning for maximum speed and recovery.",
    price: 129.99,
    category: "Sports",
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&auto=format&fit=crop&q=60",
    stock: 10,
    rating: 4.6,
    reviews: [
      { name: "Ethan Hunt", rating: 4.5, comment: "Extremely comfortable for daily training and running. Fits true to size.", date: "2026-06-21" }
    ]
  },
  {
    name: "Brio Barista Espresso Machine",
    description: "Brew rich, aromatic barista-grade espresso and creamy lattes at home with an integrated milk steaming frother.",
    price: 159.99,
    category: "Home & Living",
    image: "https://images.unsplash.com/photo-1517256064527-09c53b2d0bc6?w=500&auto=format&fit=crop&q=60",
    stock: 8,
    rating: 4.4,
    reviews: [
      { name: "Fiona Gallagher", rating: 4, comment: "Makes excellent micro-foam for lattes. Easy cleanup.", date: "2026-06-12" }
    ]
  },
  {
    name: "Polaris Premium Polarized Sunglasses",
    description: "High-grade polarized lenses with UV400 sun protection and a classic lightweight aviator frame for timeless summer styling.",
    price: 49.99,
    category: "Fashion",
    image: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=500&auto=format&fit=crop&q=60",
    stock: 40,
    rating: 4.3,
    reviews: [
      { name: "George Cooper", rating: 5, comment: "Amazing value for polarized lenses. Frame is very robust.", date: "2026-06-22" }
    ]
  }
];

// Seed function for JSON database
function seedJSONDatabase() {
  // Seed Users
  const users = readJSONFile('users');
  if (users.length === 0) {
    console.log('Seeding default users in JSON database...');
    const hashedAdminPassword = bcrypt.hashSync('Admin@123', 10);
    const hashedUserPassword = bcrypt.hashSync('User@1234', 10);
    
    const seededUsers = [
      {
        id: "usr_" + Math.random().toString(36).substr(2, 9),
        name: "Demo Admin",
        email: "admin@example.com",
        password: hashedAdminPassword,
        isAdmin: true,
        createdAt: new Date().toISOString()
      },
      {
        id: "usr_" + Math.random().toString(36).substr(2, 9),
        name: "Demo User",
        email: "user@example.com",
        password: hashedUserPassword,
        isAdmin: false,
        createdAt: new Date().toISOString()
      }
    ];
    writeJSONFile('users', seededUsers);
  }

  // Seed Products
  const products = readJSONFile('products');
  if (products.length === 0) {
    console.log('Seeding default products in JSON database...');
    const seededProducts = defaultProducts.map((p, idx) => ({
      id: "prod_" + (idx + 1) + "_" + Math.random().toString(36).substr(2, 5),
      ...p,
      createdAt: new Date().toISOString()
    }));
    writeJSONFile('products', seededProducts);
  }
}

// Connect Database wrapper
async function connectDB() {
  if (useMongoDB) {
    try {
      console.log('Attempting to connect to MongoDB at:', mongoURI);
      await mongoose.connect(mongoURI, {
        serverSelectionTimeoutMS: 5000 // 5 seconds timeout
      });
      dbState.usingMongo = true;
      dbState.connected = true;
      console.log('Successfully connected to MongoDB!');
      
      // We will handle MongoDB Seeding in the schema definition or dynamically
      await seedMongoDatabase();
    } catch (err) {
      console.warn('MongoDB connection failed. Transparently falling back to local JSON files.', err.message);
      dbState.usingMongo = false;
      dbState.connected = false;
      seedJSONDatabase();
    }
  } else {
    console.log('USE_MONGODB environment variable is false. Initializing file-based JSON database fallback...');
    dbState.usingMongo = false;
    dbState.connected = false;
    seedJSONDatabase();
  }
}

// Seed function for MongoDB database
async function seedMongoDatabase() {
  try {
    // Dynamic import to avoid mongoose exceptions if not used
    const UserSchema = new mongoose.Schema({
      name: { type: String, required: true },
      email: { type: String, required: true, unique: true },
      password: { type: String, required: true },
      isAdmin: { type: Boolean, default: false },
      createdAt: { type: Date, default: Date.now }
    });
    
    const User = mongoose.models.User || mongoose.model('User', UserSchema);

    const ReviewSchema = new mongoose.Schema({
      name: String,
      rating: Number,
      comment: String,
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

    const Product = mongoose.models.Product || mongoose.model('Product', ProductSchema);

    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('Seeding default users in MongoDB...');
      const hashedAdminPassword = bcrypt.hashSync('Admin@123', 10);
      const hashedUserPassword = bcrypt.hashSync('User@1234', 10);
      
      await User.create([
        { name: "Demo Admin", email: "admin@example.com", password: hashedAdminPassword, isAdmin: true },
        { name: "Demo User", email: "user@example.com", password: hashedUserPassword, isAdmin: false }
      ]);
    }

    const productCount = await Product.countDocuments();
    if (productCount === 0) {
      console.log('Seeding default products in MongoDB...');
      await Product.create(defaultProducts);
    }
  } catch (error) {
    console.error('Failed to seed MongoDB database:', error);
  }
}

module.exports = {
  connectDB,
  dbState,
  readJSONFile,
  writeJSONFile
};
