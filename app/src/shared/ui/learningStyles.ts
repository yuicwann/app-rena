import { StyleSheet } from 'react-native';

export const learningStyles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#fbf9f9' },
  content: { width: '100%', maxWidth: 680, alignSelf: 'center', padding: 20, paddingBottom: 36, gap: 24 },
  section: { gap: 12 },
  title: { fontSize: 28, lineHeight: 36, fontWeight: '800', color: '#1b1c1c' },
  heading: { fontSize: 20, lineHeight: 28, fontWeight: '800', color: '#1b1c1c' },
  body: { fontSize: 15, lineHeight: 23, color: '#4b4b4b' },
  label: { fontSize: 13, lineHeight: 19, fontWeight: '700', color: '#526049' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  panel: { padding: 16, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#dbdad9', borderRadius: 12, gap: 12 },
  success: { padding: 16, backgroundColor: '#eefce6', borderRadius: 12, gap: 8 },
  error: { color: '#a12318', fontSize: 15, lineHeight: 23 },
  primaryText: { color: '#1e5000' },
  option: { minHeight: 52, padding: 16, borderWidth: 1, borderColor: '#777777', borderRadius: 10, backgroundColor: '#ffffff' },
  selected: { borderColor: '#2b6c00', backgroundColor: '#eefce6', borderWidth: 2 },
  pressed: { opacity: 0.75 },
  divider: { borderTopWidth: 1, borderTopColor: '#dbdad9', paddingTop: 20, gap: 12 },
});
