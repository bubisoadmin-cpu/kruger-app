// Made-up listings, to show how Stays works. The resorts, owners and amounts are invented, and the
// pictures were made by a computer for this app. They only show in the preview, always marked "Sample".
import type { Stay } from '@/lib/stays';

const DAY = 86400000;
const opened = Date.now();
type Short = Pick<Stay, 'by' | 'resort' | 'area' | 'sleeps' | 'dates' | 'month' | 'price' | 'words'> & Partial<Stay> & { days: number; seen?: string };
const PHONE = '000 000 0000'; // can't be anyone's number

const LIST: Short[] = [
  { days: 0.2, by: 'thandi', resort: 'Slow Elephant Bend 2027', address: 'On the river, 12 km from a Kruger gate (made up)', area: 'Near Kruger', unit: '2-bedroom chalet', sleeps: 6, week: 27, dates: 'Friday 2 to Friday 9 July', month: 7, holds: 'Ownership (sectional title share)', left: 'No end date', levy: 9800, paid: 'yes', special: 'None', price: 62000, transfer: 'About R3 500, says the resort’s office', pays: 'The buyer', words: 'Big deck on the river\nElephants cross most evenings\nSchool holidays', phone: PHONE, photos: ['river-1', 'deck-1', 'bed-2', 'living-1'], seen: 'Levy statement seen', likes: 23 },
  { days: 0.9, by: 'pieter', resort: 'Old Fig Hill 2027', area: 'Blyde and Hoedspruit', sleeps: 4, dates: 'Friday 12 to Friday 19 March', month: 3, price: 18500, words: 'Ground floor\nBraai on the balcony\nView of the mountain', phone: PHONE, likes: 4 },
  { days: 1.6, by: 'emma', resort: 'Seven Hornbills 2027', address: 'Beside a private reserve near Hoedspruit (made up)', area: 'Blyde and Hoedspruit', unit: 'tent for two', sleeps: 2, week: 41, dates: 'Friday 8 to Friday 15 October', month: 10, holds: 'A right to use the week', left: '14 years, until 2040', levy: 5400, paid: 'yes', special: 'None', price: 24000, transfer: 'R1 950', pays: 'Half each', words: 'Quiet, and full of birds\nOutside shower', photos: ['tent-1', 'fire-1'], likes: 31 },
  { days: 2.5, by: 'marco', resort: 'Dusty Warthog Village 2027', area: 'Near Kruger', sleeps: 6, dates: 'Friday 20 to Friday 27 August', month: 8, price: 33000, words: 'Two bathrooms\nPool right in front\nLevy is paid for this year', paid: 'yes', likes: 9 },
  { days: 4, by: 'sipho', resort: 'Red Grass Rondavels 2027', address: 'Ten minutes from a Pilanesberg gate (made up)', area: 'Pilanesberg', unit: '1-bedroom rondavel', sleeps: 4, week: 14, dates: 'Friday 2 to Friday 9 April', month: 4, holds: 'Shares in the company that owns it', left: 'No end date', levy: 7200, paid: 'yes', special: 'None', price: 38000, transfer: 'R2 800', pays: 'The buyer', words: 'Looks out on the dam\nTwo and a half hours from Joburg', phone: PHONE, photos: ['dam-1'], likes: 17 },
  { days: 6, by: 'thandi', resort: 'Three Giraffes Plain 2027', area: 'Waterberg', unit: '2-bedroom bungalow', sleeps: 6, week: 33, dates: 'Friday 13 to Friday 20 August', month: 8, levy: 8300, paid: 'yes', price: 45000, words: 'No malaria, good for small children\nBring your own firewood', photos: ['pool-1', 'bush-1', 'living-1'], likes: 12 },
  { days: 8, by: 'naledi', resort: 'Dusty Warthog Village 2027', address: 'Between two Kruger gates in the south (made up)', area: 'Near Kruger', unit: '3-bedroom house', sleeps: 8, week: 50, dates: 'Friday 10 to Friday 17 December', month: 12, holds: 'Ownership (sectional title share)', left: 'No end date', levy: 12600, paid: 'no', special: 'R2 000 this year, for the new roof', price: 71000, transfer: 'R3 900', pays: 'The seller', words: 'Room for grandparents too\nI still owe part of the levy, and will pay it before the transfer', photos: ['bush-1', 'kitchen-1', 'bed-2'], seen: 'Levy statement seen', likes: 26 },
  { days: 11, by: 'emma', resort: 'Slow Elephant Bend 2027', area: 'Near Kruger', sleeps: 4, dates: 'Friday 7 to Friday 14 May', month: 5, price: 29500, words: 'First floor, river side\nCool nights and no crowds', phone: PHONE, likes: 8 },
  { days: 15, by: 'marco', resort: 'Old Fig Hill 2028', address: 'In the hills above the lowveld (made up)', area: 'Blyde and Hoedspruit', unit: '2-bedroom stone chalet', sleeps: 5, week: 22, dates: 'Friday 26 May to Friday 2 June', month: 5, holds: 'A right to use the week', left: '6 years, until 2032', levy: 6900, paid: 'yes', special: 'None', price: 15000, transfer: 'R1 500', pays: 'The buyer', words: 'Fireplace inside\nA good first week if you want to try it', photos: ['hill-1', 'fire-1'], likes: 14 },
  { days: 21, by: 'sipho', resort: 'Three Giraffes Plain 2027', area: 'Waterberg', sleeps: 8, dates: 'Friday 24 September to Friday 1 October', month: 9, price: 52000, words: 'Top floor, long balcony\nHeritage Day weekend', phone: PHONE, likes: 6 },
];

export const SAMPLE_STAYS: Stay[] = LIST.map(({ days, by, seen, photos = [], ...rest }, index) => ({
  address: '',
  unit: '',
  week: 0,
  season: '',
  holds: '',
  left: '',
  levy: 0,
  paid: '',
  special: '',
  transfer: '',
  pays: '',
  ...rest,
  id: `sample-stay-${index + 1}`,
  by: `sample-${by}`,
  kind: 'sell',
  state: 'live',
  at: opened - days * DAY,
  photos: photos.map((name) => `stay:${name}`),
  ...(seen ? { checks: [{ what: seen, at: opened - Math.max(0, days - 0.5) * DAY }] } : null),
}));
