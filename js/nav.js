// ===== SFAC LOST & FOUND — SHARED MOBILE NAV & PWA =====
// Injected on every page. Handles:
//   - Bottom navigation bar
//   - Side drawer (hamburger menu)
//   - PWA install banner
//   - Service worker registration

(function () {
  'use strict';

  // ---- Determine current page ----
  const page = location.pathname.split('/').pop() || 'index.html';
  const pageMap = {
    'home.html':         'home',
    'lostandfound.html': 'laf',
    'claimed.html':      'claimed',
    'unclaimed.html':    'unclaimed',
    'admin.html':        'admin',
  };
  const currentPage = pageMap[page] || '';

  // ---- Wait for SFAC_APP to be ready ----
  function onReady(cb) {
    if (document.readyState !== 'loading') cb();
    else document.addEventListener('DOMContentLoaded', cb);
  }

  onReady(function () {

    const session = SFAC_APP.getSession();
    const isOfficial = SFAC_APP.can('manageUsers');
    const pendingCount = isOfficial ? SFAC_APP.getAllPendingRequests().length : 0;
    const lrCount = isOfficial ? SFAC_APP.getOpenLostReports().length : 0;

    const roleEmoji = { student: '🎓', teacher: '📚', official: '🏛️' };
    const roleLabel = { student: 'Student', teacher: 'Teacher', official: 'Official' };
    const userEmoji = session ? (roleEmoji[session.role] || '👤') : '👤';
    const userName  = session ? session.name : '—';
    const userRole  = session ? (roleLabel[session.role] || session.role) : '—';

    // ---- Inject Bottom Navigation ----
    if (!document.querySelector('.bottom-nav') && page !== 'index.html') {
      const bn = document.createElement('nav');
      bn.className = 'bottom-nav';
      bn.setAttribute('aria-label', 'Main navigation');

      const navItems = [
        { href: 'home.html',         page: 'home',      icon: '🏠',  label: 'Home'     },
        { href: 'lostandfound.html', page: 'laf',       icon: '🔍',  label: 'Items'    },
        { href: 'unclaimed.html',    page: 'unclaimed', icon: '🕐',  label: 'Unclaimed'},
        { href: 'claimed.html',      page: 'claimed',   icon: '✅',  label: 'Claimed',
          badge: (pendingCount > 0 ? pendingCount : 0) },
        isOfficial
          ? { href: 'admin.html', page: 'admin', icon: '⚙️', label: 'Users' }
          : null,
      ].filter(Boolean);

      bn.innerHTML = `<div class="bottom-nav-inner">
        ${navItems.map(item => `
          <a href="${item.href}" class="bottom-nav-item ${currentPage === item.page ? 'active' : ''}" aria-label="${item.label}">
            <span class="nav-icon">${item.icon}</span>
            <span>${item.label}</span>
            ${item.badge ? `<span class="nav-badge">${item.badge}</span>` : ''}
          </a>`).join('')}
      </div>`;

      document.body.appendChild(bn);
    }

    // ---- Inject Mobile Drawer + Overlay ----
    if (!document.querySelector('.mobile-drawer-overlay') && page !== 'index.html') {
      const overlay = document.createElement('div');
      overlay.className = 'mobile-drawer-overlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', 'Navigation menu');

      const navLinks = [
        { href: 'home.html',         page: 'home',      icon: '🏠',  label: 'Home'          },
        { href: 'lostandfound.html', page: 'laf',       icon: '🔍',  label: 'Lost & Found'  },
        { href: 'unclaimed.html',    page: 'unclaimed', icon: '🕐',  label: 'Not Claimed'   },
        { href: 'claimed.html',      page: 'claimed',   icon: '✅',  label: 'Claimed Items' },
        isOfficial
          ? { href: 'admin.html', page: 'admin', icon: '⚙️', label: 'Manage Users', section: 'Admin' }
          : null,
      ].filter(Boolean);

      overlay.innerHTML = `
        <div class="mobile-drawer" role="navigation">
          <div class="drawer-header">
            <div class="drawer-logo">SFAC</div>
            <div>
              <div class="drawer-title">SFAC Lost &amp; Found</div>
              <div class="drawer-sub">Bacoor Campus</div>
            </div>
          </div>

          ${session ? `
          <div class="drawer-user-card">
            <div class="drawer-user-avatar">${userEmoji}</div>
            <div>
              <div class="drawer-user-name">${userName}</div>
              <div class="drawer-user-role">${userRole}</div>
            </div>
          </div>` : ''}

          <nav class="drawer-nav">
            <div class="drawer-nav-section">Pages</div>
            ${navLinks.map((item, i) => {
              const sectionBreak = item.section
                ? `<div class="drawer-nav-section" style="margin-top:8px;">${item.section}</div>`
                : '';
              return `${sectionBreak}<a href="${item.href}" class="drawer-nav-item ${currentPage === item.page ? 'active' : ''}">
                <span class="dn-icon">${item.icon}</span>
                <span>${item.label}</span>
              </a>`;
            }).join('')}
          </nav>

          <div class="drawer-footer">
            <button class="drawer-logout-btn" onclick="SFAC_APP.logout()">
              🚪 <span>Log Out</span>
            </button>
          </div>
        </div>`;

      // Close on overlay click
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay) closeDrawer();
      });

      document.body.appendChild(overlay);
    }

    // ---- Wire up Hamburger button ----
    const hamburger = document.querySelector('.hamburger-btn') || (() => {
      // Create one if not already in HTML
      const btn = document.createElement('button');
      btn.className = 'hamburger-btn';
      btn.setAttribute('aria-label', 'Open menu');
      btn.setAttribute('aria-expanded', 'false');
      btn.innerHTML = '<span></span><span></span><span></span>';
      btn.addEventListener('click', toggleDrawer);
      const navbar = document.querySelector('.navbar');
      if (navbar) navbar.appendChild(btn);
      return btn;
    })();

    if (hamburger && !hamburger._navJsWired) {
      hamburger._navJsWired = true;
      hamburger.addEventListener('click', toggleDrawer);
    }

    function toggleDrawer() {
      const overlay = document.querySelector('.mobile-drawer-overlay');
      if (!overlay) return;
      const isOpen = overlay.classList.contains('show');
      if (isOpen) closeDrawer();
      else openDrawer();
    }

    function openDrawer() {
      const overlay  = document.querySelector('.mobile-drawer-overlay');
      const hamburger = document.querySelector('.hamburger-btn');
      if (!overlay) return;
      overlay.classList.add('show');
      requestAnimationFrame(() => overlay.classList.add('visible'));
      if (hamburger) { hamburger.classList.add('open'); hamburger.setAttribute('aria-expanded', 'true'); }
      document.body.style.overflow = 'hidden';
    }

    function closeDrawer() {
      const overlay  = document.querySelector('.mobile-drawer-overlay');
      const hamburger = document.querySelector('.hamburger-btn');
      if (!overlay) return;
      overlay.classList.remove('visible');
      if (hamburger) { hamburger.classList.remove('open'); hamburger.setAttribute('aria-expanded', 'false'); }
      document.body.style.overflow = '';
      setTimeout(() => overlay.classList.remove('show'), 300);
    }

    // ---- PWA Install Banner ----
    let deferredPrompt = null;

    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredPrompt = e;

      // Don't show if already dismissed or standalone
      if (localStorage.getItem('sfac_pwa_dismissed') === '1') return;
      if (window.matchMedia('(display-mode: standalone)').matches) return;

      const banner = document.createElement('div');
      banner.className = 'pwa-install-banner';
      banner.innerHTML = `
        <div class="pwa-banner-icon">📱</div>
        <div class="pwa-banner-text">
          <div class="pwa-banner-title">Install SFAC L&F App</div>
          <div class="pwa-banner-sub">Add to home screen — works offline</div>
        </div>
        <button class="pwa-banner-install" id="pwa-install-btn">Install</button>
        <button class="pwa-banner-dismiss" id="pwa-dismiss-btn" aria-label="Dismiss">✕</button>`;

      document.body.appendChild(banner);
      requestAnimationFrame(() => banner.classList.add('show'));

      banner.querySelector('#pwa-install-btn').addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const result = await deferredPrompt.userChoice;
        deferredPrompt = null;
        banner.classList.remove('show');
        setTimeout(() => banner.remove(), 400);
      });

      banner.querySelector('#pwa-dismiss-btn').addEventListener('click', () => {
        localStorage.setItem('sfac_pwa_dismissed', '1');
        banner.classList.remove('show');
        setTimeout(() => banner.remove(), 400);
      });
    });

    // If running as installed PWA, show a subtle indicator
    if (window.matchMedia('(display-mode: standalone)').matches) {
      document.documentElement.classList.add('pwa-mode');
    }

  }); // end onReady

  // ---- Service Worker Registration ----
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js', { scope: './' })
        .then(reg => console.log('[SFAC SW] Registered:', reg.scope))
        .catch(err => console.warn('[SFAC SW] Failed:', err));
    });
  }

})();
