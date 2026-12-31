// My year in the bush: a look back at everything you saw and drove this year.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/buttons';
import { Page, Words } from '@/components/page';
import { OwnPhoto } from '@/components/photo';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts } from '@/constants/theme';
import { trails } from '@/lib/location';
import { sightings } from '@/lib/sightings';
import { useTrips } from '@/lib/trips';
import { useFar } from '@/lib/units';

export default function MyYearScreen() {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const all = sightings.use();
  const driven = trails.use();
  const trips = useTrips();
  const far = useFar();
  const facts = useMemo(() => {
    const inYear = (at: number) => new Date(at).getFullYear() === year;
    const list = all.filter((one) => inYear(one.at));
    const counts = new Map<string, number>();
    for (const one of list) counts.set(one.species, (counts.get(one.species) ?? 0) + 1);
    const before = new Set(all.filter((one) => new Date(one.at).getFullYear() < year).map((one) => one.species));
    const most = [...counts].sort((a, b) => b[1] - a[1])[0];
    const days = new Set(list.map((one) => new Date(one.at).toDateString()));
    const early = list.reduce<(typeof list)[number] | undefined>((best, one) => (!best || (one.at + 7200000) % 86400000 < (best.at + 7200000) % 86400000 ? one : best), undefined);
    const photos = trips.flatMap((trip) => trip.photos.filter((photo) => inYear(photo.at)));
    return { list, kinds: counts.size, fresh: [...counts.keys()].filter((id) => !before.has(id)), most, days: days.size, early, km: driven.filter((one) => inYear(one.start)).reduce((sum, one) => sum + one.km, 0), photos, trips: trips.filter((trip) => trip.photos.some((photo) => inYear(photo.at))).length };
  }, [all, driven, trips, year]);
  const years = [...new Set([year, ...all.map((one) => new Date(one.at).getFullYear()), ...trips.flatMap((trip) => trip.photos.map((photo) => new Date(photo.at).getFullYear()))])].sort((a, b) => b - a).slice(0, 5);
  const cover = facts.list.find((one) => one.photo)?.photo ?? facts.photos[0]?.name;
  const most = getSpecies(facts.most?.[0]);
  const early = getSpecies(facts.early?.species);
  return (
    <Page>
      <View style={styles.cover}>
        {cover ? <OwnPhoto name={cover} style={StyleSheet.absoluteFill} /> : <Image source={require('@/assets/photos/memories-wide.webp')} style={StyleSheet.absoluteFill} contentFit="cover" />}
        <LinearGradient colors={['rgba(30,22,25,0)', 'rgba(30,22,25,0.9)']} locations={[0.3, 1]} style={StyleSheet.absoluteFill} />
        <Text accessibilityRole="header" style={styles.title}>
          My {year} in the bush
        </Text>
      </View>
      {years.length > 1 ? (
        <View style={styles.years}>
          {years.map((one) => (
            <Chip key={one} label={String(one)} on={one === year} onPress={() => setYear(one)} />
          ))}
        </View>
      ) : null}
      {facts.list.length ? (
        <>
          <Fact big={`${facts.kinds} kinds of animals and birds`} small={`On ${facts.days} ${facts.days === 1 ? 'day' : 'days'} in the park${facts.fresh.length ? `. ${facts.fresh.length} of them for the first time` : ''}.`} />
          {facts.km ? <Fact big={`${far(facts.km)} on Kruger’s roads`} small={`On ${facts.trips} ${facts.trips === 1 ? 'trip' : 'trips'}, with ${facts.photos.length} photos to show for it.`} /> : null}
          {most ? <Fact big={`You kept meeting the ${most.name.toLowerCase()}`} small={facts.most![1] > 1 ? `${facts.most![1]} times.` : 'And it was good every time.'} picture={most.photo} onPress={() => router.push({ pathname: '/species', params: { id: most.id } })} /> : null}
          {early && facts.early ? <Fact big={`Your earliest: the ${early.name.toLowerCase()}`} small={`At ${new Date(facts.early.at).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })}. The alarm was worth it.`} picture={early.photo} onPress={() => router.push({ pathname: '/species', params: { id: early.id } })} /> : null}
        </>
      ) : (
        <View style={{ marginTop: 20 }}>
          <Words>Nothing in {year} yet. Every sighting and trip you add shows up here.</Words>
        </View>
      )}
    </Page>
  );
}

const Fact = ({ big, small, picture, onPress }: { big: string; small: string; picture?: number; onPress?: () => void }) => (
  <Pressable accessibilityRole={onPress ? 'link' : undefined} disabled={!onPress} onPress={onPress} style={styles.fact}>
    <View style={{ flex: 1 }}>
      <Text style={styles.big}>{big}</Text>
      <Words>{small}</Words>
    </View>
    {picture ? <Image source={picture} style={styles.picture} contentFit="cover" /> : null}
  </Pressable>
);

const styles = StyleSheet.create({
  years: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  cover: { height: 300, justifyContent: 'flex-end', borderRadius: 22, overflow: 'hidden', padding: 20, backgroundColor: Colors.panel },
  title: { fontFamily: Fonts.display, fontSize: 38, lineHeight: 42, letterSpacing: -1.2, color: Colors.text },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  big: { marginBottom: 3, fontFamily: Fonts.bold, fontSize: 21, lineHeight: 28, letterSpacing: -0.4, color: Colors.text },
  picture: { width: 86, height: 72, borderRadius: 12 },
});
