// Réseau coupé, serveur qui redémarre, ou morceau de JS disparu après une mise à jour.
const NETWORK = /failed to fetch|networkerror|load failed|network request failed|dynamically imported module|importing a module script/i;

export function handleError({ error, kind }) {
  if (kind !== 'unknown') return;
  if (!navigator.onLine || NETWORK.test(String(error?.message ?? error))) {
    return { status: 503, message: 'Connexion perdue' };
  }
  console.error(error);
  return { status: 500, message: 'Erreur interne' };
}
