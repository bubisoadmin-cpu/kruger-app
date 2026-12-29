// One photo from the album, with its caption and what you can do with it.
import { router, useLocalSearchParams } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { RoundButton, SignButton } from '@/components/buttons';
import { ask } from '@/components/message';
import { OwnPhoto } from '@/components/photo';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { album, removePhoto, setCaption, setCover } from '@/lib/album';

export default function PhotoScreen() {
  const { name } = useLocalSearchParams<{ name?: string }>();
  const { width, height, insets, gutter } = useLayout();
  const mine = album.use();
  const index = mine.photos.findIndex((photo) => photo.name === name);
  const photo = mine.photos[index];
  const back = () => (router.canGoBack() ? router.back() : router.replace('/memories'));
  const show = (step: number) => {
    const next = mine.photos[index + step];
    if (next) router.setParams({ name: next.name });
  };

  if (!photo) {
    return (
      <View style={[styles.screen, { padding: gutter, paddingTop: insets.top + Spacing.lg, gap: Spacing.lg }]}>
        <Text style={styles.text}>That photo isn’t in the album.</Text>
        <SignButton label="Back to the album" onPress={back} />
      </View>
    );
  }
  const tall = Math.min((width * photo.height) / photo.width, height * 0.62);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: insets.bottom + 40 }}>
        <View style={[styles.bar, { paddingHorizontal: gutter }]}>
          <RoundButton icon="chevron-back" label="Back to the album" onPress={back} />
          <Text style={styles.count}>
            {index + 1} of {mine.photos.length}
          </Text>
          <View style={styles.arrows}>
            <RoundButton icon="arrow-back" label="Previous photo" onPress={() => show(-1)} />
            <RoundButton icon="arrow-forward" label="Next photo" onPress={() => show(1)} />
          </View>
        </View>
        <OwnPhoto name={photo.name} style={{ width: '100%', height: tall }} contentFit="contain" />
        <View style={[styles.content, { paddingHorizontal: gutter }]}>
          <TextInput
            key={photo.name}
            defaultValue={photo.caption}
            onChangeText={(text) => setCaption(photo.name, text)}
            placeholder="Write a caption"
            placeholderTextColor={Colors.textSoft}
            multiline
            style={styles.input}
          />
          <View style={styles.buttons}>
            <SignButton
              quiet
              icon={mine.cover === photo.name ? 'checkmark' : 'book-outline'}
              label={mine.cover === photo.name ? 'This is the cover' : 'Use as the cover'}
              onPress={() => setCover(photo.name)}
            />
            <SignButton quiet icon="extension-puzzle-outline" label="Make a jigsaw" onPress={() => router.push({ pathname: '/start', params: { kind: 'jigsaw', photo: photo.name } })} />
            <SignButton quiet icon="color-palette-outline" label="Paint by number" onPress={() => router.push({ pathname: '/start', params: { kind: 'paint', photo: photo.name } })} />
            <SignButton
              quiet
              icon="trash-outline"
              label="Remove"
              onPress={() =>
                ask('Remove this photo from the album?', 'The original stays in your phone’s own photos.', 'Remove', () => {
                  back();
                  removePhoto(photo.name);
                })
              }
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#120D10' },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  arrows: { flexDirection: 'row', gap: 8 },
  count: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 17, lineHeight: 25, color: Colors.text },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingTop: Spacing.lg, gap: Spacing.lg },
  input: { minHeight: 54, borderRadius: 14, paddingHorizontal: Spacing.md, paddingTop: 15, paddingBottom: 12, backgroundColor: 'rgba(255,255,255,0.1)', fontFamily: Fonts.body, fontSize: 17, color: Colors.text },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
