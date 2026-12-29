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

// The big clock on the home screen: what happens next at the gates, and how long until then.
export function nextGate(now = Date.now()) {
  const camp = gateTimes('camp', now);
  const entrance = gateTimes('entrance', now);
  if (camp.isOpen)
    return {
      open: true,
      label: 'Gates close in',
      left: camp.left,
      text:
        camp.minutes < entrance.opens
          ? `The camps are open. The park’s own gates open at ${entrance.open}.`
          : `Be back in camp, or out of the park, by ${camp.close}.`,
      part: (camp.minutes - camp.opens) / (camp.closes - camp.opens),
      camp,
    };
  // After closing time, the next opening is tomorrow's.
  const late = camp.minutes >= camp.closes;
  const next = late ? gateTimes('camp', now + 12 * 3600000) : camp;
  const nextEntrance = late ? gateTimes('entrance', now + 12 * 3600000) : entrance;
  return {
    open: false,
    label: 'Camp gates open in',
    left: next.opens + (late ? 24 * 60 : 0) - camp.minutes,
    text: `They open at ${next.open}, and the park’s own gates at ${nextEntrance.open}.`,
    part: late ? 1 : 0,
    camp: next,
  };
}

// Bingo can only be played while the camp gates are open, with ten minutes to spare on either side.
export const LEEWAY = 10;
export function bingoHours(now = Date.now()) {
  const { open, close, opens, closes, minutes } = gateTimes('camp', now);
  const isOpen = minutes >= opens - LEEWAY && minutes < closes + LEEWAY;
  const later = minutes >= closes + LEEWAY; // closed for today: the next opening is tomorrow's
  const next = later ? gateTimes('camp', now + 12 * 3600000) : { open, close, opens, closes };
  return {
    isOpen,
    later,
    gates: [next.open, next.close], // the gate times themselves
    from: atMinute(next.opens - LEEWAY),
    to: atMinute(next.closes + LEEWAY),
    left: isOpen ? closes + LEEWAY - minutes : next.opens - LEEWAY + (later ? 24 * 60 : 0) - minutes,
  };
}

export type Light = 'dawn' | 'day' | 'dusk' | 'night';

// Roughly when the sun rises and sets in the middle of the park, to within a few minutes.
export function sunTimes(now = Date.now()) {
  const day = new Date(now + 2 * 3600000);
  const sinceSolstice = (day.getTime() - Date.UTC(day.getUTCFullYear(), 11, 21)) / 86400000;
  const swing = Math.cos((sinceSolstice / 365.25) * 2 * Math.PI);
  return { rise: 350 - 46 * swing, set: 1081 + 45 * swing };
}

export function lightNow(now = Date.now()): Light {
  const { minutes } = parkNow(now);
  const { rise, set } = sunTimes(now);
  if (minutes < rise - 35 || minutes > set + 30) return 'night';
  if (minutes < rise + 45) return 'dawn';
  if (minutes > set - 55) return 'dusk';
  return 'day';
}
