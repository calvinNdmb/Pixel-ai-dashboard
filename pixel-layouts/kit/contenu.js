/* The same made-up day in every layout, so that only the layout changes. */
window.Contenu = {
  heure: '7:12', jour: 'Mardi 12 janvier', jourCourt: 'Mar. 12 janv.',
  phrases: { matin: 'Salut ! Maths dans 48 minutes.', bus: 'Le bus passe dans 13 minutes !', ecole: 'Deux devoirs pour demain.', exo: 'Prends ton temps.', juste: 'Bien joué !', faux: 'Presque ! Regarde l’indice.', pixel: 'J’ai un petit creux…', bientot: 'Bientôt !' },
  bus: { ligne: '4', heure: '7:25', dans: 13, arret: 'Les Tilleuls' },
  reveil: '6:40',
  meteo: { temp: 4, ciel: 'Nuageux', note: 'Pluie à 16 h' },
  cours: [
    { h: '8:00', fin: '9:00', nom: 'Maths', salle: '204', icone: 'maths', couleur: '#7c5cff' },
    { h: '9:00', fin: '10:00', nom: 'Français', salle: '112', icone: 'livre', couleur: '#ff8a3d' },
    { h: '10:15', fin: '11:15', nom: 'SVT', salle: 'Labo 2', icone: 'svt', couleur: '#37b26c' },
    { h: '11:15', fin: '12:15', nom: 'Sport', salle: 'Gymnase', icone: 'sport', couleur: '#ff5a5f' },
    { h: '13:45', fin: '14:45', nom: 'Histoire', salle: '108', icone: 'globe', couleur: '#3fa7ff' },
    { h: '14:45', fin: '15:45', nom: 'Anglais', salle: '210', icone: 'parole', couleur: '#ff6fb5' },
  ],
  devoirs: [
    { matiere: 'Maths', icone: 'maths', court: 'Ex. 12 et 14', detail: 'Exercices 12 et 14, page 87. Écrire les calculs.', pour: 'Demain', fait: false },
    { matiere: 'Anglais', icone: 'parole', court: 'Verbes, liste 3', detail: 'Apprendre les verbes irréguliers de la liste 3.', pour: 'Demain', fait: false },
    { matiere: 'SVT', icone: 'svt', court: 'Schéma de la fleur', detail: 'Légender le schéma de la fleur, page 42.', pour: 'Vendredi', fait: true },
  ],
  exos: [
    { titre: 'Fractions', question: '3/4 = ?', consigne: 'Trouve la fraction égale.', choix: ['6/8', '4/3', '9/16', '5/6'], bon: 0, indice: 'Multiplie le haut et le bas par 2.' },
    { titre: 'Relatifs', question: '−7 + 12 = ?', consigne: 'Calcule.', choix: ['−5', '19', '5', '−19'], bon: 2, indice: 'Pars de −7 et avance de 12.' },
    { titre: 'Pourcentages', question: '20 % de 60 €', consigne: 'Combien ça fait ?', choix: ['3 €', '12 €', '20 €', '40 €'], bon: 1, indice: '10 % de 60 €, c’est 6 €.' },
  ],
  serie: { fait: 2, total: 5, gain: 10 },
  pixel: { nom: 'Pixel', niveau: 7, pieces: 240, ventre: 2, ventreMax: 5, humeur: 'Content', plats: ['pomme', 'pizza', 'glace', 'sushi', 'cookie', 'burger'] },
  /* the doors of the menu; the first four have a screen, the others answer « Bientôt ! » */
  portes: [
    { id: 'ecole', nom: 'École', icone: 'ecole', info: '2 devoirs' },
    { id: 'exo', nom: 'Exos', icone: 'maths', info: '2 sur 5' },
    { id: 'pixel', nom: 'Mon Pixel', icone: 'pixel', info: 'Petit creux' },
    { id: 'jeux', nom: 'Jeux', icone: 'jeux', info: '20 min' },
    { id: 'parler', nom: 'Parler', icone: 'parler', info: '' },
    { id: 'lumieres', nom: 'Lumières', icone: 'lumieres', info: '2 allumées' },
    { id: 'minuteur', nom: 'Minuteur', icone: 'minuteur', info: '25 min' },
    { id: 'meteo', nom: 'Météo', icone: 'meteo', info: '4 °C' },
  ],
};
