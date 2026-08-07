const fs = require('fs');
const path = require('path');

const POSTS_DIR = path.join(__dirname, '../blog/posts');
const PRODUCTS_DIR = path.join(__dirname, '../shop/products');
const BLOG_INDEX_PATH = path.join(__dirname, '../blog/index.html');
const SHOP_PAGE_PATH = path.join(__dirname, '../shop.html');
const BLOG_DATA_PATH = path.join(__dirname, '../assets/js/blog-data.js');
const SHOP_DATA_PATH = path.join(__dirname, '../assets/js/shop-data.js');

// Category to Badge mapping
const BADGE_MAP = {
  'Amigurumi': 'badge-terracotta',
  'Baby Patterns': 'badge-rose',
  'Beginner Tips': 'badge-sage'
};

// Improved YAML frontmatter parser handling multiline block scalars (>- , |-, >, |)
function parseMarkdownFile(filepath) {
  const content = fs.readFileSync(filepath, 'utf8');
  const frontmatterMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);

  if (!frontmatterMatch) {
    throw new Error(`Invalid frontmatter in file: ${filepath}`);
  }

  const yamlRaw = frontmatterMatch[1];
  const bodyMarkdown = frontmatterMatch[2];

  const metadata = {};
  const lines = yamlRaw.split(/\r?\n/);
  let currentKey = null;
  let currentValLines = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const colonIdx = line.indexOf(':');

    // Check if line starts a new key (no leading indentation)
    if (colonIdx !== -1 && !line.startsWith(' ') && !line.startsWith('\t')) {
      if (currentKey) {
        let joined = currentValLines.join(' ').trim();
        if ((joined.startsWith('"') && joined.endsWith('"')) || (joined.startsWith("'") && joined.endsWith("'"))) {
          joined = joined.slice(1, -1);
        }
        metadata[currentKey] = joined;
      }

      currentKey = line.slice(0, colonIdx).trim();
      let val = line.slice(colonIdx + 1).trim();
      if (val === '>-' || val === '|-' || val === '>' || val === '|') {
        currentValLines = [];
      } else {
        currentValLines = [val];
      }
    } else if (currentKey && (line.startsWith(' ') || line.startsWith('\t') || line.trim() === '')) {
      if (line.trim()) {
        currentValLines.push(line.trim());
      }
    }
  }

  if (currentKey) {
    let joined = currentValLines.join(' ').trim();
    if ((joined.startsWith('"') && joined.endsWith('"')) || (joined.startsWith("'") && joined.endsWith("'"))) {
      joined = joined.slice(1, -1);
    }
    metadata[currentKey] = joined;
  }

  // Clean and fallback excerpt if empty or symbol
  if (!metadata.excerpt || metadata.excerpt === '>-' || metadata.excerpt === '|-' || metadata.excerpt === '>' || metadata.excerpt === '|') {
    const cleanBody = bodyMarkdown.replace(/^[#*`\s-]+/gm, '').replace(/\s+/g, ' ').trim();
    metadata.excerpt = cleanBody.slice(0, 150) + '...';
  }

  return { metadata, bodyMarkdown };
}

// Convert basic markdown formatting to HTML
function markdownToHtml(md) {
  let html = md.trim();

  // Normalize multi-line pattern round items before parsing
  html = html.replace(/[*|-]\s*\*\*Rnds?\s*([^:]+):\*\*\s*[\r\n]+\s*([^\r\n]+)\s*[\r\n]+\s*\*\*?\(([0-9]+)\)\*\*?/gi, '- **Rnd $1:** $2 **($3)**');
  html = html.replace(/[*|-]\s*\*\*Rnds?\s*([^:]+):\*\*\s*[\r\n]+\s*([^\r\n]+)/gi, '- **Rnd $1:** $2');

  // Headings
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

  // Inline formatting
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
  html = html.replace(/`(.*?)`/g, '<code>$1</code>');

  // Convert Markdown images ![alt](url) to HTML <img>
  html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (match, alt, src) => {
    let cleanSrc = src.trim();
    if (!cleanSrc.startsWith('http://') && !cleanSrc.startsWith('https://')) {
      if (cleanSrc.startsWith('/')) cleanSrc = cleanSrc.slice(1);
      cleanSrc = cleanSrc.replace(/^(\.\.\/)+/, '');
      cleanSrc = '../../' + cleanSrc;
    }
    return `<img src="${cleanSrc}" alt="${alt}" loading="lazy" style="max-width:100%; height:auto; margin:1.5rem 0; border-radius:12px; box-shadow: 0 4px 15px rgba(0,0,0,0.08);">`;
  });

  // Convert Markdown links [text](url) to HTML <a>
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

  // Stitch count badges formatting: <strong>(12)</strong> or (12) -> <span class="stitch-count-badge">12 sts</span>
  html = html.replace(/<strong>\(([0-9]+)\)<\/strong>/g, '<span class="stitch-count-badge">$1 sts</span>');
  html = html.replace(/\(([0-9]+)\)/g, '<span class="stitch-count-badge">$1 sts</span>');
  html = html.replace(/<strong>([0-9]+)\s*sts?<\/strong>/gi, '<span class="stitch-count-badge">$1 sts</span>');

  // Unordered/Ordered lists with pattern round detection
  html = html.replace(/^\- (.*$)/gim, (match, content) => {
    if (content.includes('Rnd') || content.includes('Rnds') || content.includes('Row') || content.includes('Round')) {
      return `<li class="pattern-round-item"><div class="pattern-checkbox"></div><div class="pattern-round-text">${content}</div></li>`;
    }
    return `<li>${content}</li>`;
  });

  html = html.replace(/^\d+\. (.*$)/gim, (match, content) => {
    if (content.includes('Rnd') || content.includes('Rnds') || content.includes('Row') || content.includes('Round')) {
      return `<li class="pattern-round-item"><div class="pattern-checkbox"></div><div class="pattern-round-text">${content}</div></li>`;
    }
    return `<li>${content}</li>`;
  });

  html = html.replace(/(<li.*<\/li>)/gim, '<ul>$1</ul>');
  html = html.replace(/<\/ul>\s*<ul>/g, '');

  // Paragraphs
  const paragraphs = html.split(/\n\s*\n/);
  const formattedParagraphs = paragraphs.map(p => {
    p = p.trim();
    if (!p) return '';
    if (p.startsWith('<h3>') || p.startsWith('<h2>') || p.startsWith('<h1>') || p.startsWith('<ul>') || p.startsWith('<ol>') || p.startsWith('<div') || p.startsWith('<img')) {
      return p;
    }
    return `<p>${p}</p>`;
  });

  let resultHtml = formattedParagraphs.filter(Boolean).join('\n\n');

  // Insert in-content ad container after 2nd paragraph
  const pMatches = [...resultHtml.matchAll(/<\/p>/g)];
  if (pMatches.length >= 2) {
    const insertPos = pMatches[1].index + 4;
    const adCode = `\n\n<div class="ad-slot-container ad-slot-incontent" data-ad-client="ca-pub-XXXXXXXXXX" data-ad-slot="3333333333">
  <span class="ad-slot-label">Advertisement</span>
  <div class="ad-slot-placeholder-text">AdSense In-Content Banner (300x250 / Responsive)</div>
</div>\n\n`;
    resultHtml = resultHtml.slice(0, insertPos) + adCode + resultHtml.slice(insertPos);
  }

  return resultHtml;
}


// Format date string
function formatDate(dateStr) {
  if (!dateStr) return 'August 2026';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

// Global image path normalizer
function normalizeImgPath(rawImg) {
  if (!rawImg) return 'assets/images/hero-studio.png';
  let clean = rawImg.trim();
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;

  clean = clean.replace(/^(\/|\.\.\/)+/, '');

  if (!clean.startsWith('assets/images/')) {
    if (clean.startsWith('uploads/')) {
      clean = 'assets/images/' + clean;
    } else {
      clean = 'assets/images/uploads/' + clean;
    }
  }

  return clean;
}

// Helper to normalize image paths for blog post pages (blog/posts/ -> ../../assets/images/...)
function resolvePostImgPath(rawImg) {
  const clean = normalizeImgPath(rawImg);
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;
  return '../../' + clean;
}

// Generate single post HTML page following post-template.html structure
function generatePostHtml(post, allPosts) {
  const badgeClass = BADGE_MAP[post.category] || 'badge-terracotta';
  const relatedPosts = allPosts.filter(p => p.id !== post.id).sort(() => Math.random() - 0.5).slice(0, 2);

  const imgPath = resolvePostImgPath(post.rawThumbnail);

  const etsyCalloutHtml = post.related_pattern_name ? `
    <div class="etsy-callout">
      <img src="${imgPath}" alt="${post.related_pattern_name}" class="etsy-callout-img">
      <div class="etsy-callout-content">
        <h4>${post.related_pattern_name}</h4>
        <p>Get the instant digital download ad-free printable PDF on our Etsy store!</p>
        <div>
          <span class="etsy-callout-price">$4.99</span>
          <a href="${post.related_pattern_url || 'https://www.etsy.com/shop/DigitalHavenStudioGl'}" target="_blank" rel="noopener noreferrer" class="btn btn-etsy btn-sm">Shop on Etsy ↗</a>
        </div>
      </div>
    </div>
  ` : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${post.title} | DigitalHavenStudioGl</title>
  <meta name="description" content="${post.excerpt}">
  <meta name="keywords" content="${post.category.toLowerCase()}, crochet pattern, amigurumi tutorial, Etsy crochet PDF">
  
  <!-- Open Graph Meta Tags -->
  <meta property="og:type" content="article">
  <meta property="og:title" content="${post.title}">
  <meta property="og:description" content="${post.excerpt}">
  <meta property="og:image" content="${imgPath}">

  <!-- Stylesheet -->
  <link rel="stylesheet" href="../../assets/css/style.css">
  <script src="https://identity.netlify.com/v1/netlify-identity-widget.js"></script>
</head>
<body>

  <!-- Announcement Bar -->
  <div class="announcement-bar">
    ✨ Free Crochet Tutorials & Printable Etsy PDFs | <a href="https://www.etsy.com/shop/DigitalHavenStudioGl" target="_blank" rel="noopener noreferrer">Shop Etsy Patterns ↗</a>
  </div>

  <!-- Header Nav Component -->
  <header class="site-header">
    <div class="container nav-wrapper">
      <a href="../../index.html" class="nav-brand">
        <div class="nav-brand-icon">🧶</div>
        <span>DigitalHaven<span class="brand-accent">StudioGl</span></span>
      </a>

      <ul class="nav-menu">
        <li><a href="../../index.html" class="nav-link">Home</a></li>
        <li><a href="../index.html" class="nav-link active">Blog</a></li>
        <li><a href="../../shop.html" class="nav-link">Shop</a></li>
        <li><a href="../../about.html" class="nav-link">About</a></li>
        <li><a href="../../contact.html" class="nav-link">Contact</a></li>
      </ul>

      <div class="nav-cta">
        <button class="mobile-toggle" id="mobileToggle" aria-label="Open mobile menu">☰</button>
      </div>
    </div>
  </header>

  <!-- Mobile Navigation Drawer -->
  <div class="mobile-drawer-backdrop" id="drawerBackdrop"></div>
  <div class="mobile-nav-drawer" id="mobileDrawer">
    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 2rem;">
      <a href="../../index.html" class="nav-brand" style="font-size: 1.2rem;">
        <span>DigitalHaven<span class="brand-accent">StudioGl</span></span>
      </a>
      <button id="closeDrawer" style="background:none; border:none; font-size:1.5rem; cursor:pointer; color:var(--text-heading);">✕</button>
    </div>
    <ul style="list-style: none; display: flex; flex-direction: column; gap: 1rem;">
      <li><a href="../../index.html" class="nav-link">Home</a></li>
      <li><a href="../index.html" class="nav-link active">Blog & Tutorials</a></li>
      <li><a href="../../shop.html" class="nav-link">Shop Patterns</a></li>
      <li><a href="../../about.html" class="nav-link">About the Maker</a></li>
      <li><a href="../../contact.html" class="nav-link">Contact</a></li>
      <li><a href="../../privacy-policy.html" class="nav-link">Privacy Policy</a></li>
      <li><a href="../../terms.html" class="nav-link">Terms of Service</a></li>
    </ul>
  </div>

  <!-- Reserved Leaderboard Ad Container -->
  <div class="container">
    <div class="ad-slot-container ad-slot-header" data-ad-client="ca-pub-XXXXXXXXXX" data-ad-slot="1234567890">
      <span class="ad-slot-label">Advertisement</span>
      <div class="ad-slot-placeholder-text">AdSense Header Leaderboard Unit (728x90 / 320x50 Responsive)</div>
    </div>
  </div>

  <main class="main-content">
    <div class="container">
      <div class="layout-with-sidebar">
        
        <!-- Main Post Article Content -->
        <article class="card" style="padding: var(--space-xl); background: var(--bg-surface);">
          <nav aria-label="Breadcrumb" class="breadcrumb" style="font-size:0.875rem; color:var(--text-muted); margin-bottom:var(--space-md);">
            <a href="../../index.html">Home</a> &nbsp;/&nbsp; <a href="../index.html">Blog</a> &nbsp;/&nbsp; <span>${post.category}</span>
          </nav>

          <header class="post-header" style="margin-bottom: var(--space-lg);">
            <span class="badge ${badgeClass}" style="margin-bottom:var(--space-xs);">${post.category}</span>
            <h1 class="post-title" style="margin-bottom: var(--space-sm);">${post.title}</h1>
            
            <div style="display:flex; align-items:center; gap:var(--space-sm); flex-wrap:wrap; font-size:0.875rem; color:var(--text-muted);">
              <div style="display:flex; align-items:center; gap:8px;">
                <img src="../../assets/images/maker-portrait.png" alt="Emma Haven portrait" style="width:36px; height:36px; border-radius:50%; object-fit:cover;">
                <span>By <strong>Emma Haven</strong></span>
              </div>
              <span>•</span>
              <span>Published on ${post.date}</span>
              <span>•</span>
              <span>${post.readTime}</span>
            </div>
          </header>

          <div class="post-featured-image" style="margin-bottom: var(--space-lg);">
            <img src="${imgPath}" alt="${post.title} preview" style="width:100%; max-height:480px; object-fit:cover;">
          </div>

          <!-- Pattern Quick Info Banner -->
          <div class="pattern-quick-info">
            <div class="pattern-info-item">
              <span class="pattern-info-label">Skill Level</span>
              <span class="pattern-info-value">Easy / Beginner</span>
            </div>
            <div class="pattern-info-item">
              <span class="pattern-info-label">Hook Size</span>
              <span class="pattern-info-value">3.5 mm (E-4)</span>
            </div>
            <div class="pattern-info-item">
              <span class="pattern-info-label">Yarn Weight</span>
              <span class="pattern-info-value">Worsted (Weight 4)</span>
            </div>
            <div class="pattern-info-item">
              <span class="pattern-info-label">Est. Time</span>
              <span class="pattern-info-value">2 – 3 Hours</span>
            </div>
          </div>

          <!-- Pattern Reading Utility & Progress Toolbar -->
          <div class="pattern-toolbar">
            <div class="pattern-toolbar-group">
              <button class="btn-pattern-action" id="btnPrintPattern">🖨️ Print Pattern</button>
              <button class="btn-pattern-action" id="btnFontSmaller" title="Decrease font size">A-</button>
              <button class="btn-pattern-action" id="btnFontLarger" title="Increase font size">A+</button>
            </div>
            <div class="pattern-progress-bar-wrapper">
              <div class="pattern-progress-track">
                <div class="pattern-progress-fill"></div>
              </div>
              <span class="pattern-progress-text">0 of 0 rounds completed</span>
            </div>
          </div>

          <div class="post-body-content" style="font-size: 1.05rem; line-height: 1.8;">
            ${post.contentHtml}
            ${etsyCalloutHtml}
          </div>

          <div class="social-share-box" style="margin-top:var(--space-xl); padding-top:var(--space-md); border-top:1px solid var(--border-color); display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:var(--space-sm);">
            <span style="font-weight:600; font-family:var(--font-heading);">Share this pattern guide:</span>
            <div style="display:flex; gap:var(--space-2xs); flex-wrap:wrap;">
              <button onclick="sharePost('Pinterest')" class="btn btn-outline btn-sm">📌 Pinterest</button>
              <button onclick="sharePost('Facebook')" class="btn btn-outline btn-sm">👍 Facebook</button>
              <button onclick="copyPostLink()" class="btn btn-outline btn-sm">🔗 Copy Link</button>
            </div>
          </div>

          <!-- Related Posts Section -->
          <section class="related-posts-section" style="margin-top: var(--space-2xl); padding-top: var(--space-lg); border-top: 2px dashed var(--border-color);">
            <h3 style="margin-bottom: var(--space-md); font-size: 1.4rem;">You Might Also Love</h3>
            <div class="grid grid-2">
              ${relatedPosts.map(rel => {
                let relImg = rel.thumbnail || 'assets/images/hero-studio.png';
                if (relImg.startsWith('/')) relImg = relImg.slice(1);
                if (!relImg.startsWith('../')) relImg = '../../' + relImg;
                return `
                <article class="card">
                  <div class="card-img-wrapper">
                    <a href="${rel.slug}.html">
                      <img src="${relImg}" alt="${rel.title}" loading="lazy">
                    </a>
                  </div>
                  <div class="card-body">
                    <div class="card-meta">
                      <span class="badge ${BADGE_MAP[rel.category] || 'badge-terracotta'}">${rel.category}</span>
                      <span>•</span>
                      <span>${rel.readTime}</span>
                    </div>
                    <h4 class="card-title">
                      <a href="${rel.slug}.html">${rel.title}</a>
                    </h4>
                    <p class="card-excerpt" style="font-size:0.875rem;">${rel.excerpt}</p>
                    <div class="card-footer">
                      <span style="font-size:0.8rem; color: var(--text-muted);">${rel.date}</span>
                      <a href="${rel.slug}.html" class="btn btn-outline btn-sm">Read Pattern ➔</a>
                    </div>
                  </div>
                </article>
              `}).join('')}
            </div>
          </section>
        </article>

        <!-- Sidebar -->
        <aside>
          <div class="card" style="padding: var(--space-md); margin-bottom: var(--space-md); text-align: center;">
            <img src="../../assets/images/maker-portrait.png" alt="Emma Haven" style="width: 100px; height: 100px; border-radius: 50%; object-fit: cover; margin: 0 auto var(--space-xs) auto;" loading="lazy">
            <h4 style="margin-bottom: var(--space-3xs);">Hi, I'm Emma! 🧶</h4>
            <p style="font-size: 0.875rem; color: var(--text-muted); margin-bottom: var(--space-xs);">Designer behind DigitalHavenStudioGl. I share peaceful crochet tutorials and boho patterns.</p>
            <a href="../../about.html" class="btn btn-outline btn-sm">Read My Story ➔</a>
          </div>

          <div class="ad-slot-container ad-slot-sidebar" data-ad-client="ca-pub-XXXXXXXXXX" data-ad-slot="5555555555">
            <span class="ad-slot-label">Advertisement</span>
            <div class="ad-slot-placeholder-text">AdSense Sidebar Unit (300x250 Medium Rectangle)</div>
          </div>

          <div class="card" style="padding: var(--space-md); margin-bottom: var(--space-md);">
            <h4 style="margin-bottom: var(--space-xs);">Browse Categories</h4>
            <ul style="list-style: none;">
              <li style="padding: 6px 0; border-bottom: 1px solid var(--border-color-light);"><a href="../index.html" style="color:var(--text-body); font-weight:500;">🧸 Amigurumi Patterns</a></li>
              <li style="padding: 6px 0; border-bottom: 1px solid var(--border-color-light);"><a href="../index.html" style="color:var(--text-body); font-weight:500;">👶 Baby Blankets</a></li>
              <li style="padding: 6px 0; border-bottom: 1px solid var(--border-color-light);"><a href="../index.html" style="color:var(--text-body); font-weight:500;">💡 Beginner Tutorials</a></li>
              <li style="padding: 6px 0;"><a href="../index.html" style="color:var(--text-body); font-weight:500;">✨ Free Patterns</a></li>
            </ul>
          </div>

          <!-- Materials & Abbreviations Sidebar Card -->
          <div class="card" style="padding: var(--space-md); background: #FAF7F2; border-color: #E6DFD5; margin-bottom: var(--space-md);">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 0.8rem;">
              <span style="font-size: 1.3rem;">🧶</span>
              <h4 style="margin: 0; color: var(--text-heading); font-size: 1.1rem;">Materials & Guide</h4>
            </div>
            
            <h5 style="font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--primary-terracotta); margin-bottom: 0.4rem; font-weight: 700;">Essential Materials</h5>
            <ul style="font-size: 0.85rem; color: var(--text-body); padding-left: 1.1rem; margin-bottom: 1rem; line-height: 1.6;">
              ${post.materials_list ? post.materials_list.split('\n').filter(Boolean).map(m => `<li>${m.replace(/^[-\s*]+/, '')}</li>`).join('') : `
                <li>Worsted Weight Yarn</li>
                <li>3.5 mm (E-4) Crochet Hook</li>
                <li>Safety Eyes & Polyester Stuffing</li>
                <li>Stitch Marker & Tapestry Needle</li>
              `}
            </ul>

            <h5 style="font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--primary-terracotta); margin-bottom: 0.4rem; font-weight: 700;">Stitch Abbreviations</h5>
            <div style="display: flex; flex-wrap: wrap; gap: 6px; font-size: 0.78rem;">
              <code style="background: #EFE8DD; padding: 3px 7px; border-radius: 4px; color: var(--text-heading); font-family: monospace;">MR: Magic Ring</code>
              <code style="background: #EFE8DD; padding: 3px 7px; border-radius: 4px; color: var(--text-heading); font-family: monospace;">sc: Single Crochet</code>
              <code style="background: #EFE8DD; padding: 3px 7px; border-radius: 4px; color: var(--text-heading); font-family: monospace;">inc: Increase</code>
              <code style="background: #EFE8DD; padding: 3px 7px; border-radius: 4px; color: var(--text-heading); font-family: monospace;">dec: Decrease</code>
              <code style="background: #EFE8DD; padding: 3px 7px; border-radius: 4px; color: var(--text-heading); font-family: monospace;">sl st: Slip Stitch</code>
              <code style="background: #EFE8DD; padding: 3px 7px; border-radius: 4px; color: var(--text-heading); font-family: monospace;">ch: Chain</code>
            </div>
          </div>
        </aside>

      </div>

      <section class="newsletter-section" style="margin-top: var(--space-xl);">
        <div class="newsletter-content">
          <span style="font-size: 2rem;">💌</span>
          <h2 class="newsletter-title">Join Our Cozy Crochet Club</h2>
          <p class="newsletter-text">Subscribe to get new free pattern releases, Etsy discount coupons, and weekend stitching guides!</p>
          <form class="newsletter-form">
            <input type="email" class="newsletter-input" placeholder="Enter your email address..." required>
            <button type="submit" class="btn btn-primary">Subscribe Free</button>
          </form>
        </div>
      </section>

    </div>
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <h3>DigitalHavenStudioGl</h3>
          <p>Creating cozy, beginner-friendly crochet patterns, step-by-step video tutorials, and modern boho handmade inspiration.</p>
        </div>
        <div>
          <h4 class="footer-title">Navigation</h4>
          <ul class="footer-links">
            <li><a href="../../index.html">Home</a></li>
            <li><a href="../index.html">Blog Tutorials</a></li>
            <li><a href="../../shop.html">Pattern Shop</a></li>
            <li><a href="../../about.html">About the Maker</a></li>
            <li><a href="../../contact.html">Contact Us</a></li>
          </ul>
        </div>
        <div>
          <h4 class="footer-title">Legal & Policies</h4>
          <ul class="footer-links">
            <li><a href="../../privacy-policy.html">Privacy Policy</a></li>
            <li><a href="../../terms.html">Terms of Service</a></li>
            <li><a href="../../contact.html">Pattern Support</a></li>
          </ul>
        </div>
        <div>
          <h4 class="footer-title">Join Newsletter</h4>
          <form class="newsletter-form" style="display: flex; flex-direction: column; gap: 0.5rem;">
            <input type="email" class="newsletter-input" placeholder="Enter your email address..." required style="background: rgba(255,255,255,0.1); border-color: rgba(255,255,255,0.2); color: #FFFFFF; font-size: 0.85rem; padding: 0.65rem 0.9rem;">
            <button type="submit" class="btn btn-primary btn-sm" style="font-size: 0.85rem; padding: 0.65rem 0.9rem;">Subscribe Free</button>
          </form>
        </div>
      </div>
      <div class="footer-bottom">
        <div>© 2026 DigitalHavenStudioGl. All rights reserved.</div>
      </div>
    </div>
  </footer>

  <script src="../../assets/js/blog-data.js"></script>
  <script src="../../assets/js/main.js"></script>
  <script src="../../assets/js/email-signup.js"></script>
</body>
</html>`;
}

// Build 1: Blog Posts
function buildBlogPosts() {
  if (!fs.existsSync(POSTS_DIR)) {
    fs.mkdirSync(POSTS_DIR, { recursive: true });
  }

  const files = fs.readdirSync(POSTS_DIR).filter(file => file.endsWith('.md'));
  const posts = [];
  const validHtmlFiles = new Set();

  files.forEach(file => {
    const filepath = path.join(POSTS_DIR, file);
    const { metadata, bodyMarkdown } = parseMarkdownFile(filepath);

    const slug = metadata.slug || file.replace(/\.md$/, '');
    const wordCount = bodyMarkdown.split(/\s+/).length;
    const readTime = `${Math.max(1, Math.ceil(wordCount / 180))} min read`;

    const cleanImg = normalizeImgPath(metadata.thumbnail);

    const postObj = {
      id: slug,
      slug: slug,
      title: metadata.title || 'Untitled Post',
      category: metadata.category || 'Amigurumi',
      categoryBadgeClass: BADGE_MAP[metadata.category] || 'badge-terracotta',
      date: formatDate(metadata.date),
      readTime: readTime,
      author: 'Emma Haven',
      authorAvatar: '../../assets/images/maker-portrait.png',
      rawThumbnail: cleanImg,
      thumbnail: '../' + cleanImg,
      excerpt: metadata.excerpt || '',
      featured: true,
      contentHtml: markdownToHtml(bodyMarkdown),
      related_pattern_name: metadata.related_pattern_name || '',
      related_pattern_url: metadata.related_pattern_url || ''
    };

    posts.push(postObj);

    // Generate individual HTML post file
    const htmlOutput = generatePostHtml(postObj, posts);
    const htmlFilename = `${slug}.html`;
    const htmlFilePath = path.join(POSTS_DIR, htmlFilename);
    fs.writeFileSync(htmlFilePath, htmlOutput, 'utf8');
    validHtmlFiles.add(htmlFilename);
    console.log(`Generated HTML post page: blog/posts/${htmlFilename}`);
  });

  // Clean up any deleted HTML post files
  const existingHtmlFiles = fs.readdirSync(POSTS_DIR).filter(file => file.endsWith('.html'));
  existingHtmlFiles.forEach(htmlFile => {
    if (!validHtmlFiles.has(htmlFile)) {
      fs.unlinkSync(path.join(POSTS_DIR, htmlFile));
      console.log(`Cleaned up deleted post HTML page: blog/posts/${htmlFile}`);
    }
  });

  // Write assets/js/blog-data.js
  const blogDataContent = `/**
 * DigitalHavenStudioGl - Blog Repository & Database
 * Auto-generated by scripts/build-posts.js from Decap CMS markdown files in blog/posts/
 */

window.BLOG_POSTS = ${JSON.stringify(posts, null, 2)};

window.CATEGORIES = ["All", "Amigurumi", "Baby Patterns", "Beginner Tips"];
`;

  fs.writeFileSync(BLOG_DATA_PATH, blogDataContent, 'utf8');
  console.log(`Updated assets/js/blog-data.js with ${posts.length} posts.`);

  // Update blog/index.html static cards preview grid
  if (fs.existsSync(BLOG_INDEX_PATH)) {
    let blogIndexHtml = fs.readFileSync(BLOG_INDEX_PATH, 'utf8');
    const cardsHtml = posts.map(post => `
        <article class="card" data-category="${post.category}">
          <div class="card-img-wrapper">
            <a href="posts/${post.slug}.html">
              <img src="../${post.rawThumbnail}" alt="${post.title} thumbnail image" loading="lazy">
            </a>
          </div>
          <div class="card-body">
            <div class="card-meta">
              <span class="badge ${post.categoryBadgeClass}">${post.category}</span>
              <span>•</span>
              <span>${post.readTime}</span>
            </div>
            <h3 class="card-title">
              <a href="posts/${post.slug}.html">${post.title}</a>
            </h3>
            <p class="card-excerpt">${post.excerpt}</p>
            <div class="card-footer">
              <span style="font-size:0.8rem; color: var(--text-muted);">${post.date}</span>
              <a href="posts/${post.slug}.html" class="btn btn-outline btn-sm">Read Pattern ➔</a>
            </div>
          </div>
        </article>
    `).join('\n');

    const gridRegex = /(<div id="blogPostsGrid"[^>]*>)([\s\S]*?)(<\/div>\s*<!-- Featured Etsy Pattern Callout Box -->)/i;
    if (gridRegex.test(blogIndexHtml)) {
      blogIndexHtml = blogIndexHtml.replace(gridRegex, `$1\n${cardsHtml}\n      $3`);
      fs.writeFileSync(BLOG_INDEX_PATH, blogIndexHtml, 'utf8');
      console.log('Updated blog/index.html static card grid.');
    }
  }

  // Update root index.html static cards preview grid
  const ROOT_INDEX_PATH = path.join(__dirname, '../index.html');
  if (fs.existsSync(ROOT_INDEX_PATH)) {
    let rootIndexHtml = fs.readFileSync(ROOT_INDEX_PATH, 'utf8');
    const rootCardsHtml = posts.slice(0, 4).map(post => `
            <article class="card">
              <div class="card-img-wrapper">
                <a href="blog/posts/${post.slug}.html">
                  <img src="${post.rawThumbnail}" alt="${post.title} thumbnail image" loading="lazy">
                </a>
              </div>
              <div class="card-body">
                <div class="card-meta">
                  <span class="badge ${post.categoryBadgeClass}">${post.category}</span>
                  <span>•</span>
                  <span>${post.readTime}</span>
                </div>
                <h3 class="card-title">
                  <a href="blog/posts/${post.slug}.html">${post.title}</a>
                </h3>
                <p class="card-excerpt">${post.excerpt}</p>
                <div class="card-footer">
                  <span style="font-size:0.8rem; color: var(--text-muted);">${post.date}</span>
                  <a href="blog/posts/${post.slug}.html" class="btn btn-outline btn-sm">Read Pattern ➔</a>
                </div>
              </div>
            </article>
    `).join('\n');

    const rootGridRegex = /(<!-- Grid of 4 Blog Post Cards -->\s*<div class="grid grid-2">)([\s\S]*?)(<\/div>\s*<\/section>\s*<!-- Featured Etsy Shop Patterns Section -->)/i;
    if (rootGridRegex.test(rootIndexHtml)) {
      rootIndexHtml = rootIndexHtml.replace(rootGridRegex, `$1\n${rootCardsHtml}\n          $3`);
      fs.writeFileSync(ROOT_INDEX_PATH, rootIndexHtml, 'utf8');
      console.log('Updated root index.html static card grid.');
    }
  }
}

// Build 2: Shop Products
function buildShopProducts() {
  if (!fs.existsSync(PRODUCTS_DIR)) {
    fs.mkdirSync(PRODUCTS_DIR, { recursive: true });
  }

  const files = fs.readdirSync(PRODUCTS_DIR).filter(file => file.endsWith('.md'));
  const products = [];

  files.forEach(file => {
    const filepath = path.join(PRODUCTS_DIR, file);
    const { metadata } = parseMarkdownFile(filepath);

    const slug = metadata.slug || file.replace(/\.md$/, '');
    const cleanImg = normalizeImgPath(metadata.thumbnail);

    const productObj = {
      id: slug,
      title: metadata.title || 'Untitled Product',
      category: metadata.category || 'Amigurumi',
      categoryBadgeClass: BADGE_MAP[metadata.category] || 'badge-terracotta',
      price: metadata.price || '$4.99',
      etsyUrl: metadata.etsy_url || 'https://www.etsy.com/shop/DigitalHavenStudioGl',
      thumbnail: cleanImg,
      description: metadata.description || ''
    };

    products.push(productObj);
  });

  // Write assets/js/shop-data.js
  const shopDataContent = `/**
 * DigitalHavenStudioGl - Shop Products Repository
 * Auto-generated by scripts/build-posts.js from Decap CMS markdown files in shop/products/
 */

window.SHOP_PRODUCTS = ${JSON.stringify(products, null, 2)};

window.SHOP_CATEGORIES = ["All", "Amigurumi", "Baby Patterns", "Beginner Tips"];
`;

  fs.writeFileSync(SHOP_DATA_PATH, shopDataContent, 'utf8');
  console.log(`Updated assets/js/shop-data.js with ${products.length} products.`);

  // Update shop.html static product grid
  if (fs.existsSync(SHOP_PAGE_PATH)) {
    let shopHtml = fs.readFileSync(SHOP_PAGE_PATH, 'utf8');
    const productCardsHtml = products.map(product => `
        <article class="card product-card" data-category="${product.category}">
          <div class="card-img-wrapper">
            <a href="${product.etsyUrl}" target="_blank" rel="noopener noreferrer">
              <img src="${product.thumbnail}" alt="${product.title} printable PDF pattern" loading="lazy">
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
    `).join('\n');

    const gridRegex = /(<div id="shopProductsGrid"[^>]*>)([\s\S]*?)(<\/div>\s*<!-- Etsy Shop Highlight Section -->)/i;
    if (gridRegex.test(shopHtml)) {
      shopHtml = shopHtml.replace(gridRegex, `$1\n${productCardsHtml}\n      $3`);
      fs.writeFileSync(SHOP_PAGE_PATH, shopHtml, 'utf8');
      console.log('Updated shop.html static product grid.');
    }
  }
}

try {
  buildBlogPosts();
  buildShopProducts();
  console.log('Site build completed successfully!');
} catch (err) {
  console.error('Error during site build:', err);
  process.exit(1);
}
