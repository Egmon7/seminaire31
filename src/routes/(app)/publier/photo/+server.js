import { redirect } from '@sveltejs/kit';

// Ancienne adresse « Publier une photo » : il n'y a plus que la photo du jour.
export const GET = () => redirect(303, '/publier');
