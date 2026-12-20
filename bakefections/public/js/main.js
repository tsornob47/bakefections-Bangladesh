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
function applyFilter() {
  if (!menuEl) return;
  const term = q.value.trim().toLowerCase();
  let shown = 0;
  groups.forEach(g => {
    const inCat = term || cat === 'all' || g.dataset.cat === cat;
    const title = g.querySelector('.gtitle').textContent;
    let any = false;
    g.querySelectorAll('.item').forEach(i => {
      const ok = inCat && (!term || (i.querySelector('.info').textContent + ' ' + i.querySelector('.price').textContent + ' ' + title).toLowerCase().includes(term));
      i.hidden = !ok; if (ok) any = true;
    });
    g.hidden = !any; if (any) shown++;
  });
  tabs.forEach(x => x.classList.toggle('on', x.dataset.cat === (term ? 'all' : cat)));
  nomatch.hidden = shown > 0;
  nomatch.textContent = shown ? '' : 'No menu items match "' + q.value.trim() + '". Try another word, like cake or donut.';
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

// Video carousel arrows
const vt = document.getElementById('vid-track');
if (vt) {
  const prev = document.querySelector('.vnav.prev'), next = document.querySelector('.vnav.next');
  const upd = () => { prev.hidden = vt.scrollLeft <= 2; next.hidden = vt.scrollLeft + vt.clientWidth >= vt.scrollWidth - 2; };
  prev.addEventListener('click', () => vt.scrollBy({ left: -vt.clientWidth * 0.9, behavior: 'smooth' }));
  next.addEventListener('click', () => vt.scrollBy({ left: vt.clientWidth * 0.9, behavior: 'smooth' }));
  vt.addEventListener('scroll', upd, { passive: true });
  window.addEventListener('resize', upd); window.addEventListener('load', upd); upd();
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

  function addCart(it, silent) {
    const c = cart(), f = c.find(x => x.slug === it.slug);
    if (f) f.qty += 1; else c.push(Object.assign({}, it, { qty: 1 }));
    LS.set('bk_cart', c); refresh(); if (!silent) toast(it.name + ' added to cart');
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
    const ab = e.target.closest('.add-cart'); if (ab) { addCart(dataOf(ab.closest('.item'))); }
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
