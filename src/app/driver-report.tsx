// One report, in big letters, to read out while you phone SANParks.
import Ionicons from '@expo/vector-icons/Ionicons';
import { openURL } from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { RoundButton, SideBySide, SignButton } from '@/components/buttons';
import { tell } from '@/components/message';
import { Page, Words } from '@/components/page';
import { callPark } from '@/components/park-call';
import { OwnPhoto } from '@/components/photo';
import { toast } from '@/components/toast';
import { PARK_REPORTS } from '@/constants/park-reports';
import { Colors, Fonts } from '@/constants/theme';
import { dropReport, gpsOf, markTold, photoFiles, reports, reportText, rulesText, sharePhoto, shareReport, whenOf } from '@/lib/reports';

export default function DriverReportScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const report = reports.use().find((one) => one.id === id);
  const [tried, setTried] = useState(false); // phoned or shared it just now
  const [files, setFiles] = useState<File[]>([]);
  useEffect(() => {
    if (report?.photos.length) photoFiles(report).then(setFiles);
  }, [report]);

  if (!report)
    return (
      <Page title="Report" home="/driver-reports">
        <Words>This report isn’t here any more.</Words>
      </Page>
    );
  const remove = () => {
    const { undo, otherwise } = dropReport(report.id);
    toast('Report deleted', { undo, otherwise });
    if (router.canGoBack()) router.back();
    else router.replace('/driver-reports');
  };
  const call = () => {
    callPark();
    setTried(true);
  };
  const share = async () => {
    const result = await shareReport(report, files);
    if (result === 'copied') toast('Copied. Paste it in a message');
    if (result === 'failed') tell('Sharing isn’t possible here', `You can read it out to ${PARK_REPORTS.name} on ${PARK_REPORTS.phone}.`);
    if (result === 'opened' || result === 'copied') setTried(true);
  };
  const email = () => {
    openURL(`mailto:${PARK_REPORTS.email}?subject=${encodeURIComponent('Rules broken in Kruger')}&body=${encodeURIComponent(reportText(report))}`).catch(() => tell('Email isn’t possible here'));
    setTried(true);
  };

  return (
    <Page
      title={report.told ? 'Report' : `Now tell ${PARK_REPORTS.name}`}
      home="/driver-reports"
      right={
        <View style={styles.tools}>
          <RoundButton icon="pencil-outline" label="Change this report" onPress={() => router.push({ pathname: '/report-driver', params: { id: report.id } })} />
          <RoundButton icon="trash-outline" label="Delete this report" onPress={remove} />
        </View>
      }
      foot={
        <>
          <SideBySide>
            <SignButton icon="call" label="Phone" onPress={call} />
            {PARK_REPORTS.email ? <SignButton quiet icon="mail-outline" label="Email it" onPress={email} /> : null}
            <SignButton quiet icon="share-outline" label="Share" onPress={share} />
          </SideBySide>
        </>
      }>
      {report.told ? (
        <View style={styles.state}>
          <Ionicons name="checkmark-circle" size={24} color={Colors.leaf} />
          <Text style={styles.stateText}>You told {PARK_REPORTS.name}: {whenOf(report.told)}</Text>
        </View>
      ) : tried ? (
        <View style={styles.ask}>
          <Text style={styles.stateText}>Did you get it to {PARK_REPORTS.name}?</Text>
          <SideBySide>
            <SignButton quiet label="Not yet" onPress={() => setTried(false)} />
            <SignButton label="Yes" onPress={() => markTold(report.id, Date.now())} />
          </SideBySide>
        </View>
      ) : (
        <>
          <View style={styles.state}>
            <Ionicons name="time-outline" size={24} color={Colors.sign} />
            <Text style={styles.stateText}>{PARK_REPORTS.name} doesn’t have this yet</Text>
          </View>
          <Words>Phone {PARK_REPORTS.office} on {PARK_REPORTS.phone} and read this out. No signal? It stays here until you have some. You can also tell them at the next gate or camp.</Words>
        </>
      )}

      <Fact label="What">{rulesText(report)}</Fact>
      <Fact label="Number plate" big>{report.plate || 'Not seen'}</Fact>
      {report.car ? <Fact label="Car">{report.car}</Fact> : null}
      <Fact label="Where" more={gpsOf(report) && `GPS ${gpsOf(report)}`}>{report.place || 'Not known'}</Fact>
      <Fact label="When">{whenOf(report.at)}</Fact>
      {report.note ? <Fact label="Note">{report.note}</Fact> : null}
      {report.photos.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photos}>
          {report.photos.map((name) => (
            <Pressable key={name} accessibilityRole="imagebutton" accessibilityLabel="Share this photo" disabled={Platform.OS === 'web'} onPress={() => sharePhoto(name)}>
              <OwnPhoto name={name} style={styles.photo} contentFit="cover" />
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      {report.photos.length && Platform.OS !== 'web' ? <Words>Tap a photo to share it too.</Words> : null}
    </Page>
  );
}

const Fact = ({ label, big, more, children }: { label: string; big?: boolean; more?: string; children: string }) => (
  <View style={styles.fact}>
    <Text style={styles.label}>{label}</Text>
    <Text selectable style={[styles.value, big && styles.big]}>{children}</Text>
    {more ? <Text selectable style={styles.more}>{more}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  tools: { flexDirection: 'row', gap: 8 },
  state: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, marginBottom: 8 },
  stateText: { flex: 1, fontFamily: Fonts.medium, fontSize: 17, lineHeight: 23, color: Colors.text },
  ask: { gap: 14, marginTop: 14, marginBottom: 8, borderRadius: 18, padding: 16, backgroundColor: Colors.panel },
  fact: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  label: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  value: { fontFamily: Fonts.medium, fontSize: 19, lineHeight: 26, color: Colors.text },
  big: { fontFamily: Fonts.bold, fontSize: 30, lineHeight: 38, letterSpacing: 2, color: Colors.sign },
  more: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 22, color: Colors.textSoft },
  photos: { gap: 8, paddingTop: 16 },
  photo: { width: 220, height: 165, borderRadius: 14, backgroundColor: Colors.panel },
});
