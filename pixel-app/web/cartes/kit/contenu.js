/* Ce que montrent les écrans. Au départ, rien n'est connu : ../donnees.js le remplit avec les vraies données de Pixel et le tient à jour, sans jamais remplacer l'objet. */
window.Contenu = {
  heure: '', jour: '', phrases: { juste: 'Bien joué !', faux: 'Presque ! Regarde l’indice.' },
  bus: null, meteo: null, lumieres: [], scenes: [], cours: [], coursJour: '', devoirs: [], exos: [],
  serie: { fait: 0, total: 5, gain: 2 }, minuteur: { minutes: 25, max: 60, gain: 5 }, parler: [],
  pixel: { nom: 'Pixel', niveau: 1, pieces: 0, ventre: 3, ventreMax: 5, plats: [] },
  /* ce que ses pièces achètent (le serveur a la même liste : pixel/cartes.py) ; ce qui n'est pas là est à lui dès le début */
  boutique: { skins: { corail: 60, ocean: 60, rose: 80, nuit: 100 }, themes: { poche: 120, bonbon: 150, neon: 200 }, habits: { noeud: 40, bonnet: 60, helice: 120, sorcier: 150, couronne: 300 } },
  /* les portes du menu */
  portes: [
    { id: 'ecole', nom: 'École', icone: 'ecole' }, { id: 'exo', nom: 'Exos', icone: 'maths' }, { id: 'pixel', nom: 'Mon Pixel', icone: 'pixel' }, { id: 'jeux', nom: 'Jeux', icone: 'jeux' },
    { id: 'parler', nom: 'Parler', icone: 'parler' }, { id: 'lumieres', nom: 'Lumières', icone: 'lumieres' }, { id: 'minuteur', nom: 'Minuteur', icone: 'minuteur' }, { id: 'meteo', nom: 'Météo', icone: 'meteo' },
  ],
};
