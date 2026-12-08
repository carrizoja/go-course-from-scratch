import type { APIRoute } from 'astro';
import { POST as progressPost } from '../progress.js';

export const POST: APIRoute = progressPost;
