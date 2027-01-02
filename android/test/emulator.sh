#!/bin/bash
# emulator.sh <android api> <apk>: installs the app in a fresh emulator and checks that it starts, plays, goes back and remembers the walk.
API=$1; APK=$2; S=/tmp/shots; mkdir -p $S; T=$ANDROID_HOME/cmdline-tools/latest/bin; IMG="system-images;android-$API;google_apis;x86_64"; P=com.gamev1.dimflats; bad=0
say() { echo "::notice title=Android $API::$*"; }; fail() { echo "::error title=Android $API::$*"; bad=1; }
export ANDROID_AVD_HOME=$HOME/.android/avd; mkdir -p $ANDROID_AVD_HOME
yes | $T/sdkmanager --install "$IMG" emulator platform-tools > /dev/null 2>&1; echo no | $T/avdmanager create avd -n t -k "$IMG" -d pixel_6 --force > /dev/null
$ANDROID_HOME/emulator/emulator -avd t -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect > /tmp/emu.log 2>&1 &
sleep 10; kill -0 $! 2> /dev/null || { fail "emulator stopped: $(grep -m1 -E 'ERROR|FATAL' /tmp/emu.log)"; exit 1; }
A=$ANDROID_HOME/platform-tools/adb; timeout 400 $A wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done' || { fail no boot; tail -5 /tmp/emu.log; exit 1; }
sleep 15; $A shell settings put secure immersive_mode_confirmations confirmed; $A install "$APK" || { fail install; exit 1; }
# The page is read through the WebView's debugging port, because reading the screen with uiautomator often finds nothing while the page moves. Taps are real taps on the screen.
ask() { local pid=$($A shell pidof $P | tr -d '\r'); [ -n "$pid" ] || { echo "app not running"; return 1; }; $A forward tcp:9222 localabstract:webview_devtools_remote_$pid > /dev/null && timeout 10 node "$(dirname "$0")/ask.js" 9222 "$1" 2>&1; }
# The text a player sees: not hidden, and inside the screen.
SEEN='{ const seen = e => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && e.getBoundingClientRect().height > 0;'
shows() { ask "$SEEN [...document.querySelectorAll('body *')].some(e => e.textContent.includes('$1') && ![...e.children].some(c => c.textContent.includes('$1')) && seen(e)); }" | grep -qx true; }
wait_for() { for i in $(seq 30); do shows "$1" && { say "shows: $1"; return 0; }; sleep 2; done; fail "does not show: $1"; ask "document.body.innerText.slice(0, 600)"; return 1; }
# Where a button is on the screen. Only the camera hole takes room, at the top, or at the left when turned.
tap() { local at=$(ask "$SEEN (() => { const b = [...document.querySelectorAll('button')].find(e => e.textContent.includes('$1') && seen(e)); if (!b) return ''; const r = b.getBoundingClientRect(), d = devicePixelRatio; return [(r.x + r.width / 2) * d, (r.y + r.height / 2) * d, innerWidth * d, innerHeight * d].map(Math.round).join(' '); })(); }")
  [[ "$at" =~ ^[0-9]+\ [0-9]+\ [0-9]+\ [0-9]+$ ]] || return 1; set -- $at; local size=$($A shell wm size | tail -1 | grep -o '[0-9]*x[0-9]*'); local w=${size%x*} h=${size#*x}; [ $3 -gt $4 ] && { local k=$w; w=$h; h=$k; }
  $A shell input tap $(($1 + w - $3)) $(($2 + h - $4)); }
# Taps until the next thing shows. The number of taps is reported, so a button that needs two is noticed.
press() { for n in 1 2 3; do tap "$1"; for i in $(seq 8); do shows "$2" && { say "$1: worked at tap $n"; return 0; }; sleep 1; done; done; fail "$1 does nothing"; }
front() { $A shell dumpsys activity activities | grep -m1 -E "ResumedActivity" | grep -q $P; }
shot() { $A exec-out screencap -p > $S/$1.png; }
$A logcat -c; $A shell am start -W -n $P/.MainActivity | grep -E "Status|TotalTime"
wait_for "Start a new walk"; shot 1-start; press "Start a new walk" "The stove ran all night"; shot 2-talk; tap Next || fail "no Next button"; sleep 3; tap Next; sleep 4; shot 3-walk
front && say "in front after the start" || fail "not in front"
# The page decides what back does, and it can take a few seconds to answer without a graphics card.
$A shell input keyevent BACK; for i in $(seq 15); do sleep 2; front || break; done; front && fail "back does not leave the walk" || say "back leaves the walk after $((i*2)) s"
$A shell am start -n $P/.MainActivity > /dev/null; for i in $(seq 15); do sleep 2; front && break; done; front && say "comes back" || fail "does not come back"
$A shell input keyevent HOME; sleep 8; $A shell am force-stop $P; $A shell am start -W -n $P/.MainActivity > /dev/null; wait_for "Go on where you were"; shot 4-again
$A shell settings put system accelerometer_rotation 0; $A shell settings put system user_rotation 1; sleep 5; wait_for "Go on where you were"; shot 5-wide; tap "Go on where you were" || fail "no button to go on"; sleep 4; shows "Go on where you were" && fail "going on does nothing" || say "goes on"; shot 6-walk-again; front || fail "stopped after going on"
$A logcat -d | grep -E "FATAL EXCEPTION|chromium: .*(Uncaught|ERROR:CONSOLE)|AndroidRuntime: .*$P" | head -5 > /tmp/bad.txt; [ -s /tmp/bad.txt ] && fail "$(tr '\n' ' ' < /tmp/bad.txt)" || say "no crash and no page errors"
say "WebView $($A shell dumpsys package com.google.android.webview | grep -m1 versionName | tr -d ' ')"; $A emu kill > /dev/null; exit $bad
