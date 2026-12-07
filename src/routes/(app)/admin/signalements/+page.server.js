import { requireAdmin } from '#lib/server/admin.js';
import { reportsFor } from '#lib/server/posts.js';
import { deletePostAction, dismissReportsAction } from '#lib/server/moderation.js';

export async function load({ locals }) {
  requireAdmin(locals);
  return { posts: await reportsFor('ouvert') };
}

export const actions = { supprimer: deletePostAction, classer: dismissReportsAction };
