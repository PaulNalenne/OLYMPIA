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
  });
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => choisir(t));
    t.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; choisir(n); n.focus(); }
    });
  });
  choisir(tabs[0]);
});

// Démo du programme
const series = [...document.querySelectorAll('.serie input')];
series.forEach((s) => s.addEventListener('change', () => {
  const n = series.filter((x) => x.checked).length;
  document.querySelector('[data-xp]').textContent = `${n} / ${series.length} séries`;
  document.querySelector('[data-xp-jauge]').style.width = `${(n / series.length) * 100}%`;
  document.querySelector('[data-xp-fin]').textContent =
    n === series.length ? 'Exercice terminé. Même Héraclès hoche la tête.' : n ? 'Bien. La suivante t\'attend.' : 'Coche tes séries, pour voir.';
}));
