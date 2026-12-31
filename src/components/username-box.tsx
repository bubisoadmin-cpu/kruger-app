// Where you choose your username. It says straight away whether the name is free.
import Ionicons from '@expo/vector-icons/Ionicons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/buttons';
import { Box } from '@/components/page';
import { Colors, Fonts } from '@/constants/theme';
import { people } from '@/lib/accounts';
import { cleaned, ideasFor, LONGEST, troubleWith } from '@/lib/usernames';

export function UsernameBox({ value, me, onChange }: { value: string; me?: string; onChange: (name: string) => void }) {
  const everyone = people.use();
  const trouble = value ? troubleWith(value, everyone, me) : undefined;
  const taken = trouble?.startsWith('Someone');
  return (
    <View>
      <Box
        label="Username"
        hint="Everyone sees this one. It’s yours alone."
        value={value}
        onChangeText={(text) => onChange(cleaned(text))}
        trouble={value.length > 2 ? trouble : undefined}
        placeholder="lion_spotter"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username-new"
        textContentType="username"
        maxLength={LONGEST}
      />
      {value && !trouble ? (
        <View style={styles.free}>
          <Ionicons name="checkmark-circle" size={18} color={Colors.leaf} />
          <Text style={styles.text}>Free to use</Text>
        </View>
      ) : null}
      {taken ? (
        <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerStyle={styles.ideas}>
          {ideasFor(value, everyone, me).map((one) => (
            <Chip key={one} label={one} onPress={() => onChange(one)} />
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  free: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 7 },
  text: { fontFamily: Fonts.medium, fontSize: 15, lineHeight: 20, paddingTop: 2, color: Colors.leaf },
  ideas: { gap: 8, paddingTop: 10 },
});
