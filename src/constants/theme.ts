// Shared colours, type and spacing, so every screen looks like the same app.
// The yellow is the lettering on Kruger's road signs. Everything else is glass
// over the photo, tinted with the red-brown of a Kruger evening.
import { Platform } from 'react-native';

export const Colors = {
  ink: '#241418', // text on yellow and on paper
  night: '#1D1418', // shown for a moment before a scene has loaded
  text: '#FFFBF6',
  textSoft: 'rgba(255,241,229,0.86)',
  sign: '#FFC44A',
  leaf: '#A9CF8B', // fresh marula leaves: open, done, going well
  ground: '#241A1F', // screens without a photo, see dusk.tsx
  sheet: '#3A2830', // cards and boxes on top of everything
  glass: 'rgba(46,27,32,0.46)',
  glassStrong: 'rgba(44,26,31,0.72)',
  glassEdge: 'rgba(255,232,210,0.28)',
  hairline: 'rgba(255,232,210,0.18)',
  paper: '#FBF6EA',
  paperSoft: '#6A5F58',
};

// Overpass is drawn from highway road signs. One family, used from very heavy to regular.
export const Fonts = {
  display: 'Overpass_900Black',
  bold: 'Overpass_700Bold',
  medium: 'Overpass_600SemiBold',
  body: 'Overpass_400Regular',
  italic: 'Overpass_400Regular_Italic',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const MaxContentWidth = 1120;

// Browsers draw a white box around a text field you're typing in. The blinking cursor is enough.
export const NoRing = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;
