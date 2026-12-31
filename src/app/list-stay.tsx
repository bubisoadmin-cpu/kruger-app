// List my week, one small step at a time. Everything is kept as you go, so you can stop halfway.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Chip, RoundButton, SideBySide, SignButton } from '@/components/buttons';
import { ask, tell } from '@/components/message';
import { Bar, Box, Page, Words } from '@/components/page';
import { StayPicture } from '@/components/stays/parts';
import { whenSafe } from '@/components/social/safe';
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
import { AREAS, emptyStay, HOLDS, KINDS, missing, PAYS, rand, saveStay, SEASONS, stays, UNSURE, type Stay } from '@/lib/stays';
import { chooseManyPhotos } from '@/lib/take-photo';

const STEPS = ['The resort', 'Your week', 'What you own', 'The levies', 'Price and transfer', 'Photos and words', 'Check it'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const numberIn = (text: string) => Number(text.replace(/\D/g, '').slice(0, 8)) || 0;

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
  const [step, setStep] = useState(0);
  const [tried, setTried] = useState(false);
  const [club, setClub] = useState<boolean | undefined>(old ? false : undefined);
  const [true_, setTrue] = useState(old?.state === 'live' || old?.state === 'paused');
  const [adding, setAdding] = useState(false);
  const gaps = missing(stay);
  const here = gaps.filter((one) => one.step === step);
  const wrong = (field: keyof Stay) => tried && here.some((one) => one.field === field);
  const put = (part: Partial<Stay>) => setStay((now) => ({ ...now, ...part }));
  const kinds = KINDS.filter((one) => one.on);

  if (!me || me.child)
    return (
      <Page title="List my week" home="/stays">
        <Words>{me ? 'Buying and selling is for grown-ups.' : 'Make your profile first, so buyers can see who they’re talking to.'}</Words>
        {me ? null : (
          <View style={{ marginTop: 20 }}>
            <SideBySide>
              <SignButton label="Make my profile" onPress={() => router.push('/account')} />
            </SideBySide>
          </View>
        )}
      </Page>
    );

  function keep(state: Stay['state']) {
    // What was seen on paper no longer counts once the facts change.
    const changed = old && (['resort', 'unit', 'week', 'holds', 'left', 'levy', 'paid', 'special'] as const).some((field) => old[field] !== stay[field]);
    const saved = saveStay({ ...stay, state, by: me!.id, ...(changed ? { checks: undefined } : null) });
    put({ id: saved });
    return saved;
  }
  function next() {
    if (step === 0 && club !== false) return tell(club ? 'This one can’t be listed here' : 'One question first', club ? 'Points clubs, and weeks you have placed with an exchange company, can’t be sold through Stays. Their own office can tell you how to leave or sell.' : 'Tell us whether it’s a points club, or placed with an exchange company.');
    if (here.length) {
      setTried(true);
      return tell('Not quite there yet', `Still to fill in: ${here.map((one) => one.label.toLowerCase().replace('i’m', 'I’m')).join(', ')}.`);
    }
    buzz();
    keep(stay.state);
    setTried(false);
    setStep(step + 1);
  }
  async function finish() {
    if (gaps.length) {
      setStep(gaps[0].step);
      setTried(true);
      return tell('A few things are missing', gaps.map((one) => one.label).join(', '));
    }
    if (!true_) return tell('One last thing', 'Please confirm that the week is yours and that what you wrote is true.');
    if (isProtected(stay.words)) return tell(PROTECT.title, 'Please don’t write about rhinos or pangolins in your listing. It helps keep them safe.');
    setAdding(true);
    const fresh = await Promise.all(stay.photos.filter((name) => old?.state !== 'live' || !old.photos.includes(name)).map((name) => photoUri(name)));
    await whenSafe(fresh, '', () => {
      const saved = keep('live');
      buzz('done');
      toast('Your week is up');
      router.dismissTo('/stays');
      router.push({ pathname: '/stay', params: { id: saved } });
    });
    setAdding(false);
  }
  async function addPhotos() {
    const chosen = (await chooseManyPhotos()).slice(0, 12 - stay.photos.length);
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
    dropPhoto(name);
    put({ photos: stay.photos.filter((one) => one !== name) });
  };
  const back = () => (step ? (setStep(step - 1), setTried(false)) : leave());
  const leave = () => {
    const begun = stay.resort || stay.address || stay.photos.length;
    if (stay.id && stay.state === 'draft') keep('draft');
    if (begun && !stay.id) ask('Keep what you have so far?', 'You’ll find it under My Stays. It isn’t up yet, so nobody else can see it.', 'Keep it', () => (keep('draft'), router.back()));
    else if (router.canGoBack()) router.back();
    else router.replace('/stays');
  };

  const size = Math.floor((Math.min(width - gutter * 2, 640) - 10) / 3);
  return (
    <Page
      key={step}
      title={STEPS[step]}
      home="/stays"
      right={<RoundButton icon="close" label="Stop for now" onPress={leave} />}
      foot={
        <SideBySide>
          <SignButton quiet label={step ? 'Back' : 'Not now'} onPress={back} />
          {step < STEPS.length - 1 ? <SignButton label="Next" onPress={next} /> : <SignButton disabled={adding} label={adding ? 'Checking the photos…' : old && old.state !== 'draft' ? 'Save' : 'Put it up'} onPress={finish} />}
        </SideBySide>
      }>
      <View style={styles.progress}>
        <Words>
          Step {step + 1} of {STEPS.length}
        </Words>
        <Bar part={(step + 1) / STEPS.length} />
      </View>

      {step === 0 ? (
        <>
          {RULES.stays.leastAge ? <Words>You have to be {RULES.stays.leastAge} or older to list a week.</Words> : null}
          {kinds.length > 1 ? (
            <Pick label="What would you like to do?">
              {kinds.map((one) => (
                <Chip key={one.kind} label={one.label} on={stay.kind === one.kind} onPress={() => put({ kind: one.kind })} />
              ))}
            </Pick>
          ) : null}
          <Pick label="Is it a points club, or a week you placed with an exchange company?">
            <Chip label="No, it’s a normal week" on={club === false} onPress={() => setClub(false)} />
            <Chip label="Yes" on={club} onPress={() => setClub(true)} />
          </Pick>
          <Box label="Name of the resort" wrong={wrong('resort')} value={stay.resort} onChangeText={(resort) => put({ resort })} maxLength={60} placeholder="As it’s written on your papers" />
          <Box label="Address" wrong={wrong('address')} value={stay.address} onChangeText={(address) => put({ address })} maxLength={140} placeholder="Road, town and province" />
          <Pick label="Area" wrong={wrong('area')} across={2}>
            {AREAS.map((area) => (
              <Chip key={area} label={area} on={stay.area === area} onPress={() => put({ area })} />
            ))}
          </Pick>
          <Box label="The unit" wrong={wrong('unit')} value={stay.unit} onChangeText={(unit) => put({ unit })} maxLength={80} placeholder="2-bedroom chalet, number 14" />
          <Pick label="How many people it sleeps" wrong={wrong('sleeps')} across={5}>
            {[2, 3, 4, 5, 6, 7, 8, 9, 10, 12].map((sleeps) => (
              <Chip key={sleeps} label={String(sleeps)} on={stay.sleeps === sleeps} onPress={() => put({ sleeps })} />
            ))}
          </Pick>
        </>
      ) : null}

      {step === 1 ? (
        <>
          <Box label="Week number" hint="From 1 to 53. It’s on your levy statement." wrong={wrong('week')} value={stay.week ? String(stay.week) : ''} onChangeText={(text) => put({ week: Math.min(53, numberIn(text)) })} keyboardType="number-pad" placeholder="27" />
          <Box label="The dates of the next one" wrong={wrong('dates')} value={stay.dates} onChangeText={(dates) => put({ dates })} maxLength={60} placeholder="Friday 2 to Friday 9 July" />
          <Pick label="The month it starts in" wrong={wrong('month')} across={4}>
            {MONTHS.map((name, index) => (
              <Chip key={name} label={name} on={stay.month === index + 1} onPress={() => put({ month: index + 1 })} />
            ))}
          </Pick>
          <Pick label="Season" hint="The resort decides this. Peak is usually the school holidays." wrong={wrong('season')}>
            {SEASONS.map((season) => (
              <Chip key={season} label={season} on={stay.season === season} onPress={() => put({ season })} />
            ))}
          </Pick>
        </>
      ) : null}

      {step === 2 ? (
        <>
          <Pick label="What you legally hold" hint="It’s on the paper you got when you bought it." wrong={wrong('holds')} across={1}>
            {HOLDS.map((holds) => (
              <Chip key={holds} label={holds} on={stay.holds === holds} onPress={() => put({ holds })} />
            ))}
          </Pick>
          {stay.holds === UNSURE ? <Words>That’s fine for now, but a buyer has to know. Ask the resort’s office, then come back. We keep what you filled in.</Words> : null}
          <Box label="How many years are left" wrong={wrong('left')} value={stay.left} onChangeText={(left) => put({ left })} maxLength={60} placeholder="14 years, until 2040. Or: no end date" />
        </>
      ) : null}

      {step === 3 ? (
        <>
          <Box label="Yearly levy, in rand" wrong={wrong('levy')} value={stay.levy ? String(stay.levy) : ''} onChangeText={(text) => put({ levy: numberIn(text) })} keyboardType="number-pad" placeholder="8500" />
          <Pick label="Is it paid up?" wrong={wrong('paid')}>
            <Chip label="Yes, all of it" on={stay.paid === 'yes'} onPress={() => put({ paid: 'yes' })} />
            <Chip label="Not yet" on={stay.paid === 'no'} onPress={() => put({ paid: 'no' })} />
          </Pick>
          <Pick label="Is there a special levy?" hint="An extra amount, for a new roof for example." wrong={wrong('special')}>
            <Chip label="No" on={stay.special === 'None'} onPress={() => put({ special: 'None' })} />
            <Chip label="Yes" on={Boolean(stay.special) && stay.special !== 'None'} onPress={() => stay.special === 'None' || !stay.special ? put({ special: ' ' }) : undefined} />
          </Pick>
          {stay.special && stay.special !== 'None' ? <Box label="How much, and what for" wrong={wrong('special')} value={stay.special.trimStart()} onChangeText={(special) => put({ special: special || ' ' })} maxLength={100} placeholder="R2 000 this year, for the new roof" /> : null}
        </>
      ) : null}

      {step === 4 ? (
        <>
          <Box label="Your asking price, in rand" hint="You decide. The app can’t tell you what a week is worth." wrong={wrong('price')} value={stay.price ? String(stay.price) : ''} onChangeText={(text) => put({ price: numberIn(text) })} keyboardType="number-pad" placeholder="45000" />
          <Box label="What the transfer costs" hint="Ask the resort’s office before you fill this in." wrong={wrong('transfer')} value={stay.transfer} onChangeText={(transfer) => put({ transfer })} maxLength={60} placeholder="R2 600" />
          <Pick label="Who pays for the transfer" wrong={wrong('pays')}>
            {PAYS.map((pays) => (
              <Chip key={pays} label={pays} on={stay.pays === pays} onPress={() => put({ pays })} />
            ))}
          </Pick>
        </>
      ) : null}

      {step === 5 ? (
        <>
          <View style={{ marginTop: 18, gap: 12 }}>
            <Words>Your own photos, of the unit itself. No logos or pictures from the resort’s website. The first one shows on the card.</Words>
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
              <SignButton quiet icon="images-outline" disabled={adding || stay.photos.length >= 12} label={adding ? 'Adding…' : 'Add photos'} onPress={addPhotos} />
            </SideBySide>
          </View>
          <Box label="Say something about it" hint="What do you like about your week? Leave out your phone number: people can write to you here." value={stay.words} onChangeText={(words) => put({ words })} multiline maxLength={600} placeholder="What you see from the deck, who it’s good for…" />
        </>
      ) : null}

      {step === 6 ? (
        <View style={styles.check}>
          <Text style={styles.name}>{stay.resort}</Text>
          <Words>
            {stay.unit}, sleeps {stay.sleeps}. Week {stay.week}, {stay.dates}.
          </Words>
          <Words>
            {stay.holds}. {stay.left}.
          </Words>
          <Words>Asking {rand(stay.price)}. Levy {rand(stay.levy)} a year, {stay.paid === 'yes' ? 'paid up' : 'not paid up yet'}. Special levy: {stay.special}. Transfer {stay.transfer}, paid by {stay.pays.toLowerCase()}.</Words>
          <Words>
            {stay.photos.length ? `${stay.photos.length} ${stay.photos.length === 1 ? 'photo' : 'photos'}.` : 'No photos. Listings with photos get many more questions.'}
          </Words>
          {gaps.length ? <Text style={styles.gaps}>Still missing: {gaps.map((one) => one.label.toLowerCase()).join(', ')}.</Text> : null}
          <View style={styles.sure}>
            <Text style={styles.sureText}>This week is mine to sell, and everything here is true</Text>
            <Switch label="This week is mine to sell, and everything here is true" on={true_} onChange={setTrue} />
          </View>
          <Words>It shows as “Listed by the owner”, and as not checked. You and the buyer arrange the sale yourselves, through the resort’s office. {RULES.stays.listingPrice ? `Listing costs ${RULES.stays.listingPrice}.` : ''}</Words>
          <Words>For now it’s only on this phone. Other people can see it once the app has online accounts.</Words>
        </View>
      ) : null}
    </Page>
  );
}

const Pick = ({ label, hint, wrong, across, children }: { label: string; hint?: string; wrong?: boolean; across?: number; children: React.ReactNode }) => (
  <View style={styles.pick}>
    <Text style={[styles.label, wrong && { color: '#FF9C8C' }]}>{label}</Text>
    {hint ? <Words>{hint}</Words> : null}
    <View style={{ height: 10 }} />
    <SideBySide across={across} gap={8}>
      {children}
    </SideBySide>
  </View>
);

const styles = StyleSheet.create({
  progress: { gap: 8, marginTop: 8 },
  pick: { marginTop: 22 },
  label: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.text },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  away: { position: 'absolute', right: 0, top: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: 'rgba(30,22,25,0.6)' },
  check: { marginTop: 20, gap: 12 },
  name: { fontFamily: Fonts.bold, fontSize: 24, lineHeight: 31, color: Colors.text },
  gaps: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 23, color: '#FF9C8C' },
  sure: { flexDirection: 'row', alignItems: 'center', gap: 16, marginVertical: 8, borderRadius: 16, padding: 16, backgroundColor: Colors.panel },
  sureText: { flex: 1, fontFamily: Fonts.medium, fontSize: 16.5, lineHeight: 23, color: Colors.text },
});
