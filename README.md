# LegendList v4 fixes: before and after

This branch shows five native defects of LegendList v4 (`main` at `b21366c6`) and their fixes. The scripts in `web/` show two more, in a browser. Each case has two buttons: **main** and **this fix**. The app measures the native views and prints `OK` or `FAIL` at the bottom of the screen.

| Case | Platform | `main` | With the fix |
| --- | --- | --- | --- |
| 1. New chat below a header | iOS | FAIL: the last row ends 632 px below the list's end | OK |
| 2. Messages load late | Android | The screen stays blank for 230–270 ms after the messages arrive | About 30 ms |
| 3. Insert with `itemLayoutAnimation` | iOS, Android | FAIL: rows overlap and leave gaps of 54 px | OK |
| 4. Animated scroll to a growing end | iOS, Android | FAIL: the last row is not mounted | OK |
| 5. Send with the keyboard open | Android | FAIL in most runs: the chat jumps to its first messages | OK |

Case 2 ends at the correct position on both builds. Look at the time before the messages show, or record the screen.

## Run it

```sh
git clone -b v4-fixes https://github.com/intergalacticspacehighway/legend-list-open-at-end
cd legend-list-open-at-end
npm install
npx expo run:ios --configuration Release
npx expo run:android --variant release
```

Case 5 depends on time. Run it a few times on `main`. It needs an on-screen keyboard. On an emulator, turn on "Show on-screen keyboard" for the physical keyboard.

Set the Android animation scales to 1 for case 4. A slower scale gives the list more time for each step.

## The packages in `vendor/`

Expo 58, React Native 0.88.2, Reanimated 4.7.1. Each package is the output of `bun run build` and `npm pack` in `dist/`:

| Package | Source |
| --- | --- |
| `list-main.tgz` | `LegendApp/legend-list` `main` at `b21366c6` |
| `list-ios.tgz` | `fix/v4-ios-new-chat-follow` |
| `list-android.tgz` | `fix/v4-android-late-rows` |
| `list-rows.tgz` | `fix/v4-row-heights-layout-animation` |
| `list-glide.tgz` | `fix/v4-animated-end-retry` |
| `list-keyboard.tgz` | `fix/v4-android-keyboard-close` |

The branches are in <https://github.com/intergalacticspacehighway/legend-list>. To test another build, replace the file in `vendor/`, delete `node_modules/list-*` and `package-lock.json`, and run `npm install`.

## Pictures

`main` is on the left. The fix is on the right.

Case 1:

![New chat below a header](media/ios-new-chat.png)

Case 2, six times slower than real time:

![Messages load late](media/android-late-messages.gif)

Case 3:

![Insert with itemLayoutAnimation](media/insert-layout-animation.png)

Case 4:

![Animated scroll to a growing end](media/animated-end.png)

Case 5, before the send, then `main`, then the fix:

![Send with the keyboard open](media/android-send-keyboard.png)

## Web: a scrollbar jump to the end of a paged list

Run `web/paged-jump.mjs` from `example-web/tests/` in a checkout of `legend-list`. The first lines of the script tell you how. On `main`, a jump loads all 30 pages of the test. With `fix/v4-web-jump-end`, it loads one more page and keeps its position.

![A jump to the end of a paged list](media/web-paged-jump.png)

## Web: a reply that arrives above a typing row

Run `web/typing-slide.mjs` from `example-web/tests/` in a checkout of `legend-list`. The first lines of the script tell you how. On `main`, the list jumps 160 px in one frame. With `fix/v4-web-follow-slide`, it slides.

![A reply above a typing row, five times slower than real time](media/web-typing-slide.gif)
