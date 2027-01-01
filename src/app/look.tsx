// The photos of one animal, or one photo a friend sent, filling the screen: swipe, pinch or double-tap to look closer.
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RoundButton } from '@/components/buttons';
import { Gone } from '@/components/gone';
import { OwnPhoto } from '@/components/photo';
import { PhotoStrip } from '@/components/photo-strip';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useSpeciesPhotos } from '@/hooks/use-species-photos';

export default function LookScreen() {
  const { id, at, photo: own } = useLocalSearchParams<{ id?: string; at?: string; photo?: string }>();
  const { width, height, insets, gutter } = useLayout();
  const species = getSpecies(id);
  const photos = useSpeciesPhotos(species);
  const [wanted, setWanted] = useState(Number(at) || 0);
  const [bare, setBare] = useState(false); // only the photo, no buttons
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/inbox'));
  if (own)
    return (
      <View style={styles.screen}>
        <PhotoStrip names={[own]} index={0} width={width} height={height} onTurn={() => {}} onTap={() => setBare(!bare)} onClose={leave}>
          {() => <OwnPhoto name={own} style={StyleSheet.absoluteFill} contentFit="contain" />}
        </PhotoStrip>
        {bare ? null : (
          <View style={[styles.bar, { top: insets.top + 10, paddingHorizontal: gutter }]}>
            <RoundButton icon="chevron-back" label="Back" onPress={leave} />
          </View>
        )}
      </View>
    );
  if (!species) return <Gone text="That animal isn’t in the Field Guide." label="Field Guide" to="/field-guide" />;
  const index = Math.min(wanted, photos.length - 1); // the others may still be on their way
  const back = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/species', params: { id: species.id } }));
  return (
    <View style={styles.screen}>
      <PhotoStrip names={photos.map((photo) => String(photo.id))} index={index} width={width} height={height} onTurn={setWanted} onTap={() => setBare(!bare)} onClose={back}>
        {(one) => <Image source={photos[one].source} style={StyleSheet.absoluteFill} contentFit="contain" />}
      </PhotoStrip>
      {bare ? null : (
        <>
          <View style={[styles.bar, { top: insets.top + 10, paddingHorizontal: gutter }]}>
            <RoundButton icon="chevron-back" label="Back" onPress={back} />
            <View style={styles.words}>
              <Text numberOfLines={1} style={styles.name}>
                {species.name}
              </Text>
              {photos.length > 1 ? (
                <Text style={styles.count}>
                  {index + 1} of {photos.length}
                </Text>
              ) : null}
            </View>
            <View style={styles.nothing} />
          </View>
          {photos.length > 1 ? (
            <View style={[styles.small, { bottom: insets.bottom + 22 }]}>
              {photos.map((photo, one) => (
                <Pressable key={photo.id} accessibilityRole="button" accessibilityState={{ selected: one === index }} accessibilityLabel={`Photo ${one + 1}`} onPress={() => setWanted(one)}>
                  <Image source={photo.source} contentFit="cover" style={[styles.thumb, one === index && styles.on]} />
                </Pressable>
              ))}
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, overflow: 'hidden', backgroundColor: '#0D090B' },
  bar: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 12 },
  words: { flex: 1, alignItems: 'center' },
  nothing: { width: 46 },
  name: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 24, color: Colors.text, textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 8 },
  count: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 18, color: Colors.text, textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 8 },
  small: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 10, pointerEvents: 'box-none' },
  thumb: { width: 76, height: 57, borderRadius: 10, borderWidth: 2, borderColor: 'rgba(255,251,246,0.35)' },
  on: { borderColor: Colors.sign },
});
