// Log in to your account on this phone, or choose a new password with the code you wrote down.
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SideBySide, SignButton } from '@/components/buttons';
import { KeepCode } from '@/components/keep-code';
import { tell } from '@/components/message';
import { Box, Line, Page } from '@/components/page';
import { PasswordBox } from '@/components/password-box';
import { toast } from '@/components/toast';
import { Colors, Fonts } from '@/constants/theme';
import { busy as notNow, logIn, resetPassword } from '@/lib/accounts';
import { troubleWithPassword } from '@/lib/locks';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function LoginScreen() {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [forgot, setForgot] = useState(false);
  const [code, setCode] = useState('');
  const [trouble, setTrouble] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [next, setNext] = useState<string>(); // the new code, to write down

  async function go() {
    if (busy || !name.trim()) return;
    const reason = notNow();
    if (reason) return tell('Just a moment', reason);
    if (forgot) {
      const weak = troubleWithPassword(password, name.trim().toLowerCase());
      if (weak) return setTrouble(weak);
    }
    setBusy(true);
    setTrouble(undefined);
    try {
      if (forgot) {
        const done = await resetPassword(name, code, password);
        if ('trouble' in done) setTrouble(done.trouble);
        else setNext(done.code);
        return;
      }
      const wrong = await logIn(name, password);
      if (wrong && 'trouble' in wrong) return setTrouble(wrong.trouble);
      if (wrong) return router.replace('/password'); // an account from before there were passwords
      toast('You’re logged in');
      goBack();
    } catch {
      setTrouble('That didn’t work. Please try again');
    } finally {
      setBusy(false);
    }
  }

  if (next) return <KeepCode code={next} onDone={goBack} />;
  const change = (set: (text: string) => void) => (text: string) => (set(text), setTrouble(undefined));
  return (
    <Page title={forgot ? 'New password' : 'Log in'} intro={forgot ? 'Use the code you wrote down when you made your account.' : 'Your sightings, trips, badges and settings are waiting.'} onBack={forgot ? () => (setForgot(false), setTrouble(undefined), setPassword('')) : undefined}>
      <Box label="Username" value={name} onChangeText={change(setName)} autoCapitalize="none" autoCorrect={false} autoComplete="username" textContentType="username" maxLength={30} />
      {forgot ? <Box label="Your code" value={code} onChangeText={change(setCode)} placeholder="ABCD-1234" autoCapitalize="characters" autoCorrect={false} maxLength={12} /> : null}
      <PasswordBox key={String(forgot)} label={forgot ? 'New password' : 'Password'} hint={forgot ? 'At least 8 letters, numbers or signs' : undefined} value={password} fresh={forgot} onChange={change(setPassword)} onDone={go} />
      <Text accessibilityLiveRegion="polite" style={styles.trouble}>
        {trouble}
      </Text>
      <SideBySide>
        <SignButton disabled={busy || !name.trim() || !password || (forgot && !code.trim())} label={busy ? 'One moment…' : forgot ? 'Save and log in' : 'Log in'} onPress={go} />
      </SideBySide>
      {forgot ? null : (
        <View style={styles.more}>
          <Line icon="person-add-outline" title="Create an account" onPress={() => router.replace('/account')} />
          <Line icon="key-outline" title="Forgot your password?" onPress={() => (setForgot(true), setTrouble(undefined), setPassword(''))} />
        </View>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  trouble: { minHeight: 24, marginVertical: 10, fontFamily: Fonts.medium, fontSize: 15.5, lineHeight: 22, color: Colors.wrong },
  more: { marginTop: 22 },
});
