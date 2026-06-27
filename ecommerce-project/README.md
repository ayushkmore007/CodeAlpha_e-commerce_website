# ApexShop - Full-Stack E-Commerce Website Internship Project

ApexShop is a fully-featured, modern, and responsive e-commerce web application designed as an internship project. It is built using Node.js and Express.js on the backend, and pure HTML, CSS, and Vanilla JavaScript on the frontend. 

It is designed to run completely out-of-the-box using a **transparent local JSON file-based database fallback** so that you do not need to install MongoDB locally to review it. You can switch to a production-ready **MongoDB** connection at any time by changing a single variable in the configuration.

---

## 🌟 Key Features

### 1. Catalog Explorer & Products
* **Product Catalog Grid**: A card grid listing products with images, description paragraphs, pricing, average star ratings, review counts, and instant Add-to-Cart options.
* **Categories Tabs & Filtering**: Clickable categories tabs (Electronics, Fashion, Sports, Home & Living) to narrow products down.
* **Live Search**: Instant typing search input to query names or descriptions.
* **Product Details View**: Zoomable product image details page featuring stock numbers, star rating averages, descriptions, and a reviews timeline.
* **Reviews System**: Add and submit custom ratings (1-5 stars) and comments (authenticated customers only) which dynamically update the product rating average.

### 2. Shopping Cart & Checkout
* **Cart Calculations**: Real-time item additions, quantity selectors (+ / - respect active inventory limits), automatic subtotal, 8% tax calculation, and order total sums.
* **Delivery Information**: Address details forms including Street Address, City, Postal Code, and Country.
* **Dual Payment Flow Options**:
  * **Cash on Delivery (COD)**: Checkout instantly.
  * **Simulated Card Payment**: Enter mock credit card details (card, expiry, CVV) to trigger simulated bank payment authorization loading spinners before purchase.
* **Order success invoice**: Generates a success page displaying the order number, address, payment method, and amount.

### 3. Administrator Console Dashboard (`admin.html`)
* **Product Management CRUD**: Full control panel form modal to Add new products, Edit descriptions/prices/stock, and Delete products from catalog.
* **Customer Orders Log**: Shows orders placed, transaction amounts, payment options, dates, and order status pills. Allows updating order status (Processing -> Shipped -> Delivered -> Cancelled).
* **Users List**: Lists all registered accounts and roles (Administrator vs Customer). Allows deleting customer accounts.

### 4. Advanced Security Measures
* **Client & Server Password Validation**: Enforces secure registration rules (minimum 8 characters, at least 1 uppercase letter, 1 number, and 1 special symbol).
* **JWT Protected API Routes**: User profiles, order logs, review posting, and admin dashboard operations require validation using `Authorization: Bearer <JWT_token>` request headers.
* **Password Hashing**: Protects user credentials using cryptographic `bcryptjs` salts.
* **Input Sanitization**: Validates positive numeric bounds for product pricing/stock and structures mail address formats.

---

## 📁 Folder Structure

```
ecommerce-project/
├── frontend/
│   ├── index.html            # Main product listing & home page explorer
│   ├── product.html          # Product details page (reviews, stock details, rating stars)
│   ├── cart.html             # Cart items page & simulated order checkout forms
│   ├── login.html            # User login screen card
│   ├── register.html         # User registration with password checker requirements
│   ├── admin.html            # Admin dashboard console tables & forms
│   ├── order-success.html    # Post-order confirmation invoice page
│   ├── style.css             # HSL theme styling variables, dark mode overrides, shimmer animations
│   └── script.js             # State manager, API fetch wrappers, page routing handlers
├── backend/
│   ├── data/                 # JSON file databases (created automatically on startup fallback)
│   │   ├── products.json
│   │   ├── users.json
│   │   └── orders.json
│   ├── models/               # Unified Data Access Objects (DB interfaces)
│   │   ├── db.js             # Database orchestrator (MongoDB handler & JSON file seeds)
│   │   ├── product.js        # Product catalog operations
│   │   ├── user.js           # User accounts operations
│   │   └── order.js          # Checkout order operations
│   ├── routes/               # Express routing controllers
│   │   ├── auth.js           # Login, registration, token middleware
│   │   ├── products.js       # Product operations & review postings APIs
│   │   └── orders.js         # Order listings & checkout placement APIs
│   └── server.js             # Main server startup script
├── .env                      # Server runtime environment configs (create from template)
├── .env.example              # Environment variables template file
├── package.json              # Dependency versions & run scripts
└── README.md                 # Internship project documentation
```

---

## ⚙️ Requirements & Software Versions

* **Node.js**: v16.0.0 or higher (v18.x / v20.x recommended)
* **npm**: v8.0.0 or higher
* **Database**: MongoDB v5.x / v6.x (Optional - only required if setting `USE_MONGODB=true`)

---

## 🚀 Installation & Local Run Setup

Follow these simple steps to run the application on your computer:

### Step 1: Clone or Copy Project Files
Place all project files in a clean directory on your system.

### Step 2: Install Backend Dependencies
Open your terminal in the `ecommerce-project` folder and execute:
```bash
npm install
```

### Step 3: Configure Environment Variables
Create a file named `.env` in the root directory. You can copy the template:
```bash
cp .env.example .env
```
Inside your `.env` file, check the default settings:
```ini
PORT=5000
JWT_SECRET=supersecretjwtkey_for_internship_project
USE_MONGODB=false
MONGODB_URI=mongodb://localhost:27017/ecommerce_db
```
> **Note**: Setting `USE_MONGODB=false` will make the application run instantly using local JSON files stored under `backend/data/`. Setting it to `true` connects to your local or cloud MongoDB server.

### Step 4: Boot up the Server
Start the development server:
```bash
npm run dev
```

The terminal will log database initialization and print:
```
=========================================
  E-Commerce App Server running locally!
  Port: http://localhost:5000
  Environment: development
=========================================
```

### Step 5: Open in Web Browser
Open your browser and navigate to:
👉 **[http://localhost:5000](http://localhost:5000)**

---

## 🔑 Demo Login Credentials

The server automatically seeds a customer account and an administrator account on first boot. You can log in instantly with these accounts:

### 👤 Demo Customer Account
* **Email**: `user@example.com`
* **Password**: `User@1234`
* **Privileges**: Can view products, add items to cart, checkout orders, write reviews.

### 🛡️ Demo Admin Account
* **Email**: `admin@example.com`
* **Password**: `Admin@123`
* **Privileges**: Full access. Can add/edit/delete products, view/update statuses of all customer orders, delete customer user accounts.

---

## 📡 REST API Catalog Endpoint Documentation

All endpoints are prefixed with `/api`.

| Route | Method | Header Auth | Role | Description |
|---|---|---|---|---|
| **/auth/register** | `POST` | None | Guest | Create a customer account (validates email & password). |
| **/auth/login** | `POST` | None | Guest | Authenticates credentials and issues a JWT token. |
| **/auth/me** | `GET` | `Bearer <Token>` | User | Fetches active session user details. |
| **/auth/users** | `GET` | `Bearer <Token>` | Admin | Returns list of all registered accounts (omits passwords). |
| **/auth/users/:id** | `DELETE` | `Bearer <Token>` | Admin | Deletes user account (blocks self-deletion). |
| **/products** | `GET` | None | Public | Returns catalog list. Supports query parameters `category` and `search`. |
| **/products/:id** | `GET` | None | Public | Retrieves specific product details, stock, and reviews list. |
| **/products** | `POST` | `Bearer <Token>` | Admin | Creates a new product catalog item (validates numbers). |
| **/products/:id** | `PUT` | `Bearer <Token>` | Admin | Updates existing catalog item. |
| **/products/:id** | `DELETE` | `Bearer <Token>` | Admin | Deletes product from database. |
| **/products/:id/reviews** | `POST` | `Bearer <Token>` | User | Submits a star rating and comment review for a product. |
| **/orders** | `POST` | `Bearer <Token>` | User | Place checkout order. Checks stock limits. Decrements inventory. |
| **/orders/myorders** | `GET` | `Bearer <Token>` | User | Returns order purchase history for the logged-in customer. |
| **/orders** | `GET` | `Bearer <Token>` | Admin | Lists all customer orders placed in the system. |
| **/orders/:id/status** | `PUT` | `Bearer <Token>` | Admin | Updates order delivery status (Processing, Shipped, Delivered, Cancelled). |

---

## 💻 Uploading to GitHub

To upload this internship project to your GitHub repository:

1. **Initialize git in the root**:
   ```bash
   git init
   ```
2. **Create a `.gitignore` file** (to avoid uploading node_modules and config keys):
   ```bash
   echo "node_modules/\n.env\nbackend/data/\n.DS_Store" > .gitignore
   ```
3. **Stage and commit your changes**:
   ```bash
   git add .
   git commit -m "feat: Initial commit for internship full-stack e-commerce project"
   ```
4. **Link your remote repository and push**:
   ```bash
   git branch -M main
   git remote add origin https://github.com/your-username/your-repo-name.git
   git push -u origin main
   ```
