// Change your password, or choose the first one for an account that has none yet.
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { SideBySide, SignButton } from '@/components/buttons';
import { KeepCode } from '@/components/keep-code';
import { Page, Words } from '@/components/page';
import { PasswordBox } from '@/components/password-box';
import { Colors, Fonts } from '@/constants/theme';
import { useMe } from '@/lib/accounts';
import { isPassword, setPassword, troubleWithPassword, useHasPassword, waitFor } from '@/lib/locks';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/settings'));

export default function PasswordScreen() {
  const me = useMe();
  const has = useHasPassword(me?.id);
  const [old, setOld] = useState('');
  const [fresh, setFresh] = useState('');
  const [trouble, setTrouble] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState<string>();
  if (code) return <KeepCode code={code} onDone={goBack} />;
  if (!me)
    return (
      <Page title="Password" home="/settings">
        <Words>Log in first.</Words>
      </Page>
    );

  async function save() {
    if (busy || !me) return;
    const weak = troubleWithPassword(fresh, me.username ?? '');
    if (weak) return setTrouble(weak);
    if (waitFor(me.id)) return setTrouble(`Too many tries. Wait ${waitFor(me.id)} seconds, then try again`);
    setBusy(true);
    try {
      if (has && !(await isPassword(me.id, old))) return setTrouble('That’s not your password now');
      setCode(await setPassword(me.id, fresh));
    } catch {
      setTrouble('That didn’t work. Please try again');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Page title={has ? 'Change your password' : 'Choose a password'} intro={has ? 'You also get a new code to write down. The old one stops working.' : `You’ll need it to log in again as ${me.username}.`} home="/settings">
      {has ? <PasswordBox label="Your password now" value={old} onChange={(text) => (setOld(text), setTrouble(undefined))} /> : null}
      <PasswordBox fresh label="New password" hint="At least 8 letters, numbers or signs" value={fresh} onChange={(text) => (setFresh(text), setTrouble(undefined))} onDone={save} />
      <Text accessibilityLiveRegion="polite" style={styles.trouble}>
        {trouble}
      </Text>
      <SideBySide>
        <SignButton disabled={busy || !fresh || (has && !old)} label={busy ? 'One moment…' : 'Save'} onPress={save} />
      </SideBySide>
    </Page>
  );
}

const styles = StyleSheet.create({ trouble: { minHeight: 24, marginVertical: 10, fontFamily: Fonts.medium, fontSize: 15.5, lineHeight: 22, color: Colors.wrong } });
