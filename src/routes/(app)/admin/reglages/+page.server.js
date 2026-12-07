import { fail } from '@sveltejs/kit';
import { requireSuper, logAction } from '#lib/server/admin.js';
import { SETTINGS, getSettings, isValidSetting, setSetting } from '#lib/server/settings.js';

export async function load({ locals }) {
  requireSuper(locals);
  const current = await getSettings();
  return {
    settings: Object.entries(SETTINGS).map(([key, s]) => ({ key, label: s.label, values: s.values, value: current[key] })),
  };
}

export const actions = {
  default: async ({ request, locals }) => {
    const me = requireSuper(locals);
    const fd = await request.formData();
    const key = fd.get('cle');
    const value = fd.get('valeur');
    if (!isValidSetting(key, value)) return fail(400, { message: 'Réglage non valable.' });
    const before = (await getSettings())[key];
    if (before === value) return { ok: 'Rien n’a changé.' };
    await setSetting(key, value, me.id);
    await logAction(me, 'reglage.modifie', {
      type: 'reglage', id: key, label: SETTINGS[key].label,
      details: `${SETTINGS[key].values[before]} → ${SETTINGS[key].values[value]}`,
    });
    return { ok: `« ${SETTINGS[key].label} » : ${SETTINGS[key].values[value]}.` };
  },
};
