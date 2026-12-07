export const adminLinks = (isSuper, openReports = 0) => [
  { href: '/admin', label: 'Vue d’ensemble', icon: 'home', exact: true },
  { href: '/admin/membres', label: 'Membres', icon: 'users' },
  { href: '/admin/publications', label: 'Publications', icon: 'image' },
  { href: '/admin/personnes', label: 'Personnes', icon: 'check' },
  { href: '/admin/signalements', label: 'Signalements', icon: 'flag', badge: openReports },
  { href: '/admin/activites', label: 'Activités', icon: 'megaphone' },
  ...(isSuper ? [
    { href: '/admin/journal', label: 'Journal', icon: 'list' },
    { href: '/admin/reglages', label: 'Réglages', icon: 'sliders' },
  ] : []),
];

export const isOn = (link, path) => (link.exact ? path === link.href : path === link.href || path.startsWith(link.href + '/'));
