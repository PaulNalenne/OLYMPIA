// Amène le résultat d'un clic à l'écran, sans bouger la page s'il est déjà visible.
// Le bouton reste visible aussi quand les deux tiennent à l'écran.
function montrer(cible, bouton) {
  const haut = document.querySelector('.entete').getBoundingClientRect().bottom, place = innerHeight - haut;
  const c = cible.getBoundingClientRect();
  if (c.top >= haut - 1 && c.bottom <= innerHeight + 1) return;
  const b = bouton?.getBoundingClientRect() ?? c;
  const debut = Math.min(c.top, b.top), fin = Math.max(c.bottom, b.bottom);
  const y = fin - debut <= place - 16 ? debut - haut - (place - (fin - debut)) / 2 : c.top - haut - 12;
  scrollBy({ top: y });
}

// Les liens du menu s'arrêtent au bon endroit selon l'écran : si la section est plus haute
// que l'écran, on descend un peu plus pour en montrer davantage (sans jamais cacher son titre).
function ajusterArrets() {
  const place = innerHeight - document.querySelector('.entete').offsetHeight;
  document.querySelectorAll('main > section[id]').forEach((s) => {
    const marge = parseFloat(getComputedStyle(s).paddingTop) - 28;
    const plus = Math.max(0, Math.min(s.offsetHeight - place, marge));
    s.style.scrollMarginTop = `${-Math.round(plus) - 1}px`;
  });
}
ajusterArrets();
addEventListener('resize', ajusterArrets);
addEventListener('click', (e) => { if (e.target.closest('a[href*="#"]')) ajusterArrets(); }, true);
addEventListener('load', async () => { // arrivée depuis une autre page, une fois les polices chargées
  await document.fonts.ready; ajusterArrets();
  const cible = location.hash && document.getElementById(location.hash.slice(1));
  if (cible && scrollY > 0) cible.scrollIntoView({ behavior: 'instant' });
});

// Menu mobile
const bouton = document.querySelector('.menu-bouton'), menu = document.getElementById('menu');
const ouvrir = (o) => { bouton.setAttribute('aria-expanded', o); menu.classList.toggle('ouvert', o); };
bouton.addEventListener('click', () => ouvrir(bouton.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) ouvrir(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') ouvrir(false); });

// Onglets (compétitions, régimes)
document.querySelectorAll('[data-onglets]').forEach((zone) => {
  const tabs = [...zone.querySelectorAll('[role=tab]')];
  const choisir = (t) => tabs.forEach((x) => {
    x.setAttribute('aria-selected', x === t);
    x.tabIndex = x === t ? 0 : -1;
    document.getElementById(x.getAttribute('aria-controls')).hidden = x !== t;
    if (x === t) x.dispatchEvent(new CustomEvent('onglet', { bubbles: true })); // Kléos peut réagir
  });
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => {
      choisir(t);
      montrer(t.closest('.xp') ?? document.getElementById(t.getAttribute('aria-controls')), t);
    });
    t.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; choisir(n); n.focus(); }
    });
  });
  choisir(tabs[0]);
});
