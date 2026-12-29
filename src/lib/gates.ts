// When the gates open and close, by month. From SANParks' published times.
// Always shown with a reminder to check at the gate: SANParks can change them.
type Times = [camps: string, entrances: string, close: string];

const TIMES: Times[] = [
  ['04:30', '05:30', '18:30'], // January
  ['05:30', '05:30', '18:30'],
  ['05:30', '05:30', '18:00'],
  ['06:00', '06:00', '18:00'],
  ['06:00', '06:00', '17:30'],
  ['06:00', '06:00', '17:30'],
  ['06:00', '06:00', '17:30'],
  ['06:00', '06:00', '18:00'],
  ['06:00', '06:00', '18:00'],
  ['05:30', '05:30', '18:00'],
  ['04:30', '05:30', '18:30'],
  ['04:30', '05:30', '18:30'], // December
];

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

// South Africa is two hours ahead of UTC all year, whatever the phone is set to.
export function parkNow(now = Date.now()) {
  const local = new Date(now + 2 * 3600000);
  return {
    month: local.getUTCMonth(),
    minutes: local.getUTCHours() * 60 + local.getUTCMinutes() + local.getUTCSeconds() / 60,
  };
}

export function gateTimes(kind: 'camp' | 'entrance', now = Date.now()) {
  const { month, minutes } = parkNow(now);
  const [camps, entrances, close] = TIMES[month];
  const open = kind === 'camp' ? camps : entrances;
  const opens = toMinutes(open);
  const closes = toMinutes(close);
  const isOpen = minutes >= opens && minutes < closes;
  return { open, close, opens, closes, isOpen, left: isOpen ? closes - minutes : 0, minutes };
}

export function duration(minutes: number) {
  const whole = Math.max(0, Math.floor(minutes));
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

export const atMinute = (minutes: number) => {
  const whole = Math.round(minutes);
  return `${String(Math.floor(whole / 60) % 24).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
};
