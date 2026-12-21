// Mobile menu
const burger = document.querySelector('.burger'), nav = document.getElementById('nav');
burger.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  burger.setAttribute('aria-expanded', open);
});
nav.addEventListener('click', e => { if (e.target.tagName === 'A') { nav.classList.remove('open'); burger.setAttribute('aria-expanded', false); } });

// Menu: category tabs + search (the menu lives on the home page; other pages send the search there)
const q = document.getElementById('q'), menuEl = document.getElementById('menu');
const tabs = [...document.querySelectorAll('.tab')], groups = [...document.querySelectorAll('.group')];
const nomatch = document.getElementById('nomatch');
let cat = 'all', wasEmpty = true;
// ---- filters: occasion, flavour, weight (pounds), price range
const F = { occ: '', flavour: '', weight: '', min: null, max: null };
const money = n => '৳' + Math.round(n).toLocaleString('en-US');
const WLBL = { '1': '1 pound', '2': '2 pounds', '3': '3 pounds and above' };
const fbar = document.getElementById('fbar');
const occLabels = {}; document.querySelectorAll('.occ-card').forEach(cd => occLabels[cd.dataset.occ] = cd.querySelector('.lbl').textContent);
const isPerLb = i => i.dataset.unit === 'per pound';
const itemTotal = i => (+i.dataset.num || 0) * (isPerLb(i) && F.weight ? +F.weight : 1);
function setPrice(i) {
  const price = i.querySelector('.price');
  if (isPerLb(i) && F.weight) {
    const lb = +F.weight, from = i.dataset.price.indexOf('/') > -1 ? 'from ' : '';
    price.innerHTML = from + money(itemTotal(i)) + '<small>' + (lb === 3 ? '3 lb and above' : lb + ' lb') + '</small>';
    i.dataset.addqty = lb;
  } else { price.textContent = '৳' + i.dataset.price; delete i.dataset.addqty; }
}
function renderBar(n) {
  const chips = [];
  if (F.occ) chips.push(['occ', occLabels[F.occ]]);
  if (F.flavour) chips.push(['flavour', F.flavour]);
  if (F.weight) chips.push(['weight', WLBL[F.weight]]);
  const priceOn = F.min !== null || F.max !== null;
  if (priceOn) chips.push(['price', (F.min !== null ? money(F.min) : '৳0') + (F.max !== null ? ' to ' + money(F.max) : ' and above')]);
  document.getElementById('f-count').textContent = n + (n === 1 ? ' item' : ' items');
  const box = document.getElementById('f-chips'); box.textContent = '';
  chips.forEach(([k, t]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.clear = k; b.setAttribute('aria-label', 'Remove filter ' + t); b.textContent = t + ' \u00d7'; box.append(b); });
  if (chips.length) { const cl = document.createElement('button'); cl.type = 'button'; cl.className = 'link'; cl.id = 'f-clear'; cl.textContent = 'Clear filters'; box.append(cl); }
  box.hidden = !chips.length;
  ['occ', 'flavour', 'weight'].forEach(k => document.querySelector('[data-f="' + k + '"]').classList.toggle('on', !!F[k]));
  document.querySelector('#f-price > summary').classList.toggle('on', priceOn);
  const fn = fbar.querySelector('.f-n'); fn.textContent = chips.length; fn.hidden = !chips.length;
  document.getElementById('f-weight-note').hidden = !F.weight;
}
function applyFilter() {
  if (!menuEl) return;
  const term = q.value.trim().toLowerCase();
  let shown = 0;
  groups.forEach(g => {
    const inCat = term || cat === 'all' || g.dataset.cat === cat;
    const title = g.querySelector('.gtitle').textContent;
    let any = false;
    g.querySelectorAll('.item').forEach(i => {
      const total = itemTotal(i);
      let ok = inCat && (!term || (i.dataset.name + ' ' + i.dataset.desc + ' ' + i.dataset.price + ' ' + title).toLowerCase().includes(term));
      if (ok && F.occ) ok = (' ' + i.dataset.occ + ' ').indexOf(' ' + F.occ + ' ') > -1;
      if (ok && F.flavour) ok = i.dataset.flavours.split('|').includes(F.flavour);
      if (ok && F.weight) ok = isPerLb(i) && (+i.dataset.minlb || 1) <= +F.weight;
      if (ok && F.min !== null) ok = total >= F.min;
      if (ok && F.max !== null) ok = total <= F.max;
      i.hidden = !ok; setPrice(i);
      if (ok) { any = true; shown++; }
    });
    g.hidden = !any;
  });
  tabs.forEach(x => x.classList.toggle('on', x.dataset.cat === (term ? 'all' : cat)));
  document.querySelectorAll('.occ-card').forEach(cd => cd.setAttribute('aria-pressed', cd.dataset.occ === F.occ));
  renderBar(shown);
  nomatch.hidden = shown > 0;
  nomatch.textContent = shown ? '' : (term ? 'No menu items match "' + q.value.trim() + '". Try another word, like cake or donut.' : 'Nothing matches these filters. Try removing one.');
}
function resetF(keys) {
  keys.forEach(k => {
    if (k === 'price') { F.min = F.max = null; document.getElementById('p-min').value = ''; document.getElementById('p-max').value = ''; }
    else { F[k] = ''; document.getElementById('f-' + k).value = ''; }
  });
  applyFilter();
}
if (fbar) {
  ['occ', 'flavour', 'weight'].forEach(k => document.getElementById('f-' + k).addEventListener('change', e => { F[k] = e.target.value; applyFilter(); }));
  document.getElementById('p-apply').addEventListener('click', () => {
    const a = document.getElementById('p-min').value, b = document.getElementById('p-max').value;
    let lo = a === '' ? null : Math.max(0, +a), hi = b === '' ? null : Math.max(0, +b);
    if (lo !== null && hi !== null && lo > hi) { const t = lo; lo = hi; hi = t; }
    F.min = lo; F.max = hi;
    document.getElementById('p-min').value = lo === null ? '' : lo; document.getElementById('p-max').value = hi === null ? '' : hi;
    document.getElementById('f-price').open = false;
    applyFilter();
  });
  fbar.addEventListener('click', e => {
    const ch = e.target.closest('.chip'), clr = e.target.closest('#f-clear'), tg = e.target.closest('.f-toggle');
    if (ch) resetF([ch.dataset.clear]);
    else if (clr) resetF(['occ', 'flavour', 'weight', 'price']);
    else if (tg) tg.setAttribute('aria-expanded', fbar.classList.toggle('open'));
  });
  document.addEventListener('click', e => { const d = document.getElementById('f-price'); if (d.open && !d.contains(e.target)) d.open = false; });
  document.querySelectorAll('.occ-card').forEach(cd => cd.addEventListener('click', () => {
    const was = F.occ === cd.dataset.occ;
    cat = 'all'; q.value = ''; wasEmpty = true;
    F.occ = was ? '' : cd.dataset.occ; document.getElementById('f-occ').value = F.occ;
    applyFilter();
    if (!was) menuEl.scrollIntoView({ behavior: 'smooth' });
  }));
}
// keep the sticky filter bar right under the header
const hdr = document.querySelector('header.top');
const setHdrH = () => document.documentElement.style.setProperty('--hdr-h', (hdr.offsetHeight + (parseFloat(getComputedStyle(hdr).top) || 0) + 8) + 'px');
setHdrH(); window.addEventListener('resize', setHdrH); window.addEventListener('load', setHdrH);
// occasion carousel arrows
const ot = document.getElementById('occ-track');
if (ot) {
  const op = document.querySelector('.occ-prev'), on = document.querySelector('.occ-next');
  const ou = () => { op.disabled = ot.scrollLeft <= 2; on.disabled = ot.scrollLeft + ot.clientWidth >= ot.scrollWidth - 2; };
  op.addEventListener('click', () => ot.scrollBy({ left: -ot.clientWidth * 0.8, behavior: 'smooth' }));
  on.addEventListener('click', () => ot.scrollBy({ left: ot.clientWidth * 0.8, behavior: 'smooth' }));
  ot.addEventListener('scroll', ou, { passive: true }); window.addEventListener('resize', ou); window.addEventListener('load', ou); ou();
}
tabs.forEach(t => t.addEventListener('click', () => { cat = t.dataset.cat; q.value = ''; wasEmpty = true; applyFilter(); }));
if (q) {
  q.addEventListener('input', () => {
    if (!menuEl) return;
    applyFilter();
    if (wasEmpty && q.value.trim()) menuEl.scrollIntoView({ behavior: 'smooth' });
    wasEmpty = !q.value.trim();
  });
  document.getElementById('search-form').addEventListener('submit', e => {
    if (!menuEl) return;            // on other pages the form opens the home page with the search
    e.preventDefault(); menuEl.scrollIntoView({ behavior: 'smooth' }); q.blur();
  });
  const fromUrl = new URLSearchParams(location.search).get('q');
  if (menuEl && fromUrl) { q.value = fromUrl; wasEmpty = false; applyFilter(); setTimeout(() => menuEl.scrollIntoView(), 60); }
}

if (menuEl) applyFilter();

// Gallery lightbox (gallery page)
const box = document.getElementById('lightbox');
if (box) {
  const boxImg = box.querySelector('img'), boxTxt = box.querySelector('p');
  document.querySelectorAll('.tile').forEach(t => t.addEventListener('click', () => {
    const img = t.querySelector('img');
    boxImg.hidden = !img; if (img) boxImg.src = img.src;
    boxImg.alt = boxTxt.textContent = t.dataset.title;
    box.showModal();
  }));
  box.querySelector('.close').addEventListener('click', () => box.close());
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
}

// Reviews (new reviews are kept in this visitor's browser)
const form = document.getElementById('rev-form');
if (form) {
  const list = document.getElementById('rev-list'), empty = document.getElementById('rev-empty'), msg = document.getElementById('rev-msg');
  const card = r => {
    const a = document.createElement('article'); a.className = 'rev';
    const s = document.createElement('div'); s.className = 'stars';
    s.textContent = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating); s.setAttribute('aria-label', r.rating + ' out of 5');
    const p = document.createElement('p'); p.textContent = r.text;
    const b = document.createElement('b'); b.textContent = r.name;
    a.append(s, p, b); return a;
  };
  const load = () => { try { return JSON.parse(localStorage.getItem('bk_reviews') || '[]'); } catch (e) { return []; } };
  const save = arr => { try { localStorage.setItem('bk_reviews', JSON.stringify(arr)); } catch (e) {} };
  load().reverse().forEach(r => list.insertBefore(card(r), list.firstChild));
  empty.hidden = list.querySelectorAll('.rev').length > 0;
  form.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(form);
    const r = { name: String(fd.get('name')).trim().slice(0, 40), rating: +fd.get('rating'), text: String(fd.get('text')).trim().slice(0, 400) };
    if (!r.name || !r.text) return;
    const arr = load(); arr.unshift(r); save(arr);
    list.insertBefore(card(r), list.firstChild); empty.hidden = true;
    form.reset();
    msg.hidden = false; msg.textContent = 'Thank you, ' + r.name + '! Your review is shown on this device. ';
    const a = document.createElement('a');
    a.href = 'https://wa.me/' + form.dataset.wa + '?text=' + encodeURIComponent('Review for Bakefections BD\nName: ' + r.name + '\nRating: ' + r.rating + '/5\n' + r.text);
    a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Send it to the shop on WhatsApp so it can be featured';
    msg.append(a);
  });
}

// Image carousel (centre photo sharp, neighbours blurred)
const bt = document.getElementById('cr-track');
if (bt) {
  const slides = [...bt.children], dots = document.querySelector('.cr-dots'), crBox = bt.parentElement;
  let cur = 0, timer;
  const target = i => slides[i].offsetLeft + slides[i].offsetWidth / 2 - bt.clientWidth / 2;
  const go = i => { cur = (i + slides.length) % slides.length; bt.scrollTo({ left: target(cur), behavior: 'smooth' }); mark(cur); };
  function mark(force) {
    let best = 0, dist = Infinity;
    const mid = bt.scrollLeft + bt.clientWidth / 2;
    slides.forEach((s, i) => { const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid); if (d < dist) { dist = d; best = i; } });
    if (typeof force === 'number') best = force;
    cur = best;
    slides.forEach((s, i) => s.classList.toggle('on', i === best));
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i === best));
  }
  slides.forEach((s, i) => {
    const d = document.createElement('button'); d.type = 'button'; d.setAttribute('aria-label', 'Show photo ' + (i + 1));
    d.addEventListener('click', () => go(i)); dots.append(d);
    s.addEventListener('click', () => { if (i !== cur) go(i); });
  });
  bt.addEventListener('scroll', () => mark(), { passive: true });
  crBox.querySelector('.prev').addEventListener('click', () => go(cur - 1));
  crBox.querySelector('.next').addEventListener('click', () => go(cur + 1));
  const stop = () => clearInterval(timer);
  const start = () => { stop(); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(() => go(cur + 1), 4500); };
  ['mouseenter', 'focusin', 'touchstart'].forEach(e => crBox.addEventListener(e, stop, { passive: true }));
  ['mouseleave', 'focusout', 'touchend'].forEach(e => crBox.addEventListener(e, start, { passive: true }));
  window.addEventListener('resize', () => bt.scrollTo({ left: target(cur) }));
  mark(0); start();
}

// Video carousel: arrows, and the channel's latest videos (thumbnails from YouTube) filled in automatically
const vt = document.getElementById('vid-track');
if (vt) {
  const prev = document.querySelector('.vnav.prev'), next = document.querySelector('.vnav.next');
  const upd = () => { prev.hidden = vt.scrollLeft <= 2; next.hidden = vt.scrollLeft + vt.clientWidth >= vt.scrollWidth - 2; };
  prev.addEventListener('click', () => vt.scrollBy({ left: -vt.clientWidth * 0.9, behavior: 'smooth' }));
  next.addEventListener('click', () => vt.scrollBy({ left: vt.clientWidth * 0.9, behavior: 'smooth' }));
  vt.addEventListener('scroll', upd, { passive: true });
  window.addEventListener('resize', upd); window.addEventListener('load', upd); upd();
  const escH = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const fdate = s => /^\d{4}-\d\d-\d\d$/.test(s) ? new Date(s + 'T00:00:00').toLocaleDateString('en-US') : s;
  const vcard = v => {
    const a = document.createElement('a'); a.className = 'vid'; a.href = v.url; a.target = '_blank'; a.rel = 'noopener';
    a.innerHTML = '<span class="thumb"><img src="' + escH(v.thumb) + '" alt="" loading="lazy"><span class="play" aria-hidden="true"><svg viewBox="0 0 68 48"><rect width="68" height="48" rx="12" fill="#F00"/><path d="M27 14l18 10-18 10z" fill="#fff"/></svg></span>' +
      (v.duration ? '<span class="dur">' + escH(v.duration) + '</span>' : '') + '</span><span class="vtitle">' + escH(v.title) + '</span>' +
      (v.date ? '<span class="vmeta">' + escH(fdate(v.date)) + '</span>' : '') + (v.stats ? '<span class="vmeta">' + escH(v.stats) + '</span>' : '');
    return a;
  };
  if (window.fetch) fetch('/api/videos').then(r => r.json()).then(list => {
    list = (list || []).filter(v => /^https:\/\/(www\.)?youtube\.com\//.test(v.url) && /^https:\/\/i\.ytimg\.com\//.test(v.thumb));
    if (!list.length) return;
    vt.textContent = ''; list.forEach(v => vt.append(vcard(v)));
    document.getElementById('vid-wrap').hidden = false; document.getElementById('vid-note').hidden = true;
    vt.scrollLeft = 0; upd();
  }).catch(() => {});
}

// Hero background video: works on phones and tablets (muted + inline, never display:none, poster fallback)
const hv = document.querySelector('.hero-video');
if (hv) {
  const wrap = hv.parentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData);
  hv.muted = true; hv.defaultMuted = true; hv.setAttribute('playsinline', ''); hv.setAttribute('webkit-playsinline', '');
  const show = () => wrap.classList.add('has-video');
  ['loadedmetadata', 'loadeddata', 'canplay', 'playing'].forEach(ev => hv.addEventListener(ev, show, { once: true }));
  hv.querySelector('source').addEventListener('error', () => hv.remove());   // no video file: normal layout
  if (calm) { hv.removeAttribute('autoplay'); hv.pause(); }                  // poster picture only
  else {
    const tryPlay = () => { const p = hv.play(); if (p && p.catch) p.catch(() => {}); };
    tryPlay();
    ['touchstart', 'click', 'scroll'].forEach(ev => window.addEventListener(ev, () => { if (hv.paused) tryPlay(); }, { once: true, passive: true }));
  }
}

// ===== Cart + wishlist (kept in this visitor's browser) =====
(function () {
  const LS = { get(k) { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { return []; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => '৳' + Math.round(n).toLocaleString('en-US');
  const dlg = document.getElementById('cart'), toastEl = document.getElementById('toast');
  const cart = () => LS.get('bk_cart'), wish = () => LS.get('bk_wish');
  const dataOf = el => ({ slug: el.dataset.slug, name: el.dataset.name, price: el.dataset.price, num: +el.dataset.num || 0, unit: el.dataset.unit || '', desc: el.dataset.desc || '' });
  let tt;
  function toast(m) { toastEl.textContent = m; toastEl.hidden = false; clearTimeout(tt); tt = setTimeout(() => toastEl.hidden = true, 2200); }

  function addCart(it, silent, qty) {
    qty = qty || 1;
    const c = cart(), f = c.find(x => x.slug === it.slug);
    if (f) f.qty += qty; else c.push(Object.assign({}, it, { qty: qty }));
    LS.set('bk_cart', c); refresh(); if (!silent) toast(it.name + (qty > 1 ? ' x' + qty : '') + ' added to cart');
  }
  function toggleWish(it) {
    let w = wish(); const has = w.some(x => x.slug === it.slug);
    w = has ? w.filter(x => x.slug !== it.slug) : w.concat([it]);
    LS.set('bk_wish', w); refresh(); toast(has ? 'Removed from wishlist' : 'Saved to wishlist');
  }

  // ---- wishlist page
  const PH = '<svg class="ph" viewBox="0 0 48 48" aria-hidden="true"><path d="M10 26h28v12a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z" fill="currentColor"/><path d="M10 26c0-3 2-5 5-5h18c3 0 5 2 5 5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M24 21v-6" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M24 7c2 2.5 2 4.5 0 6-2-1.5-2-3.5 0-6z" fill="currentColor"/></svg>';
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-4.35-9.5-8.6C.9 9.6 2.2 5.5 5.9 5.5c2.1 0 3.4 1.2 4.1 2.3.5.8 1.5.8 2 0 .7-1.1 2-2.3 4.1-2.3 3.7 0 5 4.1 3.4 6.9C19 16.65 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  const wg = document.getElementById('wish-grid');
  function wishCard(it) {
    const a = document.createElement('article'); a.className = 'item';
    Object.assign(a.dataset, { slug: it.slug, name: it.name, price: it.price, num: it.num, unit: it.unit, desc: it.desc });
    const slug = String(it.slug).replace(/[^a-z0-9-]/g, '');
    a.innerHTML = '<div class="pic">' + PH + '<img src="/images/menu/' + slug + '.jpg" alt="' + esc(it.name) + '" loading="lazy" onerror="this.remove()"><button class="wish" type="button" aria-pressed="true" aria-label="Remove ' + esc(it.name) + ' from wishlist">' + HEART + '</button></div>' +
      '<div class="body"><div class="info"><h4>' + esc(it.name) + '</h4>' + (it.desc ? '<p>' + esc(it.desc) + '</p>' : '') + '</div><span class="price">৳' + esc(it.price) + '</span>' +
      '<button class="add-cart" type="button">Add to cart</button><a class="order" href="' + esc(dlg.dataset.messenger) + '" target="_blank" rel="noopener">Order now</a></div>';
    return a;
  }

  // ---- cart drawer
  const list = document.getElementById('cart-list');
  const total = () => cart().reduce((s, x) => s + x.num * x.qty, 0);
  function orderText() {
    const lines = cart().map((x, i) => (i + 1) + '. ' + x.name + (x.unit ? ' (' + x.unit + ')' : '') + ' x' + x.qty + ' - ৳' + x.price);
    return 'Hello Bakefections BD, I would like to order:\n' + lines.join('\n') + '\nEstimated total: ' + fmt(total()) + ' (please confirm the final price)';
  }
  function renderCart() {
    const c = cart(); list.textContent = '';
    c.forEach(it => {
      const li = document.createElement('li'); li.dataset.slug = it.slug;
      li.innerHTML = '<div class="ci"><b>' + esc(it.name) + '</b><small>' + esc(it.unit || it.desc) + '</small><span>৳' + esc(it.price) + '</span></div>' +
        '<div class="qty"><button type="button" data-act="dec" aria-label="Decrease quantity">&minus;</button><span>' + it.qty + '</span><button type="button" data-act="inc" aria-label="Increase quantity">+</button></div>' +
        '<button type="button" class="rm" data-act="rm" aria-label="Remove ' + esc(it.name) + '">&times;</button>';
      list.append(li);
    });
    document.getElementById('cart-empty').hidden = c.length > 0;
    document.getElementById('cart-foot').hidden = !c.length;
    document.getElementById('cart-total').textContent = fmt(total());
  }

  function refresh() {
    const c = cart(), w = wish();
    const cc = document.getElementById('cart-count'), n = c.reduce((s, x) => s + x.qty, 0);
    cc.textContent = n; cc.hidden = !n;
    const nw = document.querySelector('#nav-wish .cnt'); if (nw) { nw.textContent = w.length; nw.hidden = !w.length; }
    document.querySelectorAll('.menu-grid:not(#wish-grid) .item .wish').forEach(btn => {
      const on = w.some(x => x.slug === btn.closest('.item').dataset.slug);
      btn.setAttribute('aria-pressed', on);
    });
    if (wg) {
      wg.textContent = ''; w.forEach(it => wg.append(wishCard(it)));
      document.getElementById('wish-empty').hidden = w.length > 0;
      document.getElementById('wish-all').hidden = !w.length;
    }
    renderCart();
  }

  document.addEventListener('click', e => {
    const wb = e.target.closest('.wish'); if (wb) { toggleWish(dataOf(wb.closest('.item'))); return; }
    const ab = e.target.closest('.add-cart'); if (ab) { const itm = ab.closest('.item'); addCart(dataOf(itm), false, +itm.dataset.addqty || 1); }
  });
  document.getElementById('cart-open').addEventListener('click', () => { document.getElementById('chk-note').hidden = true; dlg.showModal(); });
  dlg.querySelector('.close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  list.addEventListener('click', e => {
    const b = e.target.closest('button[data-act]'); if (!b) return;
    const slug = b.closest('li').dataset.slug; let c = cart(); const it = c.find(x => x.slug === slug); if (!it) return;
    if (b.dataset.act === 'inc') it.qty += 1;
    else if (b.dataset.act === 'dec') it.qty -= 1;
    else it.qty = 0;
    c = c.filter(x => x.qty > 0); LS.set('bk_cart', c); refresh();
  });
  document.getElementById('cart-clear').addEventListener('click', () => { LS.set('bk_cart', []); refresh(); });
  document.getElementById('chk-wa').addEventListener('click', () => {
    window.open('https://wa.me/' + dlg.dataset.wa + '?text=' + encodeURIComponent(orderText()), '_blank');
  });
  document.getElementById('chk-ms').addEventListener('click', async () => {
    const note = document.getElementById('chk-note');
    try { await navigator.clipboard.writeText(orderText()); note.textContent = 'Your order is copied. Paste it into the Messenger chat.'; }
    catch (e) { note.textContent = 'Open Messenger and type your order there.'; }
    note.hidden = false;
    if (!window.open(dlg.dataset.messenger, '_blank')) location.href = dlg.dataset.messenger;
  });
  const all = document.getElementById('wish-all');
  if (all) all.addEventListener('click', () => { wish().forEach(it => { if (!cart().some(x => x.slug === it.slug)) addCart(it, true); }); toast('Wishlist added to cart'); });
  window.addEventListener('storage', refresh);
  refresh();
})();

document.getElementById('yr').textContent = new Date().getFullYear();

// Dark mode toggle
(function(){
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;
  const sync = () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    btn.setAttribute('aria-pressed', String(isDark));
  };
  sync();
  btn.addEventListener('click', () => {
    const nextDark = document.documentElement.getAttribute('data-theme') !== 'dark';
    if (nextDark) document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    try { localStorage.setItem('bf-theme', nextDark ? 'dark' : 'light'); } catch (e) {}
    sync();
  });
})();

// Product detail page controls
(function(){
  const wrap = document.querySelector('.pdp-wrap');
  if (!wrap) return;
  const msgInput = document.getElementById('pdp-message');
  const countEl = document.getElementById('pdp-count');
  const qtyInput = document.getElementById('pdp-qty');
  const priceEl = document.getElementById('pdp-price');
  const flavorSel = document.getElementById('pdp-flavor');
  const weightSel = document.getElementById('pdp-weight');
  const basePrice = +wrap.dataset.basePrice || 0;
  const isPerLb = wrap.dataset.unit === 'per pound';

  const updateCount = () => {
    if (msgInput && countEl) countEl.textContent = msgInput.value.length + '/30';
  };
  const updatePrice = () => {
    if (!priceEl) return;
    const lb = weightSel && /^\d+$/.test(weightSel.value) ? +weightSel.value : 1;
    const total = isPerLb ? basePrice * lb : basePrice;
    priceEl.textContent = 'Tk.' + total.toLocaleString('en-US');
  };
  if (msgInput) msgInput.addEventListener('input', updateCount);
  if (weightSel) weightSel.addEventListener('change', updatePrice);
  document.getElementById('pdp-minus')?.addEventListener('click', () => {
    qtyInput.value = Math.max(1, (+qtyInput.value || 1) - 1);
  });
  document.getElementById('pdp-plus')?.addEventListener('click', () => {
    qtyInput.value = (+qtyInput.value || 1) + 1;
  });
  document.getElementById('pdp-add')?.addEventListener('click', () => {
    const qty = Math.max(1, +qtyInput.value || 1);
    const lb = weightSel && /^\d+$/.test(weightSel.value) ? +weightSel.value : 1;
    const total = isPerLb ? basePrice * lb : basePrice;
    const meta = [flavorSel?.value, weightSel?.value && weightSel.value !== 'standard' ? (isPerLb ? weightSel.value + ' lb' : weightSel.value) : '', msgInput?.value ? 'Msg: ' + msgInput.value : ''].filter(Boolean).join(' | ');
    try {
      const c = JSON.parse(localStorage.getItem('bk_cart') || '[]');
      const name = wrap.dataset.name + (meta ? ' (' + meta + ')' : '');
      const slug = wrap.dataset.slug + (meta ? '-' + meta.toLowerCase().replace(/[^a-z0-9]+/g, '-') : '');
      const found = c.find(x => x.slug === slug);
      if (found) found.qty += qty;
      else c.push({ slug, name, price: total.toLocaleString('en-US'), num: total, unit: wrap.dataset.unit || '', desc: meta, qty });
      localStorage.setItem('bk_cart', JSON.stringify(c));
      const cc = document.getElementById('cart-count');
      if (cc) { const n = c.reduce((s, x) => s + x.qty, 0); cc.textContent = n; cc.hidden = !n; }
      const toastEl = document.getElementById('toast');
      if (toastEl) { toastEl.textContent = wrap.dataset.name + ' added to cart'; toastEl.hidden = false; setTimeout(() => { toastEl.hidden = true; }, 2200); }
    } catch (e) {}
  });
  updateCount();
  updatePrice();
})();
