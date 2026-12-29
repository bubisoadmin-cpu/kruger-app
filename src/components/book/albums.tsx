// Choose whole albums from the photo library on your phone, as many as you like.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Album, Asset, AssetField, MediaType, Query, requestPermissionsAsync } from 'expo-media-library';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { SignButton } from '@/components/buttons';
import { Sheet } from '@/components/sheet';
import { Colors, Fonts } from '@/constants/theme';
import type { Chosen } from '@/lib/take-photo';

export type AlbumsProps = { onClose: () => void; onChosen: (photos: Chosen[]) => void };
export const canOpenAlbums = true;

type One = { album: Album; title: string; count: number };
const photosOf = (album: Album) => new Query().album(album).eq(AssetField.MEDIA_TYPE, MediaType.IMAGE).orderBy({ key: AssetField.CREATION_TIME, ascending: true }).exeForMetadata();

async function allAlbums() {
  // The iPhone's own ones (Favourites, Recents) come separately. Android has none.
  const [smart, own] = await Promise.all([Album.getSmartAlbums().catch(() => []), Album.getAll()]);
  const list = await Promise.all(
    [...own, ...smart].map(async (album): Promise<One | undefined> => {
      try {
        const [title, count] = await Promise.all([album.getTitle(), album.getAssetCount()]);
        return count ? { album, title, count } : undefined;
      } catch {
        return undefined;
      }
    }),
  );
  return list.filter((one) => one !== undefined);
}

export function Albums({ onClose, onChosen }: AlbumsProps) {
  const [list, setList] = useState<One[]>();
  const [problem, setProblem] = useState<string>();
  const [on, setOn] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let current = true;
    (async () => {
      const { granted } = await requestPermissionsAsync(false, ['photo']);
      if (!granted) throw new Error('no');
      const found = await allAlbums();
      if (current) setList(found);
    })().catch(() => current && setProblem('The app may not see your photos. You can allow it in your phone’s Settings.'));
    return () => {
      current = false;
    };
  }, []);

  const toggle = (id: string) =>
    setOn((old) => {
      const next = new Set(old);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  async function add() {
    setBusy(true);
    try {
      // A photo can be in several albums: it goes in the book once.
      const all = new Map<string, Chosen>();
      for (const { album } of list?.filter((one) => on.has(one.album.id)) ?? [])
        for (const photo of await photosOf(album)) if (!all.has(photo.id)) all.set(photo.id, { uri: await new Asset(photo.id).getUri(), at: photo.creationTime ?? undefined, file: photo.filename ?? photo.id });
      onChosen([...all.values()]);
    } catch {
      setProblem('These albums couldn’t be opened. Try again, or choose the photos one by one.');
      setBusy(false);
    }
  }

  return (
    <Sheet title="Choose albums" onClose={onClose}>
      {problem ? <Text style={styles.text}>{problem}</Text> : null}
      {!list && !problem ? <ActivityIndicator color={Colors.sign} /> : null}
      {list?.map(({ album, title, count }) => (
        <Pressable key={album.id} accessibilityRole="checkbox" accessibilityLabel={title} accessibilityState={{ checked: on.has(album.id) }} onPress={() => toggle(album.id)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
          <Ionicons name={on.has(album.id) ? 'checkmark-circle' : 'ellipse-outline'} size={28} color={on.has(album.id) ? Colors.sign : Colors.textSoft} />
          <Text numberOfLines={1} style={styles.name}>
            {title}
          </Text>
          <Text style={styles.text}>{count}</Text>
        </Pressable>
      ))}
      {list && !list.length ? <Text style={styles.text}>There are no albums on this phone.</Text> : null}
      <View style={styles.go}>
        <SignButton wide label={busy ? 'Opening the albums' : on.size ? `Add ${on.size === 1 ? 'this album' : `these ${on.size} albums`}` : 'Tap the albums you want'} disabled={!on.size || busy} onPress={add} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  name: { flex: 1, fontFamily: Fonts.medium, fontSize: 18, lineHeight: 24, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 22, color: Colors.textSoft },
  go: { marginTop: 18 },
});
