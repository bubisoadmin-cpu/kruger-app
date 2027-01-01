// The photos at the top of an animal's page. Swipe to the next one, tap to see it big.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance, type StyleProp, type ViewStyle } from 'react-native';

import { RoundButton } from '@/components/buttons';
import type { Species } from '@/constants/species';
import { Colors } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useSpeciesPhotos } from '@/hooks/use-species-photos';

export function SpeciesPhotos({ species, style }: { species: Species; style: StyleProp<ViewStyle> }) {
  const { wide } = useLayout();
  const photos = useSpeciesPhotos(species);
  const [width, setWidth] = useState(0);
  const [at, setAt] = useState(0);
  const row = useRef<ScrollViewInstance>(null);
  const go = (to: number) => {
    setAt(to);
    row.current?.scrollTo({ x: to * width, animated: true });
  };
  const open = () => router.push({ pathname: '/look', params: { id: species.id, at: String(at) } });
  return (
    <View style={style} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
      <ScrollView
        ref={row}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={50}
        onScroll={({ nativeEvent }) => width && setAt(Math.max(0, Math.min(photos.length - 1, Math.round(nativeEvent.contentOffset.x / width))))}
        style={StyleSheet.absoluteFill}>
        {photos.map((photo, index) => (
          <Pressable key={photo.id} accessibilityRole="imagebutton" accessibilityLabel={`${species.name}, photo ${index + 1} of ${photos.length}. See it bigger`} onPress={open} style={{ width, height: '100%', overflow: 'hidden' }}>
            {/* A computer has a tall space here: the whole photo, over a soft copy of itself. */}
            {wide ? <Image source={photo.source} style={[StyleSheet.absoluteFill, styles.soft]} contentFit="cover" blurRadius={28} /> : null}
            <Image source={photo.source} style={StyleSheet.absoluteFill} contentFit={wide ? 'contain' : 'cover'} transition={100} />
          </Pressable>
        ))}
      </ScrollView>
      {photos.length > 1 ? (
        <View style={styles.dots}>
          {photos.map((photo, index) => (
            <View key={photo.id} style={[styles.dot, index === at && styles.on]} />
          ))}
        </View>
      ) : null}
      <View style={styles.bigger}>
        <Ionicons name="expand" size={20} color={Colors.text} />
      </View>
      {wide && photos.length > 1 ? (
        <View style={styles.sides}>
          {at > 0 ? <RoundButton icon="chevron-back" label="Previous photo" onPress={() => go(at - 1)} /> : <View />}
          {at < photos.length - 1 ? <RoundButton icon="chevron-forward" label="Next photo" onPress={() => go(at + 1)} /> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  soft: { opacity: 0.45 },
  dots: { position: 'absolute', left: 0, right: 0, bottom: 14, flexDirection: 'row', justifyContent: 'center', gap: 7, pointerEvents: 'none' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,251,246,0.55)', boxShadow: '0px 0px 4px rgba(0,0,0,0.5)' },
  on: { width: 22, backgroundColor: Colors.sign },
  bigger: { position: 'absolute', right: 12, bottom: 12, width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(30,22,25,0.66)', pointerEvents: 'none' },
  sides: { position: 'absolute', left: 16, right: 16, top: '47%', flexDirection: 'row', justifyContent: 'space-between', pointerEvents: 'box-none' },
});
