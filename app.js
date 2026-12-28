/* Kidstown Rabat · parcours de la page et fenêtres de demande.
   Rien n’est envoyé. Les saisies restent en mémoire et disparaissent à la fermeture.
   Aucune donnée saisie n’est écrite dans l’URL, la console, le stockage du navigateur ou un outil de mesure.
   Les contrôles ci-dessous seront refaits côté serveur au passage en mode « envoi ». */
(function () {
  'use strict';

  /* ---------- réglages (config.js) ---------- */
  const D = Object.assign({ mode: 'demo', resultatDemo: 'recue', telephone: '', whatsapp: '', epingle: '', adresse: 'Kidstown, 49 Mahaj Riad, Rabat', accueilRepond: true, joursFermes: [], titreAccueil: 'ecole', cookies: false }, window.KIDSTOWN || {});
  const HOR = Object.assign({ premiere: '10:00', derniere: '19:00', pas: 30, jours: 35 }, D.horaires || {});
  /* « envoi » n’est pas codé : tout mode inconnu se comporte comme « contact », jamais comme une démonstration. */
  const DEMO = D.mode === 'demo';
  /* Hors démonstration, rien n’est envoyé : ni prénom, ni téléphone, ni e-mail, ni accord. Seul le résumé compte. */
  const root = document.querySelector('.kt');
  const page = root.querySelector('.kt-page');
  if (!root || !page) return;

  const METIERS = { caserne: 'La caserne', magasin: 'Le magasin', place: 'Sur place' };
  const ARRETS = { caserne: 31, magasin: 60, place: 87 };
  const MOTIFS = [['famille', 'Visite en famille'], ['ecole', 'Sortie scolaire'], ['boutique', 'Conseil boutique'], ['fete', 'Anniversaire']];
  const motif = (x) => (MOTIFS.find((m) => m[0] === x) || ['', ''])[1];
  const PLACES = /^(jeu|retour|jour|ecoles|classe|boutique|fete|questions|acces)$/;

  const VIDE = { jour: '', heure: '', enfants: '', adultes: '', prenom: '', tel: '', etab: '', niveau: '', eleves: '', accomp: '', date1: '', date2: '', transport: '', mail: '', theme: '', taille: '', budget: '', fjour: '', fenfants: '', fadultes: '', fsouhait: '', accord: false };

  const FLUX = {
    famille: { t1: 'Qui vient jouer ?', aide: 'Horaire souhaité, à confirmer par l’accueil.', t2: 'Comment vous joindre ?', i2: 'Un adulte doit rester joignable pour confirmer la visite.', t3: 'Tout est correct ?', apres: 'Montant et heure de fin à confirmer.', bouton: 'Envoyer ma demande', recu: 'Demande reçue', ref: 'DEMO-01', suite: 'Votre créneau reste à confirmer. Attendez la réponse de l’accueil avant de partir.' },
    ecole: { t1: 'La sortie de classe', aide: 'Indiquez seulement les effectifs du groupe.', t2: 'Quand venir ?', t3: 'Vérifiez le projet', apres: 'Le centre vérifiera les dates et les conditions avant de chiffrer la sortie.', bouton: 'Demander mon devis', recu: 'Demande de devis reçue', ref: 'DEMO-02', suite: 'Le référent écoles vous contactera pour vérifier les dates et préparer le devis.', plus: 'Aucune date bloquée.' },
    boutique: { t1: 'Quel cadeau cherchez-vous ?', t2: 'Comment vous joindre ?', i2: 'La boutique vous répondra après vérification en rayon.', t3: 'Votre idée cadeau', apres: 'La boutique vérifiera ce qui est disponible avant votre passage.', bouton: 'Envoyer ma demande', recu: 'Demande reçue', ref: 'DEMO-03', suite: 'La boutique vous contactera pour vous proposer des idées selon le stock.' },
    fete: { t1: 'Parlez-nous de la fête', t2: 'Comment vous joindre ?', i2: 'L’équipe vous rappellera pour préparer le devis de la fête.', t3: 'Votre projet de fête', apres: 'La date et les prestations restent à confirmer avec l’équipe.', bouton: 'Demander mon devis', recu: 'Demande de devis reçue', ref: 'DEMO-04', suite: 'L’équipe des anniversaires vous contactera pour préciser la formule et la date.' }
  };
  const SUITE_DEMO = { recue: 'recu', complet: 'complet', privatise: 'prive', verifier: 'incertain', horsligne: 'horsligne' };

  /* ---------- date et heure de Rabat ----------
     Calculées à partir de l’heure UTC et de decalageRabat (config.js), jamais avec le fuseau du téléphone
     ni un fuseau nommé : les bases de fuseaux des navigateurs ne sont pas toutes à jour. */
  const DEC = Number.isFinite(Number(D.decalageRabat)) ? Number(D.decalageRabat) : 0;
  function rabat() {
    const d = new Date(Date.now() + DEC * 3600000);
    return { jour: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
  }
  const plusJours = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const dire = (iso, o) => (iso ? new Date(iso + 'T12:00:00Z').toLocaleDateString('fr-FR', Object.assign({ timeZone: 'UTC' }, o)) : '');
  const LONG = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
  const COURT = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' };
  const maj1 = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const enMin = (h) => { const x = h.split(':'); return Number(x[0]) * 60 + Number(x[1]); };
  const direHeure = (h) => { const x = h.split(':'); return Number(x[0]) + ' h' + (x[1] === '00' ? '' : ' ' + x[1]); };
  const nb = (n, mot) => { const k = Number(n); return k === 0 ? 'aucun ' + mot : k + ' ' + mot + (k > 1 ? 's' : ''); };
  const entier = (v, min) => /^\d{1,3}$/.test(String(v).trim()) && Number(v) >= min;
  const masqueTel = (t) => '•• •• •• •• ' + t.replace(/\D/g, '').slice(-2);
  const masqueMail = (m) => m.slice(0, 2) + '••••@' + (m.split('@')[1] || '');
  /* Espaces insécables de la ponctuation française. */
  const fr = (t) => t.replace(/ ([?!:;»])/g, '\u00A0$1').replace(/(\d) (h|DH)\b/g, '$1\u00A0$2');
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* Textes légaux de config.js : un paragraphe par ligne ; null tant qu’il n’y a rien. */
  const textes = (l) => { const t = (Array.isArray(l) ? l : []).map((x) => String(x).trim()).filter(Boolean); return t.length ? t : null; };

  /* ---------- état, en mémoire seulement ---------- */
  const S = { metier: '', f: Object.assign({}, VIDE), avisHeure: '', faq: '', flux: '', vue: '', prec: '', garde: '', cible: '', err: {}, copie: '', adresse: '', fin: false, envoi: false };
  let dlg = null, voile = null, lastKey = '/', origine = null, montrer = '', minuteur = 0, pasVu = 'b', acts = [], pousse = false, ignorePop = false, saut = 'a';

  /* ---------- fermetures et privatisations (config.js, « fermetures ») ---------- */
  const ESPACES = { centre: 1, caserne: 1, magasin: 1 };
  const FERM = (Array.isArray(D.fermetures) ? D.fermetures : []).map((f) => f && {
    jour: String(f.jour || ''), espace: ESPACES[f.espace] ? f.espace : 'centre', raison: f.raison === 'reserve' ? 'reserve' : 'ferme',
    de: f.debut ? enMin(String(f.debut)) : 0, a: f.fin ? enMin(String(f.fin)) : 24 * 60
  }).filter((f) => f && /^\d{4}-\d{2}-\d{2}$/.test(f.jour) && f.de === f.de && f.a === f.a);
  /* Une arrivée à l’heure de fin est possible : l’espace rouvre à cette heure. */
  function fermeture(jour, heure, espace) {
    if (!jour || !heure) return null;
    const m = enMin(heure);
    for (let i = 0; i < FERM.length; i += 1) { const f = FERM[i]; if (f.jour === jour && f.espace === espace && m >= f.de && m < f.a) return f; }
    return null;
  }
  const HEURE_PASSEE = 'Cette heure n’est plus possible. Choisissez une autre heure d’arrivée.';
  /* Caserne ou magasin indisponible au jour et à l’heure choisis : textes fixes. */
  function indispo() {
    const m = S.metier, f = (m === 'caserne' || m === 'magasin') ? fermeture(S.f.jour, S.f.heure, m) : null;
    if (!f) return '';
    const nom = m === 'caserne' ? 'La caserne' : 'Le magasin', autre = m === 'caserne' ? 'le magasin' : 'la caserne';
    return f.raison === 'reserve' ? nom + ' est réservé' + (m === 'caserne' ? 'e' : '') + ' à cette heure. Souhaitez-vous vérifier ' + autre + ' ?'
      : nom + ' est indisponible à cette heure. Choisissez un autre métier ou une autre date.';
  }

  /* ---------- horaires du jour (config.js, « horaires ») : première et dernière arrivée en minutes, ou null si fermé ---------- */
  const SEMAINE = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  function plage(jour) {
    const s = jour && HOR.semaine ? HOR.semaine[SEMAINE[new Date(jour + 'T12:00:00Z').getUTCDay()]] : '';
    if (s === 'ferme') return null;
    return Array.isArray(s) && s.length === 2 ? s.map(enMin) : [enMin(HOR.premiere), enMin(HOR.derniere)];
  }
  function horsPlage(jour, heure) { const p = plage(jour), m = enMin(heure); return !p || m < p[0] || m > p[1]; }

  /* ---------- listes de jours et d’heures ---------- */
  function hh(m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
  function toutBloque(v) {
    const p = plage(v); if (!p) return true;
    for (let m = p[0]; m <= p[1]; m += HOR.pas) if (!fermeture(v, hh(m), 'centre')) return false;
    return true;
  }
  function jours() {
    const n = rabat(), l = [];
    for (let i = 0; l.length < HOR.jours && i < 400; i += 1) {
      const v = plusJours(n.jour, i);
      if (!i && plage(v) && n.min >= plage(v)[1]) continue;
      if ((D.joursFermes || []).indexOf(v) >= 0 || toutBloque(v)) continue;
      l.push({ v, l: i < 2 ? (i ? 'Demain, ' : 'Aujourd’hui, ') + dire(v, { day: 'numeric', month: 'short' }) : dire(v, COURT) });
    }
    return l;
  }
  function heures() {
    const n = rabat(), auj = S.f.jour === n.jour, l = [], p = plage(S.f.jour) || [1, 0];
    for (let m = p[0]; m <= p[1]; m += HOR.pas) {
      if (auj && m <= n.min) continue;
      const v = hh(m);
      if (fermeture(S.f.jour, v, 'centre')) continue;
      l.push({ v, l: fr(direHeure(v)) });
    }
    return l;
  }
  const optionsHtml = (liste, val) => '<option value="">Choisir</option>' + liste.map((o) => '<option value="' + esc(o.v) + '"' + (o.v === val ? ' selected' : '') + '>' + esc(o.l) + '</option>').join('');
  function remplir(sel, liste) { sel.innerHTML = optionsHtml(liste, sel.dataset.k === 'jour' ? S.f.jour : S.f.heure); }
  function selects(k) { return Array.from(root.querySelectorAll('select[data-k="' + k + '"]')); }
  function majListes() {
    const lj = jours(), lh = heures();
    selects('jour').forEach((s) => remplir(s, lj));
    selects('heure').forEach((s) => remplir(s, lh));
  }
  function refreshHeures() { const lh = heures(); selects('heure').forEach((s) => remplir(s, lh)); }
  function syncJH() { ['jour', 'heure'].forEach((k) => selects(k).forEach((s) => { s.value = S.f[k]; })); }

  /* ---------- annonce pour les lecteurs d’écran ---------- */
  const annonce = document.getElementById('annonce');
  function dit(t) { if (annonce) { annonce.textContent = ''; setTimeout(() => { annonce.textContent = t; }, 30); } }

  /* ---------- déplacements : 220 ms au plus, arrêt au premier geste ---------- */
  function aller(id) {
    if (id === 'contenu') id = 'jeu';
    const el = root.querySelector('#' + id);
    if (!el) return;
    const titre = el.querySelector('h1, h2'), fin = () => { if (titre) titre.focus({ preventScroll: true }); };
    const sc = document.scrollingElement || document.documentElement, de = sc.scrollTop;
    const a = Math.max(0, Math.min(de + el.getBoundingClientRect().top, sc.scrollHeight - sc.clientHeight));
    if (Math.abs(a - de) < 4 || matchMedia('(prefers-reduced-motion: reduce)').matches) { sc.scrollTop = a; fin(); return; }
    let halte = false;
    const stop = () => { halte = true; }, t0 = performance.now();
    addEventListener('wheel', stop, { once: true, passive: true });
    addEventListener('touchstart', stop, { once: true, passive: true });
    const pas = (t) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 220));
      if (!halte) sc.scrollTop = de + (a - de) * (1 - Math.pow(1 - k, 3));
      if (k < 1 && !halte) { requestAnimationFrame(pas); return; }
      removeEventListener('wheel', stop); removeEventListener('touchstart', stop); fin();
    };
    requestAnimationFrame(pas);
  }

  /* ---------- la page : souhait de métier, questions, accès ---------- */
  const TAG = '<span class="kt-tag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>Votre souhait</span>';
  const PICTOS = {
    caserne: '<path d="M4 16v-2.5a8 8 0 0 1 16 0V16"/><path d="M2.5 16h19c0 2-1.6 3-4 3h-11c-2.4 0-4-1-4-3z"/><path d="M9.5 12.5V7.2a2.5 2.5 0 0 1 5 0v5.3"/>',
    magasin: '<path d="M3 10h18l-1.7 8.2a2 2 0 0 1-2 1.6H6.700a2 2 0 0 1-2-1.6z"/><path d="M7.500 10l3-6M16.500 10l-3-6"/><path d="M9 13.500v3M12 13.500v3M15 13.500v3"/>',
    place: '<path d="M4 20h16"/><path d="M12 20v-7"/><path d="M12 13c-3.600 0-6-2.200-6-5s2.400-4.500 6-4.500S18 5.200 18 8s-2.400 5-6 5z"/>'
  };
  const BANDES = { caserne: ['bande-caserne', 'Réservoirs à eau des petits pompiers'], magasin: ['bande-magasin', 'Chariot de courses sur le passage piéton'] };
  function bande(m) {
    const b = BANDES[m]; if (!b) return '<p>Vous pourrez choisir parmi les métiers ouverts le jour de votre visite.</p>';
    return '<div class="kt-ph"><picture><source type="image/webp" srcset="img/' + b[0] + '-540.webp 540w, img/' + b[0] + '-1084.webp 1084w" sizes="(min-width:1024px) 460px, 85vw"><img src="img/' + b[0] + '-1084.jpg" srcset="img/' + b[0] + '-540.jpg 540w, img/' + b[0] + '-1084.jpg 1084w" sizes="(min-width:1024px) 460px, 85vw" width="1084" height="366" loading="lazy" alt="' + b[1] + '"></picture></div>';
  }
  function majMetier() {
    const m = S.metier;
    root.querySelectorAll('[data-metier]').forEach((el) => {
      const k = el.dataset.metier, on = m === k;
      el.classList.toggle('is-on', on);
      if (k === 'place') {
        el.setAttribute('aria-pressed', String(on));
        let ok = el.querySelector('.kt-libre-ok');
        if (on && !ok) { ok = document.createElement('span'); ok.className = 'kt-libre-ok'; ok.textContent = 'Votre souhait'; el.insertBefore(ok, el.querySelector('.kt-fl')); } else if (!on && ok) ok.remove();
      } else {
        el.querySelector('.kt-lien').setAttribute('aria-pressed', String(on));
        const tag = el.querySelector('.kt-tag');
        if (on && !tag) el.querySelector('.kt-ph').insertAdjacentHTML('afterend', TAG); else if (!on && tag) tag.remove();
      }
    });
    root.querySelectorAll('[data-arret]').forEach((el) => el.classList.toggle('is-on', m === el.dataset.arret));
    root.dispatchEvent(new CustomEvent('kt:metier', { detail: m }));
    const rue = root.querySelector('[data-route="rue"]');
    if (rue) rue.style.setProperty('--x', (ARRETS[m] || 9) + 'cqi');
    const carte = root.querySelector('form.kt-carte');
    let bloc = carte.querySelector('.kt-souhait');
    if (bloc) bloc.remove();
    if (m) {
      carte.insertAdjacentHTML('afterbegin', '<div class="kt-souhait">' + bande(m) + '<p class="kt-souhait-l"><span class="kt-picto" aria-hidden="true"><svg viewBox="0 0 24 24">' + PICTOS[m] + '</svg></span><span>Votre souhait · <strong>' + METIERS[m] + '</strong></span></p><a class="kt-lien" href="#retour">Changer de métier</a></div>');
    }
    majAvis();
  }
  function majAvis() {
    const carte = root.querySelector('form.kt-carte');
    const avis = (attr, t, role) => {
      let p = carte.querySelector('.kt-err[' + attr + ']');
      if (t && !p) { p = document.createElement('p'); p.className = 'kt-err'; p.setAttribute('role', role); p.setAttribute(attr, ''); carte.querySelector('.kt-btn').before(p); }
      if (p) { if (t) { if (p.textContent !== t) p.textContent = t; } else p.remove(); }
    };
    avis('data-avis', S.vue ? '' : S.avisHeure, 'alert');
    avis('data-indispo', S.vue ? '' : indispo(), 'status');
  }
  function choisir(m) {
    S.metier = m; majMetier(); dit('Votre souhait : ' + METIERS[m] + '.'); aller('jour');
  }
  function plier(q) {
    root.querySelectorAll('.kt-q').forEach((box) => {
      const b = box.querySelector('button'), r = box.querySelector('.kt-q-r'), on = b.getAttribute('aria-controls') === 'r-' + q && S.faq !== q;
      b.setAttribute('aria-expanded', String(on)); r.hidden = !on;
    });
    S.faq = S.faq === q ? '' : q;
    saut = saut === 'a' ? 'b' : 'a';
    const d = root.querySelector('.kt-faq-dessin'); if (d) d.setAttribute('data-saut', saut);
  }
  function copier(texte, fin) {
    const ok = () => fin(true), ko = () => fin(false);
    try { navigator.clipboard.writeText(texte).then(ok, ko); } catch (x) { ko(); }
  }
  function numeros() {
    const t = String(D.telephone || '').replace(/[^\d+]/g, ''), w = String(D.whatsapp || '').replace(/\D/g, '');
    return { tel: t ? 'tel:' + t : '', wa: w ? 'https://wa.me/' + w : '' };
  }
  function initAcces() {
    const acts2 = root.querySelector('.kt-acts--2'), n = numeros();
    const adr = acts2.querySelector('[data-copier-adresse]'), app = acts2.querySelector('[data-ouvrir="contact"]');
    if (D.epingle) adr.outerHTML = '<a class="kt-btn kt-btn--contour" href="' + esc(D.epingle) + '" target="_blank" rel="noopener">Voir l’itinéraire</a>';
    if (!D.accueilRepond) app.remove();
    else if (n.tel) app.outerHTML = '<a class="kt-btn" href="' + esc(n.tel) + '">Appeler l’accueil</a>';
    else if (!DEMO) app.remove();
    if (!D.accueilRepond || (!DEMO && !n.tel && !n.wa)) acts2.insertAdjacentHTML('afterend', '<p class="kt-err" style="margin-top: 14px">L’accueil est indisponible. Merci de réessayer avant de partir.</p>');
  }

  /* ---------- saisie : état partagé entre la page et la fenêtre ---------- */
  function majJour(v) {
    const n = rabat(), h = S.f.heure, perdue = h && ((v === n.jour && enMin(h) <= n.min) || (v && horsPlage(v, h)) || fermeture(v, h, 'centre'));
    S.f.jour = v; if (perdue) S.f.heure = '';
    delete S.err.jour; clearErrDom('jour');
    S.avisHeure = perdue ? HEURE_PASSEE : '';
    refreshHeures(); syncJH(); majAvis();
  }
  function saisir(k, v) {
    S.f[k] = v;
    if (S.err[k] !== undefined) { delete S.err[k]; clearErrDom(k); }
  }
  /* L’erreur d’un champ disparaît dès qu’on le corrige, sans reconstruire la fenêtre ni perdre le focus. */
  function clearErrDom(k) {
    if (!dlg) return;
    const id = k === 'accord' ? 'accord' : 'c-' + k, el = dlg.querySelector('#' + id);
    if (el) { const ctl = el.closest('.kt-ctl'); if (ctl) ctl.classList.remove('is-err'); el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
    const p = dlg.querySelector('#err-' + k); if (p) p.remove();
    const bilan = dlg.querySelector('#bilan');
    if (bilan) { const l = erreurs(); if (!l.length) bilan.remove(); else bilan.querySelector('ul').innerHTML = l.map((x) => '<li><button type="button" class="kt-lien" data-aller="' + x.k + '">' + esc(x.msg) + '</button></li>').join(''); }
  }
  function erreurs() {
    const vus = {}, l = [];
    Object.keys(S.err).forEach((k) => { const m = S.err[k]; if (k !== 'accord' && m.trim() && !vus[m]) { vus[m] = 1; l.push({ k, msg: fr(m) }); } });
    return l;
  }
  function brouillon() { return Object.keys(VIDE).some((k) => k !== 'jour' && k !== 'heure' && k !== 'accord' && String(S.f[k]).trim() !== ''); }

  /* ---------- contrôles, à refaire côté serveur ---------- */
  function controle() {
    const f = S.f, e = {}, x = S.flux, un = S.vue === 'etape1', n = rabat();
    const effectifs = (a, b, qui) => { if (!entier(f[a], 1)) e[a] = 'Indiquez un nombre entier d’' + qui + '.'; if (!entier(f[b], 0)) e[b] = 'Indiquez combien d’adultes viennent avec le groupe.'; };
    const passee = 'Cette date est passée. Choisissez aujourd’hui ou un autre jour.';
    if (x === 'famille' && un) {
      const m = 'Choisissez un jour et une heure d’arrivée.';
      if (!f.jour) e.jour = m; else if (f.jour < n.jour) e.jour = passee;
      if (!f.heure) e.heure = f.jour ? m : ' '; else if ((f.jour === n.jour && enMin(f.heure) <= n.min) || horsPlage(f.jour, f.heure) || fermeture(f.jour, f.heure, 'centre')) e.heure = HEURE_PASSEE;
      effectifs('enfants', 'adultes', 'enfants');
      if (!e.jour && !e.heure && indispo()) e.metier = indispo();
    } else if (x === 'ecole' && un) {
      const m = 'Indiquez l’établissement et le niveau.';
      if (!f.etab.trim()) e.etab = m;
      if (!f.niveau.trim()) e.niveau = m;
      effectifs('eleves', 'accomp', 'élèves');
    } else if (x === 'ecole') {
      const m = 'Donnez deux dates possibles.';
      if (!f.date1) e.date1 = m; else if (f.date1 < n.jour) e.date1 = passee;
      if (!f.date2) e.date2 = m; else if (f.date2 === f.date1) e.date2 = 'Choisissez une date différente de la première.'; else if (f.date2 < n.jour) e.date2 = passee;
      if (DEMO && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.mail.trim())) e.mail = 'Vérifiez l’adresse e-mail de la personne à contacter.';
    } else if (x === 'boutique' && un) {
      const m = 'Précisez le thème et votre budget maximum en DH.';
      if (!f.theme.trim()) e.theme = m;
      if (!/^\d{1,6}$/.test(f.budget.trim()) || Number(f.budget) < 1) e.budget = m;
    } else if (x === 'fete' && un) {
      if (!f.fjour) e.fjour = 'Choisissez une date pour la fête.'; else if (f.fjour < n.jour) e.fjour = passee;
      effectifs('fenfants', 'fadultes', 'enfants');
    } else {
      if (!f.prenom.trim()) e.prenom = 'Indiquez votre prénom.';
      const ch = f.tel.replace(/\D/g, '');
      if (!f.tel.trim()) e.tel = 'Indiquez un numéro où vous joindre.'; else if (!/^\+?[\d\s().-]+$/.test(f.tel.trim()) || ch.length < 9 || ch.length > 15) e.tel = 'Vérifiez le numéro de téléphone.';
    }
    return e;
  }
  function valider(ev) {
    if (ev) ev.preventDefault();
    const v = S.vue;
    if (S.envoi) return;
    if (v === 'relire') {
      if (DEMO && !S.f.accord) { montrer = 'accord'; S.err = { accord: 'Merci de lire la notice et de confirmer votre accord pour envoyer la demande.' }; render(); return; }
      envoyer(); return;
    }
    if (v !== 'etape1' && v !== 'etape2') return;
    const err = controle();
    if (Object.keys(err).length) { montrer = 'bilan'; S.err = err; render(); return; }
    S.err = {};
    S.vue = v === 'etape1' && (DEMO || S.flux === 'ecole') ? 'etape2' : 'relire'; render();
  }
  /* Un seul envoi : le double appui, la touche Entrée répétée ou un second clic ne créent rien de plus. */
  function envoyer(mode, vers) {
    if (S.envoi || S.vue === 'envoi') return;
    if (!DEMO) { S.fin = true; S.vue = 'contact'; S.prec = 'relire'; S.copie = ''; render(); return; }
    S.envoi = true;
    const fin = vers || (mode ? 'recu' : (!navigator.onLine ? 'horsligne' : SUITE_DEMO[D.resultatDemo] || 'recu'));
    S.vue = 'envoi'; S.prec = mode === 'verif' ? 'verif' : ''; render();
    minuteur = setTimeout(() => { minuteur = 0; S.envoi = false; S.vue = fin; S.prec = ''; render(); }, 1500);
  }

  /* ---------- résumé ---------- */
  function resume() {
    const f = S.f, x = S.flux, s = S.metier;
    if (x === 'famille') return [motif(x), f.jour ? maj1(dire(f.jour, LONG)) + (f.heure ? ' à ' + direHeure(f.heure) : '') : '', f.enfants ? nb(f.enfants, 'enfant') + ' et ' + nb(f.adultes || 0, 'adulte') : '', s ? 'Souhait · ' + METIERS[s] : ''].filter(Boolean);
    if (x === 'ecole') {
      const a = f.date1, b = f.date2, j = { day: 'numeric' }, jm = { day: 'numeric', month: 'long' }, jma = { day: 'numeric', month: 'long', year: 'numeric' };
      const dates = a && b ? (a.slice(0, 7) === b.slice(0, 7) ? dire(a, j) : a.slice(0, 4) === b.slice(0, 4) ? dire(a, jm) : dire(a, jma)) + ' ou ' + dire(b, jma) : '';
      return [motif(x), f.etab.trim(), f.niveau.trim() + ' · ' + nb(f.eleves || 0, 'élève') + ' et ' + nb(f.accomp || 0, 'adulte'), dates, f.transport.trim(), DEMO && f.mail ? masqueMail(f.mail.trim()) : ''].filter(Boolean);
    }
    if (x === 'boutique') return [motif(x), 'Thème · ' + f.theme.trim(), f.taille.trim() ? 'Taille · ' + f.taille.trim() : 'Taille non précisée', 'Budget maximum de ' + f.budget + ' DH', DEMO && f.tel ? 'Contact · ' + masqueTel(f.tel) : ''].filter(Boolean);
    if (x === 'fete') return [motif(x), maj1(dire(f.fjour, LONG)), nb(f.fenfants || 0, 'enfant') + ' et ' + nb(f.fadultes || 0, 'adulte'), f.fsouhait.trim() ? 'Souhait · ' + f.fsouhait.trim() : '', DEMO && f.tel ? 'Contact · ' + masqueTel(f.tel) : ''].filter(Boolean);
    return [];
  }

  /* ---------- champs ---------- */
  function champ(k, label, o) {
    const err = S.err[k];
    return Object.assign({ k, id: 'c-' + k, label, val: S.f[k], err: err && err.trim() ? err : '', ko: !!err, ph: '', cls: 'kt-champ' + (o.part ? ' kt-champ--' + o.part : ''), ctl: 'kt-ctl' + (o.nb ? ' kt-nb' : '') + (o.date ? ' kt-date' : '') + (err ? ' is-err' : '') }, o);
  }
  function nombre(k, label, mot, part) {
    const min = k === 'enfants' || k === 'eleves' || k === 'fenfants' ? 1 : 0;
    return champ(k, label, { nb: true, part, ph: '0', moinsNom: 'Retirer un ' + mot, plusNom: 'Ajouter un ' + mot, min });
  }
  function date(k, label, ph) { const n = rabat().jour, v = S.f[k]; return champ(k, label, { date: true, type: 'date', min: n, maxi: plusJours(n, 365), lu: v ? maj1(dire(v, COURT)) : ph, ph }); }
  function texte(k, label, ph, o) { return champ(k, label, Object.assign({ txt: true, type: 'text', mode: 'text', auto: 'off', max: 80, ph }, o)); }
  const CHEV = '<svg class="kt-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8l8 8 8-8"/></svg>';
  function champHtml(c) {
    const aria = (c.ko ? ' aria-invalid="true"' : '') + (c.err ? ' aria-describedby="err-' + c.k + '"' : '');
    let ctl = '';
    if (c.sel) ctl = '<div class="' + c.ctl + '"><select id="' + c.id + '" data-k="' + c.k + '"' + aria + '>' + c.opts.map((o) => '<option value="' + esc(o.v) + '"' + (o.v === c.val ? ' selected' : '') + '>' + esc(o.l) + '</option>').join('') + '</select>' + CHEV + '</div>';
    else if (c.txt) ctl = '<div class="' + c.ctl + '"><input id="' + c.id + '" data-k="' + c.k + '" type="' + c.type + '" inputmode="' + c.mode + '" autocomplete="' + c.auto + '" maxlength="' + c.max + '" placeholder="' + esc(c.ph) + '" value="' + esc(c.val) + '"' + aria + '></div>';
    else if (c.nb) ctl = '<div class="' + c.ctl + '"><button type="button" aria-label="' + c.moinsNom + '" data-nb="' + c.k + '" data-d="-1">−</button><input id="' + c.id + '" data-k="' + c.k + '" type="text" inputmode="numeric" autocomplete="off" maxlength="3" placeholder="' + c.ph + '" value="' + esc(c.val) + '"' + aria + '><button type="button" aria-label="' + c.plusNom + '" data-nb="' + c.k + '" data-d="1">+</button></div>';
    else if (c.date) ctl = '<div class="' + c.ctl + '"><input id="' + c.id + '" data-k="' + c.k + '" type="date" data-ph="' + esc(c.ph) + '" min="' + c.min + '" max="' + c.maxi + '" value="' + esc(c.val) + '"' + aria + '><span class="kt-date-lu" aria-hidden="true">' + esc(c.lu) + '</span>' + CHEV + '</div>';
    return '<div class="' + c.cls + '"><label for="' + c.id + '">' + esc(c.label) + (c.libre ? '<span class="kt-fac-txt"> · facultatif</span>' : '') + '</label>' + ctl + (c.err ? '<p class="kt-err" id="err-' + c.k + '">' + esc(fr(c.err)) + '</p>' : '') + '</div>';
  }
  function changerMotif(v) {
    if (v === 'famille') return;
    const f = S.f;
    if (f.enfants || f.adultes || f.jour || f.heure) { S.vue = 'changer'; S.prec = 'etape1'; S.cible = v; } else { S.flux = v; S.vue = 'etape1'; S.err = {}; }
    render();
  }

  /* ---------- contenu de la fenêtre, écran par écran ---------- */
  /* Nombre d’étapes : trois en démonstration ; hors démonstration, pas d’étape « coordonnées », sauf les dates de l’école. */
  const etapes = () => (DEMO || S.flux === 'ecole' ? 3 : 2);
  function ecran() {
    const f = S.f, X = FLUX[S.flux], v = S.vue;
    const B = (t, fn, o) => Object.assign({ t, fn, type: 'button' }, o), L = (t, fn) => ({ t, fn });
    /* « garde » retient la vue de départ pour le bouton Retour. */
    const vers = (vue, garde) => () => { const d = S.vue; S.vue = vue; S.prec = garde ? d : ''; S.copie = ''; S.err = {}; render(); };
    const appeler = L('Appeler l’accueil', vers('contact', true)), notice = vers('notice', true);
    const copie = () => copier(['Kidstown Rabat'].concat(resume()).join('\n'), (ok) => { S.copie = ok ? 'Résumé copié.' : 'La copie est bloquée ici. Sélectionnez le résumé pour le copier.'; render(); });
    const e = { fermable: v !== 'envoi' };
    if (v === 'etape1') {
      e.etape = 1; e.titre = X.t1; e.aide = X.aide; e.p = B('Continuer', undefined, { type: 'submit' });
      if (S.flux === 'famille') e.champs = [
        champ('motif', 'Type de demande', { sel: true, val: 'famille', opts: MOTIFS.map((m) => ({ v: m[0], l: m[1] })) }),
        champ('jour', 'Jour souhaité', { sel: true, part: 6, opts: [{ v: '', l: 'Choisir' }].concat(jours()) }),
        champ('heure', 'Heure', { sel: true, part: 4, opts: [{ v: '', l: 'Choisir' }].concat(heures()) }),
        nombre('enfants', 'Enfants', 'enfant', 5), nombre('adultes', 'Adultes', 'adulte', 5),
        champ('metier', 'Métier', { sel: true, libre: true, val: S.metier, opts: [{ v: '', l: 'Choisir' }].concat(Object.keys(METIERS).map((m) => ({ v: m, l: METIERS[m] }))) })
      ];
      if (S.flux === 'ecole') e.champs = [texte('etab', 'Établissement', 'Nom de l’école', { auto: 'organization' }), texte('niveau', 'Niveau', 'Classe ou niveaux'), nombre('eleves', 'Élèves', 'élève', 5), nombre('accomp', 'Adultes', 'adulte', 5)];
      if (S.flux === 'boutique') e.champs = [texte('theme', 'Thème de la fête', 'Votre idée'), texte('taille', 'Taille', 'Si vous cherchez une tenue', { libre: true, max: 30 }), texte('budget', 'Budget en DH', 'Budget maximum', { mode: 'numeric', max: 6 })];
      if (S.flux === 'fete') e.champs = [date('fjour', 'Jour souhaité', 'Choisir une date'), nombre('fenfants', 'Enfants', 'enfant', 5), nombre('fadultes', 'Adultes', 'adulte', 5), texte('fsouhait', 'Souhait', 'Activité ou espace souhaité', { libre: true, max: 300 })];
    } else if (v === 'etape2') {
      e.etape = 2; e.titre = X.t2; e.intro = X.i2; e.p = B('Relire ma demande', undefined, { type: 'submit' }); e.avant = DEMO ? [L('Confidentialité', notice)] : null; e.liens = [L('Retour', vers('etape1'))];
      if (S.flux === 'ecole') { e.champs = [date('date1', 'Première date', 'Choisir une date'), date('date2', 'Autre date', 'Choisir une autre date'), texte('transport', 'Transport et dépose', 'Contraintes du groupe', { libre: true, max: 300 })]; if (DEMO) e.champs.push(texte('mail', 'Contact professionnel', 'Votre e-mail professionnel', { type: 'email', mode: 'email', auto: 'email', max: 120 })); }
      else { e.champs = [texte('prenom', 'Prénom de l’adulte', 'Votre prénom', { auto: 'given-name', max: 40 }), texte('tel', 'Téléphone', 'Votre numéro', { type: 'tel', mode: 'tel', auto: 'tel', max: 24 })]; e.aide = 'Uniquement pour le suivi de votre demande. Aucun nom d’enfant.'; }
    } else if (v === 'relire') {
      e.etape = etapes(); e.titre = X.t3; e.boite = resume(); e.apres = X.apres; e.avant = [L('Modifier ma demande', vers('etape1'))]; e.accord = DEMO;
      if (DEMO && S.flux === 'famille') e.contact = 'Contact · ' + masqueTel(f.tel);
      e.p = B(DEMO ? X.bouton : 'Contacter l’accueil', undefined, { type: 'submit' }); e.liens = [L('Retour', vers(DEMO || S.flux === 'ecole' ? 'etape2' : 'etape1'))];
    } else if (v === 'envoi') {
      const t = S.prec === 'verif' ? 'Vérification en cours…' : 'Envoi en cours…';
      e.titre = t; e.route = true; e.intro = 'Gardez cette fenêtre ouverte.'; e.p = B(t, undefined, { off: true }); e.note = 'En cas de délai, vérifiez la réception avant de réessayer.';
    } else if (v === 'recu') {
      e.titre = X.recu; e.intro = S.flux === 'famille' ? '' : X.suite; e.boite = ['Référence · ' + X.ref].concat(X.plus || []); e.apres = S.flux === 'famille' ? X.suite : '';
      e.s = B('Modifier ma demande', vers('etape1')); e.liens = (S.flux === 'famille' ? [L('Annuler ma demande', vers('annuler', true))] : []).concat(appeler); e.note = 'Démonstration : aucune demande n’a été envoyée.';
    } else if (v === 'complet' || v === 'prive') {
      const autre = () => { S.vue = 'etape1'; S.f.heure = ''; if (v === 'prive') S.f.jour = ''; S.f.accord = false; render(); };
      if (v === 'complet') { e.titre = 'Une autre heure ?'; e.alerte = 'Cet horaire est complet.'; e.intro = 'Gardez les participants et choisissez un autre moment.'; } else { e.titre = 'Espace privatisé'; e.intro = 'Ce créneau est réservé à un groupe. Essayez une autre date.'; }
      e.p = B('Changer de créneau', autre); e.liens = [v === 'complet' ? L('Contacter l’accueil', vers('contact', true)) : appeler];
    } else if (v === 'incertain') {
      e.titre = 'Réception à vérifier'; e.intro = 'Nous ne pouvons pas confirmer la réception. Gardez votre demande et vérifiez son état avant de la renvoyer.';
      e.p = B('Vérifier la réception', () => envoyer('verif')); e.liens = [appeler, L('Copier le résumé', copie)]; e.note = S.copie;
    } else if (v === 'horsligne') {
      e.titre = 'Connexion interrompue'; e.intro = 'Vos choix restent sur cet écran.'; e.boite = resume(); e.p = B('Réessayer', () => envoyer('reprise')); e.liens = [L('Copier le résumé', copie)]; e.note = S.copie;
    } else if (v === 'annuler') {
      e.titre = 'Annuler la visite ?'; e.intro = 'Après validation par l’accueil, votre créneau sera libéré.'; e.p = B('Conserver ma visite', () => fermer()); e.liens = [L('Demander l’annulation', vers('annulee'))]; e.note = 'L’accueil doit confirmer l’annulation.';
    } else if (v === 'annulee') {
      e.titre = 'Annulation demandée'; e.boite = ['Référence · ' + X.ref]; e.intro = 'L’accueil doit confirmer l’annulation.'; e.p = B('Fermer', () => clore()); e.fermable = false; e.note = 'Démonstration : aucune demande n’a été envoyée.';
    } else if (v === 'contact') {
      const r = S.flux ? resume() : [], n = numeros(), manque = (quoi) => () => { S.copie = quoi + ' à fournir par Kidstown.'; render(); };
      e.titre = 'Contacter l’accueil'; e.boite = r.length ? r : null;
      e.intro = r.length ? 'Copiez votre résumé, puis envoyez-le dans la conversation. Attendez une réponse avant de partir.' : 'Vérifiez la dernière entrée avec l’accueil avant de vous déplacer.';
      /* Numéro vide : en démonstration, « à fournir par Kidstown » ; en contact, le bouton disparaît. */
      if (r.length) e.p = B('Copier le résumé', copie); else if (!n.tel && DEMO) e.p = B('Appeler l’accueil', manque('Numéro de l’accueil'));
      e.wa = n.wa; if (!n.wa && DEMO) e.s = B('Ouvrir WhatsApp', manque('Numéro WhatsApp'));
      e.tel = n.tel; e.liens = (n.tel || !r.length || !DEMO ? [] : [L('Appeler l’accueil', manque('Numéro de l’accueil'))]).concat(S.prec ? L('Retour', () => { S.vue = S.prec; S.prec = ''; S.copie = ''; render(); }) : []);
      e.note = S.copie || (r.length ? 'Aucune demande envoyée depuis la page.' : '');
    } else if (v === 'quitter') {
      e.titre = 'Quitter la demande ?'; e.intro = 'Vos informations saisies seront effacées.'; e.p = B('Continuer la saisie', () => fermer()); e.s = B('Quitter', () => clore()); e.fermable = false;
    } else if (v === 'changer') {
      e.titre = 'Changer de demande ?'; e.intro = 'Les champs propres à cette demande seront effacés.'; e.p = B('Continuer la saisie', () => fermer()); e.fermable = false;
      e.s = B('Changer de demande', () => { S.flux = S.cible; S.vue = 'etape1'; S.prec = ''; S.err = {}; S.metier = ''; Object.assign(S.f, { jour: '', heure: '', enfants: '', adultes: '' }); majMetier(); syncJH(); render(); });
    } else if (v === 'notice') {
      e.titre = 'Confidentialité'; e.textes = textes(D.confidentialite);
      if (!e.textes) e.intro = 'Kidstown utilise vos coordonnées pour répondre à votre demande et en assurer le suivi. Ne communiquez aucune information permettant d’identifier un enfant.';
      if (!e.textes) e.avenir = 'Notice complète à fournir par Kidstown : responsable du traitement, durée de conservation, droits d’accès et de rectification, référence CNDP.';
      e.p = B(S.prec ? 'Revenir à ma demande' : 'Fermer', () => fermer()); e.fermable = false;
    } else if (v === 'mentions') {
      e.titre = 'Mentions légales'; e.textes = textes(D.mentionsLegales); if (!e.textes) e.avenir = 'Texte à fournir par Kidstown : raison sociale, adresse du siège, contact, hébergeur.'; e.p = B('Fermer', () => fermer()); e.fermable = false;
    } else if (v === 'cookies') {
      e.titre = 'Cookies'; e.intro = 'Cette page n’utilise aucun cookie pour le moment.'; e.p = B('Fermer', () => fermer()); e.fermable = false;
    }
    if (e.p && e.p.off) e.p.cls = 'kt-btn kt-btn--contour';
    if (e.liens && !e.liens.length) e.liens = null;
    e.tete = !!e.etape || e.fermable; e.total = etapes(); e.p2 = e.etape > 1 ? 'is-on' : ''; e.p3 = e.etape > 2 ? 'is-on' : '';
    ['titre', 'alerte', 'intro', 'apres', 'aide', 'note', 'contact', 'avenir'].forEach((k) => { if (e[k]) e[k] = fr(e[k]); });
    if (e.boite) e.boite = e.boite.map(fr);
    return e;
  }

  /* ---------- fenêtre : construction, focus, historique ---------- */
  function btnHtml(b, cls) { return '<button type="' + b.type + '" class="' + (b.cls || cls) + '"' + (b.off ? ' disabled' : '') + (b.fn ? ' data-a="' + (acts.push(b.fn) - 1) + '"' : '') + '>' + esc(b.t) + '</button>'; }
  function lienBtn(l) { return '<button type="button" class="kt-lien" data-a="' + (acts.push(l.fn) - 1) + '">' + esc(l.t) + '</button>'; }
  function contenu(e) {
    acts = [];
    const liste = erreurs();
    let h = '';
    if (e.tete) h += '<div class="kt-tete">' + (e.etape ? '<p class="kt-etape"><span>Étape ' + e.etape + ' sur ' + e.total + '</span><span class="kt-pas" aria-hidden="true"><i class="is-on"></i><i class="' + e.p2 + '"></i>' + (e.total > 2 ? '<i class="' + e.p3 + '"></i>' : '') + '</span></p>' : '<span></span>') + (e.fermable ? '<button type="button" class="kt-lien" data-fermer>Fermer</button>' : '') + '</div>';
    h += '<h2 id="t-dlg" tabindex="-1">' + esc(e.titre) + '</h2><form class="kt-corps" novalidate>';
    if (liste.length) h += '<div class="kt-bilan" role="alert" tabindex="-1" id="bilan"><p>Un détail à vérifier</p><ul>' + liste.map((x) => '<li><button type="button" class="kt-lien" data-aller="' + x.k + '">' + esc(x.msg) + '</button></li>').join('') + '</ul></div>';
    if (e.alerte) h += '<p class="kt-alerte">' + esc(e.alerte) + '</p>';
    if (e.intro) h += '<p>' + esc(e.intro) + '</p>';
    if (e.boite) h += '<div class="kt-boite">' + e.boite.map((l) => '<div>' + esc(l) + '</div>').join('') + '</div>';
    if (e.textes) h += e.textes.map((t) => '<p>' + esc(fr(t)) + '</p>').join('');
    if (e.avenir) h += '<p class="kt-avenir">' + esc(e.avenir) + '</p>';
    if (e.apres) h += '<p>' + esc(e.apres) + '</p>';
    if (e.champs && e.champs.length) h += '<div class="kt-champs">' + e.champs.map(champHtml).join('') + '</div>';
    if (e.aide) h += '<p class="kt-aide">' + esc(e.aide) + '</p>';
    if (e.avant) h += '<div class="kt-pilelien">' + e.avant.map(lienBtn).join('') + '</div>';
    if (e.contact) h += '<p>' + esc(e.contact) + '</p>';
    if (e.accord) h += '<div><p class="kt-aide">Kidstown utilise vos coordonnées pour répondre à cette demande et en assurer le suivi. Les champs marqués facultatifs peuvent rester vides. Ne communiquez aucune information permettant d’identifier un enfant.</p><button type="button" class="kt-lien" style="font-size: 16px" data-notice>Lire la notice de confidentialité</button><label class="kt-accord" for="accord"><input type="checkbox" id="accord" data-k="accord"' + (S.f.accord ? ' checked' : '') + (S.err.accord ? ' aria-invalid="true" aria-describedby="err-accord"' : '') + '><span>J’accepte le traitement de mes données pour cette demande.</span></label>' + (S.err.accord ? '<p class="kt-err" id="err-accord">' + esc(S.err.accord) + '</p>' : '') + '</div>';
    if (e.route) h += document.getElementById('mini-route').innerHTML;
    if (e.p) h += btnHtml(e.p, 'kt-btn');
    if (e.wa) h += '<a class="kt-btn kt-btn--contour" href="' + esc(e.wa) + '" target="_blank" rel="noopener">Ouvrir WhatsApp</a>';
    if (e.s) h += btnHtml(e.s, 'kt-btn kt-btn--contour');
    if (e.tel) h += '<a class="kt-lien" href="' + esc(e.tel) + '">Appeler l’accueil</a>';
    if (e.liens) h += '<div class="kt-pilelien">' + e.liens.map(lienBtn).join('') + '</div>';
    if (e.note) h += '<p class="kt-aide" role="status">' + esc(e.note) + '</p>';
    return h + '</form>';
  }
  const focusables = () => (dlg ? Array.from(dlg.querySelectorAll('a[href], button:not([disabled]), input, select')).filter((x) => x.offsetParent !== null) : []);
  function ouvrirDom() {
    voile = document.createElement('div');
    voile.className = 'kt-voile';
    voile.innerHTML = '<div class="kt-pose"><div class="kt-dlg" role="dialog" aria-modal="true" aria-labelledby="t-dlg"></div></div>';
    root.appendChild(voile);
    dlg = voile.querySelector('.kt-dlg');
    page.setAttribute('inert', '');
    figer(true);
    root.setAttribute('data-fenetre', '');
    root.dispatchEvent(new CustomEvent('kt:fenetre'));
  }
  function fermerDom() {
    if (voile) voile.remove();
    voile = null; dlg = null; lastKey = '/'; acts = [];
    page.removeAttribute('inert'); figer(false);
    root.removeAttribute('data-fenetre');
    root.dispatchEvent(new CustomEvent('kt:fenetre'));
    if (origine) { const o = origine; origine = null; if (o.isConnected) o.focus({ preventScroll: true }); }
    majAvis();
  }
  /* La page ne défile pas derrière la fenêtre. La largeur de l’ascenseur est compensée. */
  function figer(oui) {
    const h = document.documentElement, l = innerWidth - h.clientWidth;
    if (oui && h.style.overflow !== 'hidden') { h.style.overflow = 'hidden'; document.body.style.paddingRight = l > 0 ? l + 'px' : ''; }
    if (!oui) { h.style.overflow = ''; document.body.style.paddingRight = ''; }
  }
  function render() {
    if (!S.vue) { fermerDom(); return; }
    if (!dlg) ouvrirDom();
    const key = S.flux + '/' + S.vue, change = key !== lastKey, premier = lastKey.endsWith('/');
    const idx = !change && dlg.contains(document.activeElement) ? focusables().indexOf(document.activeElement) : -1;
    const e = ecran();
    dlg.innerHTML = contenu(e);
    majAvis();
    if (change) {
      lastKey = key; pasVu = pasVu === 'a' ? 'b' : 'a'; dlg.setAttribute('data-pas', pasVu);
      const champ1 = premier && matchMedia('(pointer: fine)').matches && dlg.querySelector('.kt-champs select, .kt-champs input');
      const garder = /^(quitter|changer|annuler)$/.test(S.vue) && dlg.querySelector('.kt-corps .kt-btn');
      const but = champ1 || garder || dlg.querySelector('h2');
      if (but) but.focus({ preventScroll: true });
      dlg.querySelector('.kt-corps').scrollTop = 0;
    } else if (montrer) {
      const el = dlg.querySelector('#' + montrer); montrer = ''; if (el) el.focus({ preventScroll: false });
    } else if (idx >= 0) {
      const l = focusables(); if (l[idx]) l[idx].focus({ preventScroll: true });
    }
  }
  function ouvre(q) {
    const actif = document.activeElement;
    if (!S.vue) origine = actif && actif !== document.body ? actif : null;
    if (!S.vue && !pousse) { try { history.pushState({ kt: 1 }, ''); pousse = true; } catch (x) { pousse = false; } }
    const flux = FLUX[q] ? q : '', vue = flux ? 'etape1' : q;
    S.prec = S.vue && !flux ? S.vue : ''; S.flux = flux; S.vue = vue; S.err = {}; S.copie = ''; S.fin = false;
    render();
  }
  /* Retourne vrai si la fenêtre se ferme, faux si elle reste ouverte (retour d’un écran, confirmation). */
  function fermer() {
    const s = S;
    if (s.vue === 'envoi') return false;
    if (/^(quitter|changer)$/.test(s.vue) || (/^(notice|annuler)$/.test(s.vue) && s.prec) || (s.vue === 'contact' && s.prec && !s.fin)) { s.vue = s.prec; s.prec = s.garde; s.garde = ''; s.copie = ''; render(); return false; }
    /* Le dernier écran (contact) garde aussi son « Retour » : « garde » le remet en place si la personne reste. */
    if (/^(etape1|etape2|relire|contact)$/.test(s.vue) && s.flux && brouillon()) { s.garde = s.vue === 'contact' ? s.prec : ''; s.prec = s.vue; s.vue = 'quitter'; render(); return false; }
    clore(); return true;
  }
  function clore() {
    clearTimeout(minuteur); minuteur = 0;
    const jh = { jour: S.f.jour, heure: S.f.heure };
    S.flux = ''; S.vue = ''; S.prec = ''; S.garde = ''; S.err = {}; S.copie = ''; S.fin = false; S.envoi = false; S.f = Object.assign({}, VIDE, jh);
    render();
    if (pousse) { pousse = false; ignorePop = true; try { history.back(); } catch (x) { ignorePop = false; } }
  }

  /* ---------- événements ---------- */
  root.addEventListener('click', (ev) => {
    const t = ev.target;
    if (!(t instanceof Element)) return;
    const a = t.closest('a[href^="#"]');
    if (a && !a.closest('.kt-dlg')) {
      const id = a.getAttribute('href').slice(1);
      if (id === 'contenu' || PLACES.test(id) || id === 'jeu') { ev.preventDefault(); aller(id === 'classe' ? 'ecoles' : id); return; }
    }
    const ch = t.closest('[data-choisir]'); if (ch) { choisir(ch.dataset.choisir); return; }
    const pl = t.closest('[data-plier]'); if (pl) { plier(pl.dataset.plier); return; }
    const ou = t.closest('button[data-ouvrir]'); if (ou) { ouvre(ou.dataset.ouvrir); return; }
    const ca = t.closest('[data-copier-adresse]');
    if (ca) { copier(D.adresse, (ok) => { S.adresse = ok ? 'ok' : 'ko'; ca.textContent = ok ? 'Adresse copiée' : 'Copie bloquée, notez l’adresse'; dit(ok ? 'Adresse copiée.' : 'Copie bloquée, notez l’adresse.'); }); return; }
    if (!dlg || !dlg.contains(t)) return;
    const act = t.closest('[data-a]'); if (act) { const fn = acts[Number(act.dataset.a)]; if (fn) fn(); return; }
    if (t.closest('[data-fermer]')) { fermer(); return; }
    const al = t.closest('[data-aller]'); if (al) { const el = dlg.querySelector('#c-' + al.dataset.aller); if (el) el.focus(); return; }
    if (t.closest('[data-notice]')) { const d = S.vue; S.vue = 'notice'; S.prec = d; render(); return; }
    const n = t.closest('[data-nb]');
    if (n) {
      const k = n.dataset.nb, min = k === 'enfants' || k === 'eleves' || k === 'fenfants' ? 1 : 0, d = Number(n.dataset.d);
      const v = d < 0 ? Math.max(min, (Number(S.f[k]) || 0) - 1) : Math.min(999, (Number(S.f[k]) || 0) + 1);
      const input = dlg.querySelector('#c-' + k); if (input) input.value = String(v);
      saisir(k, String(v));
    }
  });
  root.addEventListener('submit', (ev) => {
    const f = ev.target;
    if (f.matches('form.kt-carte')) { ev.preventDefault(); ouvre('famille'); return; }
    if (f.matches('.kt-corps')) valider(ev);
  });
  function champModifie(t) {
    const k = t.dataset.k, v = t.type === 'checkbox' ? t.checked : t.value;
    if ((k === 'jour' || k === 'heure' || k === 'metier') && S.err.metier !== undefined) { delete S.err.metier; clearErrDom('metier'); }
    if (k === 'jour') majJour(v);
    else if (k === 'heure') { saisir('heure', v); S.avisHeure = ''; syncJH(); majAvis(); }
    else if (k === 'motif') changerMotif(v);
    else if (k === 'metier') { S.metier = v; majMetier(); }
    else {
      saisir(k, v);
      if (t.type === 'date') { const lu = t.parentNode.querySelector('.kt-date-lu'); if (lu) lu.textContent = v ? maj1(dire(v, COURT)) : t.getAttribute('data-ph') || lu.textContent; }
    }
  }
  root.addEventListener('change', (ev) => { const t = ev.target; if (t.dataset && t.dataset.k && (t.tagName === 'SELECT' || t.type === 'date' || t.type === 'checkbox')) champModifie(t); });
  root.addEventListener('input', (ev) => { const t = ev.target; if (t.dataset && t.dataset.k && t.tagName === 'INPUT' && t.type !== 'date' && t.type !== 'checkbox') champModifie(t); });
  root.addEventListener('mousedown', (ev) => { if (dlg && /\bkt-(voile|pose)\b/.test(String(ev.target.className))) fermer(); });
  root.addEventListener('keydown', (ev) => {
    if (!dlg) return;
    if (ev.key === 'Escape') { ev.preventDefault(); fermer(); return; }
    if (ev.key !== 'Tab') return;
    const l = focusables();
    if (!l.length) return;
    const a = document.activeElement, premier = l[0], dernier = l[l.length - 1];
    if (ev.shiftKey && (a === premier || !l.includes(a))) { ev.preventDefault(); dernier.focus(); } else if (!ev.shiftKey && a === dernier) { ev.preventDefault(); premier.focus(); }
  });
  /* Bouton Retour du téléphone : la fenêtre se ferme, la page reste. Brouillon : « Quitter la demande ? ». */
  addEventListener('popstate', () => {
    if (ignorePop) { ignorePop = false; return; }
    if (!dlg) return;
    pousse = false;
    const ferme = fermer();
    if (!ferme) { try { history.pushState({ kt: 1 }, ''); pousse = true; } catch (x) { /* sans historique, la fenêtre reste simplement ouverte */ } }
  });
  addEventListener('hashchange', () => { const id = location.hash.slice(1); if (PLACES.test(id)) aller(id === 'classe' ? 'ecoles' : id); });

  /* ---------- démarrage ---------- */
  function init() {
    if (D.titreAccueil === 'libre') { const h = page.querySelector('h1'); if (h) h.innerHTML = 'Aujourd’hui, on change de métier&nbsp;?'; }
    const pj = document.getElementById('p-jour'), ph = document.getElementById('p-heure');
    if (pj) pj.setAttribute('data-k', 'jour'); if (ph) ph.setAttribute('data-k', 'heure');
    majListes(); initAcces();
    const id = location.hash.slice(1);
    if (PLACES.test(id)) aller(id === 'classe' ? 'ecoles' : id);
  }
  init();
})();
