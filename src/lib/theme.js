export const THEME_COOKIE = 'mela_theme';
export const THEME_COLORS = { dark: '#000510', light: '#f5f6f8' };

export const readTheme = (v) => (v === 'dark' ? 'dark' : 'light');

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme]);
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
}
