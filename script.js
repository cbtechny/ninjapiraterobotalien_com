/** Shared components enhance complete static navigation; failed requests leave it intact. */
document.addEventListener('DOMContentLoaded', () => {
  initMatch();
  initDemoTrailer();
  initFighters();
  highlightActiveNav();
  initMobileMenu();
  injectComponents();
});

async function injectComponents() {
  await Promise.all(['header', 'footer'].map(async component => {
    const mount = document.getElementById(`${component}-placeholder`);
    if (!mount || mount.hasAttribute('data-static-header')) return;
    try {
      const response = await fetch(`/partials/${component}.html`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const html = await response.text();
      // A slow response must not replace navigation/footer while it is in use.
      if (mount.contains(document.activeElement) || mount.querySelector('.main-nav.active')) return;
      // Only repository-authored, same-origin partials are inserted here.
      mount.innerHTML = html;
      highlightActiveNav();
      if (component === 'header') initMobileMenu();
    } catch (error) {
      console.warn(`${component} unavailable; keeping static fallback.`, error);
    }
  }));
}

function highlightActiveNav() {
  const normalize = path => path.replace(/\/index\.html$/, '').replace(/\/$/, '') || '/';
  const current = normalize(location.pathname);
  document.querySelectorAll('.main-nav a, .footer-nav a').forEach(link => {
    if (link.hash) return;
    const target = normalize(new URL(link.href).pathname);
    const exact = current === target;
    const section = (target === '/devlog' && current.startsWith('/devlogs/posts/')) || (target !== '/' && new URL(link.href).pathname.endsWith('/index.html') && current.startsWith(target + '/'));
    link.classList.toggle('is-active', exact || section);
    link.removeAttribute('aria-current');
    if (exact || section) link.setAttribute('aria-current', exact ? 'page' : 'location');
  });
}

function initMobileMenu() {
  const toggle = document.querySelector('.mobile-menu-toggle');
  const nav = document.querySelector('.main-nav');
  if (!toggle || !nav || toggle.dataset.initialized) return;
  toggle.dataset.initialized = 'true';
  toggle.hidden = false;
  const small = matchMedia('(max-width: 768px)');
  let open = false;
  function setOpen(value, restoreFocus = false) {
    open = value;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.classList.toggle('active', open);
    nav.classList.toggle('active', open);
    nav.hidden = small.matches && !open;
    nav.inert = small.matches && !open;
    if (restoreFocus) toggle.focus();
  }
  nav.classList.add('menu-ready');
  toggle.addEventListener('click', () => {
    setOpen(!open);
    if (open) nav.querySelector('a')?.focus();
  });
  nav.addEventListener('click', event => {
    if (event.target.closest('a')) setOpen(false, small.matches);
  });
  // Bind to this header so replacement does not leave document listeners behind.
  toggle.closest('header').addEventListener('keydown', event => {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false, true);
    }
  });
  toggle.closest('header').addEventListener('focusout', event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  });
  small.addEventListener('change', () => {
    if (!toggle.isConnected) return;
    const restore = small.matches && nav.contains(document.activeElement);
    setOpen(false, restore);
  });
  setOpen(false);
}

function initMatch() {
  const dialog = document.getElementById('film');
  if (!dialog?.showModal) return;
  const video = dialog.querySelector('video');
  const clip = document.querySelector('.match').href;
  let opener;
  document.querySelectorAll('[data-watch]').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      dialog.showModal();
      video.src = clip;
      video.play().catch(() => { /* Native playback controls remain available. */ });
    });
  });
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    video.pause();
    video.removeAttribute('src');
    video.load();
    opener?.focus({ preventScroll: true });
  });
}

// Static fragment links and all bios work before enhancement.
function initFighters() {
  const bar = document.querySelector('.lineup');
  if (!bar) return;
  const links = [...bar.querySelectorAll('.fighter')];
  const desktop = matchMedia('(min-width: 801px)');
  const desktopOrder = ['pampa', 'yamantha', 'disco_fry', 'ace', 'king_potato', 'yamanda', 'tater_swiss', 'ninja'];
  function arrange() {
    const focused = document.activeElement;
    if (desktop.matches) {
      desktopOrder.forEach(id => bar.append(bar.querySelector('[href="#bio-' + id + '"]')));
    } else {
      links.forEach(link => bar.append(link));
    }
    if (links.includes(focused)) focused.focus({ preventScroll:true });
  }
  desktop.addEventListener('change', arrange);
  if (desktop.matches) arrange();
  const bios = links.map(link => document.getElementById(link.hash.slice(1)));
  if (bios.some(bio => !bio)) return;
  bar.setAttribute('role', 'tablist');
  bar.setAttribute('aria-label', 'Island fighters');
  function select(index) {
    links.forEach((link, i) => {
      link.tabIndex = i === index ? 0 : -1;
      link.setAttribute('aria-selected', String(i === index));
      bios[i].hidden = i !== index;
    });
  }
  links.forEach((link, i) => {
    link.id = 'tab-' + bios[i].id;
    link.setAttribute('role', 'tab');
    link.setAttribute('aria-controls', bios[i].id);
    bios[i].setAttribute('role', 'tabpanel');
    bios[i].setAttribute('aria-labelledby', link.id);
    bios[i].tabIndex = 0;
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      select(i);
    });
    link.addEventListener('keydown', event => {
      const count = links.length;
      const step = desktop.matches ? 1 : 4;
      const position = [...bar.children].indexOf(link);
      const next = { ArrowLeft:position-1, ArrowRight:position+1, ArrowUp:position-step, ArrowDown:position+step,
        Home:0, End:count-1, ' ':position }[event.key];
      if (typeof next !== 'number') return;
      event.preventDefault();
      const target = links.indexOf(bar.children[(next + count) % count]);
      select(target);
      links[target].focus();
    });
  });
  select(Math.max(0, links.findIndex(link => link.hash === location.hash)));
}

// Do not contact YouTube until a visitor chooses to watch. The ordinary link
// remains usable with scripts disabled or a modified click.
function initDemoTrailer() {
  const trigger = document.querySelector('[data-youtube-trailer]');
  if (!trigger) return;
  trigger.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    const player = document.createElement('iframe');
    player.title = 'BATATA! Spud Royale official web demo trailer';
    player.referrerPolicy = 'strict-origin-when-cross-origin';
    player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    player.allowFullscreen = true;
    player.width = '1280';
    player.height = '720';
    player.src = 'https://www.youtube-nocookie.com/embed/gZGsa-2pP0w?autoplay=1&rel=0&playsinline=1';
    trigger.replaceWith(player);
    player.focus();
  });
}
