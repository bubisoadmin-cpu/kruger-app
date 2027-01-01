// Where reports about rule breakers go. Everything about the destination is in this one place.
// The phone number is the one SANParks gives for "rule breakers and other incidents" on its Kruger
// contact page. SANParks has not given us an address for reports yet. Once it does, put it in
// `email`, and an "Email it" button appears by itself. Never fill in a guess.
export const PARK_REPORTS = {
  name: 'SANParks',
  office: 'Kruger’s emergency centre',
  phone: '+27 13 735 4325',
  email: '',
};

// What people can report, the most common first. `short` is what the button says.
export const BROKEN_RULES = [
  { id: 'speeding', short: 'Speeding', text: 'Speeding' },
  { id: 'out', short: 'Out of the car', text: 'Out of the car where it isn’t allowed' },
  { id: 'offroad', short: 'Driving off road', text: 'Driving off the road' },
  { id: 'window', short: 'Out of a window', text: 'Hanging out of a window or the roof' },
  { id: 'feeding', short: 'Feeding animals', text: 'Feeding animals' },
  { id: 'close', short: 'Upsetting animals', text: 'Driving at animals, or upsetting them' },
  { id: 'closed', short: 'On a closed road', text: 'Driving on a closed or no-entry road' },
  { id: 'blocking', short: 'Blocking the road', text: 'Blocking the road' },
  { id: 'litter', short: 'Littering', text: 'Littering' },
  { id: 'other', short: 'Something else', text: 'Something else' },
] as const;
export type BrokenRule = (typeof BROKEN_RULES)[number]['id'];
