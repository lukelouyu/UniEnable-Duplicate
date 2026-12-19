// UniEnabler theme, measured from the Figma file "UniEnabler 2.0 · Home explorations" (v12).
// Use these colours (C), fonts (F), sizes (SIZE) and styles (S) on every screen,
// so the app looks like the design. See startingkit/design/README.md, section 7.
import { StyleSheet } from 'react-native';

// ---------- Fonts ----------
// Figma uses Atkinson Hyperlegible, a font made to be easy to read for people with low vision.
// In React Native, each weight is its own font file, so use F.bold or F.regular
// instead of fontWeight.
export const F = {
  regular: 'AtkinsonHyperlegible_400Regular',
  bold: 'AtkinsonHyperlegible_700Bold'
};

// ---------- Colours ----------
// Every text colour here passes WCAG AA contrast on its background (checked).
export const C = {
  ink: '#10233F',          // main text, headings
  muted: '#475970',        // second-line text (times, places, "Must do · Due today")
  primary: '#194BBD',      // main buttons, links, selected things, icons
  primaryLight: '#E1EBFF', // light blue buttons ("Open chat"), selected chip
  tile: '#E4EEFF',         // Home tiles and the selected tab (Figma "01 · Home")
  background: '#F6F9FF',   // the screen behind everything
  paper: '#FFFFFF',        // cards, the bottom tab bar
  border: '#CEDCF1',       // card outlines
  chipBorder: '#C9D7ED',   // outline of a chip that is NOT selected
  inputBorder: '#687B94',  // outline of text boxes (darker, so people can find them)
  success: '#07594D',      // "On", "Open now", "Quiet"
  successLight: '#D7F6ED',
  warning: '#714400',      // "Moderate"
  warningLight: '#FFF0CD',
  danger: '#8C3027',       // "Loud", "Closed", errors
  dangerLight: '#FCE1DE',
  logoBlue: '#215FC1',     // logo only
  logoTeal: '#5ED2B7',     // logo only
  tomato: '#C62828',       // the focus timer's header box (white text on it passes AA)
  // Old names, kept so the old screens still work. They now point at Figma colours.
  blue: '#194BBD', blueLight: '#E1EBFF',
  purple: '#194BBD', purpleLight: '#E1EBFF',
  amber: '#714400', amberLight: '#FFF0CD'
};

// ---------- Sizes ----------
export const SIZE = {
  screenPadding: 20,  // space at the left and right of every screen
  gap: 12,            // space between cards
  tapMin: 48,         // nothing you can tap is shorter than this
  tabBarHeight: 98,   // Figma "01 · Home" navigation bar
  tabIcon: 28,
  phraseIcon: 74
};

// ---------- Ready-made styles ----------
export const S = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: C.background },
  scroll: { paddingHorizontal: SIZE.screenPadding, paddingTop: 16, paddingBottom: 28, gap: 16 },

  // Text
  h1: { fontFamily: F.bold, fontSize: 30, lineHeight: 38, color: C.ink },      // screen title: "Talk", "Today's Plan"
  h2: { fontFamily: F.bold, fontSize: 24, lineHeight: 30, color: C.ink },      // section: "Do next"
  h3: { fontFamily: F.bold, fontSize: 20, lineHeight: 26, color: C.ink },      // card title: "Study session"
  body: { fontFamily: F.regular, fontSize: 18, lineHeight: 26, color: C.ink },
  muted: { fontFamily: F.regular, fontSize: 16, lineHeight: 22, color: C.muted }, // "Must do · Due today"
  small: { fontFamily: F.regular, fontSize: 15, lineHeight: 20, color: C.muted },
  eyebrow: { fontFamily: F.bold, fontSize: 16, lineHeight: 20, color: C.primary },
  label: { fontFamily: F.bold, fontSize: 18, lineHeight: 24, color: C.ink },
  // A form section's heading: the same gap above every section on the add screens.
  section: { fontFamily: F.bold, fontSize: 18, lineHeight: 24, color: C.ink, marginTop: 16 },
  bigMessage: { fontFamily: F.bold, fontSize: 40, lineHeight: 48, color: C.ink }, // "I need assistance." full screen

  // Boxes
  card: { backgroundColor: C.paper, borderRadius: 16, padding: 16, gap: 6, minHeight: 74 },
  phraseCard: {
    backgroundColor: C.paper, borderRadius: 20, borderWidth: 1.5, borderColor: C.border,
    minHeight: 188, padding: 12, alignItems: 'center', justifyContent: 'center', gap: 10
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  divider: { height: 1, backgroundColor: C.border },
  field: {
    minHeight: 52, borderRadius: 12, borderWidth: 1.5, borderColor: C.inputBorder, backgroundColor: C.paper,
    paddingHorizontal: 14, paddingVertical: 12, color: C.ink, fontFamily: F.regular, fontSize: 18
  },

  // Buttons
  button: { minHeight: 54, paddingHorizontal: 18, borderRadius: 16, justifyContent: 'center', alignItems: 'center', backgroundColor: C.primary },
  buttonText: { fontFamily: F.bold, fontSize: 20, color: '#FFFFFF' },
  buttonSoft: { minHeight: 48, paddingHorizontal: 16, borderRadius: 14, justifyContent: 'center', alignItems: 'center', backgroundColor: C.primaryLight },
  buttonSoftText: { fontFamily: F.bold, fontSize: 18, color: C.primary },
  textButton: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 },
  textButtonText: { fontFamily: F.bold, fontSize: 18, color: C.primary },

  // Chips (Today / Tomorrow / 7 days)
  chip: { minHeight: 49, paddingHorizontal: 16, borderRadius: 13, borderWidth: 2, borderColor: C.chipBorder, backgroundColor: C.paper, alignItems: 'center', justifyContent: 'center' },
  chipSelected: { borderColor: C.primary, backgroundColor: C.primaryLight },
  chipText: { fontFamily: F.bold, fontSize: 17, color: C.primary },

  // Bottom tab bar. min sizes, not fixed ones, so the bar grows with the largest text instead of cutting it off.
  // Figma "01 · Home": bar 98 tall, tabs 72 tall from 10 down, 14 in from the left and 12 from the right.
  tabBar: { minHeight: SIZE.tabBarHeight, backgroundColor: C.paper, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingLeft: 14, paddingRight: 12, paddingTop: 10, paddingBottom: 16 },
  tab: { minHeight: 72, flexShrink: 1, paddingHorizontal: 8, paddingTop: 7, paddingBottom: 6, borderRadius: 18, alignItems: 'center', gap: 5 },
  tabSelected: { backgroundColor: C.tile },
  tabText: { fontFamily: F.bold, fontSize: 18, lineHeight: 22, color: C.ink, textAlign: 'center' },
  tabTextSelected: { color: C.primary },

  // Notices
  banner: { borderRadius: 12, padding: 12, gap: 4, backgroundColor: C.warningLight },
  bannerText: { fontFamily: F.regular, fontSize: 16, lineHeight: 22, color: C.warning }
});
