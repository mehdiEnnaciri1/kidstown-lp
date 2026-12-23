/* Kidstown Rabat · le mouvement de la page.
   Le défilement commande presque tout : le camion avance quand on descend et revient quand on remonte,
   chaque bâtiment sautille à son passage, les fenêtres du soir s’allument derrière lui, et plus on défile vite,
   plus le vent souffle. Fonctions : lancer, guetter, but, pas.

   Règles :
   - une seule boucle requestAnimationFrame, arrêtée quand la page est immobile ou qu’une fenêtre est ouverte ;
   - rien n’est masqué au départ : une pièce n’attend son entrée que si elle se trouve sous l’écran au chargement ;
   - tout est libéré si une erreur survient, si le téléphone demande moins d’animations ou si mouvement vaut « aucun » ;
   - uniquement transform, opacity et clip-path. */
(function () {
  'use strict';
  const root = document.querySelector('.kt');
  if (!root) return;
  const D = window.KIDSTOWN || {};
  const ARRETS = { caserne: 31, magasin: 60, place: 87 };
  const borne = (v, a, b) => Math.min(b, Math.max(a, v));
  const q = (x) => Array.from(root.querySelectorAll(x));
  const calme = matchMedia('(prefers-reduced-motion: reduce)');

  let raf = 0, vif = false, actif = false, vents = [], plans = [], routes = [], hero = null, soir = null, obs = null;
  let cadence = 0, s = 0, e = 0, y = null, sensY = 1, t = 0, gauche = 0, metier = '', allure = 'vivant', attenteTaille = 0;

  const fenetreOuverte = () => root.hasAttribute('data-fenetre');
  const defile = () => { const d = document.scrollingElement || document.documentElement; return d.scrollHeight > innerHeight + 40; };

  /* Rend la page telle qu’elle est dessinée : rien de caché, rien de déplacé. */
  function liberer() {
    cancelAnimationFrame(raf); raf = 0; actif = false;
    if (obs) { obs.disconnect(); obs = null; }
    root.removeAttribute('data-moteur');
    q('[data-attente]').forEach((c) => c.removeAttribute('data-attente'));
    q('[data-voiture]').forEach((v) => { v.style.transform = ''; v.style.removeProperty('--r'); v.style.removeProperty('--sens'); v.removeAttribute('data-roule'); });
    q('[data-fen]').forEach((f) => f.removeAttribute('data-eteint'));
    q('.kt-hero, .kt-nuit, [data-vent], [data-plan]').forEach((el) => ['--y', '--k', '--s', '--e', '--p'].forEach((k) => el.style.removeProperty(k)));
  }
  /* Un défaut du moteur ne doit jamais cacher la page. */
  const sur = (fn) => function () { try { return fn.apply(this, arguments); } catch (x) { liberer(); root.setAttribute('data-mvt', 'aucun'); } };

  /* ---------- démarrage ---------- */
  const lancer = sur(function () {
    cancelAnimationFrame(raf); raf = 0;
    const voulu = String(D.mouvement || 'vivant').toLowerCase();
    allure = calme.matches ? 'aucun' : (voulu === 'doux' || voulu === 'aucun' ? voulu : 'vivant');
    vif = allure === 'vivant';
    actif = allure !== 'aucun' && defile();
    root.setAttribute('data-mvt', allure);
    guetter(allure !== 'aucun', q('[data-entree]'));
    hero = root.querySelector('.kt-hero'); soir = root.querySelector('.kt-nuit');
    vents = vif ? q('[data-vent]') : []; plans = vif ? q('[data-plan]') : [];
    routes = q('[data-route]').map((el) => {
      const nom = el.getAttribute('data-route');
      return { el, nom, v: el.querySelector('[data-voiture]'), x: null, sens: 1, tour: 0, roule: false, k: 0, lv: 0, bats: vif ? q({ jour: '.kt-ville [data-bat]', rue: '.kt-rue-in [data-bat]' }[nom] || 'x-rien').map((b) => ({ el: b, x: 0, h: '' })) : [], fens: nom === 'nuit' ? q('[data-fen]').map((b) => ({ el: b, x: 0, noir: false })) : [] };
    });
    /* La page tient dans l’écran, ou mouvement réduit : tout reste à sa place dessinée. */
    if (!actif) { liberer(); return; }
    root.setAttribute('data-moteur', '1');
    s = 0; e = 0; y = null; sensY = 1;
    mesurer(); reveiller();
  });
  function mesurer() {
    routes.forEach((o) => { const g = o.el.getBoundingClientRect().left; o.bats.concat(o.fens).forEach((b) => { const r = b.el.getBoundingClientRect(); b.x = r.left + r.width / 2 - g; }); });
  }
  /* Les entrées ne concernent que ce qui se trouve sous l’écran au chargement, et ne se jouent qu’une fois. */
  function guetter(oui, pieces) {
    if (obs) { obs.disconnect(); obs = null; }
    if (!oui || !('IntersectionObserver' in window)) { pieces.forEach((c) => c.removeAttribute('data-attente')); return; }
    const bas = innerHeight * 0.94;
    obs = new IntersectionObserver(sur((l) => l.forEach((x) => {
      if (!x.isIntersecting) return;
      const c = x.target, attendait = c.hasAttribute('data-attente');
      obs.unobserve(c); c.removeAttribute('data-attente');
      if (attendait || /objet|facade/.test(c.getAttribute('data-entree'))) c.setAttribute('data-vu', '1');
    })), { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    pieces.forEach((c) => {
      const plusBas = c.getBoundingClientRect().top > bas && !c.hasAttribute('data-vu');
      if (plusBas) c.setAttribute('data-attente', '');
      if (plusBas || !c.hasAttribute('data-vu')) obs.observe(c);
    });
  }
  function reveiller() {
    if (actif && !raf && !fenetreOuverte() && !document.hidden) { t = performance.now(); raf = requestAnimationFrame(pas); }
  }

  /* Où doit se trouver le camion pour cette position de la page. */
  function but(o, R, f, W) {
    const haut = R.top - f.haut, doc = haut + y, lv = o.lv, g = R.left - gauche;
    let k, a, b;
    if (o.nom === 'jour') { k = borne(y / Math.max(180, doc - f.h * 0.04), 0, 1); a = W * 0.016; b = W + lv * 0.2; }
    else if (o.nom === 'rue') { const stop = ARRETS[metier]; k = borne((f.h * 0.95 - R.bottom) / (f.h * (stop ? 0.42 : 0.82)), 0, 1); a = -g - lv * 1.2; b = stop ? R.width * stop / 100 - lv / 2 : W - g + lv * 0.2; }
    else { const fin = doc - ((document.scrollingElement || document.documentElement).scrollHeight - f.h); k = borne((f.h - haut) / Math.max(90, f.h - fin), 0, 1); a = -lv * 1.2; b = W * 0.8 - lv / 2; }
    o.k = k; return a + (b - a) * k;
  }
  const pas = sur(function (now) {
    raf = 0;
    if (!actif || fenetreOuverte()) return;
    const dt = borne(now - t, 1, 50), f = { haut: 0, h: innerHeight }, page = root.getBoundingClientRect(), W = page.width, lisse = (a) => 1 - Math.pow(1 - a, dt / 16.7);
    t = now; gauche = page.left;
    const py = f.haut - page.top, dy = y === null ? 0 : py - y, v = borne(Math.abs(dy) / dt / 1.3, 0, 1);
    y = py; if (dy) sensY = Math.sign(dy);
    e += (v - e) * lisse(v > e ? 0.2 : 0.03);
    s += borne(dy, -80, 80) * 0.008 + sensY * dt * 0.0052 * borne(e * 5, 0, 1);
    let encore = e > 0.006, calmer = false; if (!encore) { if (e) calmer = true; e = 0; }
    /* Le vent est lent : une image sur deux suffit, ce qui allège le calcul des styles. */
    cadence ^= 1; const ecrireVent = !cadence || calmer;
    /* 1. lire */
    const visible = (R, m) => R.bottom > f.haut - m && R.top < f.haut + f.h + m;
    const rs = routes.map((o) => { const R = o.el.getBoundingClientRect(); o.lv = o.v.offsetWidth; return [o, R, visible(R, 160), but(o, R, f, W)]; });
    const vs = vents.filter((el) => visible(el.getBoundingClientRect(), 40));
    const ps = plans.map((el) => [el, (el.offsetParent || el).getBoundingClientRect()]).filter((x) => visible(x[1], 80));
    /* 2. écrire */
    if (vif && y < 2000) hero.style.setProperty('--y', borne(y, 0, 1600).toFixed(1));
    /* Au retour au calme, toutes les pièces au vent se posent, même celles hors de l’écran. */
    if (ecrireVent) (calmer ? vents : vs).forEach((el) => { el.style.setProperty('--s', s.toFixed(3)); el.style.setProperty('--e', e.toFixed(3)); });
    if (ecrireVent || !encore) ps.forEach((x) => x[0].style.setProperty('--p', borne((x[1].top + x[1].height / 2 - f.haut - f.h / 2) / f.h, -1, 1).toFixed(3)));
    rs.forEach((x) => {
      const o = x[0], cible = x[3], avant = o.x === null || !x[2] ? cible : o.x, reste = cible - avant;
      const pos = Math.abs(reste) < 0.4 ? cible : avant + reste * lisse(0.11), d = pos - avant, roule = Math.abs(cible - pos) > 0.8;
      if (roule) encore = true;
      if (Math.abs(reste) > 5) o.sens = Math.sign(reste); else if (!roule) o.sens = 1;
      o.x = pos; o.tour += d / (o.lv / 12) * 57.3;
      o.v.style.transform = 'translate3d(' + pos.toFixed(2) + 'px,' + (roule ? Math.sin(o.tour * 0.03) * o.lv * 0.009 : 0).toFixed(2) + 'px,0)';
      o.v.style.setProperty('--r', o.tour.toFixed(1) + 'deg'); o.v.style.setProperty('--sens', o.sens);
      if (roule !== o.roule) { o.roule = roule; if (roule) o.v.setAttribute('data-roule', '1'); else o.v.removeAttribute('data-roule'); }
      const c0 = avant + o.lv / 2, c1 = pos + o.lv / 2;
      if (x[2] && d) o.bats.forEach((b) => { if ((b.x - c0) * (b.x - c1) < 0) { b.h = b.h === 'a' ? 'b' : 'a'; b.el.setAttribute('data-hop', b.h); } });
      o.fens.forEach((b) => { const noir = c1 < b.x - o.lv * 0.1 && o.k < 0.97; if (noir !== b.noir) { b.noir = noir; if (noir) b.el.setAttribute('data-eteint', ''); else b.el.removeAttribute('data-eteint'); } });
      if (o.nom === 'nuit' && vif) soir.style.setProperty('--k', o.k.toFixed(3));
    });
    /* La boucle s’arrête quand la page est immobile. */
    if (encore) raf = requestAnimationFrame(pas);
  });

  /* ---------- événements ---------- */
  addEventListener('scroll', reveiller, { passive: true, capture: true });
  addEventListener('resize', () => { clearTimeout(attenteTaille); attenteTaille = setTimeout(sur(() => { if (actif !== (allure !== 'aucun' && defile())) lancer(); else { mesurer(); reveiller(); } }), 120); });
  if (calme.addEventListener) calme.addEventListener('change', lancer);
  document.addEventListener('visibilitychange', reveiller);
  root.addEventListener('kt:metier', (ev) => { metier = ev.detail || ''; reveiller(); });
  root.addEventListener('kt:fenetre', () => { if (fenetreOuverte()) { cancelAnimationFrame(raf); raf = 0; } else { mesurer(); y = null; reveiller(); } });
  lancer();
})();
