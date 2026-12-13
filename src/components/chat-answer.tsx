import { StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';
import { AppText as Text } from './app-text';

// Renders paired ** markers as bold text and leaves every other character as written.
function formatBold(line: string) {
  return line.split(/\*\*([^*\s](?:[^*]*[^*\s])?)\*\*/).map((part, index) => index % 2 ? <Text key={index} style={styles.bold}>{part}</Text> : part);
}

// Displays bold, bullets and numbered steps as native text; HTML and links are never interpreted.
export function ChatAnswer({ text, style }: { text: string; style?: StyleProp<TextStyle> }) {
  const lines = text.split(/\r?\n/);
  return <View>{lines.map((line, index) => {
    if (!line.trim()) return null;
    const spacing = index > 0 && (lines[index - 1].trim() ? styles.nextLine : styles.nextBlock);
    const item = line.match(/^\s*([-*•]|\d{1,3}\.)\s+(\S.*)$/);
    if (!item) return <Text key={index} selectable style={[style, spacing]}>{formatBold(line)}</Text>;
    // Written step numbers are kept so the display never renumbers a procedure.
    return <View key={index} style={[styles.item, spacing]}>
      <Text style={[style, styles.marker]}>{/\d/.test(item[1]) ? item[1] : '•'}</Text>
      <Text selectable style={[style, styles.itemText]}>{formatBold(item[2])}</Text>
    </View>;
  })}</View>;
}

const styles = StyleSheet.create({
  bold: { fontWeight: '700' },
  nextLine: { marginTop: 4 },
  nextBlock: { marginTop: 12 },
  item: { flexDirection: 'row' },
  marker: { minWidth: 24 },
  itemText: { flex: 1, minWidth: 0 },
});
