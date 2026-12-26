import { StyleSheet, Text, View } from "react-native";
import { type Message, MESSAGES } from "./data";

const LAST = MESSAGES.length - 1;

/** One view and one text. */
export function SimpleRow({ item }: { item: Message }) {
  return (
    <View style={styles.row}>
      <Text style={styles.text}>
        #{item.index} {item.text}
      </Text>
      {item.index === LAST && <View style={styles.lastMarker} />}
    </View>
  );
}

/** About what a chat row with markdown has: avatar, styled spans, a code block and action buttons. */
export function RichRow({ item }: { item: Message }) {
  const parts = item.text.split(" ");
  return (
    <View style={styles.row}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{item.mine ? "M" : "A"}</Text>
        </View>
        <Text style={styles.name}>{item.mine ? "Me" : "Assistant"}</Text>
        <Text style={styles.time}>#{item.index}</Text>
      </View>
      <Text style={styles.text}>
        {parts.map((word, i) => (
          <Text key={i} style={i % 7 === 0 ? styles.bold : i % 11 === 0 ? styles.inlineCode : undefined}>
            {word}{" "}
          </Text>
        ))}
      </Text>
      {item.code && (
        <View style={styles.code}>
          {item.code.split("\n").map((line, i) => (
            <Text key={i} style={styles.codeText}>
              {line}
            </Text>
          ))}
        </View>
      )}
      <View style={styles.actions}>
        {["Copy", "Share", "Retry", "Fork"].map((label) => (
          <View key={label} style={styles.action}>
            <View style={styles.icon} />
            <Text style={styles.actionText}>{label}</Text>
          </View>
        ))}
      </View>
      {item.index === LAST && <View style={styles.lastMarker} />}
    </View>
  );
}

/** Rows much taller than `estimatedItemSize`, and a short last row, such as a status line. */
export function TallRow({ item }: { item: Message }) {
  return item.index === LAST ? (
    <SimpleRow item={{ ...item, text: "" }} />
  ) : (
    <RichRow item={{ ...item, text: `${item.text} `.repeat(8) }} />
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 16, paddingVertical: 10 },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  avatar: { width: 24, height: 24, borderRadius: 12, backgroundColor: "#dbe4ff", alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 12 },
  name: { fontWeight: "600", marginLeft: 8, flex: 1 },
  time: { color: "#888", fontSize: 12 },
  text: { fontSize: 15, lineHeight: 21 },
  bold: { fontWeight: "700" },
  inlineCode: { fontFamily: "monospace", backgroundColor: "#eee" },
  code: { backgroundColor: "#f4f4f5", borderRadius: 8, padding: 10, marginTop: 8 },
  codeText: { fontFamily: "monospace", fontSize: 12 },
  actions: { flexDirection: "row", marginTop: 8 },
  action: { flexDirection: "row", alignItems: "center", marginRight: 14 },
  icon: { width: 12, height: 12, borderRadius: 3, borderWidth: 1, borderColor: "#888", marginRight: 4 },
  actionText: { fontSize: 12, color: "#666" },
  lastMarker: { height: 24, marginTop: 10, backgroundColor: "#ff00ff" },
});
