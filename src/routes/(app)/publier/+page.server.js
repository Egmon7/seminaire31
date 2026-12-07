import { publishLoad, publishAction } from '#lib/server/publish.js';

export const load = ({ locals }) => publishLoad(locals);

export const actions = { default: publishAction() };
