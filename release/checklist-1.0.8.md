# 1.0.8: what's left before it reaches anyone

`spike/app.json` is bumped to `version` 1.0.8, `versionCode` 9, and the
signing plugin's fixture and digests moved with it (the two version lines and
nothing else). `latest.json` is **not** touched yet, and stays that way until
step 4, after the APK is published. The steps follow `release/README.md`.

What changed since 1.0.7 is small and JS or one Kotlin line each: saves go to
`Pictures/Twitwa/` instead of the root of `DCIM/` (PR #19), Save's wording,
and the waiting pill moved into context (PR #18). No new dependency, no new
permission, no build setting.

## 1. Build and verify

```
cd spike && npx expo prebuild -p android --clean
node plugins/withAndroidSize.test.mjs      # 88 after a prebuild
node plugins/withReleaseSigning.test.mjs   # 38 after a prebuild
node plugins/withDebugSuffix.test.mjs      # 18 after a prebuild
cd android && TWITWA_KEYSTORE_PROPERTIES=/path/to/keystore.properties ./gradlew assembleRelease
cd .. && bash tools/verify-apk.sh
```

Check the APK says `versionCode` 9 and `versionName` 1.0.8, the permissions
are unchanged from 1.0.7 (`WRITE_EXTERNAL_STORAGE` and
`READ_EXTERNAL_STORAGE` only with `maxSdkVersion`), and the size is within a
few kilobytes of 1.0.7's 16,349,881 bytes. Record the size in the README.

## 2. Device pass, on the release build, installed over 1.0.7

**Saving into the album (PR #19)**
- [ ] Save a card: the notice says "Saved to the Twitwa album", and View opens the card.
- [ ] `adb shell ls /sdcard/Pictures/Twitwa` lists the card; nothing new lands in `/sdcard/DCIM`.
- [ ] The gallery shows a **Twitwa** album holding it. In Google Photos, note where it shows: Library > Photos on device, and whether it reaches the main feed.
- [ ] Cards saved by 1.0.7 are still in `DCIM/`, untouched.
- [ ] Save as JPEG: the file in `Pictures/Twitwa` is `.jpg`.
- [ ] Save the same card again: the dialog title reads "Already saved". Save again lands a second copy in the album.
- [ ] Save twice within one second: both land, no pending row is left.
- [ ] **Android 9 or older, if you can:** the first Save asks for storage, Allow saves into `Pictures/Twitwa` and View opens it.

**Waiting pictures (PR #18)**
- [ ] Share 3 screenshots in, then Close the first: on the start screen the count sits inside the welcome panel, below the hint, and Choose screenshot is the only filled button.
- [ ] On a card with pictures waiting: the pill with a count badge sits at the card's top-right, opposite Close, on a Surface fill; tapping it opens the next one. The row under the card holds only the notice and its View.
- [ ] Open Crop: the pill goes with Close and comes back on Done. With an update on offer, the banner starts below the pill.
- [ ] During a Save the pill is dimmed and does nothing.
- [ ] Largest font size: the pill's words are cut short, never slide under Close; TalkBack still reads the whole sentence.
- [ ] TalkBack reads the pill as "2 screenshots waiting".

**From the device pass (PR #21)**
- [ ] The welcome panel is centred on a wide phone.
- [ ] A card from a screenshot taken on this phone has no grey dash at its top (the crop log says row 91, not 89, on a Pixel 6 Pro).
- [ ] More: the three labels start in one column.
- [ ] Style: Done in Signal, Reset in grey; Match/Paper/Ink, the tones and the custom row in the same columns.

**Nothing else moved**
- [ ] Share and Copy still work; `adb logcat` shows no `FATAL`, `AndroidRuntime`, `TwitwaOut` or `ERR_OUT_*` errors.

## 3. Publish the APK

```
gh release create v1.0.8 /path/to/twitwa-1.0.8.apk \
  --target <the commit whose app.json says 1.0.8> \
  --title "Twitwa 1.0.8" --notes-file release/notes-1.0.8.md \
  -R B-ismark/Twitwa
```

## 4. Only now, `latest.json`

Set `versionCode` 9, `versionName` "1.0.8", the v1.0.8 URL and the APK's
`sha256`. For `notes`, use this text (383 characters; the reader's limit is 500):

> Saved cards now go into their own Twitwa album instead of in with your camera photos, and the notice after Save tells you where. Screenshots waiting their turn now wait at the top of the card, opposite Close. No more faint line from the clock at the top of a card, a tidier Style sheet, and a centred welcome screen on wide phones. Needs a 64-bit phone. Installs over 1.0.1 to 1.0.7.

Then run `cd spike && node tools/check-release-manifest.mjs`, commit, and
follow README steps 6 and 7: verify the published asset, then watch the update
banner on a phone holding 1.0.7.
