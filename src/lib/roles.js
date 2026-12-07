// Mêmes identifiants que les lignes de la table `roles` (créées par la migration 0001).
export const ROLES = {
  membre: { id: 1, nom: 'Membre' },
  admin: { id: 2, nom: 'Administrateur' },
  super_admin: { id: 3, nom: 'Super administrateur' },
};

export const isAdmin = (u) => u?.role === 'admin' || u?.role === 'super_admin';
export const isSuperAdmin = (u) => u?.role === 'super_admin';
