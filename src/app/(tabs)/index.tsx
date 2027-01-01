// The home screen: an animal you can swipe with the time left until the gates close, the few things
// you do most, and a short list for the rest.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useIsFocused, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';

import { MyButtons } from '@/components/avatar';
import { RoundButton } from '@/components/buttons';
import { Animals, around } from '@/components/home/animals';
import { Clock } from '@/components/home/clock';
import { Swipe } from '@/components/home/swipe';
import { Heading, Line, type IconName } from '@/components/page';
import { PostPicture } from '@/components/social/parts';
import { openPost } from '@/components/social/post-card';
import { Heroes } from '@/constants/photos';
import { PARK_REPORTS } from '@/constants/park-reports';
import { SHORTCUT } from '@/constants/shortcuts';
import { Colors, Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useMe } from '@/lib/accounts';
import { buzz } from '@/lib/buzz';
import { canIdentify } from '@/lib/identify';
import { reports } from '@/lib/reports';
import { useRewards } from '@/lib/rewards';
import { useSettings, welcomed } from '@/lib/settings';
import { usePeople, usePosts } from '@/lib/social';

export default function HomeScreen() {
  const { wide, height, gutter, insets, barSpace } = useLayout();
  const [today] = useState(() => new Date().getDate() % Heroes.length);
  const [turned, setAt] = useState<number>();
  const drag = useSharedValue(0);
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.set(event.contentOffset.y);
  });
  const me = useMe();
  const untold = reports.use().filter((one) => !one.told).length;
  const settings = useSettings();
  const own = Heroes.findIndex((one) => one.species === settings.animal);
  const first = own < 0 ? today : own; // the one you chose, or another one every day
  const at = turned ?? first;
  const buttons = settings.buttons.filter((id) => id !== 'identify' || canIdentify());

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

  // Android's own Back button closes the app from here.
  useEffect(() => {
    if (!isFocused || Platform.OS !== 'android') return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      BackHandler.exitApp();
      return true;
    });
    return () => back.remove();
  }, [isFocused]);

  const turn = (step: number) => {
    buzz();
    setAt((old) => around((old ?? first) + step));
  };
  const animal = Heroes[at];
  const tall = wide ? Math.max(500, Math.min(height * 0.66, 640)) : Math.max(390, Math.min(height * 0.54, 480));

  return (
    <View style={styles.screen}>
      <Animals at={at} drag={drag} scroll={scroll} tall={tall + 40} />
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: barSpace + Spacing.xl, paddingHorizontal: gutter }}>
        <View style={styles.content}>
          <Swipe onTurn={turn} drag={drag}>
            <View collapsable={false} style={[styles.hero, { marginHorizontal: -gutter, paddingHorizontal: gutter, height: tall, paddingTop: wide ? 72 + 44 : insets.top + 14 }]}>
              <View>
                {wide ? null : (
                  <View style={styles.me}>
                    <MyButtons />
                  </View>
                )}
                <Clock />
              </View>
              <View style={[styles.who, wide && styles.whoWide]}>
                <RoundButton icon="chevron-back" label="Previous animal" onPress={() => turn(-1)} />
                <Pressable accessibilityRole="link" accessibilityLabel={`About the ${animal.label}`} onPress={() => router.push({ pathname: '/species', params: { id: animal.species } })} style={({ pressed }) => [styles.name, pressed && { opacity: 0.8 }]}>
                  <Text style={styles.nameText}>{animal.label}</Text>
                  <Ionicons name="information-circle-outline" size={20} color={Colors.text} />
                </Pressable>
                <RoundButton icon="chevron-forward" label="Next animal" onPress={() => turn(1)} />
              </View>
            </View>
          </Swipe>

          <View style={wide ? styles.first : null}>
            <Pressable accessibilityRole="link" onPress={() => router.push('/search')} style={({ pressed }) => [styles.search, wide && { flex: 1 }, pressed && { opacity: 0.8 }]}>
              <Ionicons name="search" size={22} color={Colors.sign} />
              <Text style={styles.searchText}>Where to?</Text>
            </Pressable>
            <View style={[styles.actions, wide && styles.actionsWide]}>
              {buttons.map((id, i) => (
                <Action key={id} main={!i} icon={SHORTCUT[id].icon} label={SHORTCUT[id].label} onPress={SHORTCUT[id].open} />
              ))}
            </View>
          </View>

          <View style={wide ? styles.columns : null}>
            <View style={wide && { flex: 1 }}>
              <Level who={me?.id} />
              <Line icon="images-outline" title="Your trips" onPress={() => router.navigate('/memories')} />
              <Line icon="book-outline" title="Games and books" onPress={() => router.navigate('/activities')} />
              <Line icon="help-buoy-outline" title="First time in Kruger?" onPress={() => router.push('/guide')} />
              <Line icon="megaphone-outline" title="Report a driver" text={untold ? `${untold} to tell ${PARK_REPORTS.name} about` : undefined} onPress={() => router.push(untold ? '/driver-reports' : '/report-driver')} />
            </View>
            <View style={wide && { flex: 1, minWidth: 0 }}>
              <People />
              <Pressable accessibilityRole="link" accessibilityLabel="Stays. Bush weeks for sale by their owners" onPress={() => router.navigate('/stays')} style={({ pressed }) => [styles.stays, pressed && { opacity: 0.85 }]}>
                <Image source={STAYS} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="center" />
                <LinearGradient colors={['rgba(30,22,25,0)', 'rgba(30,22,25,0.88)']} locations={[0.25, 1]} style={StyleSheet.absoluteFill} />
                <Text style={styles.big}>Stays</Text>
                <Text style={styles.text}>Bush weeks, for sale by their owners</Text>
              </Pressable>
            </View>
          </View>

          <Text style={styles.promise}>Keep to the speed limit, and give animals space.</Text>
        </View>
      </Animated.ScrollView>
    </View>
  );
}

const STAYS = require('@/assets/stays/hill-1.webp');

type ActionProps = { icon: IconName; label: string; main?: boolean; onPress: () => void };
const Action = ({ icon, label, main, onPress }: ActionProps) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.action, pressed && { transform: [{ scale: 0.95 }] }]}>
    <View style={[styles.circle, main && styles.main]}>
      <Ionicons name={icon} size={27} color={main ? Colors.ink : Colors.sign} />
    </View>
    <Text numberOfLines={3} maxFontSizeMultiplier={1.25} style={styles.actionText}>
      {label}
    </Text>
  </Pressable>
);

// Your rank, on a line like the others.
function Level({ who }: { who?: string }) {
  const { level, points } = useRewards(who);
  return <Line icon="ribbon-outline" title={level.name} end={`${points} points`} onPress={() => router.push('/rewards')} />;
}

function People() {
  const { gutter, wide } = useLayout();
  const people = usePeople();
  const fresh = usePosts().slice(0, 8);
  if (!fresh.length)
    return (
      <>
        <Heading>Community</Heading>
        <Line icon="people-outline" title="Share a photo" text="You choose who sees it" onPress={() => router.navigate('/community' as Href)} />
      </>
    );
  return (
    <>
      <Heading more="See all" onMore={() => router.navigate('/community')}>
        Community
      </Heading>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={wide ? null : { marginHorizontal: -gutter }} contentContainerStyle={{ paddingHorizontal: wide ? 0 : gutter, gap: 10 }}>
        {fresh.map((post) => (
          <Pressable key={post.id} accessibilityRole="link" accessibilityLabel={`A photo by ${people.find((one) => one.id === post.by)?.name ?? 'someone'}`} onPress={() => openPost(post.id)} style={({ pressed }) => pressed && { opacity: 0.8 }}>
            <PostPicture photo={post.photo} style={styles.post} />
            <Text numberOfLines={1} style={styles.by}>
              {people.find((one) => one.id === post.by)?.name}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ground, overflow: 'hidden' },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  hero: { justifyContent: 'space-between', paddingBottom: Spacing.md },
  me: { position: 'absolute', right: 0, top: 0, zIndex: 1 },
  who: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  whoWide: { alignSelf: 'flex-start', gap: 14 },
  name: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 46, paddingHorizontal: 12 },
  nameText: { fontFamily: Fonts.bold, fontSize: 21, lineHeight: 27, paddingTop: 3, color: Colors.text, textShadowColor: 'rgba(10,8,12,0.7)', textShadowRadius: 12 },
  first: { flexDirection: 'row', alignItems: 'center', gap: 32 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 58, borderRadius: 18, paddingHorizontal: 18, backgroundColor: Colors.raised },
  searchText: { fontFamily: Fonts.medium, fontSize: 18, lineHeight: 24, paddingTop: 3, color: Colors.text },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20, marginBottom: 26 },
  actionsWide: { width: 470 },
  action: { flex: 1, alignItems: 'center', gap: 8, paddingHorizontal: 2 },
  circle: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.panel },
  main: { backgroundColor: Colors.sign },
  actionText: { maxWidth: 88, textAlign: 'center', fontFamily: Fonts.medium, fontSize: 14, lineHeight: 18, color: Colors.text },
  stays: { height: 150, marginTop: 30, justifyContent: 'flex-end', borderRadius: 20, padding: 18, overflow: 'hidden', backgroundColor: Colors.panel },
  big: { fontFamily: Fonts.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.5, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 22, color: Colors.text },
  columns: { flexDirection: 'row', gap: 64 },
  post: { width: 128, height: 160, borderRadius: 14, backgroundColor: Colors.panel },
  by: { width: 128, marginTop: 6, fontFamily: Fonts.medium, fontSize: 14.5, lineHeight: 19, color: Colors.textSoft },
  promise: { marginTop: Spacing.xl, alignSelf: 'center', maxWidth: 460, textAlign: 'center', fontFamily: Fonts.body, fontSize: 15, lineHeight: 22, color: Colors.textSoft },
});
