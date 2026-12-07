export const STATS = [
  { label: 'Membres inscrits', value: 1248 },
  { label: 'Participations enregistrées', value: 8732 },
  { label: 'Photos partagées', value: 5416 },
  { label: 'Rencontres organisées', value: 96 },
];

export const PLACES = [
  { name: 'Gombe', lat: -4.3030, lng: 15.3060, posts: [
    { who: 'Grâce M.', drink: 'heineken', when: 'Aujourd’hui, 19 h 40', text: 'Afterwork sur le boulevard, on est cinq.' },
    { who: 'Patrick K.', drink: 'castel', when: 'Hier, 21 h 10', text: 'Petite terrasse tranquille avant de rentrer.' },
    { who: 'Divine N.', drink: 'exo', when: 'Mardi, 22 h 30', text: 'Anniversaire de Ruth, ambiance au top.' } ] },
  { name: 'Matonge', lat: -4.3335, lng: 15.3165, posts: [
    { who: 'Junior T.', drink: 'turbo', when: 'Aujourd’hui, 20 h 05', text: 'Matonge un vendredi, pas besoin d’en dire plus.' },
    { who: 'Merveille B.', drink: 'legende', when: 'Hier, 23 h 15', text: 'Concert live, la Legend bien fraîche.' } ] },
  { name: 'Bandalungwa', lat: -4.3420, lng: 15.2870, posts: [
    { who: 'Christelle O.', drink: 'beaufort', when: 'Jeudi, 18 h 50', text: 'Retrouvailles avec les anciens du lycée.' } ] },
  { name: 'Kintambo', lat: -4.3265, lng: 15.2725, posts: [
    { who: 'Héritier L.', drink: 'castel', when: 'Mercredi, 20 h 30', text: 'Match à la télé, la salle était pleine.' },
    { who: 'Grâce M.', drink: 'heineken', when: 'Lundi, 19 h 00', text: 'Premier jour du défi, c’est parti.' } ] },
  { name: 'Limete', lat: -4.3700, lng: 15.3450, posts: [
    { who: 'Benjamin S.', drink: 'turbo', when: 'Hier, 22 h 00', text: 'Soirée entre collègues après la clôture.' },
    { who: 'Ruth A.', drink: 'exo', when: 'Mardi, 21 h 45', text: 'On a fini sur la piste de danse.' } ] },
  { name: 'Lingwala', lat: -4.3215, lng: 15.2985, posts: [
    { who: 'Patrick K.', drink: 'beaufort', when: 'Jeudi, 17 h 30', text: 'Pause rapide entre deux rendez-vous.' } ] },
  { name: 'Ngaliema', lat: -4.3580, lng: 15.2500, posts: [
    { who: 'Nadia W.', drink: 'heineken', when: 'Mercredi, 19 h 20', text: 'Vue sur le fleuve, coucher de soleil parfait.' } ] },
  { name: 'Lemba', lat: -4.4010, lng: 15.3190, posts: [
    { who: 'Junior T.', drink: 'legende', when: 'Lundi, 21 h 00', text: 'Avec les potes du campus.' } ] },
  { name: 'Masina', lat: -4.3850, lng: 15.3920, posts: [
    { who: 'Merveille B.', drink: 'castel', when: 'Mardi, 20 h 15', text: 'Barbecue en famille, tout le quartier était là.' } ] },
];

export const MEMBERS = [
  { name: 'Grâce M.', days: 4, count: 12 },
  { name: 'Junior T.', days: 4, count: 10 },
  { name: 'Patrick K.', days: 4, count: 9 },
  { name: 'Merveille B.', days: 3, count: 8 },
  { name: 'Divine N.', days: 3, count: 6 },
];

export const WEEK = [142, 168, 155, 201, 96, 0, 0];

export const VISIBLE = [
  { prenom: 'Grâce', nom: 'Mbuyi', area: 'Gombe', lat: -4.3045, lng: 15.3082, mins: 12 },
  { prenom: 'Junior', nom: 'Tshibanda', area: 'Matonge', lat: -4.3341, lng: 15.3149, mins: 25 },
  { prenom: 'Patrick', nom: 'Kalala', area: 'Lingwala', lat: -4.3228, lng: 15.2961, mins: 40 },
  { prenom: 'Merveille', nom: 'Bokele', area: 'Bandalungwa', lat: -4.3437, lng: 15.2894, mins: 55 },
  { prenom: 'Divine', nom: 'Nsimba', area: 'Limete', lat: -4.3688, lng: 15.3417, mins: 80 },
  { prenom: 'Héritier', nom: 'Lukusa', area: 'Kintambo', lat: -4.3279, lng: 15.2741, mins: 90 },
  { prenom: 'Nadia', nom: 'Wamba', area: 'Ngaliema', lat: -4.3561, lng: 15.2528, mins: 105 },
];

const pick = (seed, upTo, rate) => {
  const out = [];
  for (let d = 1; d <= upTo; d++) if (((seed * 9301 + d * 49297) % 233280) / 233280 < rate) out.push(d);
  return out;
};

export const rankingDemo = (upTo) => [
  ['Grâce', 'Mbuyi', 0.95], ['Junior', 'Tshibanda', 0.9], ['Patrick', 'Kalala', 0.85], ['Merveille', 'Bokele', 0.75],
  ['Divine', 'Nsimba', 0.7], ['Héritier', 'Lukusa', 0.6], ['Nadia', 'Wamba', 0.5], ['Christelle', 'Ombeni', 0.4],
].map(([prenom, nom, rate], i) => ({ prenom, nom, days: pick(i + 3, upTo, rate) }));
