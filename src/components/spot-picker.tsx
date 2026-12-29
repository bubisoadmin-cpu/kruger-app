// Point out a place: slide the map until the marker in the middle is on the spot.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef } from 'react';
import { Modal, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RoundButton, SignButton } from '@/components/buttons';
import { Glass } from '@/components/glass';
import { ParkMap, type MapHandle } from '@/components/park-map';
import { tell } from '@/components/message';
import { Colors, Fonts } from '@/constants/theme';
import { insidePark, nearestRoad, PLACES, type Point } from '@/lib/geo';
import { getSettings } from '@/lib/settings';

export function SpotPicker({ start, what = 'it', onPick, onClose }: { start?: Point; what?: string; onPick: (point: Point) => void; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const map = useRef<MapHandle>(null);
  const camp = PLACES.find((place) => place.name === getSettings().camp) ?? PLACES[0];

  function pick() {
    const point = map.current!.center();
    if (!insidePark(point) && !nearestRoad(point, 30)) return tell('That’s outside the park', 'Slide the map until the marker is on the spot where you saw it.');
    onPick(point);
  }

  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.fill}>
        <ParkMap ref={map} width={width} height={height} start={{ at: start ?? camp, scale: start ? 0.16 : 0.08 }} />
        <View style={[styles.marker, { left: width / 2 - 24, top: height / 2 - 46 }]}>
          <Ionicons name="location" size={48} color={Colors.sign} style={styles.shadow} />
        </View>
        <View style={[styles.top, { top: insets.top + 12 }]}>
          <RoundButton icon="chevron-back" label="Back" onPress={onClose} />
          <Glass strong radius={22} style={styles.words}>
            <Text style={styles.text}>Slide the map until the marker is where you saw {what}</Text>
          </Glass>
        </View>
        <View style={[styles.side, { bottom: insets.bottom + 110 }]}>
          <RoundButton icon="add" label="Zoom in" onPress={() => map.current?.zoom(2)} />
          <RoundButton icon="remove" label="Zoom out" onPress={() => map.current?.zoom(0.5)} />
        </View>
        <View style={[styles.bottom, { bottom: insets.bottom + 24 }]}>
          <SignButton wide icon="checkmark" label="It was here" onPress={pick} />
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#1A1214', overflow: 'hidden' },
  marker: { position: 'absolute', pointerEvents: 'none' },
  shadow: { textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 8 },
  top: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', alignItems: 'center', gap: 10 },
  words: { flex: 1, paddingHorizontal: 16, paddingTop: 13, paddingBottom: 10 },
  text: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 21, color: Colors.text },
  side: { position: 'absolute', right: 20, gap: 10 },
  bottom: { position: 'absolute', left: 20, right: 20, maxWidth: 480 },
});
