import { StyleSheet, Text } from 'react-native';

import { Colors, Fonts } from '@/constants/theme';

export const ExampleTag = ({ label = 'Example' }: { label?: string }) => <Text style={styles.tag}>{label}</Text>;

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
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
