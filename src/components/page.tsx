// A plain page without a photo: back button, title, and calm rows below. Also the small pieces such
// pages share: headings, lines to tap, and boxes to type in.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, type Href } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { RoundButton } from '@/components/buttons';
import { Colors, Fonts, NoRing, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';

export type IconName = ComponentProps<typeof Ionicons>['name'];

type PageProps = { title?: string; intro?: string; right?: ReactNode; foot?: ReactNode; most?: number; home?: Href; onEnd?: () => void; onBack?: () => void; children: ReactNode };
export function Page({ title, intro, right, foot, most = 640, home = '/', onEnd, onBack, children }: PageProps) {
  const { insets, gutter } = useLayout();
  const back = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace(home)));
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} scrollEventThrottle={100} onScroll={onEnd ? ({ nativeEvent: at }) => at.contentSize.height - at.contentOffset.y - at.layoutMeasurement.height < 1200 && onEnd() : undefined} contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: (foot ? 0 : insets.bottom) + Spacing.xl * 1.5, paddingHorizontal: gutter }}>
        <View style={[styles.content, { maxWidth: most }]}>
          <View style={styles.corner}>
            <RoundButton icon="chevron-back" label="Back" onPress={back} />
            {right}
          </View>
          {title ? (
            <Text accessibilityRole="header" style={styles.title}>
              {title}
            </Text>
          ) : null}
          {intro ? <Text style={styles.intro}>{intro}</Text> : null}
          {children}
        </View>
      </ScrollView>
      {foot ? (
        <View style={[styles.foot, { paddingBottom: insets.bottom + 12, paddingHorizontal: gutter }]}>
          <View style={[styles.content, { maxWidth: most }]}>{foot}</View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

export const Heading = ({ children, more, onMore }: { children: string; more?: string; onMore?: () => void }) => (
  <View style={styles.headingRow}>
    <Text accessibilityRole="header" style={styles.heading}>
      {children}
    </Text>
    {more ? (
      <Pressable accessibilityRole="link" accessibilityLabel={`${more}: ${children}`} onPress={onMore} style={({ pressed }) => [styles.more, pressed && { opacity: 0.6 }]}>
        <Text style={styles.moreText}>{more}</Text>
      </Pressable>
    ) : null}
  </View>
);

export const Words = ({ children, soft = true }: { children: ReactNode; soft?: boolean }) => <Text style={[styles.words, !soft && { color: Colors.text }]}>{children}</Text>;

type LineProps = { icon: IconName; title: string; text?: string; end?: string; done?: boolean; open?: boolean; onPress?: () => void };
export function Line({ icon, title, text, end, done, open, onPress }: LineProps) {
  return (
    <Pressable accessibilityRole={onPress ? (open || done ? 'button' : 'link') : undefined} accessibilityLabel={onPress ? [title, text, end].filter(Boolean).join('. ') : undefined} disabled={!onPress} onPress={onPress} style={({ pressed }) => [styles.line, pressed && { opacity: 0.6 }]}>
      <Ionicons name={icon} size={24} color={done ? Colors.leaf : Colors.sign} style={styles.lineIcon} />
      <View style={{ flex: 1 }}>
        <Text style={styles.lineTitle}>{title}</Text>
        {text ? <Text style={styles.lineText}>{text}</Text> : null}
      </View>
      {end ? <Text style={styles.end}>{end}</Text> : null}
      {done ? <Ionicons name="checkmark-circle" size={24} color={Colors.leaf} /> : open ? <Ionicons name="ellipse-outline" size={24} color={Colors.textSoft} /> : onPress ? <Ionicons name="chevron-forward" size={20} color={Colors.textSoft} /> : null}
    </Pressable>
  );
}

export function Bar({ part }: { part: number }) {
  return (
    <View style={styles.bar}>
      <View style={[styles.done, { width: `${Math.max(0, Math.min(1, part)) * 100}%` }]} />
    </View>
  );
}

// `trouble` says what is wrong with what was typed. `after` stands inside the box, at its end.
type BoxProps = { label: string; hint?: string; wrong?: boolean; trouble?: string; after?: ReactNode } & TextInputProps;
export function Box({ label, hint, trouble, after, wrong = Boolean(trouble), multiline, style, ...rest }: BoxProps) {
  return (
    <View style={styles.box}>
      <Text style={styles.label}>{label}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      <View>
        <TextInput accessibilityLabel={label} placeholderTextColor="rgba(255,241,229,0.5)" multiline={multiline} style={[styles.input, multiline && styles.tall, wrong && styles.wrong, NoRing, style]} {...rest} />
        {after}
      </View>
      {trouble ? (
        <Text accessibilityLiveRegion="polite" style={styles.trouble}>
          {trouble}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ground },
  content: { width: '100%', alignSelf: 'center' },
  corner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 46, marginBottom: 18 },
  title: { fontFamily: Fonts.display, fontSize: 34, lineHeight: 39, letterSpacing: -1, color: Colors.text },
  intro: { marginTop: 6, fontFamily: Fonts.body, fontSize: 17, lineHeight: 25, color: Colors.textSoft },
  foot: { paddingTop: 12, backgroundColor: Colors.ground, borderTopWidth: 1, borderTopColor: Colors.hairline },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44, marginTop: 30, marginBottom: 6 },
  heading: { flex: 1, fontFamily: Fonts.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.5, color: Colors.text },
  more: { minHeight: 44, justifyContent: 'center', paddingLeft: 12 },
  moreText: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 21, color: Colors.sign },
  words: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 23, color: Colors.textSoft },
  line: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 62, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  lineIcon: { width: 28, textAlign: 'center' },
  lineTitle: { fontFamily: Fonts.medium, fontSize: 17, lineHeight: 23, color: Colors.text },
  lineText: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  end: { fontFamily: Fonts.bold, fontSize: 16, lineHeight: 21, color: Colors.text },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: Colors.raised },
  done: { height: 6, borderRadius: 3, backgroundColor: Colors.sign },
  box: { marginTop: 20 },
  label: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.text },
  hint: { marginTop: 1, fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  input: { minHeight: 52, marginTop: 8, borderRadius: 14, paddingHorizontal: 16, paddingTop: 6, borderWidth: 1, borderColor: 'transparent', backgroundColor: Colors.panel, fontFamily: Fonts.medium, fontSize: 17, color: Colors.text },
  tall: { minHeight: 110, paddingTop: 14, paddingBottom: 12, lineHeight: 24, textAlignVertical: 'top' },
  wrong: { borderColor: Colors.wrong },
  trouble: { marginTop: 7, fontFamily: Fonts.medium, fontSize: 15, lineHeight: 20, color: Colors.wrong },
});
