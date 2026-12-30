import type { Drawing } from '@/lib/drawings';
import type { Place } from '@/lib/scenery';

export const DRAWINGS: Record<string, { place: Place; stand?: number; wide?: boolean; load: () => Promise<{ default: Drawing }> }>;
