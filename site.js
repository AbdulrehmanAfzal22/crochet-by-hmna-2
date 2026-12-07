const themeToggle = document.querySelector('.theme-toggle');
const themeColor = document.querySelector('meta[name="theme-color"]');
const themePreference = window.matchMedia('(prefers-color-scheme: dark)');
let manuallySelected = false;
try { manuallySelected = ['dark', 'light'].includes(localStorage.getItem('hmna-theme')); } catch {}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
  themeColor.content = theme === 'dark' ? '#271b1a' : '#fffbf7';
}

applyTheme(document.documentElement.dataset.theme);
themeToggle.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  manuallySelected = true;
  try { localStorage.setItem('hmna-theme', theme); } catch {}
  applyTheme(theme);
});
themePreference.addEventListener('change', event => {
  if (!manuallySelected) applyTheme(event.matches ? 'dark' : 'light');
});

const menuToggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.nav');
const desktop = window.matchMedia('(min-width: 761px)');

function showMenu(open) {
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  navigation.classList.toggle('is-open', open);
}

menuToggle.addEventListener('click', () => showMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
navigation.addEventListener('click', event => {
  if (!event.target.closest('a') || desktop.matches) return;
  showMenu(false);
  const target = event.target.closest('a').getAttribute('href');
  if (target.startsWith('#')) {
    const heading = document.querySelector(target)?.querySelector('h2');
    heading?.setAttribute('tabindex', '-1');
    heading?.focus({preventScroll: true});
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('is-open')) {
    showMenu(false);
    menuToggle.focus();
  }
});
desktop.addEventListener('change', () => showMenu(false));

const floatingMascot = document.querySelector('.floating-mascot');
const homeHeader = document.querySelector('#top');
new IntersectionObserver(([header]) => {
  floatingMascot.hidden = header.isIntersecting;
}).observe(homeHeader);

floatingMascot.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  homeHeader.querySelector('.brand').focus({preventScroll: true});
  homeHeader.scrollIntoView();
});

if (window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const entrances = document.querySelectorAll(
    '.hero-copy, .section-heading, .featured-grid, .category-grid, .discovery-filters, .arrivals-rail, .social-rail, .newsletter-inner > div, .footer-main > *, .section-wave',
  );
  const entranceObserver = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('has-entered');
      observer.unobserve(entry.target);
    }
  }, {rootMargin: '0px 0px -24px', threshold: 0.04});
  entrances.forEach(entrance => entranceObserver.observe(entrance));
}

const instagramProfile = 'https://www.instagram.com/crochet_by_hmna/';
const viewer = document.querySelector('.item-dialog');
const viewerTitle = document.querySelector('#viewer-title');
const viewerBody = document.querySelector('.dialog-body');
let opener;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function productPhoto(id, alt, small = true) {
  const image = element('img');
  image.src = `assets/products/${id}${small ? '-small' : ''}.webp`;
  image.alt = alt;
  image.loading = 'lazy';
  image.decoding = 'async';
  return image;
}

function externalLink(url, label, className) {
  const link = element('a', className, label);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function openViewer(title, content, trigger) {
  opener = trigger;
  viewerTitle.textContent = title;
  viewerBody.replaceChildren(content);
  viewer.showModal();
}

viewer.addEventListener('close', () => {
  viewerBody.replaceChildren();
  opener?.focus({ preventScroll: true });
});

function showProduct(product, trigger) {
  const panel = element('div', 'product-detail');
  if (product.image) {
    const image = element('img');
    image.src = product.image;
    image.alt = product.name;
    panel.append(image);
  } else {
    panel.append(productPhoto(product.id, product.name, false));
  }
  if (product.detail) panel.append(productPhoto(product.detail, `Another view of ${product.name}`, false));
  panel.append(externalLink(instagramProfile, 'Ask about this piece', 'button button-primary'));
  openViewer(product.name, panel, trigger);
}

for (const trigger of document.querySelectorAll('[data-hero-product]')) {
  const image = trigger.querySelector('img');
  trigger.addEventListener('click', () => showProduct({ name: image.alt, image: image.src }, trigger));
}

function productCard(product, originalTrigger = null) {
  const card = element('article', 'product-card');
  const trigger = element('button', 'product-trigger');
  trigger.type = 'button';
  if (originalTrigger) {
    trigger.tabIndex = -1;
    trigger.addEventListener('mousedown', event => event.preventDefault());
  }
  const photo = element('span', 'product-photo');
  photo.append(productPhoto(product.id, ''), element('span', 'product-badge', product.category));
  const label = element('span', 'product-label');
  label.append(element('strong', '', product.name), element('span', 'product-note', 'Price on request'));
  trigger.append(photo, label);
  trigger.addEventListener('click', () => showProduct(product, originalTrigger ?? trigger));
  card.append(trigger);
  return card;
}

function animatedRows(products, columns, rowsPerPage) {
  const rows = [];
  const rowCount = Math.min(rowsPerPage, Math.ceil(products.length / columns));
  for (let index = 0; index < rowCount; index += 1) {
    const start = Math.ceil(index * products.length / rowCount);
    const end = Math.ceil((index + 1) * products.length / rowCount);
    const items = products.slice(start, end);
    const row = element('div', 'catalogue-row');
    row.style.setProperty('--items', items.length);
    const track = element('div', 'catalogue-track');
    const group = element('div', 'catalogue-group');
    const cards = items.map(product => productCard(product));
    group.append(...cards);
    track.append(group);
    if (items.length > 1 && products.length >= columns) {
      row.classList.add('is-looping');
      const copies = Math.ceil(columns / items.length);
      for (let copyIndex = 0; copyIndex < copies; copyIndex += 1) {
        const copy = element('div', 'catalogue-group catalogue-copy');
        copy.setAttribute('aria-hidden', 'true');
        copy.append(...items.map((product, cardIndex) => productCard(product, cards[cardIndex].firstElementChild)));
        track.append(copy);
      }
    }
    row.append(track);
    rows.push(row);
  }
  return rows;
}

function paginatedGrid(grid, pager, status, motionToggle) {
  const rowsPerPage = motionToggle ? 3 : 2;
  let items = [];
  let page = 0;
  let pageSize = 0;
  const previous = element('button', 'button button-outline', 'Previous');
  const more = element('button', 'button button-primary', 'See more');
  previous.type = more.type = 'button';
  previous.setAttribute('aria-controls', grid.id);
  more.setAttribute('aria-controls', grid.id);
  pager.append(previous, more);
  motionToggle?.addEventListener('click', () => {
    const paused = grid.classList.toggle('motion-paused');
    motionToggle.textContent = paused ? 'Play animation' : 'Pause animation';
  });

  function layoutSize() {
    return Number(getComputedStyle(grid).getPropertyValue('--columns')) * rowsPerPage;
  }

  function render(moveFocus = false) {
    const start = page * pageSize;
    const shown = items.slice(start, start + pageSize);
    const columns = pageSize / rowsPerPage;
    const cards = motionToggle
      ? animatedRows(shown, columns, rowsPerPage)
      : shown.map(product => productCard(product));
    grid.replaceChildren(...cards);
    if (motionToggle) motionToggle.hidden = !cards.some(row => row.classList.contains('is-looping'));
    previous.hidden = page === 0;
    more.hidden = start + shown.length >= items.length;
    pager.hidden = previous.hidden && more.hidden;
    if (status) status.textContent = `${start + 1}–${start + shown.length} of ${items.length} pieces`;
    if (moveFocus) grid.querySelector('button')?.focus();
  }

  previous.addEventListener('click', () => {
    page -= 1;
    render(true);
  });
  more.addEventListener('click', () => {
    page += 1;
    render(true);
  });

  new ResizeObserver(() => {
    const nextSize = layoutSize();
    if (nextSize === pageSize) return;
    page = Math.floor(page * pageSize / nextSize);
    pageSize = nextSize;
    render();
  }).observe(grid);

  return selection => {
    items = selection;
    page = 0;
    pageSize = layoutSize();
    render();
  };
}

const showFeatured = paginatedGrid(
  document.querySelector('#featured-grid'), document.querySelector('#featured-pager'),
);
showFeatured(products.filter(product => product.featured));

const showCatalogue = paginatedGrid(
  document.querySelector('#product-grid'), document.querySelector('#product-pager'),
  document.querySelector('#product-count'), document.querySelector('#catalogue-motion'),
);
const filters = document.querySelector('#category-filters');
const categoryTiles = document.querySelector('#category-tiles');
const categories = [
  ['Flowers', 'mixed-bouquet'],
  ['Bags', 'butterfly-bag'],
  ['Accessories', 'lilac-hair-bow'],
  ['Wearables', 'floral-cardigan'],
  ['Keepsakes', 'bunny-doll'],
];

function showCategory(category = '') {
  for (const button of [...filters.children, ...categoryTiles.children]) {
    button.setAttribute('aria-pressed', String(button.dataset.category === category));
  }
  showCatalogue(category ? products.filter(product => product.category === category) : products);
}

for (const category of ['', ...categories.map(([name]) => name)]) {
  const button = element('button', 'filter', category || 'All');
  button.type = 'button';
  button.dataset.category = category;
  button.addEventListener('click', () => showCategory(category));
  filters.append(button);
}

for (const [category, cover] of categories) {
  const button = element('button', 'category-tile');
  const frame = element('span', 'category-frame');
  button.type = 'button';
  button.dataset.category = category;
  frame.append(productPhoto(cover, ''));
  button.append(frame, element('span', 'category-name', category));
  button.addEventListener('click', () => {
    showCategory(category);
    [...filters.children].find(filter => filter.dataset.category === category)?.focus();
  });
  categoryTiles.append(button);
}

for (const link of document.querySelectorAll('[data-show-all]')) {
  link.addEventListener('click', () => showCategory());
}
showCategory();

const arrivalsRail = document.querySelector('#arrivals-rail');
arrivalsRail.append(...products.map(product => productCard(product)));
const rail = document.querySelector('#social-rail');

for (const [index, [type, id, cover]] of instagramItems.entries()) {
  const isReel = type === 'reel';
  const label = `Instagram ${isReel ? 'reel' : 'post'} ${index + 1}`;
  const url = `https://www.instagram.com/${type}/${id}/`;
  const card = element('article', 'social-card');
  const trigger = element('button', 'social-cover');
  trigger.type = 'button';
  trigger.setAttribute('aria-label', `Preview ${label}`);
  const icon = element('span', 'play-icon', isReel ? '▶' : '▧');
  icon.setAttribute('aria-hidden', 'true');
  trigger.append(productPhoto(cover, ''), element('span', 'cover-tag', 'Studio cover'), icon);
  trigger.addEventListener('click', () => {
    const panel = element('div', 'instagram-preview');
    const frame = element('iframe');
    frame.src = `${url}embed/`;
    frame.title = label;
    frame.allow = 'encrypted-media; fullscreen; picture-in-picture';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    panel.append(frame, externalLink(url, 'Open on Instagram', 'viewer-link'));
    openViewer(label, panel, trigger);
  });
  const caption = element('div', 'social-caption');
  caption.append(element('span', '', isReel ? 'Reel' : 'Post'), externalLink(url, 'Open on Instagram'));
  card.append(trigger, caption);
  rail.append(card);
}

function connectCarousel(track, previous, next) {
  function updateControls() {
    previous.disabled = track.scrollLeft < 2;
    next.disabled = track.scrollWidth - track.clientWidth - track.scrollLeft < 2;
  }
  function scroll(direction) {
    const first = track.firstElementChild;
    if (!first?.nextElementSibling) return;
    const step = first.nextElementSibling.offsetLeft - first.offsetLeft;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollBy({ left: direction * step, behavior: reducedMotion ? 'instant' : 'smooth' });
  }
  previous.addEventListener('click', () => scroll(-1));
  next.addEventListener('click', () => scroll(1));
  track.addEventListener('scroll', updateControls, { passive: true });
  new ResizeObserver(updateControls).observe(track);
  updateControls();
}

connectCarousel(
  rail,
  document.querySelector('[aria-label="Previous Instagram item"]'),
  document.querySelector('[aria-label="Next Instagram item"]'),
);
connectCarousel(
  arrivalsRail,
  document.querySelector('[aria-label="Previous new arrivals"]'),
  document.querySelector('[aria-label="Next new arrivals"]'),
);
