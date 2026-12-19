// Mobile menu
const burger = document.querySelector('.burger'), nav = document.getElementById('nav');
burger.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  burger.setAttribute('aria-expanded', open);
});
nav.addEventListener('click', e => { if (e.target.tagName === 'A') { nav.classList.remove('open'); burger.setAttribute('aria-expanded', false); } });

// Menu category filter
const tabs = document.querySelectorAll('.tab'), items = document.querySelectorAll('.group');
tabs.forEach(t => t.addEventListener('click', () => {
  tabs.forEach(x => x.classList.toggle('on', x === t));
  items.forEach(i => i.hidden = t.dataset.cat !== 'all' && i.dataset.cat !== t.dataset.cat);
}));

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

document.getElementById('yr').textContent = new Date().getFullYear();
