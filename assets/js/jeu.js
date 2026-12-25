// XP, rang, photo, monstre et Kléos. S'appuie sur outils.js (force, lire, fr).
const $ = (s, z = document) => z.querySelector(s);
const PALIERS = [0, 1000, 2500, 5000, 9000, 15000, 25000]; // XP pour entrer dans chaque rang
const DIVISIONS = ['III', 'II', 'I'];
const DEPART = 4720, CLE = 'olympia-xp';
const R = window.OLYMPIA?.xp;

const memoire = {
  lire() { try { const n = localStorage.getItem(CLE); return n === null || isNaN(n) ? DEPART : Math.max(0, +n); } catch { return DEPART; } },
  ecrire(n) { try { localStorage.setItem(CLE, n); } catch { /* navigation privée */ } },
};

function position(xp) {
  const n = PALIERS.filter((p) => xp >= p).length - 1;
  if (n === 6) return { n, d: 0, debut: PALIERS[6], fin: null };
  const borne = (d) => Math.round(PALIERS[n] + ((PALIERS[n + 1] - PALIERS[n]) * d) / 3);
  const d = [1, 2].filter((x) => xp >= borne(x)).length;
  return { n, d, debut: borne(d), fin: borne(d + 1) };
}

const panneau = $('[data-panneau]');
let xp = memoire.lire(), ajouterXP = () => {};
if (panneau) {
  const medailles = [...panneau.querySelectorAll('[data-m]')], annonce = $('[data-xp-annonce]'), journal = $('[data-xp-journal]');
  const nom = (n, d) => medailles[n].dataset.nom + (n === 6 ? '' : ` ${DIVISIONS[d]}`);
  const afficher = () => {
    const { n, d, debut, fin } = position(xp);
    medailles.forEach((m, i) => { m.hidden = i !== n; });
    $('[data-xp-rang]').textContent = nom(n, d);
    $('[data-xp-titre]').textContent = medailles[n].dataset.titre;
    $('[data-xp-total]').textContent = `${fr(xp)} XP`;
    $('[data-xp-jauge]').style.width = fin ? `${((xp - debut) / (fin - debut)) * 100}%` : '100%';
    $('[data-xp-suite]').textContent = fin ? `encore ${fr(fin - xp)} avant ${d < 2 ? nom(n, d + 1) : nom(n + 1, 0)}` : 'au sommet';
  };
  const feter = () => {
    panneau.classList.remove('promo'); void panneau.offsetWidth; panneau.classList.add('promo');
    panneau.querySelectorAll('.confetti').forEach((c) => c.remove());
    for (let i = 0; i < 26; i++) {
      const c = document.createElement('i'); c.className = 'confetti';
      c.style.cssText = `left:${Math.random() * 100}%;background:${['#ffbf1f', '#ff7a1a', '#7cbf3a', '#5cc4ff'][i % 4]};animation-delay:${Math.random() * 0.5}s`;
      c.addEventListener('animationend', () => c.remove()); panneau.append(c);
    }
  };
  ajouterXP = (gain, raison) => {
    const avant = position(xp); xp += gain; memoire.ecrire(xp); afficher();
    const ap = position(xp), li = document.createElement('li');
    li.innerHTML = `<span>${raison}</span><b>+${fr(gain)} XP</b>`; journal.prepend(li);
    while (journal.children.length > 3) journal.lastChild.remove();
    const vol = document.createElement('i'); vol.className = 'envol'; vol.textContent = `+${gain}`;
    vol.addEventListener('animationend', () => vol.remove()); panneau.append(vol);
    if (ap.n > avant.n) { feter(); annonce.textContent = `Nouveau rang : ${medailles[ap.n].dataset.nom} ! Kléos a la larme à l'œil.`; }
    else if (ap.d > avant.d) { feter(); annonce.textContent = `Tu passes ${nom(ap.n, ap.d)}. Ça grimpe !`; }
    else annonce.textContent = `+${fr(gain)} XP. ${raison}.`;
  };

  const series = [...document.querySelectorAll('.serie input')], finir = $('[data-finir]');
  let finie = false;
  const etatSeance = () => {
    const n = series.filter((s) => s.checked).length;
    $('[data-series]').textContent = `${n} / ${series.length} séries`;
    finir.disabled = n < series.length;
    finir.textContent = finie ? 'Nouvelle séance' : 'Terminer la séance';
  };
  series.forEach((s, i) => s.addEventListener('change', () => { s.disabled = true; ajouterXP(R.serie, `Série ${i + 1} cochée`); etatSeance(); }));
  finir.addEventListener('click', () => {
    if (finie) series.forEach((s) => { s.checked = false; s.disabled = false; });
    else ajouterXP(R.seance, 'Séance terminée');
    finie = !finie; etatSeance(); montrer(finie ? panneau : $('#p-seance'), finir);
  });
  $('[data-perf]').addEventListener('submit', (e) => {
    e.preventDefault(); const v = lire(e.target), f = force(v);
    ajouterXP(Math.round(R.perf_min + R.perf_par_rang * (f.n + f.part)), `${e.target.exo.selectedOptions[0].text}, ${fr(v.charge, 1)} kg × ${v.reps}`);
    montrer(panneau, e.submitter);
  });
  $('[data-xp-zero]').addEventListener('click', () => {
    xp = DEPART; memoire.ecrire(xp); journal.textContent = ''; finie = false;
    series.forEach((s) => { s.checked = false; s.disabled = false; });
    annonce.textContent = 'Coche une série pour lancer la machine.'; etatSeance(); afficher();
  });
  addEventListener('olympia-depart', () => {
    xp = memoire.lire(); afficher(); annonce.textContent = 'Voilà ton rang de départ. À toi de grimper.';
    panneau.focus({ preventScroll: true }); $('#demo-xp').scrollIntoView();
  });
  etatSeance(); afficher();
}

// Simulateur : rang de départ et carte à partager
document.querySelectorAll('[data-outil=rang]').forEach((f) => {
  const etat = $('[data-carte-etat]', f);
  $('[data-depart]', f).addEventListener('click', () => {
    if (!f.reportValidity()) return;
    const { n, part } = force(lire(f));
    memoire.ecrire(n === 6 ? PALIERS[6] : Math.floor(PALIERS[n] + part * (PALIERS[n + 1] - PALIERS[n])));
    if (panneau) dispatchEvent(new Event('olympia-depart')); else location.href = '/#demo-xp';
  });
  $('[data-carte]', f).addEventListener('click', async () => {
    if (!f.reportValidity()) return;
    etat.textContent = 'Kléos sculpte ta carte…'; montrer(etat, f.querySelector('[data-carte]'));
    try {
      const v = lire(f), m = $('[data-rang]:not([hidden])', f);
      const image = await carte(m, `${f.exo.selectedOptions[0].text}, ${fr(v.charge, 1)} kg × ${v.reps}`);
      const fichier = new File([image], 'mon-rang-olympia.png', { type: 'image/png' });
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [fichier] })) {
        await navigator.share({ files: [fichier] }); etat.textContent = 'Carte prête. Pense à taguer @olympiafit.fr.';
      } else {
        const a = document.createElement('a'); a.href = URL.createObjectURL(image); a.download = fichier.name; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000); etat.textContent = 'Carte téléchargée. Pense à taguer @olympiafit.fr.';
      }
    } catch (e) { etat.textContent = e.name === 'AbortError' ? '' : 'La carte n\'a pas pu être créée. Réessaie dans un instant.'; }
  });
});

async function carte(m, exploit) {
  const T = '"Caesar Dressing"', F = 'Fredoka';
  await Promise.all([document.fonts.load(`100px ${T}`), document.fonts.load(`600 40px ${F}`)]);
  const svg = $('svg', m).cloneNode(true); svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); svg.setAttribute('width', 700); svg.setAttribute('height', 700);
  const img = new Image(); img.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`; await img.decode();
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const x = c.getContext('2d');
  const fond = x.createLinearGradient(0, 0, 0, 1920); fond.addColorStop(0, '#1b1038'); fond.addColorStop(1, '#4122a8'); x.fillStyle = fond; x.fillRect(0, 0, 1080, 1920);
  x.fillStyle = '#35208a'; x.fill(new Path2D('M0 1330 300 960 520 1180 760 840 1080 1240V1920H0Z')); x.fillStyle = '#6d45ea'; x.fill(new Path2D('M0 1500Q540 1360 1080 1500V1920H0Z'));
  const frise = new Path2D('M0 28H8V8H38V22H22V16H30M8 28H48');
  for (const y of [0, 1848]) { x.fillStyle = '#ffbf1f'; x.fillRect(0, y, 1080, 72); x.strokeStyle = '#1b1038'; x.lineWidth = 4; for (let i = 0; i < 12; i++) { x.save(); x.translate(i * 96, y); x.scale(2, 2); x.stroke(frise); x.restore(); } }
  x.textAlign = 'center';
  const t = (s, y, police, couleur) => { x.font = police; x.fillStyle = couleur; x.fillText(s, 540, y, 980); };
  t('OLYMPIA', 230, `96px ${T}`, '#ffbf1f'); t('Mon rang', 350, `600 52px ${F}`, '#fff');
  x.drawImage(img, 190, 400, 700, 700);
  t(m.dataset.nom, 1290, `210px ${T}`, '#fff'); t(m.dataset.titre, 1380, `600 62px ${F}`, '#ffe68a'); t(exploit, 1500, `600 48px ${F}`, '#fff');
  t('Et toi, tu pars d\'où ?', 1660, `96px ${T}`, '#fff'); t('olympiafit.fr', 1750, `600 52px ${F}`, '#ffe68a');
  return new Promise((ok, non) => c.toBlob((b) => (b ? ok(b) : non(new Error('image vide'))), 'image/png'));
}

// Photo du repas
const photo = $('[data-photo]');
if (photo) {
  const base = { p: 52, g: 98, l: 24 }, but = { p: 160, g: 270, l: 76 }, kcal = (o) => o.p * 4 + o.g * 4 + o.l * 9;
  const viseur = $('[data-viseur]'), bouton = $('[data-declencher]'), detecte = $('[data-detecte]'), attente = detecte.innerHTML;
  const total = (o) => {
    $('[data-j=kcal]').textContent = fr(kcal(base) + kcal(o));
    for (const k of 'pgl') { $(`[data-j=${k}]`).textContent = base[k] + o[k]; $(`[data-ajout=${k}]`).style.width = `${Math.min(100 - (base[k] / but[k]) * 100, (o[k] / but[k]) * 100)}%`; }
  };
  const choix = () => $('[name=assiette]:checked', photo).value;
  let minuteur;
  const preparer = () => {
    clearTimeout(minuteur); viseur.classList.remove('scan', 'pris'); bouton.disabled = false; bouton.textContent = 'Prendre la photo';
    viseur.querySelectorAll('[data-assiette]').forEach((a) => { a.hidden = a.dataset.assiette !== choix(); });
    detecte.innerHTML = attente; total({ p: 0, g: 0, l: 0 });
  };
  photo.addEventListener('change', preparer);
  bouton.addEventListener('click', () => {
    montrer(viseur, bouton);
    if (viseur.classList.contains('pris')) { preparer(); return; }
    viseur.classList.add('scan'); bouton.disabled = true; bouton.textContent = 'Analyse en cours';
    minuteur = setTimeout(() => {
      const a = OLYMPIA.assiettes.find((y) => y.id === choix()), o = { p: 0, g: 0, l: 0 };
      a.aliments.forEach((y) => { for (const k of 'pgl') o[k] += y[k]; });
      detecte.innerHTML = `<ul class="aliments">${a.aliments.map((y) => `<li><span>${y.nom}</span><span>${y.poids} g</span><b>${fr(kcal(y))} kcal</b></li>`).join('')}</ul><p class="ajoute">Ajouté à ton plan : ${fr(kcal(o))} kcal.</p>`;
      total(o); viseur.classList.replace('scan', 'pris'); bouton.disabled = false; bouton.textContent = 'Recommencer';
      ajouterXP(R.repas, 'Repas pris en photo'); montrer($('.journee', photo), bouton);
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 1500);
  });
  preparer();
}

// Monstre de la semaine
const boss = $('[data-boss]');
if (boss) {
  let vie = 5000; const bouton = $('[data-frapper]'), etat = $('[data-boss-etat]');
  const cris = ['Aïe ! 1 000 kg dans les dents.', 'Il recule. Encore !', 'Il cherche ses lunettes. Enfin, sa lunette.', 'Il vacille. Une dernière série !'];
  const maj = () => { $('[data-vie]').textContent = `${fr(vie)} PV`; $('[data-vie-jauge]').style.width = `${vie / 50}%`; boss.classList.toggle('ko', !vie); bouton.textContent = vie ? 'Frapper : 100 kg × 10' : 'Appeler un autre monstre'; };
  bouton.addEventListener('click', () => {
    if (boss.offsetHeight < innerHeight - 90) montrer(boss); else montrer(etat, $('.boss-vie')); // petit écran : on garde le bouton
    if (!vie) { vie = 5000; etat.textContent = 'Il est revenu. Et il est vexé.'; maj(); return; }
    vie -= 1000; boss.classList.remove('coup'); void boss.offsetWidth; boss.classList.add('coup');
    etat.textContent = vie ? cris[4 - vie / 1000] : `Le Cyclope est à terre ! +${R.boss} XP pour toute la salle.`;
    if (!vie) ajouterXP(R.boss, 'Cyclope vaincu');
    maj();
  });
  maj();
}

// Kléos
const bulle = $('[data-bulle]');
if (bulle) {
  const mots = ['Ta barre m\'a demandé de tes nouvelles.', 'Record battu ? Héraclès vient de te suivre.', 'Dors bien. Même Atlas pose le ciel parfois.', 'Le jour des jambes, c\'est aujourd\'hui. L\'oracle l\'a dit.', 'Encore une série. Après, promis, une série.', 'Les brocolis comptent. Je les ai vus dans l\'assiette, hein.'];
  let i = 0; 
  const bouton = $('[data-parler]'), zone = bulle.parentElement;
  const parler = () => { i = (i + 1) % mots.length; bulle.textContent = mots[i]; montrer(zone, bouton); };
  bouton.addEventListener('click', parler); zone.addEventListener('click', parler); // toucher Kléos marche aussi
}
