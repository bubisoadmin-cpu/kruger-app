import { StyleSheet, Text } from 'react-native';

import { Colors, Fonts } from '@/constants/theme';

export const ExampleTag = ({ label = 'Example', middle }: { label?: string; middle?: boolean }) => <Text numberOfLines={1} style={[styles.tag, middle && { alignSelf: 'center' }]}>{label}</Text>;

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    flexShrink: 0,
    overflow: 'hidden',
    borderRadius: 7,
    paddingHorizontal: 7,
    paddingTop: 4,
    paddingBottom: 1,
    fontFamily: Fonts.bold,
    fontSize: 12,
    lineHeight: 15,
    color: Colors.ink,
    backgroundColor: '#9FD8F5',
  },
});
