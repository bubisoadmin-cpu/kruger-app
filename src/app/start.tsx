// Start a jigsaw or a painting: choose a picture and how hard it should be.
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Chip, SideBySide, SignButton } from '@/components/buttons';
import { Dusk } from '@/components/dusk';
import { tell } from '@/components/message';
import { OwnPhoto } from '@/components/photo';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { DrawingPreview } from '@/components/drawing-preview';
import { TopBar, useTop } from '@/components/top-bar';
import { useDrawingPictures } from '@/hooks/use-drawing-pictures';
import { useLayout } from '@/hooks/use-layout';
import { startCraft, type Craft } from '@/lib/crafts';
import { LEVELS } from '@/lib/paint';
import { keepPhoto } from '@/lib/photo-files';
import type { PictureRef } from '@/lib/picture';
import { sightings } from '@/lib/sightings';
import { choosePhoto } from '@/lib/take-photo';
import { useTrips } from '@/lib/trips';
import { getSettings } from '@/lib/settings';

const PIECES = [24, 54, 96, 150, 300, 500];
const LOOKS = [
  { id: 'kids', label: 'For kids\nBig, easy parts' },
  { id: 'adults', label: 'For adults\nMore detail' },
] as const;
const EXAMPLES = ['leopard', 'lilac-breasted-roller', 'lion', 'malachite-kingfisher', 'zebra', 'southern-ground-hornbill', 'cheetah', 'white-fronted-bee-eater', 'martial-eagle'].filter((id) => getSpecies(id));

export default function StartScreen() {
  const params = useLocalSearchParams<{ kind?: string; photo?: string }>();
  const [kind, setKind] = useState<Craft['kind']>(params.kind === 'paint' || params.kind === 'colour' ? params.kind : 'jigsaw');
  const { insets, gutter, width } = useLayout();
  const top = useTop();
  const photos = useTrips().flatMap((trip) => trip.photos);
  const [choice, setChoice] = useState<PictureRef & { ownPhoto?: boolean }>(
    params.photo ? { photo: params.photo } : { species: EXAMPLES[0] },
  );
  const [size, setSize] = useState(kind === 'jigsaw' ? 24 : LEVELS[0].colors);
  const [level, setLevel] = useState(() => getSettings().drawings);
  const [all, setAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const painting = kind !== 'jigsaw';
  const pictures = useDrawingPictures(painting);
  const drawing = painting && !choice.photo; // a drawing from the colouring books
  // The animals you have seen come first.
  const seen = sightings.use().map((sighting) => sighting.species);
  const drawings = [...new Set([...seen, ...EXAMPLES, ...Object.keys(pictures)])].filter((id) => pictures[id] && getSpecies(id));
  const column = Math.min(width, 760) - gutter * 2;
  const tile = (column - 16) / 3;

  async function fromPhone() {
    const uri = await choosePhoto();
    if (!uri) return;
    setBusy(true);
    try {
      const { name } = await keepPhoto(uri);
      setChoice({ photo: name, ownPhoto: true });
    } catch {
      tell('That photo couldn’t be opened', 'Try a different one.');
    }
    setBusy(false);
  }


  return (
    <View style={styles.screen}>
      <Dusk />
      <TopBar most={760} shade="#33242A" home="/activities" />
      <ScrollView
        contentContainerStyle={{
          paddingTop: top,
          paddingHorizontal: gutter,
          paddingBottom: insets.bottom + 120,
          width: '100%',
          maxWidth: 760,
          alignSelf: 'center',
        }}>
        <Text accessibilityRole="header" style={styles.title}>
          {{ jigsaw: 'New jigsaw', paint: 'New painting', colour: 'New painting' }[kind]}
        </Text>
        <View style={styles.hero}>
          {choice.photo ? (
            <OwnPhoto name={choice.photo} style={StyleSheet.absoluteFill} contentFit="contain" />
          ) : (
            <Image source={drawing ? pictures[choice.species!] : getSpecies(choice.species)?.photo} style={StyleSheet.absoluteFill} contentFit="cover" />
          )}
          {drawing && level === 'adults' && choice.species && pictures[choice.species] ? (
            <View style={[StyleSheet.absoluteFill, styles.paper]}>
              <DrawingPreview id={choice.species} />
            </View>
          ) : null}
        </View>
        {kind === 'jigsaw' ? null : (
          <View style={styles.chips}>
            <SideBySide>
              <Chip label="With numbers" on={kind === 'paint'} onPress={() => setKind('paint')} />
              <Chip label="My own colours" on={kind === 'colour'} onPress={() => setKind('colour')} />
            </SideBySide>
          </View>
        )}
        <View style={styles.chips}>
          <SideBySide across={drawing ? 2 : 3}>
          {kind === 'jigsaw'
            ? PIECES.map((count) => (
                <Chip key={count} label={`${count} pieces`} on={size === count} onPress={() => setSize(count)} />
              ))
            : drawing
              ? LOOKS.map((look) => <Chip key={look.id} label={look.label} on={level === look.id} onPress={() => setLevel(look.id)} />)
              : LEVELS.map((level, index) => (
                <Chip key={level.colors} label={kind === 'paint' ? `${level.label}\n${level.colors} colours` : `${level.label}\n${['Big parts', 'Medium', 'Detailed'][index]}`} on={size === level.colors} onPress={() => setSize(level.colors)} />
              ))}
          </SideBySide>
        </View>

        {painting ? <Drawings pictures={pictures} ids={all ? drawings : drawings.slice(0, 9)} total={drawings.length} tile={tile} chosen={choice.photo ? undefined : choice.species} onChoose={(species) => setChoice({ species })} onAll={all ? undefined : () => setAll(true)} /> : null}
        {painting ? <Text style={styles.heading}>Or paint one of your own photos</Text> : null}
        <View style={painting ? null : styles.phone}>
          <SignButton wide quiet icon="image-outline" label={busy ? 'Opening…' : 'Use a photo from this device'} disabled={busy} onPress={fromPhone} />
        </View>
        {photos.length ? (
          <>
            <Text style={styles.heading}>From your trips</Text>
            <View style={styles.grid}>
              {photos.slice(0, 60).map((photo) => (
                <Pressable key={photo.name} accessibilityRole="button" accessibilityLabel="Use this photo" onPress={() => setChoice({ photo: photo.name })}>
                  <OwnPhoto name={photo.name} style={[styles.tile, { width: tile, height: tile }, choice.photo === photo.name && styles.on]} />
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
        {painting ? null : <Text style={styles.heading}>From the animal book</Text>}
        <View style={styles.grid}>
          {(painting ? [] : EXAMPLES).map((id) => (
            <Pressable key={id} accessibilityRole="button" accessibilityLabel={getSpecies(id)?.name} onPress={() => setChoice({ species: id })}>
              <Image source={getSpecies(id)?.photo} contentFit="cover" style={[styles.tile, { width: tile, height: tile }, choice.species === id && styles.on]} />
            </Pressable>
          ))}
        </View>
      </ScrollView>
      <View style={[styles.go, { paddingBottom: insets.bottom + 14, paddingHorizontal: gutter }]}>
        <View style={styles.goInside}>
          <SideBySide>
          <SignButton quiet disabled={busy} icon="basket-outline" label="Buy it printed" onPress={() => router.push({ pathname: '/print', params: { product: painting ? 'painting' : 'jigsaw', photo: choice.photo, species: choice.species, pieces: painting ? undefined : String(size) } })} />
          <SignButton
            disabled={busy}
            label={{ jigsaw: 'Cut the pieces', paint: 'Start painting', colour: 'Start painting' }[kind]}
            onPress={() => {
              const id = startCraft({ kind, size, ...choice, drawn: drawing ? level : undefined });
              router.replace({ pathname: kind === 'jigsaw' ? '/jigsaw' : '/paint', params: { id } });
            }}
          />
          </SideBySide>
        </View>
      </View>
    </View>
  );
}

type DrawingsProps = { pictures: Record<string, number>; ids: string[]; total: number; tile: number; chosen?: string; onChoose: (id: string) => void; onAll?: () => void };
function Drawings({ pictures, ids, total, tile, chosen, onChoose, onAll }: DrawingsProps) {
  return (
    <>
      <Text style={styles.heading}>Choose an animal</Text>
      <View style={styles.grid}>
        {ids.map((id) => (
          <Pressable key={id} accessibilityRole="button" accessibilityLabel={getSpecies(id)?.name} accessibilityState={{ selected: chosen === id }} onPress={() => onChoose(id)} style={{ width: tile }}>
            <Image source={pictures[id]} contentFit="cover" style={[styles.tile, styles.paper, { width: tile, height: tile * 0.77 }, chosen === id && styles.on]} />
            <Text numberOfLines={2} style={styles.name}>
              {getSpecies(id)?.name}
            </Text>
          </Pressable>
        ))}
      </View>
      {onAll && total > ids.length ? (
        <View style={styles.phone}>
          <SignButton wide quiet label={`Show all ${total} animals`} onPress={onAll} />
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ground },
  bar: { flexDirection: 'row', marginBottom: Spacing.md },
  title: { fontFamily: Fonts.display, fontSize: 38, lineHeight: 42, letterSpacing: -1.2, color: Colors.text },
  hero: { marginTop: Spacing.md, width: '100%', aspectRatio: 4 / 3, borderRadius: 22, overflow: 'hidden', backgroundColor: Colors.night },
  chips: { marginTop: Spacing.md },
  phone: { marginTop: Spacing.lg },
  heading: { marginTop: 28, marginBottom: 12, fontFamily: Fonts.bold, fontSize: 20, lineHeight: 26, color: Colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { borderRadius: 16, borderWidth: 3, borderColor: 'transparent', backgroundColor: Colors.night },
  paper: { backgroundColor: '#FFFFFF' },
  name: { marginTop: 4, marginBottom: 6, fontFamily: Fonts.body, fontSize: 14, lineHeight: 18, textAlign: 'center', color: Colors.textSoft },
  on: { borderColor: Colors.sign },
  go: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 14, backgroundColor: 'rgba(36,26,31,0.94)', alignItems: 'center' },
  goInside: { width: '100%', maxWidth: 720 },
});
