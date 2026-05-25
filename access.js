(function () {
  const PAGE_PERMS = {
    'dashboard.html': 'dashboard',
    'dresses.html': 'dresses',
    'orders.html': 'orders',
    'banners.html': 'banners',
    'queue.html': 'queue',
    'superadmin.html': 'panel'
  };

  const PERM_URLS = {
    dashboard: 'dashboard.html',
    dresses: 'dresses.html',
    orders: 'orders.html',
    banners: 'banners.html',
    qrcode: 'superadmin.html#qrcode',
    reports: 'superadmin.html#reports',
    queue: 'superadmin.html#queue',
    invoice: 'superadmin.html#invoice',
    coupons: 'superadmin.html#coupons',
    settings: 'superadmin.html#settings'
  };

  const FALLBACK_ORDER = ['dashboard', 'dresses', 'orders', 'banners', 'queue', 'invoice', 'qrcode', 'coupons', 'reports', 'settings'];
  const TXT_DISABLED = '\u0e1a\u0e31\u0e0d\u0e0a\u0e35\u0e41\u0e2d\u0e14\u0e21\u0e34\u0e19\u0e19\u0e35\u0e49\u0e16\u0e39\u0e01\u0e1b\u0e34\u0e14\u0e43\u0e0a\u0e49\u0e07\u0e32\u0e19';
  const TXT_DENIED = '\u0e1a\u0e31\u0e0d\u0e0a\u0e35\u0e19\u0e35\u0e49\u0e44\u0e21\u0e48\u0e21\u0e35\u0e2a\u0e34\u0e17\u0e18\u0e34\u0e4c\u0e40\u0e02\u0e49\u0e32\u0e40\u0e21\u0e19\u0e39\u0e19\u0e35\u0e49';
  const TXT_OWNER = '\u0e40\u0e08\u0e49\u0e32\u0e02\u0e2d\u0e07\u0e23\u0e49\u0e32\u0e19';
  const TXT_ADMIN = '\u0e1c\u0e39\u0e49\u0e14\u0e39\u0e41\u0e25\u0e23\u0e30\u0e1a\u0e1a';

  function read(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || 'null');
      return value == null ? fallback : value;
    } catch {
      return fallback;
    }
  }

  function saveUser(user) {
    try { localStorage.setItem('dr_user', JSON.stringify(user)); } catch {}
  }

  function currentUser() {
    const user = read('dr_user', null);
    if (!user) return null;

    if (user.role === 'admin' || user.role === 'superadmin') {
      const admins = read('dr_admins', []);
      const fresh = admins.find(a => String(a.id) === String(user.id) || a.email === user.email);
      if (fresh) {
        const merged = { ...user, ...fresh };
        saveUser(merged);
        return merged;
      }
    }
    return user;
  }

  function permissionsOf(user) {
    return Array.isArray(user?.permissions) ? user.permissions : [];
  }

  function hasPerm(user, perm) {
    if (!user) return false;
    if (user.role === 'superadmin') return true;
    if (user.role !== 'admin') return false;
    if (user.status && user.status !== 'active') return false;
    const perms = permissionsOf(user);
    return perms.includes('*') || perms.includes(perm);
  }

  function firstAllowedUrl(user) {
    if (user?.role === 'superadmin') return 'superadmin.html';
    const perm = FALLBACK_ORDER.find(p => hasPerm(user, p));
    return perm ? (PERM_URLS[perm] || 'dashboard.html') : 'index.html';
  }

  function pageName() {
    return location.pathname.split('/').pop() || 'dashboard.html';
  }

  function deny(user) {
    if (!user) {
      location.replace('auth.html?next=' + encodeURIComponent(pageName()));
      return;
    }
    localStorage.setItem('dr_admin_notice', user.status && user.status !== 'active' ? TXT_DISABLED : TXT_DENIED);
    location.replace(firstAllowedUrl(user));
  }

  function permFromHref(href) {
    const value = href || '';
    const hash = value.includes('#') ? value.split('#').pop() : '';
    const file = value.split('/').pop().split('?')[0].split('#')[0];
    if (file === 'superadmin.html' && hash) return hash;
    return PAGE_PERMS[file];
  }

  function storedLogo() {
    try { return JSON.parse(localStorage.getItem('robe_logo') || 'null'); }
    catch { return localStorage.getItem('robe_logo'); }
  }

  function renderLogo() {
    const src = storedLogo();
    if (!src) return;

    document.querySelectorAll('.sidebar-logo a').forEach(link => {
      link.textContent = '';
      let img = link.querySelector('img');
      if (!img) {
        img = document.createElement('img');
        img.alt = '\u0e42\u0e25\u0e42\u0e01\u0e49\u0e23\u0e49\u0e32\u0e19';
        img.style.cssText = 'height:34px;max-width:150px;object-fit:contain;display:block';
        link.appendChild(img);
      }
      img.src = src;
    });

    document.querySelectorAll('.sb-logo').forEach(box => {
      let img = box.querySelector('img.sb-logo-img');
      if (!img) {
        img = document.createElement('img');
        img.className = 'sb-logo-img';
        img.alt = '\u0e42\u0e25\u0e42\u0e01\u0e49\u0e23\u0e49\u0e32\u0e19';
        img.style.cssText = 'max-height:36px;max-width:150px;object-fit:contain;display:block;margin-bottom:6px';
        box.prepend(img);
      }
      img.src = src;
    });
  }

  function renderNav(user) {
    document.querySelectorAll('.nav-item[href]').forEach(link => {
      const perm = permFromHref(link.getAttribute('href'));
      if (perm && perm !== 'panel' && !hasPerm(user, perm)) link.hidden = true;
    });

    document.querySelectorAll('.admin-name').forEach(el => {
      el.textContent = user?.name || user?.email || 'Admin';
    });
    document.querySelectorAll('.admin-role').forEach(el => {
      el.textContent = user?.role === 'superadmin' ? TXT_OWNER : TXT_ADMIN;
    });
    document.querySelectorAll('.admin-avatar').forEach(el => {
      el.textContent = (user?.name || user?.email || 'A').charAt(0).toUpperCase();
    });
    renderLogo();
  }

  function guard(requiredPerm) {
    const user = currentUser();
    if (!user || !['admin', 'superadmin'].includes(user.role)) {
      deny(user);
      return null;
    }
    if (user.role === 'admin' && user.status !== 'active') {
      deny(user);
      return null;
    }
    if (requiredPerm && !hasPerm(user, requiredPerm)) {
      deny(user);
      return null;
    }
    return user;
  }

  function initStandalonePage() {
    const page = pageName();
    const requiredPerm = PAGE_PERMS[page];
    if (!requiredPerm || requiredPerm === 'panel') return;
    const user = guard(requiredPerm);
    if (!user) return;
    renderNav(user);
  }

  window.AdminAccess = {
    PERM_URLS,
    FALLBACK_ORDER,
    currentUser,
    hasPerm,
    firstAllowedUrl,
    guard,
    renderNav,
    renderLogo
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStandalonePage);
  } else {
    initStandalonePage();
  }
})();
