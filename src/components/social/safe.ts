// Looks at photos and words before other people can see them. A rhino or a pangolin stops it, and
// when the app can't tell, it asks the person.
import { ask, tell } from '@/components/message';
import { mayShare, PROTECT } from '@/lib/social';

export async function whenSafe(photos: string[], words: string, then: () => void, species?: string) {
  let sure = true;
  for (const photo of photos.length ? photos : ['']) {
    const check = photo ? await mayShare(photo, words, species) : 'fine';
    if (check === 'protected') return tell(PROTECT.title, PROTECT.text);
    if (check === 'unsure') sure = false;
  }
  if (sure) return then();
  ask(photos.length > 1 ? 'Is there a rhino or a pangolin in these photos?' : 'Is there a rhino or a pangolin in this photo?', 'The app couldn’t check it by itself just now. If there is one, even far away, please don’t share it. Press Cancel to go back.', 'No, there isn’t', then);
}
