/* Ce que le centre doit fournir. Une valeur inconnue reste vide : la page reste propre sans elle. */
window.KIDSTOWN = {
  /* "demo"    : références DEMO-01 à DEMO-04 et mention « Démonstration ». Aucune demande n’est envoyée.
     "contact" : aucun envoi. Le parcours finit sur le résumé à copier, WhatsApp et le téléphone.
     "envoi"   : plus tard, avec un serveur. Non codé : la page se comporte alors comme « contact ». */
  mode: 'contact',

  /* Résultat simulé de l’envoi en mode demo : "recue", "complet", "privatise", "verifier" ou "horsligne".
     La coupure réseau réelle (navigateur hors connexion) donne aussi "horsligne". */
  resultatDemo: 'recue',

  /* Heure de Rabat = heure UTC + decalageRabat (en heures). Le Maroc est à GMT (UTC+0) toute l’année depuis
     le 20 septembre 2026, ramadan compris (décret n° 2.26.530, tzdata 2026c). La page ne lit jamais le fuseau
     du téléphone ni celui du navigateur : leurs bases de fuseaux ne sont pas toutes à jour. */
  decalageRabat: 0,

  /* Mouvement de la page : "vivant" (tout), "doux" (le camion et les entrées, sans vent ni rebonds de la ville)
     ou "aucun". Toujours "aucun" quand le téléphone demande de réduire les animations. */
  mouvement: 'vivant',

  telephone: '',        /* numéro professionnel testé, ex. +212… */
  whatsapp: '',         /* numéro WhatsApp professionnel testé, chiffres seulement */
  epingle: '',          /* lien Google Maps vérifié sur place. Vide : « Copier l’adresse » */
  adresse: 'Kidstown, 49 Mahaj Riad, Rabat',
  accueilRepond: true,  /* false : « L’accueil est indisponible… » et plus de bouton d’appel */

  /* Horaires d’exemple. À remplacer par le calendrier validé du centre.
     premiere, derniere : première et dernière heure d’arrivée proposées. La dernière entrée, pas l’heure de fermeture.
     semaine : seulement les jours différents des autres. 'ferme' : fermé toutes les semaines. Sinon ['première', 'dernière'].
       Exemple : semaine: { lundi: 'ferme', samedi: ['10:00', '18:30'], dimanche: ['10:00', '18:30'] } */
  horaires: { premiere: '10:00', derniere: '19:00', pas: 30, jours: 35, semaine: {} },
  joursFermes: [],      /* dates AAAA-MM-JJ retirées de la liste des jours (journée entière, tout le centre) */

  /* Fermetures et privatisations. Liste vide par défaut. Une ligne par fermeture :
       { jour: '2027-01-12', debut: '14:00', fin: '17:00', espace: 'caserne', raison: 'reserve' }
     jour    : AAAA-MM-JJ.
     debut   : première heure d’arrivée concernée (vide : dès l’ouverture).
     fin     : heure à laquelle l’espace rouvre (vide : jusqu’à la fermeture). Une arrivée à l’heure de fin est possible.
     espace  : 'centre' (tout le centre), 'caserne' ou 'magasin'.
     raison  : 'ferme' ou 'reserve' (privatisation, groupe). Change seulement le texte affiché pour la caserne et le magasin.
     Centre : les heures concernées ne sont plus proposées. Caserne ou magasin : les autres espaces restent proposés,
     et le souhait pour l’espace fermé est refusé avec un message qui propose un autre métier ou une autre date. */
  fermetures: [],

  titreAccueil: 'ecole', /* "ecole" : « Après l’école… » ; "libre" : « Aujourd’hui… » (hors période scolaire) */

  /* Textes légaux validés par Kidstown, un paragraphe par ligne entre guillemets.
     Liste vide : la fenêtre affiche encore « à fournir par Kidstown ». */
  confidentialite: [],
  mentionsLegales: [],

  /* Aucun cookie pour le moment : pas de bandeau. Un panneau de choix ne viendra qu'avec un outil de mesure validé. */
  cookies: false,

  /* Photos : tant que cette valeur vaut false, outils/publier.js refuse de préparer le dossier à publier.
     À ne passer à true qu'une fois les photos validées par le centre et les droits vérifiés. */
  photosValidees: true
};
