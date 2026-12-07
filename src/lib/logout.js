// Une déconnexion dans un onglet recharge les autres onglets ouverts du site.
export const LOGOUT_KEY = 'mela-logout';

export function announceLogout() {
  try { localStorage.setItem(LOGOUT_KEY, String(Date.now())); } catch {}
}
