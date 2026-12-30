// An on/off switch, the same size everywhere. In a browser the standard one is too small to hit.
import { Platform, Switch as Plain } from 'react-native';

import { Colors } from '@/constants/theme';

export const Switch = ({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) => (
  <Plain
    accessibilityLabel={label}
    value={on}
    onValueChange={onChange}
    trackColor={{ true: Colors.sign, false: '#5A5055' }}
    thumbColor="#FFFFFF"
    {...{ activeThumbColor: '#FFFFFF' }}
    style={Platform.OS === 'web' && { height: 30, width: 60 }}
  />
);
