// Sell my week: one short page, like writing a post. The rest is optional, under "Add more details".
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Chip, SideBySide, SignButton } from '@/components/buttons';
import { tell } from '@/components/message';
import { Box, Page, Words } from '@/components/page';
import { whenSafe } from '@/components/social/safe';
import { StayPicture } from '@/components/stays/parts';
import { Switch } from '@/components/switch';
import { toast } from '@/components/toast';
import { RULES } from '@/constants/rules';
import { isProtected } from '@/constants/species';
import { Colors, Fonts } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useMe } from '@/lib/accounts';
import { buzz } from '@/lib/buzz';
import { dropPhoto, keepPhoto, photoUri } from '@/lib/photo-files';
import { PROTECT } from '@/lib/social';
import { AREAS, dropStay, emptyStay, HOLDS, KINDS, missing, PAYS, saveStay, stays, type Stay } from '@/lib/stays';
import { chooseManyPhotos } from '@/lib/take-photo';

const numberIn = (text: string) => Number(text.replace(/\D/g, '').slice(0, 8)) || 0;
const MOST = 12;

export default function ListStayScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const me = useMe();
  const known = stays.use().find((one) => one.id === id && one.by === me?.id);
  // Wait for the list to be read before the form fills in.
  return <Form key={known?.id ?? 'new'} old={known} />;
}

function Form({ old }: { old?: Stay }) {
  const me = useMe();
  const { width, gutter } = useLayout();
  const [stay, setStay] = useState<Stay>(() => old ?? emptyStay());
  const [tried, setTried] = useState(false);
  const up = Boolean(old && old.state !== 'draft'); // paused and sold ones stay that way when they're changed
  const [sure, setSure] = useState(up);
  const [more, setMore] = useState(Boolean(old && (old.levy || old.week || old.address)));
  const [adding, setAdding] = useState(false);
  const gaps = missing(stay);
  const wrong = (field: keyof Stay) => tried && gaps.some((one) => one.field === field);
  const put = (part: Partial<Stay>) => setStay((now) => ({ ...now, ...part }));
  const kinds = KINDS.filter((one) => one.on);

  if (!me || me.child)
    return (
      <Page title="Sell my week" home="/stays">
        <Words>{me ? 'Buying and selling is for grown-ups.' : 'You need an account for this, so buyers can see who they’re talking to.'}</Words>
        {me ? null : (
          <View style={{ marginTop: 20 }}>
            <SideBySide>
              <SignButton label="Create my account" onPress={() => router.push('/account')} />
            </SideBySide>
          </View>
        )}
      </Page>
    );

  const keep = (state: Stay['state']) => saveStay({ ...stay, state, by: me.id });
  async function finish() {
    if (gaps.length) {
      setTried(true);
      return tell('Almost there', `Still to fill in: ${gaps.map((one) => one.label).join(', ')}.`);
    }
    if (!sure) {
      setTried(true);
      return tell('One last thing', 'Please switch on that the week is yours to sell. Points clubs, and weeks placed with an exchange company, can’t be sold here. Their own office can help you.');
    }
    if (isProtected(`${stay.resort} ${stay.words}`)) return tell(PROTECT.title, 'Please don’t write about rhinos or pangolins in your listing. It helps keep them safe.');
    setAdding(true);
    const fresh = await Promise.all(stay.photos.filter((name) => !up || !old!.photos.includes(name)).map((name) => photoUri(name)));
    await whenSafe(fresh, '', () => {
      const saved = keep(up ? old!.state : 'live');
      buzz('done');
      toast(up ? 'Saved' : 'Your week is up');
      router.dismissTo('/stays');
      router.push({ pathname: '/stay', params: { id: saved } });
    });
    setAdding(false);
  }
  async function addPhotos() {
    const chosen = (await chooseManyPhotos()).slice(0, MOST - stay.photos.length);
    if (!chosen.length) return;
    setAdding(true);
    const names: string[] = [];
    for (const one of chosen) {
      try {
        names.push((await keepPhoto(one.uri)).name);
      } catch {
        // Skip one that can't be read.
      }
    }
    setStay((now) => ({ ...now, photos: [...now.photos, ...names] }));
    setAdding(false);
    if (names.length < chosen.length) tell('Some photos couldn’t be used', `${names.length} of ${chosen.length} were added.`);
  }
  const removePhoto = (name: string) => {
    if (!old?.photos.includes(name)) dropPhoto(name);
    put({ photos: stay.photos.filter((one) => one !== name) });
  };
  // Whatever you wrote is kept, so you can stop halfway.
  const leave = () => {
    const begun = !up && JSON.stringify(stay) !== JSON.stringify(old ?? emptyStay());
    const saved = begun ? keep('draft') : '';
    if (router.canGoBack()) router.back();
    else router.replace('/stays');
    if (saved) toast('Kept under My Stays', old ? undefined : { undo: () => dropStay(saved) });
  };

  const size = Math.floor((Math.min(width - gutter * 2, 640) - 10) / 3);
  return (
    <Page
      title={up ? 'Change my listing' : 'Sell my week'}
      home="/stays"
      onBack={leave}
      foot={
        <SideBySide>
          <SignButton disabled={adding} label={adding ? 'One moment…' : up ? 'Save' : 'Post it'} onPress={finish} />
        </SideBySide>
      }>
      {RULES.stays.leastAge ? <Words>You have to be {RULES.stays.leastAge} or older to list a week.</Words> : null}
      {kinds.length > 1 ? (
        <Pick label="What would you like to do?">
          {kinds.map((one) => (
            <Chip key={one.kind} label={one.label} on={stay.kind === one.kind} onPress={() => put({ kind: one.kind })} />
          ))}
        </Pick>
      ) : null}
      <Box label="Resort and year" wrong={wrong('resort')} value={stay.resort} onChangeText={(resort) => put({ resort })} maxLength={60} placeholder="Name of the resort, 2027" />
      <Box label="Dates of the week" wrong={wrong('dates')} value={stay.dates} onChangeText={(dates) => put({ dates })} maxLength={60} placeholder="Friday 2 to Friday 9 July" />
      <View style={styles.pair}>
        <View style={{ flex: 2 }}>
          <Box label="Sleeps" wrong={wrong('sleeps')} value={stay.sleeps ? String(stay.sleeps) : ''} onChangeText={(text) => put({ sleeps: Math.min(30, numberIn(text)) })} keyboardType="number-pad" placeholder="6" />
        </View>
        <View style={{ flex: 3 }}>
          <Box label="Price in rand" wrong={wrong('price')} value={stay.price ? String(stay.price) : ''} onChangeText={(text) => put({ price: numberIn(text) })} keyboardType="number-pad" placeholder="45000" />
        </View>
      </View>
      <Box label="Anything else" value={stay.words} onChangeText={(words) => put({ words })} multiline maxLength={600} placeholder={'Balcony with a braai\nFirst floor\nLooks out on the river'} />
      <Box label="Phone number, if you want" hint="Everyone who sees your listing can see it. Without one, people can still message you here." value={stay.phone ?? ''} onChangeText={(phone) => put({ phone: phone.replace(/[^\d+ ()-]/g, '') || undefined })} keyboardType="phone-pad" maxLength={20} />

      <View style={styles.part}>
        <View style={styles.photos}>
          {stay.photos.map((name) => (
            <View key={name}>
              <StayPicture photo={name} style={{ width: size, height: size * 0.8, borderRadius: 12, backgroundColor: Colors.panel }} />
              <Pressable accessibilityRole="button" accessibilityLabel="Take this photo away" onPress={() => removePhoto(name)} style={styles.away}>
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </Pressable>
            </View>
          ))}
        </View>
        <SideBySide>
          <SignButton quiet icon="images-outline" disabled={adding || stay.photos.length >= MOST} label={stay.photos.length ? 'Add more photos' : 'Add photos, if you want'} onPress={addPhotos} />
        </SideBySide>
      </View>

      <Pressable accessibilityRole="button" accessibilityState={{ expanded: more }} onPress={() => setMore(!more)} style={({ pressed }) => [styles.open, pressed && { opacity: 0.6 }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Add more details</Text>
          <Words>Buyers will ask about the levy, the papers and the transfer</Words>
        </View>
        <Ionicons name={more ? 'chevron-up' : 'chevron-down'} size={22} color={Colors.textSoft} />
      </Pressable>
      {more ? (
        <>
          <Pick label="Area" across={2}>
            {AREAS.map((area) => (
              <Chip key={area} label={area} on={stay.area === area} onPress={() => put({ area: stay.area === area ? '' : area })} />
            ))}
          </Pick>
          <Box label="Address" value={stay.address} onChangeText={(address) => put({ address })} maxLength={140} placeholder="Road, town and province" />
          <Box label="The unit" value={stay.unit} onChangeText={(unit) => put({ unit })} maxLength={80} placeholder="2-bedroom chalet" />
          <Box label="Week number" hint="It’s on your levy statement" value={stay.week ? String(stay.week) : ''} onChangeText={(text) => put({ week: Math.min(53, numberIn(text)) })} keyboardType="number-pad" placeholder="27" />
          <Box label="Yearly levy, in rand" value={stay.levy ? String(stay.levy) : ''} onChangeText={(text) => put({ levy: numberIn(text) })} keyboardType="number-pad" placeholder="8500" />
          <Pick label="Is it paid up?">
            <Chip label="Yes, all of it" on={stay.paid === 'yes'} onPress={() => put({ paid: 'yes' })} />
            <Chip label="Not yet" on={stay.paid === 'no'} onPress={() => put({ paid: 'no' })} />
          </Pick>
          <Box label="Special levy" hint="An extra amount, for a new roof for example" value={stay.special} onChangeText={(special) => put({ special })} maxLength={100} placeholder="None" />
          <Pick label="What you legally hold" across={1}>
            {HOLDS.map((holds) => (
              <Chip key={holds} label={holds} on={stay.holds === holds} onPress={() => put({ holds })} />
            ))}
          </Pick>
          <Box label="Years left" value={stay.left} onChangeText={(left) => put({ left })} maxLength={60} placeholder="14 years, or no end date" />
          <Box label="What the transfer costs" hint="The resort’s office can tell you" value={stay.transfer} onChangeText={(transfer) => put({ transfer })} maxLength={60} placeholder="R2 600" />
          <Pick label="Who pays for the transfer">
            {PAYS.map((pays) => (
              <Chip key={pays} label={pays} on={stay.pays === pays} onPress={() => put({ pays })} />
            ))}
          </Pick>
        </>
      ) : null}

      <View style={[styles.sure, tried && !sure && styles.wrong]}>
        <Text style={styles.sureText}>It’s mine to sell. It isn’t a points club, or a week I placed with an exchange company.</Text>
        <Switch label="It’s mine to sell" on={sure} onChange={setSure} />
      </View>
      <Words>You and the buyer arrange the sale yourselves, through the resort’s office. {RULES.stays.listingPrice ? `Listing costs ${RULES.stays.listingPrice}. ` : ''}For now your listing is only on this phone, until the app has online accounts.</Words>
    </Page>
  );
}

const Pick = ({ label, across, children }: { label: string; across?: number; children: React.ReactNode }) => (
  <View style={{ marginTop: 22 }}>
    <Text style={styles.label}>{label}</Text>
    <View style={{ height: 10 }} />
    <SideBySide across={across} gap={8}>
      {children}
    </SideBySide>
  </View>
);

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: 12 },
  part: { gap: 10, marginTop: 24 },
  label: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.text },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  away: { position: 'absolute', right: 0, top: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: 'rgba(30,22,25,0.6)' },
  open: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 18, paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: Colors.hairline },
  sure: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 24, marginBottom: 14, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: 'transparent', backgroundColor: Colors.panel },
  wrong: { borderColor: '#FF8A78' },
  sureText: { flex: 1, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.text },
});
