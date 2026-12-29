// A chat with a "Typing…" last row gets a new reply. Print what each frame paints while the list goes to its end.
// Copy this file to example-web/tests/ in a legend-list checkout and run it from the package root:
//   bun install && bun install --cwd example-web
//   node example-web/tests/typing-slide.mjs
// Set PLAYWRIGHT_MODULE if Playwright is not installed there. Set LIST_ENTRY to test another source.
import { createRequire } from "node:module";
import { resolve } from "node:path";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright");
const require = createRequire(resolve("example-web/tests/typing-slide.mjs"));
const esbuild = createRequire(require.resolve("tsup"))("esbuild");
const entry = resolve(process.env.LIST_ENTRY || "src/experimental/react.ts");

const { outputFiles } = await esbuild.build({
    alias: { react: resolve("example-web/node_modules/react"), "react-dom": resolve("example-web/node_modules/react-dom") },
    bundle: true,
    define: { __DEV__: "false", "process.env.NODE_ENV": '"production"' },
    format: "iife",
    stdin: {
        contents: `
        import * as React from "react";
        import { createRoot } from "react-dom/client";
        import { LegendList } from ${JSON.stringify(entry)};
        const old = Array.from({ length: 12 }, (_, i) => ({ id: "m" + i, text: "Message " + (i + 1), size: 60 }));
        const tall = { id: "tall", text: "A reply taller than the screen", size: 700 };
        const short = { id: "short", text: "A short reply", size: 60 };
        const reply = { id: "new", text: "New reply", size: 160 };
        const typing = { id: "typing", text: "Typing\u2026", size: 32 };
        function App({ last, withTyping }) {
            const [added, add] = React.useState(false);
            window.add = () => add(true);
            const data = [...old, last === "tall" ? tall : short, ...(added ? [reply] : []), ...(withTyping ? [typing] : [])];
            return <LegendList data={data} estimatedItemSize={60} initialScrollAtEnd keyExtractor={(item) => item.id}
                maintainScrollAtEnd={{ animated: true }} maintainVisibleContentPosition ref={(ref) => { if (ref) window.list = ref; }}
                renderItem={({ item }) => <div className={"row " + item.id} style={{ height: item.size }}>{item.text}</div>}
                style={{ height: 400, width: 300 }} />;
        }
        window.start = (last, withTyping) => createRoot(document.querySelector("main")).render(<App last={last} withTyping={withTyping} />);
        window.run = () => new Promise((done) => {
            const node = list.getScrollableNode();
            const from = node.scrollTop;
            const frames = [];
            const tick = () => {
                frames.push([node.scrollTop - from, node.scrollHeight - node.clientHeight - node.scrollTop, list.getState().isFollowingEnd]);
                if (frames.length < 60) requestAnimationFrame(tick);
                else done(frames);
            };
            add();
            requestAnimationFrame(tick);
        });`,
        loader: "jsx",
        resolveDir: process.cwd(),
    },
    write: false,
});

const css = "body{margin:16px;font:14px sans-serif}main>div{outline:2px solid #555}.row{box-sizing:border-box;border-bottom:1px solid #999;padding:6px;background:#dbeafe}.tall{background:repeating-linear-gradient(#dcfce7 0 50px,#bbf7d0 50px 100px)}.new{background:#fde68a}.typing{background:#eee;color:#555}#s{margin-top:12px;font-weight:600}";
const browser = await chromium.launch();
for (const [label, last, withTyping] of [
    ["tall reply + typing row", "tall", true],
    ["short reply + typing row", "short", true],
    ["tall reply, no typing row", "tall", false],
]) {
    const page = await browser.newPage({ viewport: { height: 480, width: 340 } });
    await page.setContent(`<style>${css}</style><main></main><div id=s></div>`);
    await page.addScriptTag({ content: outputFiles[0].text });
    await page.evaluate(([a, b]) => start(a, b), [last, withTyping]);
    await page.waitForTimeout(1500);
    const frames = await page.evaluate(() => run());
    const jump = Math.max(...frames.map(([y], i) => y - (i ? frames[i - 1][0] : 0)));
    const moving = frames.filter(([y, left]) => y > 0 && left > 1);
    const wrong = moving.filter(([, , following]) => !following).length;
    console.log(`${label}: ${Math.round(frames.at(-1)[0])} px to the end, largest step ${Math.round(jump)} px, ` +
        `${moving.length} frames in motion, isFollowingEnd false in ${wrong}`);
    if (process.env.RAW) console.log(JSON.stringify(frames.slice(0, 25).map(([y, l, f]) => [Math.round(y), Math.round(l), f])));
    await page.close();
}
await browser.close();
