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

// Hero background video (only used when the file exists; skipped for reduced motion / data saver)
const hv = document.querySelector('.hero-video');
if (hv) {
  const wrap = hv.parentElement;
  const skip = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData);
  if (skip) hv.remove();
  else {
    hv.addEventListener('canplay', () => { wrap.classList.add('has-video'); hv.play().catch(() => {}); }, { once: true });
    hv.querySelector('source').addEventListener('error', () => hv.remove());
  }
}

document.getElementById('yr').textContent = new Date().getFullYear();
