// Kléos prend vie : il cligne des yeux, suit le curseur et réagit quand on le touche, comme dans l'application.
// Autour de lui, des étoiles filent et les nuages lâchent un éclair. Rien ne bouge si l'appareil demande moins d'animations.
const Kleos = (() => {
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const entre = (min, max) => min + Math.random() * (max - min);
  const tous = (s, zone = document) => [...zone.querySelectorAll(s)];

  // Il ne réagit pas pareil à la tête, au bras, au ventre ou aux pieds. vite : on le chatouille à toute allure. long : on garde le doigt posé.
  const REACTIONS = {
    tete: [['clin', 'non', 'saut'], ['Doucement, le casque brille !', 'Mes ailes ! Je les ai lissées ce matin.', 'Zeus me coiffe lui-même, tu sais.', 'Un clin d\'œil, et on y retourne.']],
    bras: [['muscle', 'salut', 'muscle'], ['Tu as vu ce biceps ?', 'Trois mille ans de tractions.', 'Touche, c\'est du bronze.', 'Le tien pousse aussi. Je le vois.']],
    ventre: [['rire', 'danse', 'rire'], ['Hé, ça chatouille !', 'Arrête, je perds mon souffle !', 'Là, c\'est le gainage qui parle.', 'Ha ha ! Encore une fois ?']],
    pieds: [['saut', 'salto', 'danse'], ['Pas sur les sandales !', 'Hop ! Hermès me les a prêtées.', 'Je décolle !', 'Le jour des jambes, je saute plus haut.']],
    vite: [['salto'], ['Stop, stop, stop ! Je suis chatouilleux.', 'Quelle vitesse ! Garde ça pour ta séance.', 'D\'accord, tu as gagné. Salto !']],
    long: [['foudre'], ['Tu as réveillé Zeus !', 'La foudre est avec toi.', 'Voilà ce que ça donne quand on tient bon.']],
    reveil: [['saut'], ['Je dormais pas ! Je reposais mes yeux.', 'Hein ? Quoi ? On s\'entraîne ?', 'Je rêvais de squats.']],
  };
  const PARTIES = ['tete', 'bras', 'ventre', 'pieds'];
  const MANIES = ['salut', 'clin', 'muscle', 'salut', 'danse']; // ce qu'il fait tout seul, de temps en temps
  const SOMMEIL = 26000; // si on l'oublie, il pique du nez
  // Section « Voici Kléos, ton coach » : la phrase reste jusqu'au toucher suivant.
  const CONSEILS = [
    'Ta barre m\'a demandé de tes nouvelles.', 'Record battu ? Héraclès vient de te suivre.', 'Dors bien. Même Atlas pose le ciel parfois.',
    'Le jour des jambes, c\'est aujourd\'hui. L\'oracle l\'a dit.', 'Encore une série. Après, promis, une série.', 'Les brocolis comptent. Je les ai vus dans l\'assiette, hein.',
  ];
  // En haut de l'accueil, chaque toucher est une répétition, et la série en compte dix.
  const SERIE = [
    'Et une ! Encore.', 'Et de deux !', 'Et de trois !', 'Allez, encore une.', 'Cinq ! Zeus applaudit.',
    'Tu en veux encore ?', 'Mes épaules parlent grec.', 'Plus que deux !', 'La dernière, promis.', 'Série finie ! Tes XP t\'attendent plus bas.',
  ];

  /* Les gestes. Les distances sont en unités du dessin, haut de 640. */
  const etape = (offset, transform, easing = 'ease-in-out') => ({ offset, transform, easing });
  const pose = (y = 0, large = 1, haut = 1, tourne = 0, x = 0) => `translate(${x}px,${y}px) rotate(${tourne}deg) scale(${large},${haut})`;
  const fin = { transform: 'none' };
  const SAUT = [etape(0.1, pose(0, 1.07, 0.89), 'cubic-bezier(.2,.7,.4,1)'), etape(0.36, pose(-78, 0.95, 1.07), 'cubic-bezier(.6,0,.85,.4)'), etape(0.6, pose()), etape(0.68, pose(0, 1.08, 0.88)), etape(0.83, pose(0, 0.98, 1.04)), fin];
  const OMBRE = [etape(0.1, 'scale(1.06)'), etape(0.36, 'scale(.66)'), etape(0.6, 'scale(1)'), etape(0.68, 'scale(1.08)'), fin];
  /** Une pirouette complète, autour de son ventre. */
  const vole = (y, angle, large = 1, haut = 1) => `translate(0px,${y - 270}px) rotate(${angle}deg) translate(0px,270px) scale(${large},${haut})`;
  const SALTO = [etape(0.1, vole(0, 0, 1.07, 0.89), 'cubic-bezier(.2,.7,.4,1)'), etape(0.36, vole(-190, 180, 0.96, 1.05), 'cubic-bezier(.6,0,.85,.5)'), etape(0.66, vole(0, 360)), etape(0.66, vole(0, 0)), etape(0.74, vole(0, 0, 1.08, 0.88)), etape(0.87, vole(0, 0, 0.98, 1.04)), fin];
  const RIRE = [...[0.93, 1.03, 0.93, 1.03, 0.95].map((h, i) => etape((i + 1) / 6.5, pose(0, 2 - h, h, i % 2 ? 1.5 : -1.5))), fin];
  const battre = (cote) => [...[-28, 14, -24, 12].map((a, i) => etape((i + 1) / 5.5, `rotate(${a * cote}deg)`)), fin];
  const ECLAIR = '<path fill="#ffe68a" d="M36 2 10 36H28L22 62 54 26H35Z"/><path fill="#ffbf1f" d="M36 2 35 26H54L22 62 32 32H22Z"/>';
  const ETINCELLE = '<path class="k-etincelle" d="M0-18Q1.5-1.5 18 0 1.5 1.5 0 18-1.5 1.5-18 0-1.5-1.5 0-18Z"/>';
  const feuille = (couleur) => `<g><path fill="${couleur}" d="M0-22Q16-2 0 22-16-2 0-22Z"/><path d="M0-15V18" stroke="#1b1038" stroke-opacity=".25" stroke-width="2.4"/></g>`;

  /** Anime un morceau du dessin depuis sa position du moment, puis le rend à son mouvement de repos. */
  function jouer(e, duration, etapes, delay = 0) {
    if (!e || calme.matches) return;
    const depart = getComputedStyle(e).transform;
    e.film?.cancel();
    e.classList.add('occupe');
    e.film = e.animate([{ transform: depart, easing: 'ease-out' }, ...etapes], { duration, delay, fill: 'backwards' });
    e.film.onfinish = () => { e.film.cancel(); e.classList.remove('occupe'); }; // annulée, sinon le navigateur n'accélère plus le mouvement de repos
  }

  const acteurs = new Map(), enVue = new Set(); // ceux qui bougent, et ceux qu'on voit à l'écran
  let vu = -1e4; // la dernière fois qu'il y avait quelque chose à regarder

  class Coach {
    constructor(zone) {
      this.zone = zone; this.role = zone.dataset.coach;
      this.dessin = zone.querySelector('.kleos'); this.parole = zone.querySelector('.parole'); this.bulle = zone.querySelector('.bulle');
      for (const nom of ['ombre', 'corps', 'tete', 'pupilles', 'bras', 'halteres', 'mets', 'aile-g', 'aile-d', 'main', 'biceps']) this[nom] = this.dessin.querySelector(`.k-${nom}`);
      this.base = this.bulle.textContent; this.touches = 0; this.fois = {}; this.dernieres = []; this.touche = performance.now();
      const bouton = Object.assign(document.createElement('button'), { type: 'button', className: 'k-toucher' });
      bouton.setAttribute('aria-label', this.role === 'serie' ? 'Faire pousser une répétition à Kléos' : 'Taquiner Kléos');
      this.dessin.append(bouton);
      const annoncer = () => this.bulle.setAttribute('role', 'status'); // lue à voix haute seulement si on s'intéresse à lui
      bouton.addEventListener('focus', annoncer);
      bouton.addEventListener('click', (e) => { annoncer(); if (this.tenu) this.tenu = false; else this.toucher(e.detail ? this.endroit(e) : undefined); });
      this.bulle.addEventListener('click', () => { annoncer(); this.toucher(); });
      if (this.role !== 'serie') this.tenir(bouton, annoncer);
    }

    /** Où l'a-t-on touché ? La même découpe que dans l'application. */
    endroit(e) {
      const r = this.dessin.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      return y > 0.36 && y < 0.68 && (x < 0.27 || x > 0.73) ? 'bras' : y < 0.55 ? 'tete' : y < 0.8 ? 'ventre' : 'pieds';
    }
    /** Le doigt reste posé : il gonfle, et la foudre tombe quand on lâche. */
    tenir(bouton, annoncer) {
      let attente, charge;
      const lacher = () => {
        clearTimeout(attente);
        if (!charge) return;
        charge.cancel(); charge = null; annoncer(); this.toucher('long'); setTimeout(() => { this.tenu = false; }, 60);
      };
      bouton.addEventListener('pointerdown', (e) => {
        this.tenu = false;
        if (e.button) return;
        attente = setTimeout(() => { this.tenu = true; this.mine('joie', 3000); charge = this.dessin.animate(calme.matches ? [] : [{ transform: 'none' }, { transform: 'scale(1.09)' }], { duration: 700, easing: 'ease-out', fill: 'forwards' }); }, 420);
      });
      for (const e of ['pointerup', 'pointercancel', 'pointerleave']) bouton.addEventListener(e, lacher);
      bouton.addEventListener('contextmenu', (e) => { if (this.tenu) e.preventDefault(); });
    }

    /** Il entre à l'écran ou en sort. */
    entrer() {
      this.touche = performance.now(); this.reveiller();
      if (!calme.matches) this.vivre();
      if (this.role === 'serie') this.invite = setTimeout(() => { if (!this.touches) this.dire('clin', `${matchMedia('(hover: hover)').matches ? 'Clique sur moi' : 'Touche-moi'}, je pousse une rep !`, true); }, 5000);
    }
    sortir() { clearTimeout(this.vie); clearTimeout(this.invite); }
    /** La première fois qu'on le voit bien, il salue d'un geste, sauf s'il est déjà en train de réagir. */
    arriver() {
      if (calme.matches || this.bouge) return;
      if (this.role === 'serie') this.pousser(); else this.geste(this.zone.dataset.arrive ?? (this.main ? 'salut' : 'saut'));
    }
    vivre() {
      clearTimeout(this.vie);
      this.vie = setTimeout(() => {
        const seul = performance.now() - Math.max(this.touche, vu);
        if (this.role !== 'serie' && seul > SOMMEIL) { this.dormir(); return; }
        if (!this.repos && this.role !== 'serie' && seul > 5000 && Math.random() < 0.3) this.geste(MANIES[Math.floor(Math.random() * MANIES.length)]);
        else if (!this.repos) {
          this.mine('fermes', 140);
          if (performance.now() - vu > 2500) this.regarder(...[[0, 0], [0, 0], [-0.9, 0], [0.9, 0], [0.2, -0.9], [-0.6, 0.5]][Math.floor(Math.random() * 6)]);
        }
        this.vivre();
      }, entre(2200, 4800));
    }

    /** On l'a oublié : il pique un somme, jusqu'à ce qu'on le touche ou qu'on repasse le voir. */
    dormir() {
      clearTimeout(this.repos); this.repos = 0; this.dessin.dataset.yeux = 'fermes'; this.sieste = true;
      this.tete.style.transform = 'translate(4px,12px) rotate(5deg)';
      const g = document.createElement('span'); g.className = 'k-ronfle'; g.setAttribute('aria-hidden', 'true'); g.innerHTML = '<i>z</i><i>z</i><i>z</i>';
      this.dessin.insertBefore(g, this.dessin.querySelector('.k-toucher'));
    }
    reveiller() {
      if (!this.sieste) return false;
      this.sieste = false; delete this.dessin.dataset.yeux; this.tete.style.transform = ''; this.dessin.querySelector('.k-ronfle')?.remove();
      if (enVue.has(this)) this.vivre();
      return true;
    }

    /** Ses yeux pendant un moment : fermes, clin ou joie. */
    mine(sorte, duree) {
      clearTimeout(this.repos);
      this.dessin.dataset.yeux = sorte;
      this.repos = setTimeout(() => { this.repos = 0; delete this.dessin.dataset.yeux; }, duree);
    }
    /** Il regarde de -1 à 1 : à gauche ou à droite, en haut ou en bas. */
    regarder(x, y) {
      this.pupilles.style.transform = `translate(${x * 8}px,${y * 7}px)`;
      this.tete.style.transform = `translate(${x * 5}px,${y * 4}px) rotate(${x * 2}deg)`;
    }
    suivre(x, y) { if (!this.sieste) this.regarder(...vers(this.dessin, 0.5, 0.42, x, y)); }

    geste(nom) {
      this.reveiller();
      this.bouge = true;
      this.mine(nom === 'clin' ? 'clin' : nom === 'non' || nom === 'salut' ? '' : 'joie', nom === 'muscle' ? 1250 : 900);
      if (calme.matches) return;
      if (nom === 'saut' || nom === 'foudre') {
        jouer(this.corps, 950, SAUT); jouer(this.ombre, 950, OMBRE);
        jouer(this['aile-g'], 760, battre(1), 120); jouer(this['aile-d'], 760, battre(-1), 120);
        [...this.mets?.children ?? []].forEach((e, i) => jouer(e, 520, [etape(0.42, `translateY(${i % 2 ? -62 : -44}px)`, 'ease-in'), fin], 470 + i * 45));
        this.parole.animate([fin, etape(0.36, `translateY(${-this.dessin.offsetHeight * 0.045}px)`, 'ease-in'), etape(0.6, 'none'), fin], 950); // son cimier pousse la bulle
      } else if (nom === 'salto') {
        jouer(this.corps, 1050, SALTO); jouer(this.ombre, 1050, [etape(0.1, 'scale(1.06)'), etape(0.36, 'scale(.5)'), etape(0.66, 'scale(1)'), etape(0.74, 'scale(1.08)'), fin]);
      } else if (nom === 'rire') {
        jouer(this.corps, 760, RIRE); jouer(this.tete, 760, [...[-4, 4, -4, 3].map((a, i) => etape((i + 1) / 5, `translate(0px,${i % 2 ? 0 : 8}px) rotate(${a}deg)`)), fin]);
      } else if (nom === 'muscle') {
        jouer(this.corps, 1150, [etape(0.2, pose(0, 1.03, 0.97)), etape(0.4, pose(-6, 1.01, 1.03)), etape(0.6, pose(0, 1.03, 0.97)), etape(0.8, pose(-6, 1.01, 1.03)), fin]);
        jouer(this.main, 1150, [etape(0.25, 'rotate(-16deg)'), etape(0.75, 'rotate(-12deg)'), fin]);
        [...this.biceps?.children ?? []].forEach((e) => { e.style.cssText = 'transform-box:fill-box;transform-origin:center'; jouer(e, 1150, [etape(0.2, 'scale(1.5)'), etape(0.4, 'scale(1.15)'), etape(0.6, 'scale(1.5)'), etape(0.8, 'scale(1.15)'), fin]); });
      } else if (nom === 'salut') {
        jouer(this.main, 1000, [...[-16, 18, -14, 16].map((a, i) => etape((i + 1) / 5.2, `rotate(${a}deg)`)), fin]);
        jouer(this.tete, 1000, [etape(0.25, 'translate(5px,2px) rotate(6deg)'), etape(0.75, 'translate(5px,2px) rotate(6deg)'), fin]);
        jouer(this.corps, 1000, [etape(0.3, pose(-10, 0.99, 1.02, 1.5)), etape(0.6, pose()), fin]);
      } else if (nom === 'danse') {
        jouer(this.corps, 900, [...[7, -7, 7, -7].map((a, i) => etape((i + 1) / 5, pose(i % 2 ? 0 : -26, 1, 1, a))), fin]);
      } else if (nom === 'clin') {
        jouer(this.corps, 900, [etape(0.2, pose(0, 1, 1, 2.5)), etape(0.72, pose(0, 1, 1, 2.5)), fin]);
        jouer(this.tete, 900, [etape(0.2, 'translate(6px,2px) rotate(8deg)'), etape(0.72, 'translate(6px,2px) rotate(8deg)'), fin]);
      } else if (nom === 'non') {
        jouer(this.tete, 560, [...[-1, 1, -0.8, 0.5].map((x, i) => etape((i + 1) / 5, `translate(${x * 14}px) rotate(${x * 5}deg)`)), fin]);
        jouer(this.corps, 560, [...[-1, 1, -0.8, 0.5].map((x, i) => etape((i + 1) / 5, pose(0, 1, 1, 0, x * 7))), fin]);
      }
      if (nom === 'foudre') this.foudroyer();
    }
    /** Il pousse sa barre une fois. */
    pousser() {
      this.mine('joie', 620);
      jouer(this.halteres, 640, [etape(0.24, 'translateY(56px)', 'cubic-bezier(.3,.6,.4,1)'), etape(0.66, 'translateY(-13px)'), fin]);
      jouer(this.bras, 640, [etape(0.24, 'scaleY(.68)', 'cubic-bezier(.3,.6,.4,1)'), etape(0.66, 'scaleY(1.07)'), fin]);
      jouer(this.corps, 640, [etape(0.24, pose(0, 1.04, 0.95), 'cubic-bezier(.3,.6,.4,1)'), etape(0.66, pose(0, 0.98, 1.03)), fin]);
    }

    /** Joue un geste et change sa phrase. reste : elle devient sa phrase habituelle, sinon il y revient tout seul. */
    dire(geste, mot, reste = false) {
      if (geste && enVue.has(this)) this.geste(geste);
      clearTimeout(this.oubli);
      if (reste) this.base = mot; else this.oubli = setTimeout(() => this.ecrire(this.base), 3500);
      this.ecrire(mot);
    }
    ecrire(mot) {
      if (this.bulle.textContent === mot) return;
      this.bulle.textContent = mot;
      if (!calme.matches) this.bulle.animate([{ transform: 'scale(.84)' }, { transform: 'scale(1.05)', offset: 0.45 }, fin], { duration: 340, easing: 'ease-out' });
    }

    /** zone : l'endroit touché. Sans elle (sa bulle, le clavier, le bouton « Faire parler Kléos »), il les prend l'un après l'autre. */
    toucher(zone) {
      const n = this.touches++, ici = performance.now(), dormait = this.reveiller();
      this.touche = ici;
      if (this.role === 'serie') this.repeter((n % 10) + 1);
      else {
        this.dernieres = [...this.dernieres.filter((t) => ici - t < 1500), ici];
        const vite = this.dernieres.length > 4, ou = dormait ? 'reveil' : vite && zone !== 'long' ? 'vite' : zone ?? PARTIES[n % 4];
        if (vite) this.dernieres = [];
        const fois = this.fois[ou] ?? 0, [gestes, mots] = REACTIONS[ou], geste = gestes[fois % gestes.length];
        this.fois[ou] = fois + 1;
        if (this.role === 'conseils' && !dormait && !vite && (!zone || (zone !== 'long' && n % 2))) this.dire(geste, CONSEILS[(this.conseil = (this.conseil ?? 0) + 1) % CONSEILS.length], true);
        else this.dire(geste, mots[fois % mots.length]);
        if (!['clin', 'non', 'salut'].includes(geste)) this.eclater();
      }
      montrer(this.bulle, this.dessin);
    }
    repeter(n) {
      this.pousser();
      if (n % 5 === 0) { this.geste('foudre'); this.eclater(); }
      if (n === 10) pluie(this.zone.closest('section'));
      this.dire(null, SERIE[n - 1]);
      if (calme.matches) return;
      const compte = Object.assign(document.createElement('b'), { className: 'k-compte', textContent: n === 5 ? 'Par Zeus !' : n === 10 ? 'Olympien !' : `${n} rep${n > 1 ? 's' : ''}` });
      this.dessin.append(compte);
      compte.animate([{ opacity: 0, transform: 'none' }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.65 }, { opacity: 0, transform: 'translateY(-130px)' }], 1100).onfinish = () => compte.remove();
    }

    /** Des dessins posés sur lui le temps d'un effet. */
    effet(contenu, duree) {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.innerHTML = contenu; this.dessin.querySelector('svg').append(g); setTimeout(() => g.remove(), duree);
      return [...g.children];
    }
    eclater() {
      if (calme.matches) return;
      this.effet(Array.from({ length: 10 }, (_, i) => (i % 2 ? ETINCELLE : feuille(i % 4 ? '#ffe07a' : '#ffbf1f'))).join(''), 1000).forEach((e, i) => {
        const angle = ((-172 + i * 18.2) * Math.PI) / 180, loin = i % 2 ? 390 : 320, x = 240 + Math.cos(angle) * loin, y = 250 + Math.sin(angle) * loin, tour = i % 2 ? 200 : -200;
        e.animate([
          { opacity: 0, transform: 'translate(240px,250px) rotate(0deg) scale(.5)', easing: 'cubic-bezier(.15,.7,.4,1)' }, { opacity: 1, offset: 0.08 },
          { opacity: 1, offset: 0.6, transform: `translate(${x}px,${y}px) rotate(${tour * 0.6}deg) scale(1)`, easing: 'ease-in' }, { opacity: 0, transform: `translate(${x}px,${y + 64}px) rotate(${tour}deg) scale(.9)` },
        ], { duration: 950, fill: 'both' });
      });
    }
    foudroyer() {
      this.effet([['-118 26', 10], ['452 -4', -10]].map(([ou, angle]) => `<g><g transform="translate(${ou}) rotate(${angle}) scale(3.4)">${ECLAIR}</g></g>`).join(''), 800)
        .forEach((e) => e.animate([{ opacity: 0 }, { opacity: 1, offset: 0.22 }, { opacity: 1, offset: 0.45 }, { opacity: 0 }], { duration: 760, fill: 'both' }));
      tous('.nuage', this.zone.closest('section')).forEach(gronder);
    }
  }

  /* Le regard : la direction d'un point de l'écran, vue des yeux d'un personnage. */
  function vers(dessin, cx, cy, x, y) {
    const r = dessin.getBoundingClientRect(), dx = x - r.left - r.width * cx, dy = y - r.top - r.height * cy;
    const loin = Math.hypot(dx, dy) || 1, force = Math.min(1, loin / (r.width * 0.5));
    return [(dx / loin) * force, (dy / loin) * force];
  }
  let trame = 0, point;
  const regarder = (x, y) => {
    vu = performance.now(); point = [x, y];
    if (!calme.matches) trame ||= requestAnimationFrame(() => { trame = 0; enVue.forEach((a) => a.suivre?.(...point)); });
  };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') regarder(e.clientX, e.clientY); }, { passive: true });
  addEventListener('pointerdown', (e) => regarder(e.clientX, e.clientY), { passive: true });
  const lire = ({ target: t }) => { // il lit ce qu'on écrit
    if (!t.matches?.('textarea, input:not([type=radio], [type=checkbox])')) return;
    const r = t.getBoundingClientRect(), ligne = t.value.split('\n').pop().length * 9;
    regarder(r.left + 20 + (ligne % Math.max(1, r.width - 40)), Math.min(r.bottom, r.top + 24 + Math.floor(ligne / Math.max(1, r.width - 40)) * 26));
  };
  document.addEventListener('input', lire); document.addEventListener('focusin', lire);

  /* Le ciel */
  function filer(ciel) {
    const e = Object.assign(document.createElement('span'), { className: 'filante' }), course = Math.min(ciel.clientWidth * 0.7, 720), x = entre(0.5, 0.98) * ciel.clientWidth, y = entre(0.01, 0.16) * ciel.clientHeight;
    ciel.append(e);
    e.animate([{ opacity: 0, transform: `translate(${x}px,${y}px) rotate(-17deg)` }, { opacity: 1, offset: 0.15 }, { opacity: 0.8, offset: 0.6 }, { opacity: 0, transform: `translate(${x - course}px,${y + course * 0.306}px) rotate(-17deg)` }], 900).onfinish = () => e.remove();
  }
  function gronder(nuage) {
    if (calme.matches) return;
    nuage.querySelector('.n-eclair').animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], 700);
    nuage.querySelector('.n-corps').animate([fin, etape(0.14, 'scale(1.12,.84)'), etape(0.4, 'scale(.97,1.05)'), etape(0.7, 'scale(1.02,.98)'), fin], 700);
  }
  function meteo() { // de temps en temps, une étoile file, ou un nuage gronde
    setTimeout(() => {
      const ciels = document.hidden || calme.matches ? [] : tous('.etoiles').filter((c) => enVue.has(c));
      ciels.forEach((c) => { const nuages = tous('.nuage', c.parentElement); if (nuages.length && Math.random() < 0.3) gronder(nuages[Math.floor(Math.random() * nuages.length)]); else filer(c); });
      meteo();
    }, entre(4000, 8000));
  }

  /** Une pluie de feuilles d'or dans un bloc. */
  function pluie(bloc) {
    tous('.confetti', bloc).forEach((c) => c.remove());
    if (calme.matches) return;
    bloc.style.setProperty('--chute', `${bloc.offsetHeight + 40}px`);
    for (let i = 0; i < 26; i++) {
      const c = Object.assign(document.createElement('i'), { className: 'confetti' });
      c.style.cssText = `left:${Math.random() * 100}%;background:${['#ffbf1f', '#ff7a1a', '#7cbf3a', '#5cc4ff'][i % 4]};animation-delay:${Math.random() * 0.5}s`;
      c.addEventListener('animationend', () => c.remove()); bloc.append(c);
    }
  }

  /* Mise en route. Ce qui sort de l'écran s'endort. */
  const coachs = tous('[data-coach]').map((zone) => new Coach(zone));
  coachs.forEach((c) => acteurs.set(c.dessin, c));
  tous('.cyclope').forEach((e) => { const iris = e.querySelector('.c-iris'); acteurs.set(e, { suivre: (x, y) => { const [dx, dy] = vers(e, 0.42, 0.37, x, y); iris.style.transform = `translate(${dx * 17}px,${dy * 13}px)`; } }); });
  tous('.etoiles, .nuage, .l-flamme').forEach((e) => acteurs.set(e, e));
  tous('.nuage').forEach((n) => n.addEventListener('click', () => gronder(n)));
  const guetteur = new IntersectionObserver((vues) => vues.forEach(({ target, isIntersecting, intersectionRatio }) => {
    const a = acteurs.get(target), etait = enVue.has(a);
    target.classList.toggle('dort', !isIntersecting);
    if (isIntersecting) enVue.add(a); else enVue.delete(a);
    if (isIntersecting !== etait) (isIntersecting ? a.entrer : a.sortir)?.call(a);
    if (a.arriver && !a.arrive && intersectionRatio >= 0.5) { a.arrive = true; setTimeout(() => a.arriver(), 250); }
  }), { threshold: [0, 0.5] });
  acteurs.forEach((_, e) => guetteur.observe(e));
  meteo();

  // « Faire parler Kléos », et les régimes qu'il commente
  const de = (zone) => coachs.find((c) => c.zone.closest(zone));
  tous('[data-parler]').forEach((b) => b.addEventListener('click', () => { const c = de('#kleos'); c.toucher(); montrer(c.zone, b); }));
  addEventListener('onglet', (e) => { const mot = e.target.dataset.bulle; if (mot) coachs.find((c) => c.zone.closest('section').contains(e.target))?.dire('saut', mot, true); });
  // Un formulaire mal rempli : il fait non de la tête et dit ce qui manque.
  coachs.forEach((c) => {
    let refus = false; // une seule réaction, même si plusieurs champs manquent
    c.zone.closest('section').addEventListener('invalid', ({ target: t }) => {
      if (refus) return;
      refus = true; setTimeout(() => { refus = false; }, 100);
      c.dire('non', t.type === 'checkbox' ? 'Coche la case, et c\'est bon.' : t.type === 'email' ? 'Vérifie ton adresse, il manque un bout.' : t.validity.tooShort ? 'Dis-m\'en un peu plus.' : 'Il me manque ton message.');
    }, true);
  });

  // Les rangs se gravissent : les médailles arrivent une à une, de la plus basse à la plus haute.
  const rangs = tous('.ascension li');
  if (rangs.length && !calme.matches && rangs[rangs.length - 1].getBoundingClientRect().top > innerHeight) {
    const monter = (li, i) => { if (!li.classList.contains('attend')) return; li.classList.remove('attend'); li.animate([{ opacity: 0, transform: 'translateY(70px) scale(.7)', easing: 'cubic-bezier(.2,.8,.3,1)' }, { opacity: 1, transform: 'translateY(-9px) scale(1.04)', offset: 0.65, easing: 'ease-in-out' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: i * 110, fill: 'backwards' }); };
    rangs.forEach((li) => li.classList.add('attend'));
    const seuil = new IntersectionObserver((vues) => vues.filter((v) => v.isIntersecting).forEach(({ target }) => {
      if (innerWidth > 900) { rangs.forEach(monter); seuil.disconnect(); } else { monter(target, 0); seuil.unobserve(target); }
    }), { rootMargin: '0px 0px -14% 0px' });
    rangs.forEach((li) => seuil.observe(li));
  }

  return { de, pluie };
})();
