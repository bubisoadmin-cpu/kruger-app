// Your own reports about rule breakers. Only you can see them.
import { router } from 'expo-router';
import { View } from 'react-native';

import { SideBySide, SignButton } from '@/components/buttons';
import { Line, Page, Words } from '@/components/page';
import { whenText } from '@/components/when';
import { PARK_REPORTS } from '@/constants/park-reports';
import { reports, rulesText } from '@/lib/reports';

export default function DriverReportsScreen() {
  const all = reports.use();
  return (
    <Page
      title="Your reports"
      home="/report-driver"
      foot={
        <SideBySide>
          <SignButton icon="add" label="Report a driver" onPress={() => router.push('/report-driver')} />
        </SideBySide>
      }>
      <Words>{all.length ? 'Only you can see these.' : 'Nothing here. Saw someone speeding, or out of their car? You can report it.'}</Words>
      <View style={{ marginTop: 10 }}>
        {all.map((report) => (
          <Line
            key={report.id}
            icon={report.told ? 'checkmark-circle-outline' : 'time-outline'}
            title={[report.plate, rulesText(report)].filter(Boolean).join(': ')}
            text={`${whenText(report.at)}. ${report.told ? `You told ${PARK_REPORTS.name}` : `${PARK_REPORTS.name} doesn’t have it yet`}`}
            onPress={() => router.push({ pathname: '/driver-report', params: { id: report.id } })}
          />
        ))}
      </View>
    </Page>
  );
}
