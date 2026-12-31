// Made-up listings, to show how Stays works. The resorts, owners and amounts are invented, and the
// pictures were made by a computer for this app. They only show in the preview, always marked "Sample".
import type { Stay } from '@/lib/stays';

const DAY = 86400000;
const opened = Date.now();
type Short = Pick<Stay, 'by' | 'resort' | 'address' | 'area' | 'unit' | 'sleeps' | 'week' | 'dates' | 'month' | 'season' | 'holds' | 'left' | 'levy' | 'paid' | 'special' | 'price' | 'transfer' | 'pays' | 'words' | 'photos'> & { days: number; seen?: string };

const LIST: Short[] = [
  { days: 1, by: 'thandi', resort: 'Slow Elephant Bend', address: 'On the river, 12 km from a Kruger gate (made up)', area: 'Near Kruger', unit: '2-bedroom chalet with a deck', sleeps: 6, week: 27, dates: 'Friday 2 to Friday 9 July', month: 7, season: 'Peak', holds: 'Ownership (sectional title share)', left: 'No end date', levy: 9800, paid: 'yes', special: 'None', price: 62000, transfer: 'About R3 500, says the resort’s office', pays: 'The buyer', words: 'Our winter week for eleven years. Elephants cross the river in front of the deck most evenings. The children are grown up now, so it’s someone else’s turn.', photos: ['river-1', 'deck-1', 'bed-2', 'living-1'], seen: 'Levy statement seen' },
  { days: 3, by: 'emma', resort: 'Seven Hornbills', address: 'Beside a private reserve near Hoedspruit (made up)', area: 'Blyde and Hoedspruit', unit: 'Studio tent for two', sleeps: 2, week: 41, dates: 'Friday 8 to Friday 15 October', month: 10, season: 'Middle', holds: 'A right to use the week', left: '14 years, until 2040', levy: 5400, paid: 'yes', special: 'None', price: 24000, transfer: 'R1 950', pays: 'Half each', words: 'Quiet, small and full of birds. October is hot, and that is exactly when the carmine bee-eaters come back.', photos: ['tent-1', 'fire-1', 'bed-1'] },
  { days: 5, by: 'sipho', resort: 'Red Grass Rondavels', address: 'Ten minutes from a Pilanesberg gate (made up)', area: 'Pilanesberg', unit: '1-bedroom rondavel', sleeps: 4, week: 14, dates: 'Friday 2 to Friday 9 April', month: 4, season: 'High', holds: 'Shares in the company that owns it', left: 'No end date', levy: 7200, paid: 'yes', special: 'None', price: 38000, transfer: 'R2 800', pays: 'The buyer', words: 'Two and a half hours from Joburg, so we could always come late on a Friday. The dam in front has its own hippo.', photos: ['dam-1', 'kitchen-1', 'bed-1'] },
  { days: 8, by: 'naledi', resort: 'Dusty Warthog Village', address: 'Between two Kruger gates in the south (made up)', area: 'Near Kruger', unit: '3-bedroom house', sleeps: 8, week: 50, dates: 'Friday 10 to Friday 17 December', month: 12, season: 'Peak', holds: 'Ownership (sectional title share)', left: 'No end date', levy: 12600, paid: 'no', special: 'R2 000 this year, for the new roof', price: 71000, transfer: 'R3 900', pays: 'The seller', words: 'Room for grandparents and everybody’s boots. I still owe part of this year’s levy, and will pay it before the transfer.', photos: ['bush-1', 'pool-1', 'living-1', 'bed-2'], seen: 'Levy statement seen' },
  { days: 12, by: 'marco', resort: 'Old Fig Hill', address: 'In the hills above the lowveld (made up)', area: 'Blyde and Hoedspruit', unit: '2-bedroom stone chalet', sleeps: 5, week: 22, dates: 'Friday 28 May to Friday 4 June', month: 5, season: 'Low', holds: 'A right to use the week', left: '6 years, until 2032', levy: 6900, paid: 'yes', special: 'None', price: 15000, transfer: 'R1 500', pays: 'The buyer', words: 'Cool nights, clear days and nobody about. A good first week if you want to try it for a few years.', photos: ['hill-1', 'fire-1', 'bed-2'] },
  { days: 17, by: 'thandi', resort: 'Three Giraffes Plain', address: 'On the edge of the Waterberg (made up)', area: 'Waterberg', unit: '2-bedroom bungalow', sleeps: 6, week: 33, dates: 'Friday 13 to Friday 20 August', month: 8, season: 'High', holds: 'Ownership (sectional title share)', left: 'No end date', levy: 8300, paid: 'yes', special: 'None', price: 45000, transfer: 'R2 600', pays: 'Half each', words: 'No malaria, which is why we chose it when ours were small. Bring firewood and a good book.', photos: ['pool-1', 'bush-1', 'living-1', 'deck-1'] },
];

export const SAMPLE_STAYS: Stay[] = LIST.map(({ days, by, seen, photos, ...rest }, index) => ({
  ...rest,
  id: `sample-stay-${index + 1}`,
  by: `sample-${by}`,
  kind: 'sell',
  state: 'live',
  at: opened - days * DAY,
  photos: photos.map((name) => `stay:${name}`),
  ...(seen ? { checks: [{ what: seen, at: opened - (days - 0.5) * DAY }] } : null),
}));
