// A trip book in the look you chose.
import { brightPages } from '@/lib/book/pages';
import type { BookContent } from '@/lib/book/content';
import { elegantPages } from '@/lib/book/elegant';
import { marked } from '@/lib/book/mark';

export type BookLook = 'bright' | 'elegant';
export const LOOKS: { look: BookLook; name: string; text: string }[] = [
  { look: 'bright', name: 'Bright', text: 'Fun, with animal prints' },
  { look: 'elegant', name: 'Elegant', text: 'Quiet and natural' },
];
export const makePages = (content: BookContent, far: (km: number) => string, look: BookLook = 'bright') =>
  marked((look === 'elegant' ? elegantPages : brightPages)(content, far), true);
