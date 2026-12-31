// Shared colours, type and spacing, so every screen looks like the same app.
// The yellow is the lettering on Kruger's road signs, and is kept for the one thing you are most
// likely to want on a screen. Everything else is calm: photos, and flat panels in the red-brown of
// a Kruger evening.
import { Platform } from 'react-native';

export const Colors = {
  ink: '#241418', // text on yellow and on paper
  night: '#1E1619', // shown for a moment before a scene has loaded
  text: '#FFFBF6',
  textSoft: 'rgba(255,241,229,0.74)',
  sign: '#FFC44A',
  leaf: '#A9CF8B', // fresh marula leaves: open, done, going well
  wrong: '#FF9C8C', // something to put right
  ground: '#1E1619', // behind everything
  panel: '#2C2125', // a card or a box on the ground
  raised: '#3B2D32', // a quiet button, or something on top of a panel
  sheet: '#2F2429', // cards and boxes on top of everything
  glass: 'rgba(46,27,32,0.46)',
  glassStrong: 'rgba(32,22,26,0.78)',
  glassEdge: 'rgba(255,232,210,0.28)',
  hairline: 'rgba(255,232,210,0.13)',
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
