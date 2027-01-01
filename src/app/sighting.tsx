// One sighting: the photo, where and when, your note, and buttons to change or delete it.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';

import { Tool, Tools } from '@/components/buttons';
import { Gone } from '@/components/gone';
import { DayMap } from '@/components/day-map';
import { OwnPhoto } from '@/components/photo';
import { TopBar } from '@/components/top-bar';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { ago, clock, deleteSighting, sightings } from '@/lib/sightings';
import { dayKey, dayText } from '@/lib/trips';

export default function SightingScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { insets, gutter, width, height, wide } = useLayout();
  const item = sightings.use().find((one) => one.id === id);
  const species = getSpecies(item?.species);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/sightings'));
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.set(event.contentOffset.y);
  });

  if (!item || !species) return <Gone text="That sighting has been deleted." label="Your sightings" to="/sightings" />;

  const across = Math.min(width, 760) - gutter * 2;
  const picture = item.photo ? (
    <OwnPhoto name={item.photo} style={StyleSheet.absoluteFill} />
  ) : (
    <Image source={species.photo} style={StyleSheet.absoluteFill} contentFit="cover" />
  );

  return (
    <View style={styles.screen}>
      <TopBar home="/sightings" most={9999} scroll={scroll} from={height * (wide ? 0.62 : 0.5) - 110} />
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        <View style={wide ? [styles.framed, { width: across, height: Math.min(across * 0.75, height * 0.7) }] : { height: height * 0.5 }}>
          {picture}
          <LinearGradient colors={['rgba(36,26,31,0.35)', 'rgba(36,26,31,0)', 'rgba(36,26,31,0.55)', Colors.ground]} locations={[0, 0.25, 0.7, 1]} style={StyleSheet.absoluteFill} />
        </View>
        <View style={[styles.content, { paddingHorizontal: gutter }]}>
          <Text accessibilityRole="header" style={styles.name}>
            {species.name}
            {item.count > 1 ? ` ×${item.count}` : ''}
          </Text>
          <Text style={styles.when}>
            {dayText(dayKey(item.at), true)} at {clock(item.at)}
          </Text>
          <Text style={styles.text}>{[item.place, ago(item.at)].filter(Boolean).join('. ')}</Text>
          {item.note ? <Text style={styles.note}>{item.note}</Text> : null}
          <View style={styles.buttons}>
            <Tools>
              <Tool on icon="pencil-outline" label={item.place || item.note ? 'Details' : 'Add details'} onPress={() => router.push({ pathname: '/log', params: { id: item.id } })} />
              <Tool icon="book-outline" label="Read about it" onPress={() => router.push({ pathname: '/species', params: { id: species.id } })} />
              <Tool
                icon="trash-outline"
                label="Delete"
                onPress={() => {
                  back();
                  deleteSighting(item.id);
                }}
              />
            </Tools>
          </View>
          {item.latitude !== undefined ? (
            <Pressable accessibilityRole="link" accessibilityLabel="Show on the big map" onPress={() => router.navigate({ pathname: '/map', params: { sighting: item.id } })} style={styles.map}>
              <DayMap trails={NONE} sightings={[item]} width={across} height={220} />
              <Text style={styles.link}>Show on the big map</Text>
            </Pressable>
          ) : null}
        </View>
      </Animated.ScrollView>
    </View>
  );
}

const NONE: never[] = [];

const styles = StyleSheet.create({
  // On a wide screen the photo keeps its own shape, so no animal is cut off.
  framed: { alignSelf: 'center', marginTop: 96, borderRadius: 24, overflow: 'hidden' },
  screen: { flex: 1, backgroundColor: Colors.ground },
  content: { width: '100%', maxWidth: 760, alignSelf: 'center', marginTop: -64 },
  name: { fontFamily: Fonts.display, fontSize: 44, lineHeight: 48, letterSpacing: -1.4, color: Colors.text },
  when: { marginTop: 6, fontFamily: Fonts.medium, fontSize: 18, lineHeight: 25, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 17, lineHeight: 25, color: Colors.textSoft },
  note: { marginTop: Spacing.md, fontFamily: Fonts.italic, fontSize: 19, lineHeight: 28, color: Colors.text },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: Spacing.lg },
  map: { marginTop: Spacing.xl, gap: 10 },
  link: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.sign },
});
