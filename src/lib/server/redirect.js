// Seulement un chemin du site : pas de //autre-site, pas de \ ni de caractères invisibles
// (les navigateurs suppriment tabulations et retours à la ligne : « /\t/autre-site » devient « //autre-site »).
export function safeNext(suite) {
  if (typeof suite !== 'string' || suite.length > 300) return '/';
  if (!suite.startsWith('/') || /[\u0000-\u001F\u007F\\]/.test(suite)) return '/';
  if (suite.replace(/[\s ]/g, '').startsWith('//')) return '/';
  return suite;
}
