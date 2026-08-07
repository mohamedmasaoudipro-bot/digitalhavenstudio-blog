/**
 * DigitalHavenStudioGl - Interactive App Controller
 * Handles mobile drawer, category filter, post renderer, contact form, ad toggler & toast feedback.
 */

document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initAdToggle();
  initNewsletterForm();
  initContactForm();
  initBlogPage();
  initSinglePostPage();
  initShopPage();
  initPatternTracker();
  initRandomRelatedPosts();
});

/* 1. Mobile Navigation & Header Scroll */
function initNavigation() {
  const mobileToggle = document.getElementById('mobileToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  const closeDrawerBtn = document.getElementById('closeDrawer');
  const siteHeader = document.querySelector('.site-header');

  if (mobileToggle && mobileDrawer && drawerBackdrop) {
    const openMenu = () => {
      mobileDrawer.classList.add('open');
      drawerBackdrop.classList.add('open');
      document.body.style.overflow = 'hidden';
    };

    const closeMenu = () => {
      mobileDrawer.classList.remove('open');
      drawerBackdrop.classList.remove('open');
      document.body.style.overflow = '';
    };

    mobileToggle.addEventListener('click', openMenu);
    drawerBackdrop.addEventListener('click', closeMenu);
    if (closeDrawerBtn) closeDrawerBtn.addEventListener('click', closeMenu);
  }

  // Header scroll shadow
  window.addEventListener('scroll', () => {
    if (siteHeader) {
      if (window.scrollY > 20) {
        siteHeader.classList.add('scrolled');
      } else {
        siteHeader.classList.remove('scrolled');
      }
    }
  });
}

/* 2. AdSense Live Preview Toggler */
function initAdToggle() {
  const adSlots = document.querySelectorAll('.ad-slot-container');
  if (adSlots.length === 0) return;

  const toggleBtn = document.createElement('div');
  toggleBtn.className = 'ad-preview-toggle';
  toggleBtn.innerHTML = `<span>📢 Ad Slots Mode: <strong>Placeholder</strong></span>`;
  document.body.appendChild(toggleBtn);

  let isLiveMode = false;

  toggleBtn.addEventListener('click', () => {
    isLiveMode = !isLiveMode;
    toggleBtn.innerHTML = `<span>📢 Ad Slots Mode: <strong>${isLiveMode ? 'Live AdSense' : 'Placeholder'}</strong></span>`;
    
    adSlots.forEach(slot => {
      if (isLiveMode) {
        slot.style.borderStyle = 'solid';
        slot.style.backgroundColor = '#EFE9DF';
        slot.querySelector('.ad-slot-placeholder-text').innerHTML = `
          <div style="font-size:0.75rem; color:#2C2523;">
            <strong>Google AdSense Container</strong><br>
            <code style="font-size:0.7rem; background:#DCD3C7; padding:2px 6px; border-radius:4px;">
              data-ad-client="ca-pub-XXXXXXXXXX"
            </code>
          </div>
        `;
      } else {
        slot.style.borderStyle = 'dashed';
        slot.style.backgroundColor = '#F8F6F2';
        slot.querySelector('.ad-slot-placeholder-text').innerText = 'AdSense Unit Reserved Slot';
      }
    });

    showToast(isLiveMode ? 'AdSense script simulation enabled' : 'Showing ad placement placeholders');
  });
}

/* 3. Newsletter Subscription Toast */
function initNewsletterForm() {
  const forms = document.querySelectorAll('.newsletter-form');
  forms.forEach(form => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = form.querySelector('.newsletter-input');
      if (input && input.value) {
        showToast(`✨ Thank you! ${input.value} subscribed successfully.`);
        input.value = '';
      } else {
        showToast('Please enter a valid email address.');
      }
    });
  });
}

/* 4. Contact Form Handler */
function initContactForm() {
  const contactForm = document.getElementById('contactForm');
  if (!contactForm) return;

  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('contactName')?.value;
    const email = document.getElementById('contactEmail')?.value;

    if (name && email) {
      showToast(`Thank you ${name}! Your message has been sent. We'll reply shortly.`);
      contactForm.reset();
    } else {
      showToast('Please fill out all required fields.');
    }
  });
}

/* Global Image Path Resolver for Root vs Subfolder pages */
function fixImgSrc(src) {
  if (!src) return 'assets/images/hero-studio.png';
  let clean = src.trim();
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;

  clean = clean.replace(/^(\/|\.\.\/)+/, '');

  if (!clean.startsWith('assets/images/')) {
    if (clean.startsWith('uploads/')) {
      clean = 'assets/images/' + clean;
    } else {
      clean = 'assets/images/uploads/' + clean;
    }
  }

  const pathname = window.location.pathname;
  if (pathname.includes('/blog/posts/')) {
    return '../../' + clean;
  } else if (pathname.includes('/blog/') || pathname.endsWith('/blog')) {
    return '../' + clean;
  } else {
    return clean;
  }
}

/* Global Post URL Resolver */
function fixPostUrl(slug) {
  if (!slug) return '#';
  const pathname = window.location.pathname;
  if (pathname.includes('/blog/posts/')) {
    return slug + '.html';
  } else if (pathname.includes('/blog/') || pathname.endsWith('/blog')) {
    return 'posts/' + slug + '.html';
  } else {
    return 'blog/posts/' + slug + '.html';
  }
}

/* 5. Blog Listing Filtering & Search */
function initBlogPage() {
  const postsGrid = document.getElementById('blogPostsGrid');
  const categoryContainer = document.getElementById('categoryFilters');
  const searchInput = document.getElementById('searchInput');

  if (!postsGrid || !window.BLOG_POSTS) return;

  let activeCategory = "All";
  let searchQuery = "";

  function renderPosts() {
    const filtered = window.BLOG_POSTS.filter(post => {
      const matchCat = activeCategory === "All" || post.category === activeCategory;
      const matchSearch = post.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          post.excerpt.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });

    if (filtered.length === 0) {
      postsGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 3rem 1rem;">
          <h3>No patterns or posts found</h3>
          <p>Try searching for a different keyword or category.</p>
        </div>
      `;
      return;
    }

    postsGrid.innerHTML = filtered.map(post => `
      <article class="card" data-category="${post.category}">
        <div class="card-img-wrapper">
          <a href="${fixPostUrl(post.slug || post.id)}">
            <img src="${fixImgSrc(post.thumbnail)}" alt="${post.title} thumbnail image" loading="lazy">
          </a>
        </div>
        <div class="card-body">
          <div class="card-meta">
            <span class="badge ${post.categoryBadgeClass}">${post.category}</span>
            <span>•</span>
            <span>${post.readTime}</span>
          </div>
          <h3 class="card-title">
            <a href="${fixPostUrl(post.slug || post.id)}">${post.title}</a>
          </h3>
          <p class="card-excerpt">${post.excerpt}</p>
          <div class="card-footer">
            <span style="font-size:0.8rem; color: var(--text-muted);">${post.date}</span>
            <a href="${fixPostUrl(post.slug || post.id)}" class="btn btn-outline btn-sm">Read Pattern ➔</a>
          </div>
        </div>
      </article>
    `).join('');
  }

  // Render Category Filter Buttons
  if (categoryContainer && window.CATEGORIES) {
    categoryContainer.innerHTML = window.CATEGORIES.map(cat => `
      <button class="btn btn-sm ${cat === activeCategory ? 'btn-primary' : 'btn-outline'}" data-cat="${cat}">
        ${cat}
      </button>
    `).join('');

    categoryContainer.addEventListener('click', (e) => {
      if (e.target.tagName === 'BUTTON') {
        activeCategory = e.target.getAttribute('data-cat');
        categoryContainer.querySelectorAll('button').forEach(b => {
          b.className = 'btn btn-sm ' + (b.getAttribute('data-cat') === activeCategory ? 'btn-primary' : 'btn-outline');
        });
        renderPosts();
      }
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderPosts();
    });
  }

  renderPosts();
}

/* 6. Single Post Template Renderer with Related Posts & Redirect */
function initSinglePostPage() {
  const postContainer = document.getElementById('singlePostContainer');
  if (!postContainer || !window.BLOG_POSTS) return;

  const urlParams = new URLSearchParams(window.location.search);
  const postId = urlParams.get('id');

  if (postId) {
    const matched = window.BLOG_POSTS.find(p => p.id === postId || p.slug === postId);
    if (matched) {
      window.location.replace(`posts/${matched.slug || matched.id}.html`);
      return;
    }
  }

  const post = window.BLOG_POSTS.find(p => p.id === postId) || window.BLOG_POSTS[0];

  // Get related posts (excluding current post)
  const relatedPosts = window.BLOG_POSTS.filter(p => p.id !== post.id).slice(0, 2);

  // Update page title and meta description
  document.title = `${post.title} | DigitalHavenStudioGl Crochet Blog`;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) {
    metaDesc.setAttribute('content', post.excerpt);
  }

  postContainer.innerHTML = `
    <!-- Breadcrumb Navigation -->
    <nav aria-label="Breadcrumb" class="breadcrumb" style="font-size:0.875rem; color:var(--text-muted); margin-bottom:var(--space-md);">
      <a href="../index.html">Home</a> &nbsp;/&nbsp; <a href="../blog/index.html">Blog</a> &nbsp;/&nbsp; <span>${post.category}</span>
    </nav>
    
    <!-- Post Header -->
    <header class="post-header" style="margin-bottom: var(--space-lg);">
      <span class="badge ${post.categoryBadgeClass}" style="margin-bottom:var(--space-xs);">${post.category}</span>
      <h1 class="post-title" style="margin-bottom: var(--space-sm);">${post.title}</h1>
      
      <div style="display:flex; align-items:center; gap:var(--space-sm); flex-wrap:wrap; font-size:0.875rem; color:var(--text-muted);">
        <div style="display:flex; align-items:center; gap:8px;">
          <img src="${post.authorAvatar}" alt="${post.author} portrait photo" style="width:36px; height:36px; border-radius:50%; object-fit:cover;">
          <span>By <strong>${post.author}</strong></span>
        </div>
        <span>•</span>
        <span>Published on ${post.date}</span>
        <span>•</span>
        <span>${post.readTime}</span>
      </div>
    </header>

    <!-- Featured Image with Alt Text -->
    <div class="post-featured-image" style="margin-bottom: var(--space-lg);">
      <img src="${fixImgSrc(post.thumbnail)}" alt="${post.title} featured preview photo" style="width:100%; max-height:480px; object-fit:cover;">
    </div>

    <!-- Formatted Post Body Content Area -->
    <div class="post-body-content" style="font-size: 1.05rem; line-height: 1.8;">
      ${post.contentHtml}
    </div>

    <!-- Social Share Buttons -->
    <div class="social-share-box" style="margin-top:var(--space-xl); padding-top:var(--space-md); border-top:1px solid var(--border-color); display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:var(--space-sm);">
      <span style="font-weight:600; font-family:var(--font-heading);">Share this pattern guide:</span>
      <div style="display:flex; gap:var(--space-2xs); flex-wrap:wrap;">
        <button onclick="sharePost('Pinterest')" class="btn btn-outline btn-sm">📌 Pinterest</button>
        <button onclick="sharePost('Facebook')" class="btn btn-outline btn-sm">👍 Facebook</button>
        <button onclick="copyPostLink()" class="btn btn-outline btn-sm">🔗 Copy Link</button>
      </div>
    </div>

    <!-- Related Posts Section at the bottom -->
    <section class="related-posts-section" style="margin-top: var(--space-2xl); padding-top: var(--space-lg); border-top: 2px dashed var(--border-color);">
      <h3 style="margin-bottom: var(--space-md); font-size: 1.4rem;">You Might Also Love</h3>
      <div class="grid grid-2">
        ${relatedPosts.map(rel => `
          <article class="card">
            <div class="card-img-wrapper">
              <a href="../blog/post-template.html?id=${rel.id}">
                <img src="${fixImgSrc(rel.thumbnail)}" alt="${rel.title} thumbnail image" loading="lazy">
              </a>
            </div>
            <div class="card-body">
              <div class="card-meta">
                <span class="badge ${rel.categoryBadgeClass}">${rel.category}</span>
                <span>•</span>
                <span>${rel.readTime}</span>
              </div>
              <h4 class="card-title">
                <a href="../blog/post-template.html?id=${rel.id}">${rel.title}</a>
              </h4>
              <p class="card-excerpt" style="font-size:0.875rem;">${rel.excerpt}</p>
              <div class="card-footer">
                <span style="font-size:0.8rem; color: var(--text-muted);">${rel.date}</span>
                <a href="../blog/post-template.html?id=${rel.id}" class="btn btn-outline btn-sm">Read Pattern ➔</a>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    </section>
  `;
}

/* Global Helpers */
function showToast(message) {
  let toast = document.querySelector('.toast-notification');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast-notification';
    document.body.appendChild(toast);
  }

  toast.textContent = message;
  toast.classList.add('show');

  setTimeout(() => {
    toast.classList.remove('show');
  }, 3500);
}

function sharePost(platform) {
  showToast(`Sharing to ${platform}... Link ready!`);
}

function copyPostLink() {
  navigator.clipboard.writeText(window.location.href);
  showToast('🔗 Pattern link copied to clipboard!');
}

/* 7. Shop Product Filtering & Grid Renderer */
function initShopPage() {
  const shopGrid = document.getElementById('shopProductsGrid');
  const categoryContainer = document.getElementById('shopCategoryFilters');
  const searchInput = document.getElementById('shopSearchInput');

  if (!shopGrid || !window.SHOP_PRODUCTS) return;

  let activeCategory = "All";
  let searchQuery = "";

  const categories = window.SHOP_CATEGORIES || ["All", "Amigurumi", "Baby Patterns", "Beginner Tips"];

  function renderProducts() {
    const filtered = window.SHOP_PRODUCTS.filter(product => {
      const matchCategory = activeCategory === "All" || product.category === activeCategory;
      const matchSearch = product.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          product.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCategory && matchSearch;
    });

    if (filtered.length === 0) {
      shopGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 3rem 1rem;">
          <h3>No patterns found in this category</h3>
          <p>Try switching categories or clearing your search.</p>
        </div>
      `;
      return;
    }

    shopGrid.innerHTML = filtered.map(product => `
      <article class="card product-card" data-category="${product.category}">
        <div class="card-img-wrapper">
          <a href="${product.etsyUrl}" target="_blank" rel="noopener noreferrer">
            <img src="${fixImgSrc(product.thumbnail)}" alt="${product.title} printable PDF pattern" loading="lazy">
          </a>
        </div>
        <div class="card-body">
          <div class="card-meta">
            <span class="badge ${product.categoryBadgeClass}">${product.category}</span>
          </div>
          <h3 class="card-title">
            <a href="${product.etsyUrl}" target="_blank" rel="noopener noreferrer">${product.title}</a>
          </h3>
          <p class="card-excerpt">${product.description}</p>
          <div class="card-footer" style="align-items: center;">
            <span class="product-price" style="font-weight: 700; font-size: 1.25rem; color: var(--primary-terracotta);">${product.price}</span>
            <a href="${product.etsyUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-etsy btn-sm">Buy on Etsy ↗</a>
          </div>
        </div>
      </article>
    `).join('');
  }

  // Render Category Filter Buttons
  if (categoryContainer) {
    categoryContainer.innerHTML = categories.map(cat => `
      <button class="btn btn-sm ${cat === activeCategory ? 'btn-primary' : 'btn-outline'}" data-cat="${cat}">
        ${cat}
      </button>
    `).join('');

    categoryContainer.addEventListener('click', (e) => {
      if (e.target.tagName === 'BUTTON') {
        activeCategory = e.target.getAttribute('data-cat');
        categoryContainer.querySelectorAll('button').forEach(b => {
          b.className = 'btn btn-sm ' + (b.getAttribute('data-cat') === activeCategory ? 'btn-primary' : 'btn-outline');
        });
        renderProducts();
      }
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderProducts();
    });
  }

  renderProducts();
}

/* 8. Interactive Pattern Tracker & Reading Utility Bar */
function initPatternTracker() {
  const roundItems = document.querySelectorAll('.post-body-content li.pattern-round-item');
  const progressFill = document.querySelector('.pattern-progress-fill');
  const progressText = document.querySelector('.pattern-progress-text');
  const btnPrint = document.getElementById('btnPrintPattern');
  const btnFontSmaller = document.getElementById('btnFontSmaller');
  const btnFontLarger = document.getElementById('btnFontLarger');
  const postBody = document.querySelector('.post-body-content');

  // Font Size Adjuster
  if (postBody && btnFontSmaller && btnFontLarger) {
    let currentFontSize = 1.05; // rem
    btnFontSmaller.addEventListener('click', () => {
      if (currentFontSize > 0.85) {
        currentFontSize -= 0.1;
        postBody.style.fontSize = `${currentFontSize}rem`;
      }
    });
    btnFontLarger.addEventListener('click', () => {
      if (currentFontSize < 1.4) {
        currentFontSize += 0.1;
        postBody.style.fontSize = `${currentFontSize}rem`;
      }
    });
  }

  // Print Handler
  if (btnPrint) {
    btnPrint.addEventListener('click', () => {
      window.print();
    });
  }

  if (roundItems.length === 0) return;

  const storageKey = 'pattern_progress_' + window.location.pathname.replace(/[^a-zA-Z0-9_-]/g, '');
  let completedIndices = [];

  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) completedIndices = JSON.parse(saved);
  } catch (e) {
    completedIndices = [];
  }

  function updateProgressUI() {
    const total = roundItems.length;
    const completedCount = completedIndices.length;
    const percentage = total > 0 ? Math.round((completedCount / total) * 100) : 0;

    if (progressFill) progressFill.style.width = `${percentage}%`;
    if (progressText) progressText.textContent = `${completedCount} of ${total} rounds (${percentage}%)`;
  }

  roundItems.forEach((item, index) => {
    if (completedIndices.includes(index)) {
      item.classList.add('completed');
    }

    item.addEventListener('click', (e) => {
      if (item.classList.contains('completed')) {
        item.classList.remove('completed');
        completedIndices = completedIndices.filter(i => i !== index);
      } else {
        item.classList.add('completed');
        if (!completedIndices.includes(index)) completedIndices.push(index);
      }

      try {
        localStorage.setItem(storageKey, JSON.stringify(completedIndices));
      } catch (err) {}

      updateProgressUI();
    });
  });

  updateProgressUI();
}

/* 9. Random Related Posts Generator for "You Might Also Love" section */
function initRandomRelatedPosts() {
  const relatedGrid = document.querySelector('.related-posts-section .grid');
  if (!relatedGrid || !window.BLOG_POSTS || window.BLOG_POSTS.length <= 1) return;

  // Determine current post ID/slug from URL or path
  const currentPath = window.location.pathname;
  let currentSlug = '';
  const match = currentPath.match(/\/posts\/([^\/.]+)\.html/);
  if (match) {
    currentSlug = match[1];
  } else {
    const urlParams = new URLSearchParams(window.location.search);
    currentSlug = urlParams.get('id') || '';
  }

  // Filter out current post
  const availablePosts = window.BLOG_POSTS.filter(p => p.id !== currentSlug && p.slug !== currentSlug);

  // Shuffle available posts randomly
  const shuffled = [...availablePosts].sort(() => Math.random() - 0.5);
  const randomTwo = shuffled.slice(0, 2);

  // Render 2 random cards
  relatedGrid.innerHTML = randomTwo.map(rel => `
    <article class="card">
      <div class="card-img-wrapper">
        <a href="${fixPostUrl(rel.slug || rel.id)}">
          <img src="${fixImgSrc(rel.rawThumbnail || rel.thumbnail)}" alt="${rel.title} thumbnail image" loading="lazy">
        </a>
      </div>
      <div class="card-body">
        <div class="card-meta">
          <span class="badge ${rel.categoryBadgeClass || 'badge-terracotta'}">${rel.category}</span>
          <span>•</span>
          <span>${rel.readTime}</span>
        </div>
        <h4 class="card-title">
          <a href="${fixPostUrl(rel.slug || rel.id)}">${rel.title}</a>
        </h4>
        <p class="card-excerpt" style="font-size:0.875rem;">${rel.excerpt}</p>
        <div class="card-footer">
          <span style="font-size:0.8rem; color: var(--text-muted);">${rel.date}</span>
          <a href="${fixPostUrl(rel.slug || rel.id)}" class="btn btn-outline btn-sm">Read Pattern ➔</a>
        </div>
      </div>
    </article>
  `).join('');
}


