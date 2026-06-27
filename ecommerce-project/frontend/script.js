/**
 * script.js
 * Frontend JavaScript Application
 * Manages State, API Calls, Cart, Authentication, Routing, and Animations.
 */

// --- GLOBALS & STATE INITIALIZATION ---
const API_BASE = window.location.origin + '/api';

let cart = JSON.parse(localStorage.getItem('apex_cart') || '[]');
let currentUser = JSON.parse(localStorage.getItem('apex_user') || 'null');
let authToken = localStorage.getItem('apex_token') || '';

// --- COMMON INITIALIZATION (Runs on every page load) ---
document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize Color Theme Preference
  initTheme();

  // 2. Update Header elements (Auth links, Admin button, Cart Badge)
  updateHeaderAuth();
  updateCartBadge();

  // 3. Bind Collapsible Mobile Drawer Sidebar Events
  initMobileDrawer();

  // 4. Trigger Page-Specific JavaScript Router
  routePage();
});

// --- HELPER FUNCTION: DYNAMIC ALERT TOASTS ---
/**
 * Displays a sliding alert banner on the top right.
 * @param {string} message Text message to show
 * @param {string} type Alert type: 'success', 'error', 'warning', 'info'
 */
function showToast(message, type = 'info') {
  const container = document.getElementById('notification-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `alert-toast ${type}`;
  
  // Choose icon based on alert level
  let icon = 'fa-circle-info';
  if (type === 'success') icon = 'fa-circle-check';
  if (type === 'error') icon = 'fa-circle-exclamation';
  if (type === 'warning') icon = 'fa-triangle-exclamation';

  toast.innerHTML = `
    <i class="fa-solid ${icon}"></i>
    <div class="alert-toast-body">${message}</div>
  `;

  container.appendChild(toast);

  // Trigger reflow to start CSS entry animation
  setTimeout(() => toast.classList.add('show'), 10);

  // Auto-remove after 4 seconds
  setTimeout(() => {
    toast.classList.remove('show');
    // Delete from DOM after transition completes
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}

// --- HELPER FUNCTION: CENTRAL API CLIENT ---
/**
 * Wraps Fetch API with JSON headers, authorization tokens, and uniform error parsing.
 */
async function apiCall(endpoint, method = 'GET', body = null, requireToken = false) {
  const headers = {
    'Content-Type': 'application/json'
  };

  if (requireToken && authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const config = {
    method,
    headers
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(`${API_BASE}${endpoint}`, config);
    const data = await response.json().catch(() => ({}));
    
    if (!response.ok) {
      // Throw standard error with backend message
      throw new Error(data.message || `Request failed with status ${response.status}`);
    }
    return data;
  } catch (error) {
    console.error(`API Call failed (${endpoint}):`, error);
    throw error;
  }
}

// --- COLOR THEME MANAGEMENT ---
function initTheme() {
  const toggleBtn = document.getElementById('theme-toggle-btn');
  const storedTheme = localStorage.getItem('apex_theme') || 'light';
  
  // Set initial state
  if (storedTheme === 'dark') {
    document.body.classList.add('dark-mode');
    if (toggleBtn) toggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
  } else {
    document.body.classList.remove('dark-mode');
    if (toggleBtn) toggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
  }

  // Toggle Listener
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const isDark = document.body.classList.toggle('dark-mode');
      if (isDark) {
        localStorage.setItem('apex_theme', 'dark');
        toggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
        showToast('Switched to Dark Mode', 'success');
      } else {
        localStorage.setItem('apex_theme', 'light');
        toggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
        showToast('Switched to Light Mode', 'success');
      }
    });
  }
}

// --- MOBILE SIDEBAR NAVIGATION DRAWER ---
function initMobileDrawer() {
  const openBtn = document.getElementById('menu-mobile-open');
  const closeBtn = document.getElementById('menu-mobile-close');
  const overlay = document.getElementById('mobile-menu-overlay');
  const drawer = document.getElementById('mobile-menu-drawer');

  function openDrawer() {
    if (drawer) drawer.classList.add('open');
    if (overlay) overlay.classList.add('show');
  }

  function closeDrawer() {
    if (drawer) drawer.classList.remove('open');
    if (overlay) overlay.classList.remove('show');
  }

  if (openBtn) openBtn.addEventListener('click', openDrawer);
  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
  if (overlay) overlay.addEventListener('click', closeDrawer);
}

// --- HEADER AUTHORIZATION SYNC ---
function updateHeaderAuth() {
  const container = document.getElementById('auth-nav-container');
  const mobileContainer = document.getElementById('mobile-auth-links');
  const adminLink = document.getElementById('admin-panel-link');

  // Verify and display Admin button in Navbar
  if (adminLink) {
    if (currentUser && currentUser.isAdmin) {
      adminLink.style.display = 'flex';
    } else {
      adminLink.style.display = 'none';
    }
  }

  // Check login state to render login/logout buttons
  if (currentUser && authToken) {
    const authHTML = `
      <span style="font-weight:600; font-size:0.9rem; color:var(--text-main);"><i class="fa-regular fa-circle-user"></i> Hi, ${currentUser.name.split(' ')[0]}</span>
      <button class="btn btn-outline" id="signout-action-btn">Sign Out</button>
    `;
    
    const mobileAuthHTML = `
      <span style="font-weight:600; padding:10px;"><i class="fa-regular fa-circle-user"></i> Hi, ${currentUser.name}</span>
      ${currentUser.isAdmin ? '<a href="admin.html" style="color:var(--secondary); font-weight:600;"><i class="fa-solid fa-chart-line"></i> Admin Dashboard</a>' : ''}
      <button class="btn btn-primary" id="mobile-signout-action-btn" style="width:100%;">Sign Out</button>
    `;

    if (container) container.innerHTML = authHTML;
    if (mobileContainer) mobileContainer.innerHTML = mobileAuthHTML;

    // Attach Sign out Listeners
    const bindSignout = (btnId) => {
      const btn = document.getElementById(btnId);
      if (btn) {
        btn.addEventListener('click', () => {
          localStorage.removeItem('apex_token');
          localStorage.removeItem('apex_user');
          showToast('Signed out successfully. See you soon!', 'success');
          setTimeout(() => window.location.href = 'index.html', 800);
        });
      }
    };
    bindSignout('signout-action-btn');
    bindSignout('mobile-signout-action-btn');
  } else {
    // Guest Links
    const guestHTML = `
      <a href="login.html" class="btn btn-outline">Login</a>
      <a href="register.html" class="btn btn-primary">Sign Up</a>
    `;

    if (container) container.innerHTML = guestHTML;
    if (mobileContainer) mobileContainer.innerHTML = guestHTML;
  }
}

// --- CART STATE ACTIONS ---
function updateCartBadge() {
  const badges = document.querySelectorAll('#cart-count-badge');
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  badges.forEach(b => b.textContent = count);
}

function addToCart(product, quantity = 1) {
  // Check stock limits
  if (product.stock === 0) {
    showToast('Sorry, this product is currently out of stock.', 'error');
    return;
  }

  const existingIdx = cart.findIndex(item => item.productId === product.id || item.productId === product._id);
  const currentQuantityInCart = existingIdx !== -1 ? cart[existingIdx].quantity : 0;
  
  if (currentQuantityInCart + quantity > product.stock) {
    showToast(`Cannot add more. Only ${product.stock} items available in stock.`, 'warning');
    return;
  }

  if (existingIdx !== -1) {
    cart[existingIdx].quantity += quantity;
  } else {
    cart.push({
      productId: product.id || product._id,
      name: product.name,
      price: product.price,
      image: product.image,
      category: product.category,
      quantity: quantity,
      stockLimit: product.stock // Track stock boundaries for local checkout validation
    });
  }

  localStorage.setItem('apex_cart', JSON.stringify(cart));
  updateCartBadge();
  showToast(`${product.name} added to cart!`, 'success');
}

// --- PAGE ROUTER CONTROLLER ---
function routePage() {
  const path = window.location.pathname;
  
  if (path.endsWith('index.html') || path === '/') {
    runHomePage();
  } else if (path.endsWith('product.html')) {
    runProductDetailPage();
  } else if (path.endsWith('cart.html')) {
    runCartPage();
  } else if (path.endsWith('login.html')) {
    runLoginPage();
  } else if (path.endsWith('register.html')) {
    runRegisterPage();
  } else if (path.endsWith('admin.html')) {
    runAdminPage();
  } else if (path.endsWith('order-success.html')) {
    runOrderSuccessPage();
  }
}

// ==========================================
// 1. HOMEPAGE LOGIC (index.html)
// ==========================================
async function runHomePage() {
  const grid = document.getElementById('products-grid-container');
  const searchInput = document.getElementById('catalog-search-input');
  const categoryTabs = document.querySelectorAll('.category-tab');
  
  let activeCategory = 'All';
  let activeSearch = '';

  // Read URL query strings if present (e.g. ?category=electronics)
  const urlParams = new URLSearchParams(window.location.search);
  const urlCat = urlParams.get('category');
  if (urlCat) {
    activeCategory = urlCat.charAt(0).toUpperCase() + urlCat.slice(1);
    categoryTabs.forEach(tab => {
      if (tab.getAttribute('data-category').toLowerCase() === urlCat.toLowerCase()) {
        tab.classList.add('active');
      } else {
        tab.classList.remove('active');
      }
    });
  }

  // Fetch and display products
  async function loadProducts() {
    // Show skeleton loaders during API call
    if (grid) {
      grid.innerHTML = Array(4).fill().map(() => `
        <div class="skeleton-card">
          <div class="skeleton-img"></div>
          <div class="skeleton-line title"></div>
          <div class="skeleton-line category"></div>
          <div class="skeleton-line price"></div>
          <div class="skeleton-line button"></div>
        </div>
      `).join('');
    }

    try {
      let query = `?category=${encodeURIComponent(activeCategory)}`;
      if (activeSearch) {
        query += `&search=${encodeURIComponent(activeSearch)}`;
      }
      
      const products = await apiCall(`/products${query}`);
      
      if (!grid) return;
      grid.innerHTML = '';

      if (products.length === 0) {
        grid.innerHTML = `
          <div class="no-products">
            <i class="fa-solid fa-magnifying-glass"></i>
            <h3>No products found</h3>
            <p>Try refining your search terms or selecting another category.</p>
          </div>
        `;
        return;
      }

      products.forEach(p => {
        const id = p.id || p._id;
        const isOutOfStock = p.stock === 0;
        const ratingStars = renderRatingStarsHTML(p.rating);

        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
          <div class="product-card-img">
            <img src="${p.image}" alt="${p.name}">
            <span class="badge-tag ${isOutOfStock ? 'badge-outofstock' : 'badge-instock'}">
              ${isOutOfStock ? 'Out of Stock' : 'In Stock'}
            </span>
          </div>
          <div class="product-card-content">
            <span class="product-card-category">${p.category}</span>
            <a href="product.html?id=${id}" class="product-card-title">${p.name}</a>
            <div class="product-rating">
              <div class="stars">${ratingStars}</div>
              <span class="rating-value">${p.rating || '0.0'}</span>
              <span class="rating-count">(${p.reviews ? p.reviews.length : 0})</span>
            </div>
            <div class="product-card-footer">
              <span class="product-price">$${p.price.toFixed(2)}</span>
              <button class="add-cart-btn" data-id="${id}" title="Add to Cart" ${isOutOfStock ? 'disabled style="cursor:not-allowed;"' : ''}>
                <i class="fa-solid fa-cart-plus"></i>
              </button>
            </div>
          </div>
        `;
        grid.appendChild(card);
      });

      // Bind Add to Cart action buttons
      grid.querySelectorAll('.add-cart-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const pId = btn.getAttribute('data-id');
          const product = products.find(item => (item.id || item._id) === pId);
          if (product) addToCart(product, 1);
        });
      });

    } catch (err) {
      showToast('Error connecting to servers. Please retry later.', 'error');
      if (grid) {
        grid.innerHTML = `
          <div class="no-products" style="color:var(--error);">
            <i class="fa-solid fa-circle-exclamation"></i>
            <h3>Connection Error</h3>
            <p>Could not fetch products catalog from server database.</p>
          </div>
        `;
      }
    }
  }

  // Category Tab Selection Click handler
  categoryTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      categoryTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      activeCategory = tab.getAttribute('data-category');
      
      // Update browser history URL cleanly without full reload
      const newUrl = activeCategory === 'All' ? 'index.html' : `index.html?category=${encodeURIComponent(activeCategory.toLowerCase())}`;
      window.history.pushState({ path: newUrl }, '', newUrl);

      loadProducts();
    });
  });

  // Debounced search typing input handler
  let searchDebounceTimer;
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(() => {
        activeSearch = e.target.value.trim();
        loadProducts();
      }, 400);
    });
  }

  // Initial load
  loadProducts();
}

// Helper to draw star icons
function renderRatingStarsHTML(rating = 0) {
  let starsHTML = '';
  const roundedRating = Math.round(rating * 2) / 2; // nearest 0.5
  for (let i = 1; i <= 5; i++) {
    if (i <= roundedRating) {
      starsHTML += '<i class="fa-solid fa-star"></i>';
    } else if (i - 0.5 === roundedRating) {
      starsHTML += '<i class="fa-solid fa-star-half-stroke"></i>';
    } else {
      starsHTML += '<i class="fa-regular fa-star"></i>';
    }
  }
  return starsHTML;
}

// ==========================================
// 2. PRODUCT DETAILS LOGIC (product.html)
// ==========================================
async function runProductDetailPage() {
  const urlParams = new URLSearchParams(window.location.search);
  const productId = urlParams.get('id');
  
  const detailsContainer = document.getElementById('product-details-container');
  const avgRatingContainer = document.getElementById('detail-avg-rating');
  const reviewsList = document.getElementById('reviews-list-container');
  const writeReviewBox = document.getElementById('add-review-panel-form');
  const loginAlertBox = document.getElementById('login-to-review-alert');
  const reviewForm = document.getElementById('submit-review-form');

  if (!productId) {
    if (detailsContainer) {
      detailsContainer.innerHTML = `<div class="no-products"><p>Invalid Product ID. Return to home catalog.</p></div>`;
    }
    return;
  }

  // Check auth state to toggle writing comments
  if (currentUser) {
    if (writeReviewBox) writeReviewBox.style.display = 'block';
    if (loginAlertBox) loginAlertBox.style.display = 'none';
  } else {
    if (writeReviewBox) writeReviewBox.style.display = 'none';
    if (loginAlertBox) loginAlertBox.style.display = 'block';
  }

  async function loadProductDetails() {
    try {
      const product = await apiCall(`/products/${productId}`);
      
      if (!detailsContainer) return;
      
      const isOutOfStock = product.stock === 0;
      const ratingStars = renderRatingStarsHTML(product.rating);

      // Render product detail header elements
      detailsContainer.innerHTML = `
        <div class="product-detail-grid">
          <div class="product-detail-img">
            <img src="${product.image}" alt="${product.name}">
          </div>
          <div class="product-info-panel">
            <span class="category">${product.category}</span>
            <h2>${product.name}</h2>
            
            <div class="product-rating">
              <div class="stars">${ratingStars}</div>
              <span class="rating-value">${product.rating || '0.0'}</span>
              <span class="rating-count">(${product.reviews ? product.reviews.length : 0} verified customer reviews)</span>
            </div>

            <div class="price">$${product.price.toFixed(2)}</div>
            <p class="description">${product.description}</p>

            <div class="stock-status">
              <div class="status-dot ${isOutOfStock ? 'outofstock' : 'instock'}"></div>
              <span>${isOutOfStock ? 'Out of Stock' : `In Stock: ${product.stock} units available`}</span>
            </div>

            <div class="action-row">
              <div class="quantity-selector" style="${isOutOfStock ? 'opacity:0.5; pointer-events:none;' : ''}">
                <button class="qty-btn" id="qty-minus" ${isOutOfStock ? 'disabled' : ''}>-</button>
                <div class="qty-val" id="qty-indicator">1</div>
                <button class="qty-btn" id="qty-plus" ${isOutOfStock ? 'disabled' : ''}>+</button>
              </div>
              <button class="btn btn-primary" id="add-to-cart-btn" style="flex:1; height:44px;" ${isOutOfStock ? 'disabled style="cursor:not-allowed;"' : ''}>
                <i class="fa-solid fa-cart-plus"></i> Add to Cart
              </button>
            </div>
          </div>
        </div>
      `;

      // Draw Average Ratings stats in reviews section
      if (avgRatingContainer) {
        avgRatingContainer.innerHTML = `
          <div class="stars">${ratingStars}</div>
          <span class="rating-value">${product.rating || '0.0'} out of 5 stars</span>
        `;
      }

      // Draw Reviews list
      if (reviewsList) {
        reviewsList.innerHTML = '';
        if (!product.reviews || product.reviews.length === 0) {
          reviewsList.innerHTML = `<p style="color:var(--text-muted); padding:10px 0;">No reviews written for this product yet. Be the first to share your thoughts!</p>`;
        } else {
          // Sort reviews by date descending
          const sortedReviews = [...product.reviews].sort((a,b) => new Date(b.date) - new Date(a.date));
          sortedReviews.forEach(r => {
            const reviewStars = renderRatingStarsHTML(r.rating);
            const dateFormatted = new Date(r.date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
            
            const rCard = document.createElement('div');
            rCard.className = 'review-card';
            rCard.innerHTML = `
              <div class="review-meta">
                <span class="review-author">${r.name}</span>
                <span class="review-date">${dateFormatted}</span>
              </div>
              <div class="stars" style="margin-bottom:8px; font-size:0.85rem;">${reviewStars}</div>
              <p class="review-comment">${r.comment}</p>
            `;
            reviewsList.appendChild(rCard);
          });
        }
      }

      // Bind Quantity selector buttons (+ and -)
      let quantity = 1;
      const qtyMinus = document.getElementById('qty-minus');
      const qtyPlus = document.getElementById('qty-plus');
      const qtyIndicator = document.getElementById('qty-indicator');

      if (qtyMinus && qtyPlus && qtyIndicator) {
        qtyMinus.addEventListener('click', () => {
          if (quantity > 1) {
            quantity--;
            qtyIndicator.textContent = quantity;
          }
        });
        qtyPlus.addEventListener('click', () => {
          if (quantity < product.stock) {
            quantity++;
            qtyIndicator.textContent = quantity;
          } else {
            showToast(`Limit reached. Only ${product.stock} items in stock.`, 'warning');
          }
        });
      }

      // Bind Add to Cart Action
      const cartBtn = document.getElementById('add-to-cart-btn');
      if (cartBtn) {
        cartBtn.addEventListener('click', () => {
          addToCart(product, quantity);
        });
      }

    } catch (err) {
      showToast('Product details fetch failed.', 'error');
      if (detailsContainer) {
        detailsContainer.innerHTML = `<div class="no-products"><p>Error connecting to the catalog server.</p></div>`;
      }
    }
  }

  // Handle Review submission form submit
  if (reviewForm) {
    reviewForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const rating = document.getElementById('review-rating-select').value;
      const comment = document.getElementById('review-comment-textarea').value.trim();
      const submitBtn = document.getElementById('submit-review-btn');

      if (!comment) {
        showToast('Please type a comment for your review.', 'warning');
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<div class="spinner"></div>';
      }

      try {
        await apiCall(`/products/${productId}/reviews`, 'POST', { rating, comment }, true);
        showToast('Review submitted successfully!', 'success');
        reviewForm.reset();
        
        // Reload details to show the new review
        setTimeout(() => {
          loadProductDetails();
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span>Submit Review</span>';
          }
        }, 1000);

      } catch (error) {
        showToast(error.message || 'Failed to submit review.', 'error');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = '<span>Submit Review</span>';
        }
      }
    });
  }

  loadProductDetails();
}

// ==========================================
// 3. SHOPPING CART LOGIC (cart.html)
// ==========================================
function runCartPage() {
  const itemsContainer = document.getElementById('cart-items-list-container');
  const summaryCard = document.getElementById('cart-summary-card');
  const checkoutBtn = document.getElementById('proceed-checkout-btn');
  
  const checkoutPanel = document.getElementById('checkout-checkout-panel');
  const checkoutForm = document.getElementById('checkout-order-form');
  const cardDetailsSection = document.getElementById('card-details-form-fields');
  const paymentRadios = document.querySelectorAll('input[name="payment-method-radio"]');

  // Draw cart items list
  function renderCart() {
    if (!itemsContainer) return;
    itemsContainer.innerHTML = '';

    if (cart.length === 0) {
      itemsContainer.innerHTML = `
        <div class="cart-empty">
          <i class="fa-solid fa-cart-shopping"></i>
          <h3>Your cart is empty</h3>
          <p>You haven't added any products to your shopping cart yet.</p>
          <a href="index.html" class="btn btn-primary" style="margin-top: 15px;">Shop Our Gear</a>
        </div>
      `;
      if (summaryCard) summaryCard.style.display = 'none';
      if (checkoutPanel) checkoutPanel.classList.remove('show');
      return;
    }

    if (summaryCard) summaryCard.style.display = 'flex';

    let subtotal = 0;

    cart.forEach((item, index) => {
      const itemTotal = item.price * item.quantity;
      subtotal += itemTotal;

      const card = document.createElement('div');
      card.className = 'cart-item';
      card.innerHTML = `
        <div class="cart-item-img">
          <img src="${item.image}" alt="${item.name}">
        </div>
        <div class="cart-item-info">
          <div class="cart-item-category">${item.category}</div>
          <div class="cart-item-title">${item.name}</div>
          <div class="cart-item-price">$${item.price.toFixed(2)}</div>
        </div>
        <div class="cart-item-qty">
          <div class="quantity-selector">
            <button class="qty-btn btn-qty-dec" data-index="${index}">-</button>
            <div class="qty-val">${item.quantity}</div>
            <button class="qty-btn btn-qty-inc" data-index="${index}">+</button>
          </div>
        </div>
        <div class="cart-item-total">$${itemTotal.toFixed(2)}</div>
        <button class="cart-item-remove" data-index="${index}" title="Remove Item">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      `;
      itemsContainer.appendChild(card);
    });

    // Subtotal, Tax, and Grand Total Calculations
    const tax = subtotal * 0.08;
    const grandTotal = subtotal + tax;

    document.getElementById('cart-subtotal-val').textContent = `$${subtotal.toFixed(2)}`;
    document.getElementById('cart-tax-val').textContent = `$${tax.toFixed(2)}`;
    document.getElementById('cart-total-val').textContent = `$${grandTotal.toFixed(2)}`;

    // Quantity update event listeners (+ and -)
    itemsContainer.querySelectorAll('.btn-qty-dec').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-index'));
        if (cart[idx].quantity > 1) {
          cart[idx].quantity--;
          saveAndRefreshCart();
        }
      });
    });

    itemsContainer.querySelectorAll('.btn-qty-inc').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-index'));
        // Check stock boundaries
        if (cart[idx].quantity < cart[idx].stockLimit) {
          cart[idx].quantity++;
          saveAndRefreshCart();
        } else {
          showToast(`Cannot add more. Limit of ${cart[idx].stockLimit} units reached.`, 'warning');
        }
      });
    });

    // Remove buttons
    itemsContainer.querySelectorAll('.cart-item-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-index'));
        const removedName = cart[idx].name;
        cart.splice(idx, 1);
        saveAndRefreshCart();
        showToast(`${removedName} removed from cart.`, 'info');
      });
    });
  }

  function saveAndRefreshCart() {
    localStorage.setItem('apex_cart', JSON.stringify(cart));
    updateCartBadge();
    renderCart();
  }

  // Toggle Proceed to Checkout Form
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      if (!currentUser) {
        showToast('Please login to proceed with order checkout.', 'warning');
        setTimeout(() => window.location.href = 'login.html?redirect=cart.html', 1000);
        return;
      }
      if (checkoutPanel) {
        checkoutPanel.classList.add('show');
        // Scroll smoothly to checkout panel
        checkoutPanel.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }

  // Payment Radio choice change toggles CC forms
  paymentRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
      // Toggle card fields show state
      if (e.target.value === 'Card') {
        if (cardDetailsSection) cardDetailsSection.classList.add('show');
        // Highlight chosen wrapper box
        document.getElementById('label-method-card').classList.add('active');
        document.getElementById('label-method-cod').classList.remove('active');
        // Add card requirements validations dynamically
        document.getElementById('mock-card-number').setAttribute('required', 'true');
        document.getElementById('mock-card-expiry').setAttribute('required', 'true');
        document.getElementById('mock-card-cvv').setAttribute('required', 'true');
      } else {
        if (cardDetailsSection) cardDetailsSection.classList.remove('show');
        document.getElementById('label-method-cod').classList.add('active');
        document.getElementById('label-method-card').classList.remove('active');
        // Remove requirements
        document.getElementById('mock-card-number').removeAttribute('required');
        document.getElementById('mock-card-expiry').removeAttribute('removeAttribute');
        document.getElementById('mock-card-cvv').removeAttribute('required');
      }
    });
  });

  // Handle Checkout Order Form Submit
  if (checkoutForm) {
    checkoutForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const address = document.getElementById('shipping-address-input').value.trim();
      const city = document.getElementById('shipping-city-input').value.trim();
      const postalCode = document.getElementById('shipping-zip-input').value.trim();
      const country = document.getElementById('shipping-country-input').value.trim();
      
      const paymentMethod = document.querySelector('input[name="payment-method-radio"]:checked').value;
      const submitBtn = document.getElementById('place-order-submit-btn');
      const submitBtnText = document.getElementById('place-order-btn-text');

      if (!address || !city || !postalCode || !country) {
        showToast('Please fill in complete address fields.', 'warning');
        return;
      }

      // Calculations
      const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const tax = subtotal * 0.08;
      const totalAmount = subtotal + tax;

      // Pack order structure
      const orderPayload = {
        items: cart.map(item => ({
          productId: item.productId,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          image: item.image
        })),
        shippingAddress: { address, city, postalCode, country },
        paymentMethod,
        totalAmount
      };

      // Perform Order Execution
      async function executeOrderSubmit() {
        try {
          const resultOrder = await apiCall('/orders', 'POST', orderPayload, true);
          
          showToast('Order placed successfully!', 'success');
          
          // Save order receipt detail to localStorage so invoice success screen loads it
          localStorage.setItem('apex_last_order', JSON.stringify({
            orderId: resultOrder.id || resultOrder._id,
            paymentMethod: resultOrder.paymentMethod,
            totalAmount: resultOrder.totalAmount,
            shippingAddress: `${resultOrder.shippingAddress.address}, ${resultOrder.shippingAddress.city}, ${resultOrder.shippingAddress.country}`
          }));

          // Clear shopping cart state
          cart = [];
          localStorage.removeItem('apex_cart');
          updateCartBadge();

          // Redirect to order success page
          setTimeout(() => {
            window.location.href = 'order-success.html';
          }, 1000);

        } catch (apiErr) {
          showToast(apiErr.message || 'Checkout failed. Stock availability might have changed.', 'error');
          if (submitBtn && submitBtnText) {
            submitBtn.disabled = false;
            submitBtnText.textContent = 'Place Order';
          }
        }
      }

      // 1. If simulated card payment, mock card authorization wait spinner
      if (paymentMethod === 'Card') {
        // Simple input validation check for card entries
        const cardNo = document.getElementById('mock-card-number').value.trim();
        const cardExp = document.getElementById('mock-card-expiry').value.trim();
        const cardCvv = document.getElementById('mock-card-cvv').value.trim();

        if (!cardNo || !cardExp || !cardCvv) {
          showToast('Please provide card number, expiry date, and CVV.', 'warning');
          return;
        }

        if (submitBtn && submitBtnText) {
          submitBtn.disabled = true;
          submitBtnText.innerHTML = '<div class="spinner"></div> Checking Bank Authorization...';
        }

        // Wait 2 seconds fake authorization latency
        setTimeout(async () => {
          await executeOrderSubmit();
        }, 2000);
      } else {
        // COD - Submit immediately
        if (submitBtn && submitBtnText) {
          submitBtn.disabled = true;
          submitBtnText.innerHTML = '<div class="spinner"></div> Placing Order...';
        }
        await executeOrderSubmit();
      }
    });
  }

  renderCart();
}

// ==========================================
// 4. USER LOGIN LOGIC (login.html)
// ==========================================
function runLoginPage() {
  const loginForm = document.getElementById('auth-login-form');
  const submitBtn = document.getElementById('login-submit-btn');
  const submitBtnText = document.getElementById('login-btn-text');

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const email = document.getElementById('login-email-input').value.trim();
      const password = document.getElementById('login-password-input').value;

      if (!email || !password) {
        showToast('Please fill in email and password.', 'warning');
        return;
      }

      if (submitBtn && submitBtnText) {
        submitBtn.disabled = true;
        submitBtnText.innerHTML = '<div class="spinner"></div> Logging In...';
      }

      try {
        const responseData = await apiCall('/auth/login', 'POST', { email, password });
        
        // Save local session state
        localStorage.setItem('apex_token', responseData.token);
        localStorage.setItem('apex_user', JSON.stringify(responseData.user));
        
        authToken = responseData.token;
        currentUser = responseData.user;

        showToast(`Welcome back, ${currentUser.name}!`, 'success');
        
        // Check dynamic redirect queries (e.g. ?redirect=admin.html)
        const urlParams = new URLSearchParams(window.location.search);
        const redirectUrl = urlParams.get('redirect') || 'index.html';
        
        setTimeout(() => {
          window.location.href = redirectUrl;
        }, 1000);

      } catch (err) {
        showToast(err.message || 'Login failed. Please check credentials.', 'error');
        if (submitBtn && submitBtnText) {
          submitBtn.disabled = false;
          submitBtnText.textContent = 'Sign In';
        }
      }
    });
  }
}

// ==========================================
// 5. USER REGISTRATION LOGIC (register.html)
// ==========================================
function runRegisterPage() {
  const registerForm = document.getElementById('auth-register-form');
  const passwordInput = document.getElementById('register-password-input');
  const confirmPasswordInput = document.getElementById('register-confirm-password-input');
  const submitBtn = document.getElementById('register-submit-btn');
  const submitBtnText = document.getElementById('register-btn-text');

  // Interactive Password Strength Checklist (Security)
  if (passwordInput) {
    passwordInput.addEventListener('input', (e) => {
      const val = e.target.value;
      
      const checks = {
        length: val.length >= 8,
        uppercase: /[A-Z]/.test(val),
        number: /\d/.test(val),
        special: /[@$!%*?&]/.test(val)
      };

      const setCheckState = (elementId, isValid) => {
        const item = document.getElementById(elementId);
        if (item) {
          if (isValid) {
            item.classList.add('valid');
            item.innerHTML = '<i class="fa-solid fa-circle-check"></i> ' + item.textContent.trim();
          } else {
            item.classList.remove('valid');
            // Remove checkmark back to load notch
            item.innerHTML = '<i class="fa-solid fa-circle-notch"></i> ' + item.textContent.trim();
          }
        }
      };

      setCheckState('req-length', checks.length);
      setCheckState('req-uppercase', checks.uppercase);
      setCheckState('req-number', checks.number);
      setCheckState('req-special', checks.special);
    });
  }

  // Submit Handler
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const name = document.getElementById('register-name-input').value.trim();
      const email = document.getElementById('register-email-input').value.trim();
      const password = passwordInput.value;
      const confirmPassword = confirmPasswordInput.value;

      if (!name || !email || !password || !confirmPassword) {
        showToast('Please fill in all registration fields.', 'warning');
        return;
      }

      // Client side password checks match
      if (password !== confirmPassword) {
        showToast('Passwords do not match. Please verify password entries.', 'error');
        return;
      }

      // Security validations
      const complexCheck = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
      if (!complexCheck.test(password)) {
        showToast('Password must meet complexity rules outlined in the requirements tracker.', 'warning');
        return;
      }

      if (submitBtn && submitBtnText) {
        submitBtn.disabled = true;
        submitBtnText.innerHTML = '<div class="spinner"></div> Submitting Registration...';
      }

      try {
        const responseData = await apiCall('/auth/register', 'POST', { name, email, password });
        
        // Save local session state
        localStorage.setItem('apex_token', responseData.token);
        localStorage.setItem('apex_user', JSON.stringify(responseData.user));
        
        authToken = responseData.token;
        currentUser = responseData.user;

        showToast(`Registration complete! Welcome, ${currentUser.name}!`, 'success');
        
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 1000);

      } catch (err) {
        showToast(err.message || 'Registration failed.', 'error');
        if (submitBtn && submitBtnText) {
          submitBtn.disabled = false;
          submitBtnText.textContent = 'Create Account';
        }
      }
    });
  }
}

// ==========================================
// 6. ADMIN DASHBOARD LOGIC (admin.html)
// ==========================================
function runAdminPage() {
  // Redundant Auth Verification block
  if (!currentUser || !currentUser.isAdmin) {
    window.location.href = 'login.html?redirect=admin.html';
    return;
  }

  // Sidebar Tab Triggers
  const tabBtns = {
    products: document.getElementById('btn-tab-products'),
    orders: document.getElementById('btn-tab-orders'),
    users: document.getElementById('btn-tab-users')
  };

  const sections = {
    products: document.getElementById('sec-admin-products'),
    orders: document.getElementById('sec-admin-orders'),
    users: document.getElementById('sec-admin-users')
  };

  function switchTab(activeKey) {
    Object.keys(tabBtns).forEach(key => {
      if (key === activeKey) {
        tabBtns[key].classList.add('active');
        sections[key].classList.add('show');
      } else {
        tabBtns[key].classList.remove('active');
        sections[key].classList.remove('show');
      }
    });
    // Fire loading function
    if (activeKey === 'products') loadAdminProducts();
    if (activeKey === 'orders') loadAdminOrders();
    if (activeKey === 'users') loadAdminUsers();
  }

  if (tabBtns.products) tabBtns.products.addEventListener('click', () => switchTab('products'));
  if (tabBtns.orders) tabBtns.orders.addEventListener('click', () => switchTab('orders'));
  if (tabBtns.users) tabBtns.users.addEventListener('click', () => switchTab('users'));

  // Modal controls
  const productModal = document.getElementById('admin-product-modal');
  const openModalBtn = document.getElementById('admin-add-product-btn');
  const closeModalBtn = document.getElementById('admin-modal-close');
  const productForm = document.getElementById('admin-product-form');

  function openModal(mode = 'Add', productData = null) {
    if (!productModal) return;
    productModal.classList.add('show');

    document.getElementById('admin-modal-title').textContent = mode === 'Add' ? 'Add New Catalog Product' : 'Edit Catalog Product';
    document.getElementById('form-submit-btn-text').textContent = mode === 'Add' ? 'Save Product' : 'Update Details';

    if (mode === 'Edit' && productData) {
      document.getElementById('form-product-id').value = productData.id || productData._id;
      document.getElementById('form-product-name').value = productData.name;
      document.getElementById('form-product-desc').value = productData.description;
      document.getElementById('form-product-price').value = productData.price;
      document.getElementById('form-product-stock').value = productData.stock;
      document.getElementById('form-product-category').value = productData.category;
      document.getElementById('form-product-image').value = productData.image;
    } else {
      productForm.reset();
      document.getElementById('form-product-id').value = '';
    }
  }

  function closeModal() {
    if (productModal) productModal.classList.remove('show');
  }

  if (openModalBtn) openModalBtn.addEventListener('click', () => openModal('Add'));
  if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);

  // FORM SUBMIT: ADD OR EDIT PRODUCT
  if (productForm) {
    productForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const pId = document.getElementById('form-product-id').value;
      const name = document.getElementById('form-product-name').value.trim();
      const description = document.getElementById('form-product-desc').value.trim();
      const price = parseFloat(document.getElementById('form-product-price').value);
      const stock = parseInt(document.getElementById('form-product-stock').value);
      const category = document.getElementById('form-product-category').value;
      let image = document.getElementById('form-product-image').value.trim();

      if (!name || !description || isNaN(price) || isNaN(stock)) {
        showToast('Please fill out all fields correctly.', 'warning');
        return;
      }

      if (!image) {
        // Fallback default image placeholder based on category
        image = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format&fit=crop&q=60';
      }

      const payload = { name, description, price, stock, category, image };
      const isEdit = !!pId;

      try {
        if (isEdit) {
          await apiCall(`/products/${pId}`, 'PUT', payload, true);
          showToast('Product updated successfully.', 'success');
        } else {
          await apiCall('/products', 'POST', payload, true);
          showToast('Product added successfully to catalog.', 'success');
        }
        
        closeModal();
        loadAdminProducts();
      } catch (err) {
        showToast(err.message || 'Product operation failed.', 'error');
      }
    });
  }

  // A. LOAD PRODUCTS TABLE
  async function loadAdminProducts() {
    const tbody = document.getElementById('admin-products-table-body');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">Fetching catalog items...</td></tr>';

    try {
      const products = await apiCall('/products');
      tbody.innerHTML = '';

      if (products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);">No products registered in the database.</td></tr>';
        return;
      }

      products.forEach(p => {
        const id = p.id || p._id;
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><img src="${p.image}" alt=""></td>
          <td style="font-weight:700;">${p.name}</td>
          <td>${p.category}</td>
          <td style="font-weight:600; color:var(--primary);">$${p.price.toFixed(2)}</td>
          <td>${p.stock} units</td>
          <td><i class="fa-solid fa-star" style="color:#ffc107;"></i> ${p.rating.toFixed(1)} (${p.reviews ? p.reviews.length : 0})</td>
          <td>
            <div class="action-btns">
              <button class="action-btn btn-edit-prod" data-id="${id}" title="Edit Product"><i class="fa-regular fa-pen-to-square"></i></button>
              <button class="action-btn btn-delete btn-delete-prod" data-id="${id}" title="Delete Product"><i class="fa-regular fa-trash-can"></i></button>
            </div>
          </td>
        `;
        tbody.appendChild(tr);
      });

      // Bind Edit triggers
      tbody.querySelectorAll('.btn-edit-prod').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-id');
          const p = products.find(item => (item.id || item._id) === id);
          if (p) openModal('Edit', p);
        });
      });

      // Bind Delete triggers
      tbody.querySelectorAll('.btn-delete-prod').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          const p = products.find(item => (item.id || item._id) === id);
          if (!p) return;

          if (confirm(`Are you sure you want to delete ${p.name} from the catalog?`)) {
            try {
              await apiCall(`/products/${id}`, 'DELETE', null, true);
              showToast('Product successfully deleted.', 'success');
              loadAdminProducts();
            } catch (err) {
              showToast(err.message || 'Delete operation failed.', 'error');
            }
          }
        });
      });

    } catch (err) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:var(--error);">Failed to load products. Connection issues.</td></tr>';
    }
  }

  // B. LOAD ORDERS TABLE
  async function loadAdminOrders() {
    const tbody = document.getElementById('admin-orders-table-body');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">Fetching customer orders...</td></tr>';

    try {
      const orders = await apiCall('/orders', 'GET', null, true);
      tbody.innerHTML = '';

      if (orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);">No orders registered in the system.</td></tr>';
        return;
      }

      orders.forEach(o => {
        const id = o.id || o._id;
        const dateStr = new Date(o.createdAt).toLocaleDateString();
        
        let statusClass = 'status-processing';
        if (o.orderStatus === 'Shipped') statusClass = 'status-shipped';
        if (o.orderStatus === 'Delivered') statusClass = 'status-delivered';
        if (o.orderStatus === 'Cancelled') statusClass = 'status-cancelled';

        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td style="font-weight:700; font-size:0.85rem; color:var(--text-muted);">${id}</td>
          <td>${dateStr}</td>
          <td>${o.userName}</td>
          <td><span style="font-weight:600;">${o.paymentMethod}</span> (${o.paymentStatus})</td>
          <td style="font-weight:800; color:var(--primary);">$${o.totalAmount.toFixed(2)}</td>
          <td><span class="status-pill ${statusClass}">${o.orderStatus}</span></td>
          <td>
            <select class="form-control admin-status-select" data-id="${id}" style="padding:6px; font-size:0.8rem; width:120px;">
              <option value="Processing" ${o.orderStatus === 'Processing' ? 'selected' : ''}>Processing</option>
              <option value="Shipped" ${o.orderStatus === 'Shipped' ? 'selected' : ''}>Shipped</option>
              <option value="Delivered" ${o.orderStatus === 'Delivered' ? 'selected' : ''}>Delivered</option>
              <option value="Cancelled" ${o.orderStatus === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
            </select>
          </td>
        `;
        tbody.appendChild(tr);
      });

      // Bind status changer select boxes
      tbody.querySelectorAll('.admin-status-select').forEach(select => {
        select.addEventListener('change', async (e) => {
          const id = select.getAttribute('data-id');
          const newStatus = e.target.value;

          try {
            await apiCall(`/orders/${id}/status`, 'PUT', { orderStatus: newStatus }, true);
            showToast(`Order status updated to ${newStatus}`, 'success');
            loadAdminOrders();
          } catch (err) {
            showToast(err.message || 'Status update failed.', 'error');
            loadAdminOrders(); // reset selection to match actual DB status
          }
        });
      });

    } catch (err) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:var(--error);">Failed to load orders. API error.</td></tr>';
    }
  }

  // C. LOAD USERS TABLE
  async function loadAdminUsers() {
    const tbody = document.getElementById('admin-users-table-body');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Fetching users list...</td></tr>';

    try {
      const users = await apiCall('/auth/users', 'GET', null, true);
      tbody.innerHTML = '';

      users.forEach(u => {
        const id = u.id || u._id;
        const dateStr = u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A';
        const isSelf = id === currentUser.id || id === currentUser._id;

        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td style="font-size:0.85rem; color:var(--text-muted);">${id}</td>
          <td style="font-weight:700;">${u.name}</td>
          <td>${u.email}</td>
          <td>${dateStr}</td>
          <td><span class="role-pill ${u.isAdmin ? 'role-admin' : 'role-user'}">${u.isAdmin ? 'Admin' : 'Customer'}</span></td>
          <td>
            <div class="action-btns">
              <button class="action-btn btn-delete btn-delete-user" data-id="${id}" title="Delete User" ${isSelf ? 'disabled style="opacity:0.3; cursor:not-allowed;"' : ''}>
                <i class="fa-regular fa-trash-can"></i>
              </button>
            </div>
          </td>
        `;
        tbody.appendChild(tr);
      });

      // Bind delete user triggers
      tbody.querySelectorAll('.btn-delete-user').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          const u = users.find(item => (item.id || item._id) === id);
          if (!u) return;

          if (confirm(`Are you sure you want to permanently delete user: ${u.name}?`)) {
            try {
              await apiCall(`/auth/users/${id}`, 'DELETE', null, true);
              showToast('User deleted successfully.', 'success');
              loadAdminUsers();
            } catch (err) {
              showToast(err.message || 'Failed to delete user.', 'error');
            }
          }
        });
      });

    } catch (err) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:var(--error);">Failed to fetch users list. Permission issues.</td></tr>';
    }
  }

  // Trigger initial tab load
  switchTab('products');
}

// ==========================================
// 7. ORDER SUCCESS LANDING (order-success.html)
// ==========================================
function runOrderSuccessPage() {
  const lastOrder = JSON.parse(localStorage.getItem('apex_last_order') || 'null');

  const invoiceId = document.getElementById('invoice-order-id');
  const invoicePayment = document.getElementById('invoice-payment-method');
  const invoiceAddress = document.getElementById('invoice-shipping-address');
  const invoiceAmount = document.getElementById('invoice-total-amount');

  if (lastOrder) {
    if (invoiceId) invoiceId.textContent = lastOrder.orderId;
    if (invoicePayment) invoicePayment.textContent = lastOrder.paymentMethod === 'Card' ? 'Card Payment (Authorized)' : 'Cash on Delivery (COD)';
    if (invoiceAddress) invoiceAddress.textContent = lastOrder.shippingAddress;
    if (invoiceAmount) invoiceAmount.textContent = `$${lastOrder.totalAmount.toFixed(2)}`;
    
    // Clear out invoice log from storage to keep it clean
    localStorage.removeItem('apex_last_order');
  } else {
    // If no recent order, show fallback demo values
    if (invoiceId) invoiceId.textContent = 'ORD-DEMO-' + Math.random().toString(36).substr(2, 6).toUpperCase();
    if (invoicePayment) invoicePayment.textContent = 'Cash on Delivery';
    if (invoiceAddress) invoiceAddress.textContent = 'Demo Address, City, Country';
    if (invoiceAmount) invoiceAmount.textContent = '$0.00';
  }
}
