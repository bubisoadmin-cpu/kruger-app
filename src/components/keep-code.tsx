// The code that opens an account when the password is forgotten. Shown once, to write down.
import { StyleSheet, Text, View } from 'react-native';

import { SideBySide, SignButton } from '@/components/buttons';
import { Page } from '@/components/page';
import { Colors, Fonts } from '@/constants/theme';

export function KeepCode({ code, onDone }: { code: string; onDone: () => void }) {
  return (
    <Page title="Write this code down" intro="If you ever forget your password, this code lets you back in. We show it only now, and nobody can look it up for you." onBack={onDone}>
      <View style={styles.box}>
        <Text selectable accessibilityLabel={[...code].join(' ')} style={styles.code}>
          {code}
        </Text>
      </View>
      <SideBySide>
        <SignButton label="I’ve written it down" onPress={onDone} />
      </SideBySide>
    </Page>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', marginVertical: 26, paddingVertical: 34, borderRadius: 20, backgroundColor: Colors.panel },
  code: { fontFamily: Fonts.display, fontSize: 38, lineHeight: 48, paddingTop: 5, letterSpacing: 3, color: Colors.sign },
});
