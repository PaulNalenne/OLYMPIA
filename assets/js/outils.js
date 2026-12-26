const fr = (n, d = 0) => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
const demi = (n) => Math.round(n * 2) / 2;
const epley = (c, r) => (r === 1 ? c : c * (1 + r / 30));
const brzycki = (c, r) => (c * 36) / (37 - r);
const chiffre = (n, u, t) => `<div class="chiffre"><b>${n}</b> ${u}<span>${t}</span></div>`;

function energie({ sexe, age, taille, poids, act }) {
  const base = 10 * poids + 6.25 * taille - 5 * age + (sexe === 'h' ? 5 : -161);
  const maintien = base * act, plancher = sexe === 'h' ? 1500 : 1200;
  return { base, maintien, seche: Math.max(plancher, maintien - 500), masse: maintien + 300 };
}

// Seuils indicatifs : 1RM / poids de corps, pour un homme de 75 kg. Tractions et dips : corps compris. Mêmes chiffres que dans l'application.
const SEUILS = {
  couche: [0.5, 0.75, 1, 1.25, 1.55, 1.9],
  squat: [0.7, 1, 1.35, 1.75, 2.15, 2.6],
  terre: [0.9, 1.25, 1.65, 2.05, 2.5, 3],
  militaire: [0.3, 0.45, 0.6, 0.78, 0.97, 1.2],
  traction: [0.85, 1, 1.17, 1.4, 1.68, 1.98],
  dips: [0.95, 1.1, 1.32, 1.6, 1.92, 2.28],
};
const FEMME = { couche: 0.6, squat: 0.74, terre: 0.76, militaire: 0.64, traction: 0.78, dips: 0.78 }; // référence : 60 kg

const AU_CORPS = ['traction', 'dips']; // on y porte son propre corps, avec ou sans lest

// Rang (0 à 6) correspondant à une série, et avancée (0 à 1) vers le suivant
function force(v) {
  const max = AU_CORPS.includes(v.exo) ? epley(v.poids + v.charge, Math.min(v.reps, 20)) : epley(v.charge, v.reps), ref = v.sexe === 'h' ? 75 : 60;
  const kg = SEUILS[v.exo].map((s) => s * (v.sexe === 'h' ? 1 : FEMME[v.exo]) * Math.cbrt(ref) * Math.cbrt(v.poids) ** 2);
  const n = kg.filter((k) => max >= k).length, bas = n ? kg[n - 1] : 0;
  return { max, kg, n, part: n === 6 ? 0 : (max - bas) / (kg[n] - bas) };
}
// « Squat, 100 kg × 5 », « Tractions, 12 répétitions » ou « Dips, +20 kg × 5 »
function enPerf(f) {
  const v = lire(f), nom = f.exo.selectedOptions[0].text;
  if (!AU_CORPS.includes(v.exo)) return `${nom}, ${fr(v.charge, 1)} kg × ${v.reps}`;
  return v.charge ? `${nom}, +${fr(v.charge, 1)} kg × ${v.reps}` : `${nom}, ${v.reps} répétition${v.reps > 1 ? 's' : ''}`;
}
// Tractions et dips : la charge devient un lest, qui peut être nul
document.querySelectorAll('form').forEach((f) => {
  const mot = f.querySelector('[data-charge]'); if (!mot) return;
  const garde = {}; let avant = f.exo.value;
  const adapter = () => {
    const corps = AU_CORPS.includes(f.exo.value), etait = AU_CORPS.includes(avant); avant = f.exo.value;
    mot.textContent = corps ? mot.dataset.charge.replace('Charge', 'Lest') : mot.dataset.charge;
    f.charge.min = corps ? 0 : 1; f.reps.max = corps ? 100 : 15;
    if (corps !== etait) { garde[etait] = [f.charge.value, f.reps.value]; [f.charge.value, f.reps.value] = garde[corps] ?? [0, 8]; }
  };
  f.exo.addEventListener('input', adapter); adapter(); // avant le calcul, qui suit le même événement
});
const lire = (f) => Object.fromEntries([...new FormData(f)].map(([k, x]) => [k, x !== '' && !isNaN(x) ? +x : x]));

const OUTILS = {
  rang(v, f) {
    const { max, kg, n, part } = force(v);
    const m = [...f.querySelectorAll('[data-rang]')];
    m.forEach((x, i) => { x.hidden = i !== n; });
    const s = (k, t) => { f.querySelector(`[data-r=${k}]`).textContent = t; };
    s('nom', `${m[n].dataset.nom}, ${m[n].dataset.titre}`);
    const corps = AU_CORPS.includes(v.exo);
    s('detail', `1RM estimé\u00a0: ${fr(max, 1)} kg${corps ? ' corps compris' : ''}, soit ${fr(max / v.poids, 2)} × ton poids.`);
    f.querySelector('[data-r=jauge]').style.width = `${n === 6 ? 100 : part * 100}%`;
    s('suite', n === 6 ? 'Niveau Émeraude : dans l\'application, une vidéo te fera entrer. La suite se gagne à l\'entraînement.' : `Encore ${fr(Math.max(0.5, Math.ceil((kg[n] - max) * 2) / 2), 1)} kg de ${corps ? 'force' : '1RM'} pour viser ${m[n + 1].dataset.nom}.`);
  },
  '1rm'(v) {
    const m = epley(v.charge, v.reps);
    const usage = { 95: '2', 90: '3 à 4', 85: '5 à 6', 80: '7 à 8', 75: '9 à 10', 70: '11 à 12', 60: '15 et plus' };
    return chiffre(fr(m, 1), 'kg', 'ton 1RM estimé (Epley)') + `<p>Contrôle avec Brzycki : ${fr(brzycki(v.charge, v.reps), 1)} kg.</p>
      <table><thead><tr><th>Intensité</th><th>Charge</th><th>Répétitions</th></tr></thead><tbody>${[95, 90, 85, 80, 75, 70, 60].map((p) => `<tr><td>${p} %</td><td>${fr(demi((m * p) / 100), 1)} kg</td><td>${usage[p]}</td></tr>`).join('')}</tbody></table>`;
  },
  disques(v, f) {
    if (v.charge < v.barre) return `<p class="alerte">La barre pèse déjà ${v.barre} kg. Monte la charge ou change de barre.</p>`;
    let reste = (v.charge - v.barre) / 2; const mis = [];
    [...f.querySelectorAll('[name=d]:checked')].map((x) => +x.value).forEach((d) => { while (reste >= d - 1e-9) { mis.push(d); reste -= d; } });
    const total = v.barre + 2 * mis.reduce((a, b) => a + b, 0);
    const compte = [...new Set(mis)].map((d) => `<li><b>${mis.filter((x) => x === d).length} × ${fr(d, 2)} kg</b></li>`).join('');
    return `<p class="titre-res">De chaque côté</p><div class="barre-vue" aria-hidden="true"><i class="manche"></i>${mis.map((d) => `<i class="d d${String(d).replace('.', '-')}"><span>${fr(d, 2)}</span></i>`).join('')}<i class="embout"></i></div>
      ${mis.length ? `<ul class="compte">${compte}</ul>` : '<p>Rien, la barre suffit.</p>'}
      ${reste > 0.001 ? `<p class="alerte">Charge exacte impossible avec ces disques. Au plus proche : ${fr(total, 2)} kg.</p>` : ''}`;
  },
  calories(v) {
    const e = energie(v);
    return chiffre(fr(e.maintien), 'kcal', 'par jour pour garder ton poids') + `<div class="trois">${chiffre(fr(e.seche), 'kcal', 'pour sécher')}${chiffre(fr(e.masse), 'kcal', 'pour prendre du muscle')}${chiffre(fr(e.base), 'kcal', 'dépensées au repos')}</div>`;
  },
  macros(v) {
    const k = energie(v)[v.obj]; let p = 2 * v.poids, l = v.poids;
    const max = 0.8 * k, pris = p * 4 + l * 9;
    if (pris > max) { p *= max / pris; l *= max / pris; }
    const g = (k - p * 4 - l * 9) / 4;
    return chiffre(fr(k), 'kcal', 'par jour') + `<div class="barre-macros" aria-hidden="true"><i style="flex:${p * 4}"></i><i style="flex:${g * 4}"></i><i style="flex:${l * 9}"></i></div>
      <ul class="macros"><li><b>${fr(p)} g</b>protéines</li><li><b>${fr(g)} g</b>glucides</li><li><b>${fr(l)} g</b>lipides</li></ul>`;
  },
  proteines(v) {
    const [a, b] = { maintien: [1.2, 1.6], masse: [1.6, 2.2], seche: [1.8, 2.4] }[v.obj];
    return chiffre(`${fr(a * v.poids)} à ${fr(b * v.poids)}`, 'g', 'de protéines par jour') + `<p>Soit environ ${fr((((a + b) / 2) * v.poids) / v.repas)} g à chacun de tes ${v.repas} repas.</p>`;
  },
  masse(v, f) {
    const h = v.sexe === 'h', tour = h ? v.ventre - v.cou : v.ventre + v.hanches - v.cou, L = Math.log10;
    const t = tour > 0 ? 495 / (h ? 1.0324 - 0.19077 * L(tour) + 0.15456 * L(v.taille) : 1.29579 - 0.35004 * L(tour) + 0.221 * L(v.taille)) - 450 : NaN;
    if (!(t >= 2 && t <= 70)) return '<p class="alerte">Ces mesures ne donnent pas un résultat crédible. Vérifie-les.</p>';
    return chiffre(fr(t, 1), '%', 'de masse grasse estimée') + `<div class="trois">${chiffre(fr((v.poids * t) / 100, 1), 'kg', 'de masse grasse')}${chiffre(fr(v.poids * (1 - t / 100), 1), 'kg', 'de masse maigre')}</div>`;
  },
};

document.querySelectorAll('form.outil').forEach((f) => {
  const calculer = () => {
    const femme = f.querySelector('[data-femme]');
    if (femme) { femme.hidden = f.elements.sexe.value === 'h'; femme.querySelector('input').disabled = femme.hidden; }
    const sortie = f.querySelector('[data-sortie]');
    f.classList.toggle('invalide', !f.checkValidity());
    if (!f.checkValidity()) {
      if (sortie) sortie.innerHTML = '<p class="alerte">Vérifie le champ en rouge : la valeur manque ou sort des limites.</p>';
      else f.querySelector('[data-r=suite]').textContent = 'Vérifie le champ en rouge : la valeur manque ou sort des limites.';
      return;
    }
    const v = lire(f);
    const html = OUTILS[f.dataset.outil](v, f);
    if (sortie) sortie.innerHTML = html;
  };
  f.addEventListener('input', calculer);
  f.addEventListener('submit', (e) => e.preventDefault());
  f.addEventListener('keydown', (e) => { // « OK » du clavier : on ferme le clavier et on montre le résultat
    if (e.key === 'Enter' && e.target.matches('input[type=number]')) { e.preventDefault(); e.target.blur(); montrer(f.querySelector('.resultat')); }
  });
  calculer();
});
