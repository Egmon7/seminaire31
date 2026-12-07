import { redirect } from '@sveltejs/kit';
import { endSession } from '#lib/server/auth.js';

export function load() {
  redirect(303, '/');
}

export const actions = {
  default: async ({ cookies }) => {
    await endSession(cookies);
    redirect(303, '/?deconnecte');
  },
};
