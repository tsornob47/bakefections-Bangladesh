// Mobile menu
const burger = document.querySelector('.burger'), nav = document.getElementById('nav');
burger.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  burger.setAttribute('aria-expanded', open);
});
nav.addEventListener('click', e => { if (e.target.tagName === 'A') { nav.classList.remove('open'); burger.setAttribute('aria-expanded', false); } });

// Menu: category tabs + search
const tabs = [...document.querySelectorAll('.tab')], groups = [...document.querySelectorAll('.group')];
const q = document.getElementById('q'), nomatch = document.getElementById('nomatch');
let cat = 'all', wasEmpty = true;
function applyFilter() {
  const term = q.value.trim().toLowerCase();
  let shown = 0;
  groups.forEach(g => {
    const inCat = term || cat === 'all' || g.dataset.cat === cat;
    const title = g.querySelector('.gtitle').textContent;
    let any = false;
    g.querySelectorAll('.item').forEach(i => {
      const ok = inCat && (!term || (i.textContent + ' ' + title).toLowerCase().includes(term));
      i.hidden = !ok; if (ok) any = true;
    });
    g.hidden = !any; if (any) shown++;
  });
  tabs.forEach(x => x.classList.toggle('on', x.dataset.cat === (term ? 'all' : cat)));
  nomatch.hidden = shown > 0;
  nomatch.textContent = shown ? '' : 'No menu items match "' + q.value.trim() + '". Try another word, like cake or donut.';
}
tabs.forEach(t => t.addEventListener('click', () => { cat = t.dataset.cat; q.value = ''; wasEmpty = true; applyFilter(); }));
q.addEventListener('input', () => {
  applyFilter();
  if (wasEmpty && q.value.trim()) document.getElementById('menu').scrollIntoView({ behavior: 'smooth' });
  wasEmpty = !q.value.trim();
});
document.getElementById('search-form').addEventListener('submit', e => {
  e.preventDefault(); document.getElementById('menu').scrollIntoView({ behavior: 'smooth' }); q.blur();
});

// Gallery lightbox
const box = document.getElementById('lightbox'), boxImg = box.querySelector('img'), boxTxt = box.querySelector('p');
document.querySelectorAll('.tile').forEach(t => t.addEventListener('click', () => {
  const img = t.querySelector('img');
  boxImg.hidden = !img; if (img) boxImg.src = img.src;
  boxImg.alt = boxTxt.textContent = t.dataset.title;
  box.showModal();
}));
box.querySelector('.close').addEventListener('click', () => box.close());
box.addEventListener('click', e => { if (e.target === box) box.close(); });

// Reviews (new reviews are kept in this visitor's browser)
const form = document.getElementById('rev-form'), list = document.getElementById('rev-list');
const empty = document.getElementById('rev-empty'), msg = document.getElementById('rev-msg');
function card(r) {
  const a = document.createElement('article'); a.className = 'rev';
  const s = document.createElement('div'); s.className = 'stars';
  s.textContent = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating); s.setAttribute('aria-label', r.rating + ' out of 5');
  const p = document.createElement('p'); p.textContent = r.text;
  const b = document.createElement('b'); b.textContent = r.name;
  a.append(s, p, b); return a;
}
function load() { try { return JSON.parse(localStorage.getItem('bk_reviews') || '[]'); } catch (e) { return []; } }
function save(arr) { try { localStorage.setItem('bk_reviews', JSON.stringify(arr)); } catch (e) {} }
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

// Homepage banner slider
const bt = document.getElementById('b-track');
if (bt) {
  const slides = [...bt.children], dots = document.querySelector('.b-dots'), banner = bt.parentElement;
  let cur = 0, timer;
  const go = i => { cur = (i + slides.length) % slides.length; bt.scrollTo({ left: cur * bt.clientWidth, behavior: 'smooth' }); };
  slides.forEach((s, i) => { const d = document.createElement('button'); d.type = 'button'; d.setAttribute('aria-label', 'Go to slide ' + (i + 1)); d.addEventListener('click', () => go(i)); dots.append(d); });
  const mark = () => { cur = Math.round(bt.scrollLeft / bt.clientWidth); [...dots.children].forEach((d, i) => d.classList.toggle('on', i === cur)); };
  bt.addEventListener('scroll', mark, { passive: true });
  banner.querySelector('.prev').addEventListener('click', () => go(cur - 1));
  banner.querySelector('.next').addEventListener('click', () => go(cur + 1));
  const stop = () => clearInterval(timer);
  const start = () => { stop(); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(() => go(cur + 1), 5000); };
  ['mouseenter', 'focusin', 'touchstart'].forEach(e => banner.addEventListener(e, stop, { passive: true }));
  ['mouseleave', 'focusout', 'touchend'].forEach(e => banner.addEventListener(e, start, { passive: true }));
  window.addEventListener('resize', () => bt.scrollTo({ left: cur * bt.clientWidth }));
  mark(); start();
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

document.getElementById('yr').textContent = new Date().getFullYear();
