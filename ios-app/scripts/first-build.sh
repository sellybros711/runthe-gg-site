#!/bin/bash
# The first build of Run The Tour on a Mac, in one command:
#
#   cd ios-app && bash scripts/first-build.sh
#
# It checks the tools, installs the app's packages, builds the web bundle, syncs it into the
# Xcode project, builds for the iPhone Simulator, then installs and opens the app in one.
# Nothing is signed and nothing is uploaded. Every step stops on the first error, and the whole
# run is saved to ios-app/first-build.log, which is the file to send back if anything fails.
set -euo pipefail
cd "$(dirname "$0")/.."
exec > >(tee first-build.log) 2>&1

step() { echo; echo "==> $*"; }
fail() { echo; echo "STOPPED: $*"; echo "Send ios-app/first-build.log back to the chat."; exit 1; }

step "Checking the tools"
[ "$(uname)" = "Darwin" ] || fail "this needs a Mac"
xcodebuild -version || fail "Xcode is missing. Install it from the App Store, open it once, then run this again."
xcrun simctl help >/dev/null 2>&1 || fail "Xcode's command line tools are not set. Run: sudo xcode-select -s /Applications/Xcode.app"
# brew's node@24 is keg-only (not on the PATH by itself), so look for it first
for d in /opt/homebrew/opt/node@24/bin /usr/local/opt/node@24/bin; do [ -x "$d/node" ] && export PATH="$d:$PATH" && break; done
command -v node >/dev/null || fail "Node is missing. Install it: brew install node@24"
NODE_MAJOR=$(node -p 'process.versions.node.split(".")[0]')
[ "$NODE_MAJOR" -ge 24 ] || fail "Node 24 or newer is needed (found $(node -v)). Install it: brew install node@24"
echo "node $(node -v)"

step "Installing the app's packages"
npm ci

step "Building the web bundle and syncing it into Xcode"
node scripts/build-web.mjs
npx cap sync ios

step "Building for the iPhone Simulator (the first time takes a few minutes)"
cd ios/App
xcodebuild -project App.xcodeproj -scheme App -configuration Debug \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath build \
  CODE_SIGNING_ALLOWED=NO build | tail -n 40
APP_PATH="build/Build/Products/Debug-iphonesimulator/App.app"
[ -d "$APP_PATH" ] || fail "the build did not produce App.app"

step "Opening it in a Simulator"
DEVICE=$(xcrun simctl list devices available | grep -E 'iPhone 1[5-9]|iPhone 2[0-9]' | grep -v Plus | head -n 1 | sed -E 's/.*\(([0-9A-F-]{36})\).*/\1/')
[ -n "$DEVICE" ] || fail "no iPhone Simulator found. In Xcode: Settings, Components, add an iOS Simulator"
xcrun simctl boot "$DEVICE" 2>/dev/null || true
# newer Xcode calls the Simulator "Device Hub" (Xcode, Open Developer Tool)
open -a "Device Hub" 2>/dev/null || open "$(xcode-select -p)/Applications/Simulator.app" 2>/dev/null || open -a Simulator 2>/dev/null || echo "Open it from Xcode: Xcode, Open Developer Tool, Device Hub (or Simulator)."
xcrun simctl install "$DEVICE" "$APP_PATH"
xcrun simctl launch "$DEVICE" gg.runthe.tour

echo
echo "DONE. Putt Putt Tour is open in the Simulator."
echo "Buy buttons say purchases are coming until RevenueCat's key is in web/app-config.js."
