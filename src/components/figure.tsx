// A 3D figure you can turn with your finger (or the mouse).
// It slides a window over a sheet of 36 pictures of the model, so it looks as good as a
// studio render, works with no signal and stays smooth on older phones.
import { Image } from 'expo-image';
import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDecay,
  withTiming,
} from 'react-native-reanimated';

import { Figures, type FigureName } from '@/constants/art';

const FRAMES = 36;
const COLUMNS = 6;

type Props = {
  name: FigureName;
  size: number;
  // Lets the figure stand on the tile below it instead of floating above.
  standing?: boolean;
};

export function Figure({ standing, ...props }: Props) {
  return (
    <View style={standing && { marginBottom: -props.size * 0.2 }}>
      <Turntable {...props} />
    </View>
  );
}

function Turntable({ name, size }: Props) {
  const focused = useIsFocused();
  const figure = Figures[name];

  // Only the screen you are looking at keeps the big picture sheet in memory.
  if (!focused) {
    return <Image source={figure.still} style={{ width: size, height: size }} />;
  }
  return <Spinner name={name} size={size} />;
}

function Spinner({ name, size }: Props) {
  const figure = Figures[name];
  const reducedMotion = useReducedMotion();
  // How far the figure has turned, counted in pictures. 0 is its best side.
  const turn = useSharedValue(reducedMotion ? 0 : -14);
  const start = useSharedValue(0);

  useEffect(() => {
    // It turns to face you once, when the screen opens.
    turn.set(withTiming(0, { duration: 1700, easing: Easing.out(Easing.cubic) }));
  }, [turn]);

  const perPixel = FRAMES / (size * 1.6);
  const pan = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .failOffsetY([-14, 14])
    .onStart(() => {
      start.set(turn.get());
    })
    .onUpdate((event) => {
      turn.set(start.get() + event.translationX * perPixel);
    })
    .onEnd((event) => {
      if (!reducedMotion) {
        turn.set(withDecay({ velocity: event.velocityX * perPixel, deceleration: 0.995 }));
      }
    });

  const sheet = useAnimatedStyle(() => {
    const frame = ((Math.round(turn.get()) % FRAMES) + FRAMES) % FRAMES;
    return {
      transform: [
        { translateX: -(frame % COLUMNS) * size },
        { translateY: -Math.floor(frame / COLUMNS) * size },
      ],
    };
  });

  return (
    <GestureDetector gesture={pan}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${figure.label}. Drag sideways to turn it.`}
        style={[styles.window, { width: size, height: size }]}>
        <Animated.View style={[{ width: size * COLUMNS, height: size * COLUMNS }, sheet]}>
          <Image
            source={figure.spin}
            placeholder={null}
            allowDownscaling={false}
            draggable={false}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  window: {
    overflow: 'hidden',
    ...Platform.select({ web: { cursor: 'grab' } as object }),
  },
});
