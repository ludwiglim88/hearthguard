#!/bin/bash
# Builds Hearthguard.app and installs it to ~/Applications, then opens it.
# Uses Xcode if installed, otherwise the Command Line Tools (swiftc).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/macos/build"
APP="$OUT/Hearthguard.app"
rm -rf "$OUT"; mkdir -p "$OUT"

if xcodebuild -version >/dev/null 2>&1; then
  echo "Building with Xcode…"
  if xcodebuild -project "$ROOT/macos/Hearthguard.xcodeproj" -target Hearthguard -configuration Release \
       SYMROOT="$OUT/xc" CODE_SIGN_IDENTITY=- >"$OUT/xcodebuild.log" 2>&1; then
    cp -R "$OUT/xc/Release/Hearthguard.app" "$APP"
  else
    echo "Xcode build failed (see $OUT/xcodebuild.log). Trying swiftc…"
  fi
fi

if [ ! -d "$APP" ]; then
  echo "Building with swiftc…"
  command -v swiftc >/dev/null || { echo "Install the Command Line Tools first: xcode-select --install"; exit 1; }
  mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
  swiftc -O -parse-as-library -target "$(uname -m)-apple-macos13.0" \
    "$ROOT/macos/Hearthguard/HearthguardApp.swift" "$ROOT/macos/Hearthguard/GameView.swift" \
    -o "$APP/Contents/MacOS/Hearthguard"
  ICONSET="$OUT/AppIcon.iconset"; mkdir -p "$ICONSET"
  cp "$ROOT"/macos/Hearthguard/Assets.xcassets/AppIcon.appiconset/icon_*.png "$ICONSET/"
  iconutil -c icns "$ICONSET" -o "$APP/Contents/Resources/AppIcon.icns"
  cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Hearthguard</string>
  <key>CFBundleDisplayName</key><string>Hearthguard</string>
  <key>CFBundleIdentifier</key><string>com.ludwiglim.hearthguard</string>
  <key>CFBundleExecutable</key><string>Hearthguard</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>1.0</string>
  <key>CFBundleVersion</key><string>1</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>LSMinimumSystemVersion</key><string>13.0</string>
  <key>LSApplicationCategoryType</key><string>public.app-category.strategy-games</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSPrincipalClass</key><string>NSApplication</string>
</dict></plist>
PLIST
  rsync -a --delete --exclude ".git" --exclude "macos" --exclude "*.md" --exclude ".gitignore" --exclude ".DS_Store" \
    "$ROOT/" "$APP/Contents/Resources/Game/"
  codesign --force --deep -s - "$APP" >/dev/null 2>&1 || true
fi

mkdir -p "$HOME/Applications"
rm -rf "$HOME/Applications/Hearthguard.app"
cp -R "$APP" "$HOME/Applications/"
echo "Installed: $HOME/Applications/Hearthguard.app"
open "$HOME/Applications/Hearthguard.app"
