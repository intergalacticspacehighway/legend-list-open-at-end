import { type ComponentRef, type ReactNode, useEffect, useRef, useState } from "react";
import { Keyboard, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { KeyboardProvider, KeyboardStickyView } from "react-native-keyboard-controller";
import { LinearTransition, useSharedValue } from "react-native-reanimated";
import { LegendList as Main } from "list-main/react-native";
import { AnimatedLegendList as AnimatedMain } from "list-main/reanimated";
import { KeyboardAwareLegendList as KeyboardMain } from "list-main/keyboard";
import { LegendList as FixAndroid } from "list-android/react-native";
import { LegendList as FixGlide } from "list-glide/react-native";
import { LegendList as FixIos } from "list-ios/react-native";
import { KeyboardAwareLegendList as KeyboardFix } from "list-keyboard/keyboard";
import { AnimatedLegendList as AnimatedFix } from "list-rows/reanimated";

const HEADER = 107;
type Item = { id: string; height: number; lines?: number };
type CaseProps = { fixed: boolean; report: (result: string) => void };
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Where a native view really is on the screen. The list cannot influence this. */
function createScreen() {
  const views = new Map<string, ComponentRef<typeof View>>();
  const track = (id: string) => (view: ComponentRef<typeof View> | null) => {
    if (view) views.set(id, view);
    return () => {
      if (views.get(id) === view) views.delete(id);
    };
  };
  const measure = (id: string) =>
    new Promise<{ top: number; bottom: number } | undefined>((done) => {
      const view = views.get(id);
      if (!view) return done(undefined);
      view.measureInWindow((_x, y, _w, height) => done({ bottom: y + height, top: y }));
    });
  return { measure, track };
}
type Screen = ReturnType<typeof createScreen>;
const useScreen = () => useState(createScreen)[0];
const COLORS = ["#dbeafe", "#dcfce7", "#fef3c7", "#fce7f3"];
function Row({ item, screen, last }: { item: Item; last?: boolean; screen: Screen }) {
  const index = Number(item.id.replace(/\D/g, ""));
  return (
    <View
      collapsable={false}
      ref={screen.track(item.id)}
      style={[styles.row, { backgroundColor: COLORS[index % 4], minHeight: item.height }]}
    >
      <Text style={styles.rowText}>
        {item.id} ({item.lines ? `${item.lines} lines` : `${item.height} px`})
      </Text>
      {Array.from({ length: item.lines ?? 0 }, (_, i) => (
        <Text key={i} style={styles.line}>
          reply line {i + 1}
        </Text>
      ))}
      {last && <Text style={styles.last}>LAST ROW</Text>}
    </View>
  );
}
/** The gap between the end of the last row and the end of the list. 0 is correct. */
async function endGap(screen: Screen, id: string, covered = 0) {
  const [list, row] = await Promise.all([screen.measure("list"), screen.measure(id)]);
  if (!list) return "no list";
  if (!row) return "FAIL: the last row is not mounted";
  const gap = Math.round(row.bottom - list.bottom + covered);
  return Math.abs(gap) <= 1 ? "OK: the last row is at the end" : `FAIL: the last row ends ${gap} px ${gap > 0 ? "below" : "above"} the list's end`;
}

/** 1. iOS: a new chat below a translucent header must follow its first reply. */
function NewChat({ fixed, report }: CaseProps) {
  const List = fixed ? FixIos : Main;
  const screen = useScreen();
  const [data, setData] = useState<Item[]>([]);
  useEffect(() => {
    let live = true;
    (async () => {
      await wait(1000);
      if (live) setData([{ height: 60, id: "question 0" }]);
      await wait(700);
      for (let lines = 1; lines <= 60 && live; lines++) {
        setData([{ height: 60, id: "question 0" }, { height: 60, id: "reply 1", lines }]);
        await wait(60);
      }
      await wait(700);
      if (live) report(await endGap(screen, "reply 1"));
    })();
    return () => {
      live = false;
    };
  }, [report, screen]);
  return (
    <View collapsable={false} ref={screen.track("list")} style={styles.fill}>
      <List
        alignItemsAtEnd
        contentInset={{ bottom: 0, left: 0, right: 0, top: Platform.OS === "ios" ? HEADER : 0 }}
        contentInsetAdjustmentBehavior="never"
        data={data}
        estimatedItemSize={100}
        keyExtractor={(item) => item.id}
        maintainScrollAtEnd
        maintainScrollAtEndThreshold={0}
        renderItem={({ item }) => <Row item={item} last={item.id === "reply 1"} screen={screen} />}
        style={styles.fill}
      />
      {Platform.OS === "ios" && (
        <View style={styles.header}>
          <Text style={styles.headerText}>translucent header</Text>
        </View>
      )}
    </View>
  );
}

const HEIGHTS = [42, 73, 139, 32, 43, 4803, 126, 42, 701, 999];
const LATE = HEIGHTS.map((height, i): Item => ({ height, id: `message ${i}` }));
/** Keep the JS thread busy, as an app does while it renders the rest of a screen. */
function busy(ms: number) {
  const until = performance.now() + ms;
  const block = () => {
    const end = performance.now() + 150;
    while (performance.now() < end);
    if (performance.now() < until) setTimeout(block, 4);
  };
  setTimeout(block, 0);
}
/**
 * 2. Android: a chat whose messages load after the list has mounted must open at its end.
 * Watch the screen: on main it stays blank after the messages have mounted.
 */
function LateRows({ fixed, report }: CaseProps) {
  const List = fixed ? FixAndroid : Main;
  const screen = useScreen();
  const [data, setData] = useState<Item[]>([]);
  useEffect(() => {
    let live = true;
    (async () => {
      await wait(800);
      if (!live) return;
      setData(LATE);
      busy(900);
      await wait(2000);
      if (live) report(await endGap(screen, "message 9"));
    })();
    return () => {
      live = false;
    };
  }, [report, screen]);
  return (
    <View collapsable={false} ref={screen.track("list")} style={styles.fill}>
      <List
        alignItemsAtEnd
        data={data}
        estimatedItemSize={100}
        initialScrollAtEnd
        keyExtractor={(item) => item.id}
        maintainScrollAtEnd
        maintainVisibleContentPosition
        renderItem={({ item }) => <Row item={item} last={item.id === "message 9"} screen={screen} />}
        style={styles.fill}
      />
    </View>
  );
}

const THREADS = Array.from({ length: 30 }, (_, i): Item => ({ height: i % 3 === 2 ? 110 : 56, id: `thread ${i + 1}` }));
/** 3. iOS and Android: rows must keep their heights when an item is inserted above them. */
function Insert({ fixed, report }: CaseProps) {
  const List = fixed ? AnimatedFix : AnimatedMain;
  const screen = useScreen();
  const [data, setData] = useState(THREADS);
  useEffect(() => {
    let live = true;
    (async () => {
      await wait(1500);
      if (live) setData([{ height: 56, id: "thread 0" }, ...THREADS]);
      await wait(2000);
      if (!live) return;
      const shown: (Awaited<ReturnType<typeof screen.measure>>)[] = [];
      for (let i = 0; i < 9; i++) shown.push(await screen.measure(`thread ${i}`));
      const wrong = shown.flatMap((row, i) => {
        const above = shown[i - 1];
        const gap = row && above ? Math.round(row.top - above.bottom) : 0;
        return Math.abs(gap) > 1 ? [`thread ${i} ${gap > 0 ? `has a ${gap} px gap above it` : `covers ${-gap} px of the row above it`}`] : [];
      });
      report(wrong.length ? `FAIL: ${wrong.join(", ")}` : "OK: every row starts where the row above it ends");
    })();
    return () => {
      live = false;
    };
  }, [report, screen]);
  return (
    <View collapsable={false} ref={screen.track("list")} style={styles.fill}>
      <List
        data={data}
        estimatedItemSize={60}
        extraData={data}
        itemLayoutAnimation={LinearTransition}
        keyExtractor={(item: Item) => item.id}
        renderItem={({ item }: { item: Item }) => <Row item={item} screen={screen} />}
        style={styles.fill}
      />
    </View>
  );
}

const CHAT = Array.from({ length: 40 }, (_, i): Item => ({ height: 90, id: `message ${i}` }));
const ADDED = 14;
/** 4. iOS and Android: an animated scroll to the end must reach it while messages arrive. */
function AnimatedEnd({ fixed, report }: CaseProps) {
  const List = fixed ? FixGlide : Main;
  const screen = useScreen();
  const list = useRef<ComponentRef<typeof Main>>(null);
  const [data, setData] = useState(CHAT);
  const last = `message ${CHAT.length + ADDED - 1}`;
  useEffect(() => {
    let live = true;
    (async () => {
      await wait(1000);
      if (live) void list.current?.scrollToEnd({ animated: true });
      for (let i = 0; i < ADDED && live; i++) {
        await wait(130);
        setData((rows) => [...rows, { height: 90, id: `message ${rows.length}` }]);
      }
      await wait(2500);
      if (live) report(await endGap(screen, last));
    })();
    return () => {
      live = false;
    };
  }, [last, report, screen]);
  return (
    <View collapsable={false} ref={screen.track("list")} style={styles.fill}>
      <List
        data={data}
        estimatedItemSize={90}
        keyExtractor={(item) => item.id}
        maintainScrollAtEnd
        ref={list as never}
        renderItem={({ item }) => <Row item={item} last={item.id === last} screen={screen} />}
        style={styles.fill}
      />
    </View>
  );
}

const COMPOSER = 90;
const FOOTER = 100;
const WORK = Array.from({ length: 30 }, (_, i): Item => ({ height: 90, id: `message ${i}` }));
/**
 * 5. Android: a chat must stay at its end when you send a message with the keyboard open.
 * The send closes the keyboard, folds the last answer, and starts a reply. The JS thread is busy.
 */
function SendWithKeyboard({ fixed, report }: CaseProps) {
  const List = fixed ? KeyboardFix : KeyboardMain;
  const screen = useScreen();
  const inset = useSharedValue(COMPOSER);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [data, setData] = useState(WORK);
  useEffect(() => {
    let live = true;
    (async () => {
      await wait(1200);
      input.current?.focus();
      await wait(2000);
      if (!live) return;
      Keyboard.dismiss();
      const sent = [...WORK, { height: 60, id: "message 30" }];
      setData(sent);
      busy(1200);
      await wait(200);
      // The rows of the last answer fold into one row.
      const folded = [...sent.slice(0, 18), { height: 40, id: "message 29" }, sent[30]];
      for (let lines = 1; lines <= 30 && live; lines++) {
        setData([...folded, { height: 60, id: "reply 31", lines }]);
        await wait(60);
      }
      await wait(1500);
      if (live) report(await endGap(screen, "reply 31", COMPOSER));
    })();
    return () => {
      live = false;
    };
  }, [report, screen]);
  return (
    <View collapsable={false} ref={screen.track("list")} style={styles.fill}>
      <List
        alignItemsAtEnd
        contentInsetEndAdjustment={inset}
        data={data}
        estimatedItemSize={90}
        initialScrollAtEnd
        keyExtractor={(item: Item) => item.id}
        keyboardOffset={FOOTER}
        maintainScrollAtEnd
        maintainScrollAtEndThreshold={0}
        maintainVisibleContentPosition
        renderItem={({ item }: { item: Item }) => <Row item={item} last={item.id === "reply 31"} screen={screen} />}
        style={styles.fill}
      />
      <KeyboardStickyView offset={{ closed: 0, opened: FOOTER }} style={styles.composer}>
        <TextInput placeholder="composer" ref={input} style={styles.input} />
      </KeyboardStickyView>
    </View>
  );
}

const CASES: { name: string; run: (props: CaseProps) => ReactNode }[] = [
  { name: "1. New chat below a header (iOS)", run: NewChat },
  { name: "2. Messages load late (Android)", run: LateRows },
  { name: "3. Insert with itemLayoutAnimation", run: Insert },
  { name: "4. Animated scroll to a growing end", run: AnimatedEnd },
  { name: "5. Send with the keyboard open (Android)", run: SendWithKeyboard },
];

export default function App() {
  return (
    <KeyboardProvider>
      <Cases />
    </KeyboardProvider>
  );
}

function Cases() {
  const [open, setOpen] = useState<{ fixed: boolean; index: number }>();
  const [result, setResult] = useState("");
  const show = (index: number, fixed: boolean) => {
    setResult("");
    setOpen({ fixed, index });
  };
  if (!open)
    return (
      <View style={styles.menu}>
        <Text style={styles.title}>LegendList v4 fixes</Text>
        {CASES.map(({ name }, index) => (
          <View key={name} style={styles.choice}>
            <Text style={styles.name}>{name}</Text>
            <View style={styles.buttons}>
              <Pressable accessibilityLabel={`Case ${index + 1} main`} onPress={() => show(index, false)} style={styles.button}>
                <Text>main</Text>
              </Pressable>
              <Pressable accessibilityLabel={`Case ${index + 1} fix`} onPress={() => show(index, true)} style={styles.button}>
                <Text>this fix</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </View>
    );
  const Case = CASES[open.index].run;
  return (
    <View style={styles.fill}>
      <Case fixed={open.fixed} key={`${open.index}${open.fixed}`} report={setResult} />
      <View style={styles.footer}>
        <Pressable accessibilityLabel="Back" onPress={() => setOpen(undefined)}>
          <Text style={styles.version}>{open.fixed ? "WITH THE FIX" : "MAIN b21366c6"} (tap to go back)</Text>
        </Pressable>
        <Text accessibilityLabel={`Result ${result}`} style={[styles.result, result.startsWith("FAIL") && styles.fail, result.startsWith("OK") && styles.ok]}>
          {result || "running…"}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: "center", backgroundColor: "#e5e7eb", borderRadius: 8, flex: 1, padding: 14 },
  buttons: { flexDirection: "row", gap: 10 },
  choice: { gap: 8 },
  composer: { backgroundColor: "#ffedd5", bottom: 0, height: COMPOSER, justifyContent: "center", left: 0, padding: 12, position: "absolute", right: 0 },
  fail: { color: "#dc2626" },
  fill: { backgroundColor: "#fff", flex: 1 },
  footer: { backgroundColor: "#111827", gap: 4, minHeight: FOOTER, padding: 12, paddingBottom: 34 },
  header: { backgroundColor: "#ffffffcc", height: HEADER, justifyContent: "flex-end", left: 0, padding: 12, position: "absolute", right: 0, top: 0 },
  headerText: { fontSize: 16, fontWeight: "600", textAlign: "center" },
  input: { backgroundColor: "#fff", borderRadius: 8, padding: 12 },
  last: { backgroundColor: "#7c3aed", bottom: 0, color: "#fff", fontWeight: "700", padding: 4, position: "absolute", right: 0 },
  line: { fontSize: 14, height: 20 },
  menu: { flex: 1, gap: 12, padding: 20, paddingTop: 50 },
  name: { fontSize: 15 },
  ok: { color: "#22c55e" },
  result: { color: "#fff", fontSize: 15, fontWeight: "600" },
  row: { borderBottomColor: "#9ca3af", borderBottomWidth: 1, padding: 10 },
  rowText: { fontSize: 15, fontWeight: "600" },
  title: { fontSize: 22, fontWeight: "700" },
  version: { color: "#fff", fontSize: 13 },
});
