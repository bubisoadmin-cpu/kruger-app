// Turns a photo into a won bingo square: it is saved as a sighting with the place, so it is also in
// Sightings and on the map. When the phone can't tell where you are, you point it out on the map.
import { useRef, useState, type ReactNode } from 'react';

import { SpotPicker } from '@/components/spot-picker';
import { tell } from '@/components/message';
import { toast } from '@/components/toast';
import { getSpecies } from '@/constants/species';
import { buzz } from '@/lib/buzz';
import { describe, fromMap, insidePark, toMap } from '@/lib/geo';
import { whereAmI, type Fix } from '@/lib/location';
import { keepPhoto } from '@/lib/photo-files';
import { getSettings } from '@/lib/settings';
import { addSighting, removeSighting } from '@/lib/sightings';

type Shot = { species: string; photo: string };

export function useTileShot(onSaved?: (id: string, species: string) => void): {
  busy: boolean;
  // `ask: false` only saves it when the phone knows where it is. Otherwise it answers false.
  fill: (shot: Shot, ask?: boolean) => Promise<boolean>;
  picker: ReactNode;
} {
  const [busy, setBusy] = useState(false);
  const [placing, setPlacing] = useState<Shot>();
  const running = useRef(false);

  async function save({ species, photo }: Shot, fix: Fix) {
    try {
      const kept = await keepPhoto(photo);
      const place = describe(toMap(fix.latitude, fix.longitude));
      const id = addSighting({ species, count: 1, at: Date.now(), ...fix, place, photo: kept.name });
      buzz('done');
      toast(`${getSpecies(species)?.name}: square won. Saved at ${place}`, { undo: () => removeSighting(id) });
      onSaved?.(id, species);
      return true;
    } catch {
      tell('That photo couldn’t be saved', 'Try a different photo.');
      return false;
    }
  }

  async function fill(shot: Shot, ask = true) {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    const { fix } = getSettings().savePosition ? await whereAmI() : { fix: undefined };
    let done = false;
    if (fix && insidePark(toMap(fix.latitude, fix.longitude))) done = await save(shot, fix);
    else if (ask) setPlacing(shot);
    running.current = false;
    setBusy(false);
    return done;
  }

  const name = getSpecies(placing?.species)?.name.replace(/^[A-Z](?=[a-z])/, (letter) => letter.toLowerCase());
  return {
    busy,
    fill,
    picker: placing ? (
      <SpotPicker
        what={`the ${name}`}
        onClose={() => {
          setPlacing(undefined);
          toast('Not added. Bingo needs the place where you saw it');
        }}
        onPick={(point) => {
          setPlacing(undefined);
          save(placing, fromMap(point));
        }}
      />
    ) : null,
  };
}
