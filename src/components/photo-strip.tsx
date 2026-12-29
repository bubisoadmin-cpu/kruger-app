// A row of photos you can swipe through sideways.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Photos, type PhotoName } from '@/constants/photos';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';

export function PhotoStrip({ heading, photos }: { heading: string; photos: PhotoName[] }) {
  const { wide, gutter } = useLayout();
  return (
    <View style={styles.strip}>
      <Text accessibilityRole="header" style={styles.heading}>
        {heading}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        // Runs to the edges of the screen, so it is clear there is more to see.
        style={{ marginHorizontal: -gutter }}
        contentContainerStyle={{ paddingHorizontal: gutter, gap: 12 }}>
        {photos.map((name) => (
          <View key={name} style={[styles.card, wide && styles.cardWide]}>
            <Image source={Photos[name].source} style={StyleSheet.absoluteFill} contentFit="cover" />
            <LinearGradient
              colors={['rgba(16,12,14,0)', 'rgba(16,12,14,0.78)']}
              style={styles.shade}
            />
            <Text style={styles.label}>{Photos[name].label}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { marginTop: Spacing.xl, gap: Spacing.md },
  heading: { fontFamily: Fonts.bold, fontSize: 24, letterSpacing: -0.4, color: Colors.text },
  card: {
    width: 232,
    aspectRatio: 4 / 3,
    borderRadius: 20,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: Colors.night,
  },
  cardWide: { width: 320 },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '55%' },
  label: { padding: 14, paddingBottom: 10, fontFamily: Fonts.bold, fontSize: 17, color: Colors.text },
});
