// « Préviens-moi à la sortie », et la désinscription sur la page Confidentialité : l'adresse part vers la base OLYMPIA.
document.querySelectorAll('[data-inscription]').forEach((f) => {
  const etat = f.querySelector('[data-etat]'), bouton = f.querySelector('button'), coach = Kleos.de('.sortie'), retirer = 'retirer' in f.dataset;
  const RATES = { adresse: 'Cette adresse a l\'air incomplète. Vérifie-la.', trop: 'Trop d\'essais d\'un coup. Réessaie dans quelques minutes.' };
  const dire = (texte, fait) => { etat.textContent = texte; etat.classList.toggle('fait', fait); montrer(etat, bouton); };
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (bouton.disabled) return;
    const email = f.email.value.trim(); let recu = 'panne';
    bouton.disabled = true; f.setAttribute('aria-busy', 'true'); etat.textContent = '';
    try {
      const r = await fetch(f.dataset.inscription, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, retirer, surnom: f.surnom?.value }), signal: AbortSignal.timeout?.(15000) });
      recu = (await r.json()).etat;
    } catch { /* pas de réseau : le message le dit */ }
    bouton.disabled = false; f.removeAttribute('aria-busy');
    if (recu !== 'ok') { dire(RATES[recu] ?? 'Ça n\'est pas passé. Vérifie ta connexion et réessaie.', false); coach?.dire('non', 'Aïe. On réessaie ?'); return; }
    f.reset();
    dire(retirer ? `C'est fait : ${email} n'est plus sur la liste.` : `C'est noté ! Kléos écrira à ${email} le jour de la sortie.`, true);
    if (coach) { coach.dire('saut', 'Par Zeus, merci ! Tu seras aux premières loges.'); Kleos.pluie(f.closest('section')); }
  });
});
