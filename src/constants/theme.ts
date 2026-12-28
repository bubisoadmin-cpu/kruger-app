// Shared colours, type and spacing, so every screen looks like the same app.
// The yellow is the lettering on Kruger's road signs. Everything else is glass
// over the scenery, so the picture behind sets the mood of each screen.
export const Colors = {
  ink: '#1A1420', // text on yellow and on paper
  night: '#15101C', // shown for a moment before a scene has loaded
  text: '#FFFFFF',
  textSoft: 'rgba(255,255,255,0.84)',
  sign: '#FFC83D',
  glass: 'rgba(28,18,32,0.42)',
  glassStrong: 'rgba(28,18,32,0.58)',
  glassEdge: 'rgba(255,255,255,0.26)',
  hairline: 'rgba(255,255,255,0.16)',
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
