#!/usr/bin/env node
/* Prépare le dossier public/ : seulement les fichiers utilisés par la page. Rien n’est envoyé nulle part.
   Usage : node outils/publier.js
   - Refuse de continuer tant que photosValidees vaut false dans config.js.
   - Ne copie jamais d'autre dossier que img/ et fonts/, ni .git, ni fichier caché. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const RACINE = path.resolve(__dirname, '..'), SORTIE = path.join(RACINE, 'public');
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
/* Le serveur de publication distingue majuscules et minuscules, pas Windows : on compare l'orthographe exacte. */
const existeExact = (rel) => { let d = RACINE; for (const seg of rel.split('/')) { if (!fs.readdirSync(d).includes(seg)) return false; d = path.join(d, seg); } return true; };
const stop = (m) => { console.error('\nARRÊT : ' + m + '\nRien n’a été préparé.'); process.exit(1); };

/* 1. Les photos doivent être validées. */
const bac = { window: {} }; vm.createContext(bac);
try { vm.runInContext(lire('config.js'), bac); } catch (e) { stop('config.js est illisible (' + e.message + ').'); }
const C = bac.window.KIDSTOWN || {};
if (C.photosValidees !== true) stop('photosValidees vaut ' + JSON.stringify(C.photosValidees) + ' dans config.js. Les photos sont provisoires : elles ne partent pas en ligne tant que le centre ne les a pas validées.');

/* 2. Fichiers de base, puis les images et polices réellement appelées. */
const base = ['index.html', 'styles.css', 'app.js', 'mouvement.js', 'config.js'];
if (!existeExact('netlify.toml')) stop('fichier manquant, ou nom écrit avec d’autres majuscules : netlify.toml');
for (const f of base) if (!existeExact(f)) stop('fichier manquant, ou nom écrit avec d’autres majuscules : ' + f);
const html = lire('index.html'), css = lire('styles.css'), js = lire('app.js') + '\n' + lire('mouvement.js') + '\n' + lire('config.js');
const sources = html + '\n' + css + '\n' + js;
const utiles = new Set(base);
/* chemins écrits en toutes lettres (html, css, js) */
for (const m of sources.matchAll(/(?:img|fonts)\/[A-Za-z0-9._-]+\.(?:webp|jpg|jpeg|png|svg|woff2|ico)/g)) utiles.add(m[0]);
/* images dont le nom est assemblé par app.js : 'bande-caserne' + '-540.webp' */
for (const f of fs.readdirSync(path.join(RACINE, 'img'))) {
  const m = /^(.+)-(\d+)\.(webp|jpg|png)$/.exec(f);
  if (m && js.includes("'" + m[1] + "'") && js.includes('-' + m[2] + '.' + m[3])) utiles.add('img/' + f);
}
if (fs.existsSync(path.join(RACINE, 'fonts', 'OFL-Gelasio.txt'))) utiles.add('fonts/OFL-Gelasio.txt');   // licence de la police : à livrer avec elle
for (const f of utiles) if (!existeExact(f)) stop('la page appelle ' + f + ' mais ce fichier n’existe pas (vérifier les majuscules : le serveur distingue Photo.jpg de photo.jpg).');

/* 3. Garde-fous : jamais de dossier interne, jamais de fichier caché. */
const INTERDITS = /^(brief|maquette|captures|illustrations|tests|outils|attente|public|node_modules|\.git)(\/|$)|^(CLAUDE|MAINTENANCE)\.md$|^\./i;
for (const f of utiles) if (INTERDITS.test(f) || f.includes('..')) stop('fichier interdit dans la liste : ' + f);

/* 4. L’en-tête CSP doit autoriser le petit script en ligne de index.html (empreinte). */
const enLigne = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => 'sha256-' + crypto.createHash('sha256').update(m[1]).digest('base64'));
const csp = lire('netlify.toml');   // lu ici seulement : netlify.toml ne va pas dans public/
for (const h of enLigne) if (!csp.includes(h)) stop('le script en ligne de index.html a changé : mettre à jour son empreinte ' + h + ' dans netlify.toml.');
if (/<script[^>]*src="https?:/i.test(html) || /<link[^>]*href="https?:/i.test(html)) stop('index.html appelle une ressource extérieure.');

/* 5. Copie. public/ est vidé puis refait, jamais ailleurs. */
fs.rmSync(SORTIE, { recursive: true, force: true });
let total = 0; const liste = [];
for (const f of [...utiles].sort()) {
  const dest = path.join(SORTIE, f); fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.copyFileSync(path.join(RACINE, f), dest);
  const o = fs.statSync(dest).size; total += o; liste.push([f, o]);
}
console.log('public/ prêt : ' + liste.length + ' fichiers, ' + (total / 1024).toFixed(0) + ' Ko\n');
for (const [f, o] of liste) console.log(String(o).padStart(9) + '  ' + f);
console.log('\nRien n’a été envoyé. Le déploiement se fait ensuite chez l’hébergeur.');
