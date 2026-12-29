// Jump to the end of a list that loads a page of 100 rows in onEndReached, and count the pages it loads.
// Copy this file to example-web/tests/ in a legend-list checkout and run it from the package root:
//   bun install && bun install --cwd example-web
//   node example-web/tests/paged-jump.mjs
// Set PLAYWRIGHT_MODULE if Playwright is not installed there. Set SHOT to a path for a picture.
import { createRequire } from "node:module";
import { resolve } from "node:path";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright");
const require = createRequire(import.meta.url);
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
        const PAGE = 100, LAST = 30;
        function App() {
            const [pages, setPages] = React.useState(1);
            const data = React.useMemo(() => Array.from({ length: pages * PAGE }, (_, i) => i), [pages]);
            React.useEffect(() => { window.pages = pages; }, [pages]);
            return <LegendList data={data} estimatedItemSize={28} keyExtractor={String}
                onEndReached={() => { if (pages < LAST) setTimeout(() => setPages(pages + 1), window.delay); }} onEndReachedThreshold={0.5}
                renderItem={({ item }) => <div className="row" style={{ height: 28 }}>row {item + 1}</div>} style={{ height: 216, width: 300 }} />;
        }
        window.start = (delay) => { window.delay = delay; createRoot(document.querySelector("main")).render(<App />); };`,
        loader: "jsx",
        resolveDir: process.cwd(),
    },
    write: false,
});

const browser = await chromium.launch();
await Promise.all(
    [15, 200].flatMap((delay) =>
        ["scrollbar jump", "End key", "mouse wheel"].map(async (how) => {
            const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { height: 300, width: 340 } });
            await page.setContent("<style>body{margin:16px;font:14px sans-serif}.row{box-sizing:border-box;border-bottom:1px solid #999;padding:4px;background:#dbeafe}#s{margin-top:10px;font-weight:600}</style><main></main><div id=s></div>");
            await page.addScriptTag({ content: outputFiles[0].text });
            await page.evaluate((ms) => start(ms), delay);
            await page.waitForTimeout(400);
            await page.evaluate(() => {
                window.list = [...document.querySelectorAll("main *")].find((node) => node.scrollHeight > node.clientHeight + 100 && /auto|scroll/.test(getComputedStyle(node).overflowY));
                list.tabIndex = 0;
                list.focus();
            });
            if (how === "scrollbar jump") await page.evaluate(() => { list.scrollTop = list.scrollHeight; });
            else if (how === "End key") await page.keyboard.press("End");
            else {
                await page.mouse.move(100, 100);
                for (let i = 0; i < 8; i++) {
                    await page.mouse.wheel(0, 600);
                    await page.waitForTimeout(50);
                }
            }
            await page.waitForTimeout(1500);
            const [top, pages] = await page.evaluate(() => [Math.round(list.scrollTop), window.pages]);
            console.log(`${how}, ${delay} ms per page: ${pages} pages loaded, now at ${top} px`);
            if (process.env.SHOT && how === "scrollbar jump" && delay === 15) {
                await page.evaluate((text) => { document.querySelector("#s").textContent = text; }, `${process.env.LABEL ?? ""} ${pages} pages loaded, at ${top} px`);
                await page.screenshot({ path: process.env.SHOT });
            }
            await page.close();
        }),
    ),
);
await browser.close();
