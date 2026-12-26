> AI-generated: this app, its README and the measurements were made with Claude Code.

# LegendList v4: `initialScrollAtEnd` on Android

This app opens a chat of 200 rows at the end. It compares:

- the last 8 rows in a plain `View`, without a list (reference)
- `@legendapp/list` 3.10.0
- `@legendapp/list` 4.0.0-next.11
- `@legendapp/list` 4.0.0-next.11 with a fix (`vendor/*.tgz`, built from `main` at bcedb04e)

Each version runs as `LegendList` and as `KeyboardAwareLegendList` with a 90 dp composer.

It shows two problems on Android with 4.0.0-next.11:

1. **Late first frame.** The rows are ready, but they stay hidden for several frames.
2. **Wrong end.** `LegendList` with the simple rows stops 40 dp above the end and stays there.

`KeyboardAwareLegendList`, 10 times slower:

![4.0.0-next.11 and the fix](media/keyboard.gif)

Final position of `LegendList` with simple rows. The magenta bar is the end of the last row:

![Final position](media/simple-end.png)

## Run

```sh
npm install
npx expo run:android --variant release
```

Use a release build. Tap a version to open the chat with it. The first button changes between the two list types.

The green bar turns on two frames before the list starts to render. To measure, record the screen and count the time from the green bar to the magenta bar.

To run all versions when the app starts, build with `EXPO_PUBLIC_AUTORUN=1`.

## Results

Release build, Lava LZG414 at 90 Hz, 4 openings each, median time from the green bar to the visible last row:

| | `LegendList`, simple | `LegendList`, rich | `KeyboardAware`, simple | `KeyboardAware`, rich |
| --- | --- | --- | --- | --- |
| no list | 73 ms | 353 ms | 53 ms | 334 ms |
| 3.10.0 | 170 ms | 504 ms | 255 ms | 537 ms |
| 4.0.0-next.11 | 133 ms, then 40 dp above the end | 452 ms | 249 ms | 540 ms |
| **with the fix** | **78 ms** | **332 ms** | **132 ms** | **360 ms** |
