# Hearthguard for Mac

A native macOS app (SwiftUI + WKWebView) that runs Hearthguard in its own window, fully offline.

## Quick install (no Xcode needed)

In Terminal:

```sh
git clone https://github.com/ludwiglim88/hearthguard ~/hearthguard
bash ~/hearthguard/macos/build-app.sh
```

This builds the app (with Xcode if you have it, otherwise the Command Line Tools), installs it to `~/Applications/Hearthguard.app` and opens it. Run the script again after `git pull` to update.

## Run it from Xcode

1. Open `macos/Hearthguard.xcodeproj` in Xcode 15 or later (macOS 13 Ventura or later).
2. Choose the **Hearthguard** scheme and **My Mac**, then press **Run** (⌘R).

The "Copy game files" build step copies the game from the repository root (`index.html`, `*.js`, `m3d/`) into the app bundle, so any change to the game is picked up on the next build.

## Make a standalone app

In Xcode: **Product → Archive → Distribute App → Copy App**, then move `Hearthguard.app` to `/Applications`. It is signed to run locally; to share it with other Macs, set your own Team under *Signing & Capabilities* and notarize it.

## How it works

- Game files are served from the app bundle through a private `hearthguard://` scheme, so nothing is downloaded at runtime (the Google Fonts title font is fetched when online and falls back to a system font when offline).
- Your village save (localStorage) is mirrored to `~/Library/Application Support/Hearthguard/save.json`, so it survives app updates.
- **Game → Reload Game** (⌘R) restarts the game; the window supports full screen.
- Right-click → Inspect Element opens Web Inspector for debugging.
