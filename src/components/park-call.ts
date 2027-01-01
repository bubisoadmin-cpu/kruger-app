// Opens the phone with the number for rule breakers and emergencies already filled in.
import { openURL } from 'expo-linking';

import { tell } from '@/components/message';
import { PARK_REPORTS } from '@/constants/park-reports';

export const callPark = () => {
  openURL(`tel:${PARK_REPORTS.phone.replace(/[^\d+]/g, '')}`).catch(() => tell('Calling isn’t possible here', `The number is ${PARK_REPORTS.phone}.`));
};
