// Marks what is made up. Small and quiet, but always there.
import { StyleSheet, Text } from 'react-native';

import { Fonts } from '@/constants/theme';

export const ExampleTag = ({ label = 'Example', middle }: { label?: string; middle?: boolean }) => (
  <Text numberOfLines={1} style={[styles.tag, middle && { alignSelf: 'center' }]}>
    {label}
  </Text>
);

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    flexShrink: 0,
    overflow: 'hidden',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingTop: 3,
    paddingBottom: 1,
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 15,
    color: 'rgba(255,241,229,0.86)',
    backgroundColor: 'rgba(20,14,16,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,241,229,0.26)',
  },
});
