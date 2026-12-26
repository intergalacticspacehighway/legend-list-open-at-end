> AI-generated: this app, its README and the measurements were made with Claude Code.

# LegendList: `initialScrollAtEnd` on Android and iOS

This app opens a chat of 200 rows at the end. It compares:

| Name in the app | What it is |
| --- | --- |
| no list | The last 8 rows in a plain `View`. This is the time React Native needs without a list. |
| 3.10.0 | `@legendapp/list` 3.10.0 |
| 3.10.0 + fix | v3 with the fix (`vendor/*.tgz`, built from LegendApp/legend-list#686 at c1badda7) |
| 4.0.0-next.11 | `@legendapp/list` 4.0.0-next.11 |
| 4.0.0-next.11 + fix | v4 with the fix (`vendor/*.tgz`, built from `main` at bcedb04e) |

Each version runs as `LegendList` and as `KeyboardAwareLegendList` with a 90 dp composer.

The rows are `simple`, `rich` (about what a markdown chat row has) and `tall` (rich rows with 8 times more text, and a short last row). `estimatedItemSize` is always 150.

It shows these problems:

1. **Late first frame (3.10.0 and 4.0.0-next.11).** The rows are ready, but they stay hidden for several frames.
2. **Too many rows (3.10.0).** With the tall rows, the list mounts many rows that never show.
3. **Wrong end (4.0.0-next.11 on Android).** `LegendList` with the simple rows stops 40 dp above the end and stays there.

## Run

```sh
npm install
npx expo run:android --variant release
npx expo run:ios --configuration Release
```

Use a release build. Tap a version to open the chat with it. The first button changes between the two list types.

The green bar turns on two frames before the list starts to render. To measure, record the screen and count the time from the green bar to the magenta bar.

Build options:

- `EXPO_PUBLIC_AUTORUN=1` runs all versions when the app starts.
- `EXPO_PUBLIC_MAJOR=3` or `4` keeps only that major version.
- `EXPO_PUBLIC_ROWS=tall` runs only these rows. The names are `simple`, `rich` and `tall`.
- `EXPO_PUBLIC_HOLD=7000` keeps each list open for 7 s. The tall rows need this on a slow phone.

## Results

Release builds. Each time is the median from the green bar to the visible last row.

### v3

Lava LZG414 at 90 Hz, 3 openings, tall rows 2 openings:

| | 3.10.0 | 3.10.0 + fix | no list |
| --- | --- | --- | --- |
| `LegendList`, simple rows | 241 ms | **105 ms** | 69 ms |
| `LegendList`, rich rows | 513 ms | **288 ms** | 344 ms |
| `LegendList`, tall rows | 7.4 s | **1.1 s** | 5.8 s |
| `KeyboardAwareLegendList`, simple rows | 254 ms | **165 ms** | 53 ms |
| `KeyboardAwareLegendList`, rich rows | 541 ms | **292 ms** | 344 ms |
| `KeyboardAwareLegendList`, tall rows | 6.0 s | **1.1 s** | 5.6 s |

iPhone 15 Pro Max at 120 Hz, 3 openings:

| | 3.10.0 | 3.10.0 + fix | no list |
| --- | --- | --- | --- |
| `LegendList`, simple rows | 58 ms | **33 ms** | 25 ms |
| `LegendList`, rich rows | 83 ms | **58 ms** | 58 ms |
| `LegendList`, tall rows | 167 ms | **67 ms** | 125 ms |
| `KeyboardAwareLegendList`, simple rows | 67 ms | **58 ms** | 25 ms |
| `KeyboardAwareLegendList`, rich rows | 100 ms | **58 ms** | 67 ms |
| `KeyboardAwareLegendList`, tall rows | 183 ms | **75 ms** | 133 ms |

`KeyboardAwareLegendList` with tall rows on the Lava, real speed:

![3.10.0 and the fix, tall rows](media/v3-tall.gif)

`KeyboardAwareLegendList` with rich rows on the Lava, 10 times slower:

![3.10.0 and the fix](media/v3-keyboard.gif)

### v4

Lava LZG414 at 90 Hz, 4 openings, before the tall rows were added:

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
