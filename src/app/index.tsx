// The home screen: an animal you can swipe, the time left until the gates close, and a glass tile
// for each part of the app.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedScrollHandler, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { MeButton } from '@/components/avatar';
import { RoundButton, SignButton } from '@/components/buttons';
import { Glass } from '@/components/glass';
import { Animals, around } from '@/components/home/animals';
import { Clock } from '@/components/home/clock';
import { Tiles } from '@/components/home/tiles';
import { TabBar } from '@/components/tab-bar';
import { Heroes } from '@/constants/photos';
import { Colors, Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { canIdentify } from '@/lib/identify';
import { buzz } from '@/lib/buzz';
import { welcomed } from '@/lib/settings';

export default function HomeScreen() {
  const { wide, height, gutter, insets, barSpace } = useLayout();
  const [at, setAt] = useState(() => new Date().getDate() % 4);
  const drag = useSharedValue(0);
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.set(event.contentOffset.y);
  });

  // The very first time: say hello.
  const isFocused = useIsFocused();
  useEffect(() => {
    let here = isFocused;
    welcomed.settled().then(() => {
      if (here && !welcomed.get()) router.replace('/welcome');
    });
    return () => {
      here = false;
    };
  }, [isFocused]);

  useEffect(() => {
    // Get the next screen ready while this one is being looked at, so it opens at once.
    const timer = setTimeout(() => router.prefetch('/map'), 900);
    return () => clearTimeout(timer);
  }, []);

  const turn = (step: number) => {
    buzz();
    setAt((old) => around(old + step));
  };
  const swipe = usePanGesture({
    activeOffsetX: [-14, 14],
    failOffsetY: [-12, 12],
    onUpdate: (event) => {
      drag.set(event.translationX);
    },
    onDeactivate: (event) => {
      if (Math.abs(event.translationX) > 40 || Math.abs(event.velocityX) > 500) scheduleOnRN(turn, event.translationX < 0 ? 1 : -1);
    },
    onFinalize: () => {
      drag.set(withTiming(0, { duration: 260 }));
    },
  });

  const animal = Heroes[at];

  return (
    <View style={styles.screen}>
      <Animals at={at} drag={drag} scroll={scroll} />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + (wide ? 124 : 18), paddingBottom: barSpace + Spacing.xl, paddingHorizontal: gutter }}>
        <View style={styles.content}>
          <GestureDetector gesture={swipe} touchAction="pan-y">
            <View collapsable={false} style={[styles.hero, { minHeight: wide ? Math.max(430, height * 0.58) : Math.max(430, Math.min(height * 0.67, 620)) }]}>
              <View>
                {wide ? null : (
                  <View style={styles.me}>
                    <MeButton />
                  </View>
                )}
                <Clock />
              </View>
              <View style={[styles.who, wide && styles.whoWide]}>
                <RoundButton icon="chevron-back" label="Previous animal" onPress={() => turn(-1)} />
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={`About the ${animal.label}`}
                  onPress={() => router.push({ pathname: '/species', params: { id: animal.species } })}
                  style={({ pressed }) => pressed && { opacity: 0.8 }}>
                  <Glass radius={22} style={styles.name}>
                    <Text style={styles.nameText}>{animal.label}</Text>
                    <Ionicons name="information-circle-outline" size={19} color={Colors.textSoft} />
                  </Glass>
                </Pressable>
                <RoundButton icon="chevron-forward" label="Next animal" onPress={() => turn(1)} />
              </View>
            </View>
          </GestureDetector>

          <View style={[styles.actions, wide && styles.actionsWide]}>
            <SignButton wide={!wide} icon="search" label="Where do you want to go?" onPress={() => router.push('/search')} />
            <SignButton wide={!wide} quiet icon="camera-outline" label="Add a sighting" onPress={() => router.push('/log')} />
          </View>

          {canIdentify() ? (
            <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/log', params: { ask: '1' } })} style={({ pressed }) => pressed && { opacity: 0.8 }}>
              <Glass radius={24} style={[styles.guide, styles.ask]}>
                <Ionicons name="paw-outline" size={28} color={Colors.sign} />
                <View style={styles.guideWords}>
                  <Text style={styles.guideTitle}>What animal is it?</Text>
                  <Text style={styles.guideText}>Use a photo and get a suggestion.</Text>
                </View>
                <Ionicons name="chevron-forward" size={22} color={Colors.textSoft} />
              </Glass>
            </Pressable>
          ) : null}

          <Tiles />

          <Pressable accessibilityRole="link" onPress={() => router.push('/guide')} style={({ pressed }) => pressed && { opacity: 0.8 }}>
            <Glass radius={24} style={styles.guide}>
              <Ionicons name="help-circle-outline" size={28} color={Colors.sign} />
              <View style={styles.guideWords}>
                <Text style={styles.guideTitle}>First time in Kruger?</Text>
                <Text style={styles.guideText}>The rules, the roads and how to find animals, in five minutes.</Text>
              </View>
              <Ionicons name="chevron-forward" size={22} color={Colors.textSoft} />
            </Glass>
          </Pressable>

          <Text style={styles.promise}>
            Keep to the speed limit, give animals space, and never share where you saw a rhino or pangolin.
          </Text>
        </View>
      </Animated.ScrollView>
      <TabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.night, overflow: 'hidden' },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  hero: { justifyContent: 'space-between', paddingBottom: Spacing.md },
  me: { position: 'absolute', right: 0, top: 0, zIndex: 1 },
  who: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  whoWide: { alignSelf: 'flex-start', gap: 14 },
  name: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 18 },
  nameText: { fontFamily: Fonts.bold, fontSize: 19, lineHeight: 24, paddingTop: 3, color: Colors.text },
  actions: { gap: 10, marginBottom: 12 },
  actionsWide: { flexDirection: 'row', marginBottom: Spacing.lg },
  guide: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 12, padding: 18 },
  ask: { marginTop: 0, marginBottom: 12 },
  guideWords: { flex: 1, gap: 2 },
  guideTitle: { fontFamily: Fonts.bold, fontSize: 19, lineHeight: 25, letterSpacing: -0.3, color: Colors.text },
  guideText: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, color: Colors.textSoft },
  promise: {
    marginTop: Spacing.xl,
    alignSelf: 'center',
    maxWidth: 460,
    textAlign: 'center',
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.textSoft,
  },
});
