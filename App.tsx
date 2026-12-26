import { type ComponentType, useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { useSharedValue } from "react-native-reanimated";
import { KeyboardAwareLegendList as V3Keyboard } from "list-v3/keyboard";
import { LegendList as V3 } from "list-v3/react-native";
import { KeyboardAwareLegendList as V3FixKeyboard } from "list-v3-fix/keyboard";
import { LegendList as V3Fix } from "list-v3-fix/react-native";
import { KeyboardAwareLegendList as V4Keyboard } from "list-v4/keyboard";
import { LegendList as V4 } from "list-v4/react-native";
import { KeyboardAwareLegendList as V4FixKeyboard } from "list-v4-fix/keyboard";
import { LegendList as V4Fix } from "list-v4-fix/react-native";
import { type Message, MESSAGES } from "./data";
import { RichRow, SimpleRow, TallRow } from "./rows";

type Row = ComponentType<{ item: Message }>;

const LISTS = {
  "3.10.0": { plain: V3, keyboard: V3Keyboard },
  "3.10.0 + fix": { plain: V3Fix, keyboard: V3FixKeyboard },
  "4.0.0-next.11": { plain: V4, keyboard: V4Keyboard },
  "4.0.0-next.11 + fix": { plain: V4Fix, keyboard: V4FixKeyboard },
} as const;
type Kind = "plain" | "keyboard";
const KINDS = (process.env.EXPO_PUBLIC_KINDS?.split(",") ?? ["plain", "keyboard"]) as Kind[];
const COMPOSER_HEIGHT = 90;
// Only the last rows in a plain view: what React Native needs to show this screen without a list.
const NO_LIST = "no list (last 8 rows)";
const MAJOR = process.env.EXPO_PUBLIC_MAJOR ?? "";
const VERSIONS = [NO_LIST, ...Object.keys(LISTS).filter((name) => name.startsWith(MAJOR))];
const ROWS: Record<string, Row> = { simple: SimpleRow, rich: RichRow, tall: TallRow };

const HOLD_MS = Number(process.env.EXPO_PUBLIC_HOLD ?? 1600);
const PAUSE_MS = 500;
const ROUNDS = Number(process.env.EXPO_PUBLIC_ROUNDS ?? 5);

type ChatProps = { version: string; row: Row; kind: Kind; onLoad: () => void };

function Chat({ version, row: RowComponent, kind, onLoad }: ChatProps) {
  const composerHeight = useSharedValue(COMPOSER_HEIGHT);
  if (version === NO_LIST) {
    return (
      <View style={[styles.noList, kind === "keyboard" && { paddingBottom: COMPOSER_HEIGHT }]}>
        {MESSAGES.slice(-8).map((item) => (
          <RowComponent key={item.id} item={item} />
        ))}
      </View>
    );
  }
  const list = {
    style: styles.fill,
    data: MESSAGES,
    keyExtractor: (item: Message) => item.id,
    renderItem: ({ item }: { item: Message }) => <RowComponent item={item} />,
    estimatedItemSize: 150,
    getItemType: (item: Message) => (item.id === MESSAGES[MESSAGES.length - 1].id ? "last" : "message"),
    initialScrollAtEnd: true,
    onLoad,
  };
  const lists = LISTS[version as keyof typeof LISTS];
  if (kind === "keyboard") {
    const List = lists.keyboard as typeof V4Keyboard;
    return <List {...list} contentInsetEndAdjustment={composerHeight} />;
  }
  const List = lists.plain as typeof V4;
  return <List {...list} />;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

export default function Root() {
  return (
    <KeyboardProvider>
      <App />
    </KeyboardProvider>
  );
}

function App() {
  const [kind, setKind] = useState<Kind>(KINDS[0]);
  const [open, setOpen] = useState<{ version: string; row: string; kind: Kind } | null>(null);
  const [started, setStarted] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const startedAt = useRef(0);

  const show = useCallback(async (version: string, row: string, kind: Kind) => {
    // The green bar is on screen before the list starts to render, so a video shows the start.
    setStarted(true);
    await nextFrame();
    await nextFrame();
    startedAt.current = performance.now();
    setOpen({ version, row, kind });
  }, []);
  const close = useCallback(() => {
    setOpen(null);
    setStarted(false);
  }, []);

  const runAll = useCallback(async () => {
    setLog([]);
    for (const kind of KINDS) {
      for (const row of process.env.EXPO_PUBLIC_ROWS?.split(",") ?? Object.keys(ROWS)) {
        for (let round = 0; round < ROUNDS; round++) {
          for (const version of VERSIONS) {
            await wait(PAUSE_MS);
            await show(version, row, kind);
            await wait(HOLD_MS);
            close();
          }
        }
      }
    }
    setLog((lines) => [...lines, "DONE"]);
  }, [close, show]);

  useEffect(() => {
    if (!process.env.EXPO_PUBLIC_AUTORUN) return;
    const timer = setTimeout(runAll, 2500);
    return () => clearTimeout(timer);
  }, [runAll]);

  return (
    <View style={styles.app}>
      <View style={[styles.startBar, started && styles.startBarOn]} />
      {open ? (
        <View style={styles.fill}>
          <Chat
            version={open.version}
            row={ROWS[open.row]}
            kind={open.kind}
            onLoad={() => {
              const ms = Math.round(performance.now() - startedAt.current);
              console.log(`onLoad ${open.kind} ${open.row} ${open.version} ${ms}`);
              setLog((lines) => [...lines, `${open.kind} · ${open.row} · ${open.version}: onLoad ${ms} ms`]);
            }}
          />
          {open.kind === "keyboard" && (
            <View style={styles.composer}>
              <Text>Composer</Text>
            </View>
          )}
        </View>
      ) : (
        <View style={styles.menu}>
          <Text style={styles.title}>Open a chat of {MESSAGES.length} rows at the end</Text>
          <Pressable
            style={styles.button}
            onPress={() => setKind(kind === "plain" ? "keyboard" : "plain")}
          >
            <Text>List: {kind === "plain" ? "LegendList" : "KeyboardAwareLegendList"} (tap to change)</Text>
          </Pressable>
          {Object.keys(ROWS).map((row) => (
            <View key={row} style={styles.group}>
              <Text style={styles.groupTitle}>{row} rows</Text>
              {VERSIONS.map((version) => (
                <Pressable
                  key={version}
                  style={styles.button}
                  onPress={async () => {
                    await show(version, row, kind);
                    await wait(HOLD_MS * 2);
                    close();
                  }}
                >
                  <Text>{version}</Text>
                </Pressable>
              ))}
            </View>
          ))}
          <Pressable style={styles.button} onPress={runAll}>
            <Text>Run all, {ROUNDS} rounds</Text>
          </Pressable>
          {log.slice(-6).map((line, i) => (
            <Text key={i}>{line}</Text>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: "#fff", paddingTop: 60, paddingBottom: 30 },
  fill: { flex: 1 },
  noList: { flex: 1, overflow: "hidden", justifyContent: "flex-end" },
  composer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: COMPOSER_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ffd8a8",
  },
  startBar: { height: 12, backgroundColor: "#fff" },
  startBarOn: { backgroundColor: "#00ff00" },
  menu: { flex: 1, padding: 16 },
  title: { fontSize: 17, fontWeight: "600" },
  group: { marginTop: 12 },
  groupTitle: { fontWeight: "600", marginBottom: 4 },
  button: { padding: 9, backgroundColor: "#eef", borderRadius: 8, marginBottom: 6 },
});
