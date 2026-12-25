// Page Contact : prépare l'e-mail, que le visiteur envoie depuis sa propre boîte.
const f = document.querySelector('[data-contact]'), adresse = f.dataset.adresse, etat = f.querySelector('[data-etat]'), coach = Kleos.de('.contact');
const sujet = () => f.querySelector('[name=sujet]:checked');

function adapter() {
  const s = sujet(), probleme = s.value === 'probleme';
  f.querySelectorAll('[data-probleme]').forEach((x) => { x.hidden = !probleme; });
  f.message.placeholder = s.dataset.aide;
  if (coach.base !== s.dataset.bulle) coach.dire('clin', s.dataset.bulle, true);
}

function preparer() {
  let corps = f.message.value.trim();
  if (sujet().value === 'probleme') {
    const infos = [];
    if (f.page.value.trim()) infos.push(`Page : ${f.page.value.trim()}`);
    if (f.appareil.checked) infos.push(`Écran : ${innerWidth} × ${innerHeight}`, `Navigateur : ${navigator.userAgent}`);
    if (infos.length) corps += `\n\n---\n${infos.join('\n')}`;
  }
  return { objet: sujet().dataset.objet, corps };
}

const lien = (base, o) => base + Object.entries(o).map(([k, v]) => `${k}=${encodeURIComponent(v.replace(/\n/g, '\r\n'))}`).join('&');
const dire = (t) => { etat.textContent = t; montrer(etat, f.querySelector('.envois')); coach.dire('saut', 'Relis, envoie, et je m\'en occupe.'); };

f.addEventListener('change', (e) => { if (e.target.name === 'sujet') adapter(); });
f.addEventListener('submit', (e) => {
  e.preventDefault(); const { objet, corps } = preparer();
  location.href = lien(`mailto:${adresse}?`, { subject: objet, body: corps });
  dire('Ton appli mail s\'ouvre avec le message prêt. Rien ne se passe ? Essaie Gmail, Outlook, ou copie le message.');
});
f.querySelectorAll('[data-web]').forEach((b) => b.addEventListener('click', () => {
  if (!f.reportValidity()) return;
  const { objet, corps } = preparer();
  open(b.dataset.web === 'gmail'
    ? lien('https://mail.google.com/mail/?view=cm&fs=1&', { to: adresse, su: objet, body: corps })
    : lien('https://outlook.live.com/mail/0/deeplink/compose?', { to: adresse, subject: objet, body: corps }), '_blank', 'noopener');
  dire(`${b.textContent} s'ouvre dans un nouvel onglet. Relis, puis clique sur Envoyer.`);
}));
f.querySelector('[data-copier]').addEventListener('click', async () => {
  if (!f.reportValidity()) return;
  const { objet, corps } = preparer();
  try { await navigator.clipboard.writeText(`À : ${adresse}\nObjet : ${objet}\n\n${corps}`); dire(`Message copié. Colle-le dans un e-mail à ${adresse}.`); }
  catch { dire(`La copie est bloquée par ton navigateur. Écris directement à ${adresse}.`); }
});

// Lien « Signaler un problème » : sujet choisi et page d'origine remplie
const voulu = new URLSearchParams(location.search).get('sujet');
const radio = [...f.querySelectorAll('[name=sujet]')].find((r) => r.value === voulu);
if (radio) radio.checked = true;
try { const o = new URL(document.referrer); if (voulu === 'probleme' && o.origin === location.origin && o.pathname !== location.pathname) f.page.value = o.pathname; } catch { /* arrivée directe */ }
adapter();
