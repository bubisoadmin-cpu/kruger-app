// Kilometres or miles, whichever the person chose.
import { getSettings, useSettings } from '@/lib/settings';

const write = (km: number, miles: boolean) => {
  const amount = miles ? km * 0.621371 : km;
  const rounded = amount < 10 ? amount.toFixed(1).replace('.0', '') : String(Math.round(amount));
  return `${rounded} ${miles ? (rounded === '1' ? 'mile' : 'miles') : 'km'}`;
};

// For the next turn: "600 m" is easier to picture than "0.6 km".
export function useNear() {
  const { miles } = useSettings();
  return (km: number) => {
    if (km < 0.06) return 'Now';
    if (miles || km >= 0.95) return write(km, miles);
    return `${Math.max(50, Math.round(km * (km < 0.3 ? 20 : 10)) * (km < 0.3 ? 50 : 100))} m`;
  };
}

export const far = (km: number) => write(km, getSettings().miles);
export function useFar() {
  const { miles } = useSettings();
  return (km: number) => write(km, miles);
}
