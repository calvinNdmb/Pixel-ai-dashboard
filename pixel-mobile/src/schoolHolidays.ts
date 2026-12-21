// Éducation nationale, élèves des 24 académies de métropole hors Corse.
// https://data.education.gouv.fr/api/explore/v2.1/catalog/datasets/fr-en-calendrier-scolaire/exports/csv
// https://www.service-public.gouv.fr/particuliers/vosdroits/F31952
// Dates civiles Europe/Paris, bornes incluses. Le départ a lieu après les cours
// du samedi et la reprise le matin. On garde donc le samedi pour les élèves qui ont cours.
export type Zone = 'A' | 'B' | 'C';
export type SchoolBreak = { start: string; end: string; label: string };

export const ZONE_CITIES: Record<Zone, string> = {
  A: 'Besançon, Bordeaux, Clermont-Ferrand, Dijon, Grenoble, Limoges, Lyon, Poitiers',
  B: 'Aix-Marseille, Amiens, Lille, Nancy-Metz, Nantes, Nice, Normandie, Orléans-Tours, Reims, Rennes, Strasbourg',
  C: 'Créteil, Montpellier, Paris, Toulouse, Versailles',
};

const period = (start: string, end: string, label: string): SchoolBreak => ({ start, end, label });
const common = [
  period('2025-07-06', '2025-08-31', 'Vacances d’été'),
  period('2025-10-19', '2025-11-02', 'Vacances de la Toussaint'),
  period('2025-12-21', '2026-01-04', 'Vacances de Noël'),
  period('2026-05-14', '2026-05-17', 'Pont de l’Ascension'),
  period('2026-07-05', '2026-08-31', 'Vacances d’été'),
  period('2026-10-18', '2026-11-01', 'Vacances de la Toussaint'),
  period('2026-12-20', '2027-01-03', 'Vacances de Noël'),
  // Le CSV indique le seul vendredi 7. Le jeudi 6 et le samedi 8 sont fériés.
  // https://calendrier.api.gouv.fr/jours-feries/metropole/2027.json
  period('2027-05-06', '2027-05-09', 'Pont de l’Ascension'),
  period('2027-07-04', '2027-09-01', 'Vacances d’été'),
  period('2027-10-24', '2027-11-07', 'Vacances de la Toussaint'),
  period('2027-12-19', '2028-01-02', 'Vacances de Noël'),
  period('2028-05-25', '2028-05-28', 'Pont de l’Ascension'),
];

const winter = (start: string, end: string) => period(start, end, 'Vacances d’hiver');
const spring = (start: string, end: string) => period(start, end, 'Vacances de printemps');
const calendar = (...local: SchoolBreak[]) => [...common, ...local].sort((a, b) => a.start.localeCompare(b.start));

export const SCHOOL_BREAKS: Record<Zone, SchoolBreak[]> = {
  A: calendar(
    winter('2026-02-08', '2026-02-22'), spring('2026-04-05', '2026-04-19'),
    winter('2027-02-14', '2027-02-28'), spring('2027-04-11', '2027-04-25'),
    winter('2028-02-20', '2028-03-05'), spring('2028-04-23', '2028-05-08'),
  ),
  B: calendar(
    winter('2026-02-15', '2026-03-01'), spring('2026-04-12', '2026-04-26'),
    winter('2027-02-21', '2027-03-07'), spring('2027-04-18', '2027-05-02'),
    winter('2028-02-06', '2028-02-20'), spring('2028-04-09', '2028-04-23'),
  ),
  C: calendar(
    winter('2026-02-22', '2026-03-08'), spring('2026-04-19', '2026-05-03'),
    winter('2027-02-07', '2027-02-21'), spring('2027-04-04', '2027-04-18'),
    winter('2028-02-13', '2028-02-27'), spring('2028-04-16', '2028-05-01'),
  ),
};

// Départ après les cours du mardi 4 juillet. La rentrée suivante reste à publier.
export const SUMMER_2028_START = '2028-07-05';

// Jours fériés nationaux de septembre 2025 à juin 2028, hors fêtes locales.
// https://calendrier.api.gouv.fr/jours-feries/metropole/{annee}.json
const holiday = (date: string, label: string) => period(date, date, label);
export const PUBLIC_HOLIDAYS: SchoolBreak[] = [
  holiday('2025-11-01', 'Toussaint'),
  holiday('2025-11-11', '11 novembre'),
  holiday('2025-12-25', 'Jour de Noël'),
  holiday('2026-01-01', '1er janvier'),
  holiday('2026-04-06', 'Lundi de Pâques'),
  holiday('2026-05-01', '1er mai'),
  holiday('2026-05-08', '8 mai'),
  holiday('2026-05-14', 'Ascension'),
  holiday('2026-05-25', 'Lundi de Pentecôte'),
  holiday('2026-07-14', '14 juillet'),
  holiday('2026-08-15', 'Assomption'),
  holiday('2026-11-01', 'Toussaint'),
  holiday('2026-11-11', '11 novembre'),
  holiday('2026-12-25', 'Jour de Noël'),
  holiday('2027-01-01', '1er janvier'),
  holiday('2027-03-29', 'Lundi de Pâques'),
  holiday('2027-05-01', '1er mai'),
  holiday('2027-05-06', 'Ascension'),
  holiday('2027-05-08', '8 mai'),
  holiday('2027-05-17', 'Lundi de Pentecôte'),
  holiday('2027-07-14', '14 juillet'),
  holiday('2027-08-15', 'Assomption'),
  holiday('2027-11-01', 'Toussaint'),
  holiday('2027-11-11', '11 novembre'),
  holiday('2027-12-25', 'Jour de Noël'),
  holiday('2028-01-01', '1er janvier'),
  holiday('2028-04-17', 'Lundi de Pâques'),
  holiday('2028-05-01', '1er mai'),
  holiday('2028-05-08', '8 mai'),
  holiday('2028-05-25', 'Ascension'),
  holiday('2028-06-05', 'Lundi de Pentecôte'),
];
