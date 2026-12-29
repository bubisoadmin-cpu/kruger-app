// Who took each photo. The photo licence asks for this, so keep it easy to find.
import { Image } from 'expo-image';
import { openURL } from 'expo-linking';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { RoundButton } from '@/components/buttons';
import { Photos, Scenes, type Photo } from '@/constants/photos';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';

const ALL: Photo[] = [
  ...Object.values(Scenes).map(({ tall, ...rest }) => ({ ...rest, source: tall })),
  ...Object.values(Photos),
];

export default function CreditsScreen() {
  const { insets, gutter } = useLayout();
  return (
    <ScrollView
      contentContainerStyle={{
        paddingTop: insets.top + Spacing.md,
        paddingBottom: insets.bottom + Spacing.xl,
        paddingHorizontal: gutter,
      }}>
      <View style={styles.content}>
        <View style={styles.corner}>
          <RoundButton icon="home-outline" label="Home" onPress={() => router.dismissTo('/')} />
        </View>
        <Text accessibilityRole="header" style={styles.title}>
          Photo credits
        </Text>
        <Text style={styles.text}>
          Thank you to the people who took these photos in and around Kruger and shared them on
          iNaturalist. We cropped them and adjusted their size, and made the jigsaw and
          paint-by-number pictures from two of them.
        </Text>
        <Pressable
          accessibilityRole="link"
          onPress={() => openURL('https://creativecommons.org/licenses/by/4.0/')}>
          <Text style={styles.link}>Used under the CC BY 4.0 licence</Text>
        </Pressable>
        {ALL.map((photo) => (
          <Pressable
            key={photo.label}
            accessibilityRole={photo.id ? 'link' : undefined}
            disabled={!photo.id}
            onPress={() => openURL(`https://www.inaturalist.org/photos/${photo.id}`)}
            style={styles.row}>
            <Image source={photo.source} style={styles.thumb} contentFit="cover" />
            <View style={styles.words}>
              <Text style={styles.name}>{photo.label}</Text>
              <Text style={styles.by}>{photo.by}</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 680, alignSelf: 'center' },
  corner: { flexDirection: 'row', marginBottom: Spacing.lg },
  title: { fontFamily: Fonts.display, fontSize: 42, letterSpacing: -1.3, color: Colors.text },
  text: { marginTop: Spacing.sm, fontFamily: Fonts.body, fontSize: 17, lineHeight: 25, color: Colors.textSoft },
  link: { paddingVertical: Spacing.md, fontFamily: Fonts.medium, fontSize: 16, color: Colors.sign },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.hairline,
  },
  thumb: { width: 72, height: 54, borderRadius: 10 },
  words: { flex: 1 },
  name: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 23, color: Colors.text },
  by: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, color: Colors.textSoft },
});
