// The photo of the month. A sample for now: nobody can vote until people can share for real.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { ExampleTag } from '@/components/example-tag';
import { PostPicture } from '@/components/social/parts';
import { openPost } from '@/components/social/post-card';
import { Colors, Fonts } from '@/constants/theme';
import { SAMPLE_WINNER } from '@/lib/sample-people';
import { usePosts } from '@/lib/social';

export function MonthCard({ height = 210 }: { height?: number }) {
  const post = usePosts().find((one) => one.id === SAMPLE_WINNER.post);
  if (!post) return null;
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`Photo of the month, by ${SAMPLE_WINNER.by}. Sample`} onPress={() => openPost(post.id)} style={({ pressed }) => [styles.card, { height }, pressed && { opacity: 0.85 }]}>
      <PostPicture photo={post.photo} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['rgba(30,22,25,0)', 'rgba(30,22,25,0.88)']} locations={[0.35, 1]} style={StyleSheet.absoluteFill} />
      <View style={styles.words}>
        <ExampleTag label="Sample" />
        <Text style={styles.title}>Photo of the month</Text>
        <Text style={styles.text}>By {SAMPLE_WINNER.by}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { justifyContent: 'flex-end', borderRadius: 20, overflow: 'hidden', marginBottom: 24, backgroundColor: Colors.panel },
  words: { padding: 18, gap: 2 },
  title: { marginTop: 4, fontFamily: Fonts.bold, fontSize: 21, lineHeight: 27, letterSpacing: -0.4, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 21, color: Colors.text },
});
