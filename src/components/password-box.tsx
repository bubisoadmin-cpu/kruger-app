// A box for a password, with an eye to see what you typed.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Box } from '@/components/page';
import { Colors } from '@/constants/theme';

type Props = { label: string; hint?: string; trouble?: string; value: string; fresh?: boolean; onChange: (text: string) => void; onDone?: () => void };
export function PasswordBox({ label, hint, trouble, value, fresh, onChange, onDone }: Props) {
  const [seen, setSeen] = useState(false);
  return (
    <View>
      <Box
        label={label}
        hint={hint}
        trouble={trouble}
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onDone}
        secureTextEntry={!seen}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete={fresh ? 'new-password' : 'current-password'}
        textContentType={fresh ? 'newPassword' : 'password'}
        returnKeyType="done"
        maxLength={64}
        style={{ paddingRight: 56 }}
        after={
          <Pressable accessibilityRole="button" accessibilityLabel={seen ? `Hide: ${label}` : `Show: ${label}`} onPress={() => setSeen(!seen)} style={styles.eye}>
            <Ionicons name={seen ? 'eye-off-outline' : 'eye-outline'} size={23} color={Colors.textSoft} />
          </Pressable>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({ eye: { position: 'absolute', right: 2, bottom: 0, width: 52, height: 52, alignItems: 'center', justifyContent: 'center' } });
