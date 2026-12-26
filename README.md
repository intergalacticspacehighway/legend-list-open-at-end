> AI-generated: this app, its README and the measurements were made with Claude Code.

# LegendList: `initialScrollAtEnd` on Android

This app opens a chat of 200 rows at the end. It compares:

| Name in the app | What it is |
| --- | --- |
| no list | The last 8 rows in a plain `View`. This is the time React Native needs without a list. |
| 3.10.0 | `@legendapp/list` 3.10.0 |
| 3.10.0 + fix | v3 with the fix (`vendor/*.tgz`, built from the `v3` branch at bc4a7b4d) |
| 4.0.0-next.11 | `@legendapp/list` 4.0.0-next.11 |
| 4.0.0-next.11 + fix | v4 with the fix (`vendor/*.tgz`, built from `main` at bcedb04e) |

Each version runs as `LegendList` and as `KeyboardAwareLegendList` with a 90 dp composer.

It shows two problems on Android:

1. **Late first frame (3.10.0 and 4.0.0-next.11).** The rows are ready, but they stay hidden for several frames.
2. **Wrong end (4.0.0-next.11).** `LegendList` with the simple rows stops 40 dp above the end and stays there.

## Run

```sh
npm install
npx expo run:android --variant release
```

Use a release build. Tap a version to open the chat with it. The first button changes between the two list types.

The green bar turns on two frames before the list starts to render. To measure, record the screen and count the time from the green bar to the magenta bar.

Build options:

- `EXPO_PUBLIC_AUTORUN=1` runs all versions when the app starts.
- `EXPO_PUBLIC_MAJOR=3` or `4` keeps only that major version.

## Results

Release build, Lava LZG414 at 90 Hz, 4 openings each. Each time is the median from the green bar to the visible last row. The v3 and v4 tables come from separate runs.

### v3

| | 3.10.0 | 3.10.0 + fix | no list |
| --- | --- | --- | --- |
| `LegendList`, simple rows | 184 ms | **96 ms** | 66 ms |
| `LegendList`, rich rows | 508 ms | **344 ms** | 356 ms |
| `KeyboardAwareLegendList`, simple rows | 257 ms | **139 ms** | 52 ms |
| `KeyboardAwareLegendList`, rich rows | 538 ms | **394 ms** | 354 ms |

`KeyboardAwareLegendList` with rich rows, 10 times slower:

![3.10.0 and the fix](media/v3-keyboard.gif)

### v4

| | 4.0.0-next.11 | 4.0.0-next.11 + fix | no list |
| --- | --- | --- | --- |
| `LegendList`, simple rows | 133 ms, then 40 dp above the end | **78 ms** | 73 ms |
| `LegendList`, rich rows | 452 ms | **332 ms** | 353 ms |
| `KeyboardAwareLegendList`, simple rows | 249 ms | **132 ms** | 53 ms |
| `KeyboardAwareLegendList`, rich rows | 540 ms | **360 ms** | 334 ms |

`KeyboardAwareLegendList` with rich rows, 10 times slower:

![4.0.0-next.11 and the fix](media/keyboard.gif)

Final position of `LegendList` with simple rows. The magenta bar is the end of the last row:

![Final position](media/simple-end.png)
