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
# Reading the screen fails while the page is moving. Then there is nothing to read, never the screen from before.
text() { $A shell 'rm -f /sdcard/u.xml; uiautomator dump /sdcard/u.xml > /dev/null 2>&1; cat /sdcard/u.xml 2> /dev/null'; }
wait_for() { for i in $(seq 20); do text | grep -q "$1" && { say "shows: $1"; return 0; }; sleep 3; done; fail "does not show: $1"; text | grep -o 'text="[^"]\+"' | head -20; return 1; }
# Taps where the button is now, and waits for what it should show. The number of taps is reported, so a button that needs two shows.
tap() { for k in $(seq 8); do B=$(text | grep -o "text=\"$1[^>]*bounds=\"[^\"]*\"" | head -1 | grep -o '\[[0-9]*,[0-9]*\]\[[0-9]*,[0-9]*\]' | tr -c '0-9\n' ' '); set -- "$1" $B; [ -n "$5" ] && { $A shell input tap $((($2+$4)/2)) $((($3+$5)/2)); return 0; }; set -- "$1"; sleep 1; done; return 1; }
press() { for n in 1 2 3; do tap "$1" || continue; for i in $(seq 10); do text | grep -q "$2" && { say "$1: worked at tap $n"; return 0; }; sleep 1; done; done; fail "$1 does nothing"; }
front() { $A shell dumpsys activity activities | grep -m1 -E "ResumedActivity" | grep -q $P; }
shot() { $A exec-out screencap -p > $S/$1.png; }
$A logcat -c; $A shell am start -W -n $P/.MainActivity | grep -E "Status|TotalTime"
wait_for "Start a new walk"; shot 1-start; press "Start a new walk" "The stove ran all night"; wait_for "The stove ran all night"; shot 2-talk; tap Next; sleep 3; tap Next; sleep 4; shot 3-walk
front && say "in front after the start" || fail "not in front"
# The page decides what back does, and it can take a few seconds to answer without a graphics card.
$A shell input keyevent BACK; for i in $(seq 15); do sleep 2; front || break; done; front && fail "back does not leave the walk" || say "back leaves the walk after $((i*2)) s"
$A shell am start -n $P/.MainActivity > /dev/null; for i in $(seq 15); do sleep 2; front && break; done; front && say "comes back" || fail "does not come back"
$A shell input keyevent HOME; sleep 8; $A shell am force-stop $P; $A shell am start -W -n $P/.MainActivity > /dev/null; wait_for "Go on where you were"; shot 4-again
$A shell settings put system accelerometer_rotation 0; $A shell settings put system user_rotation 1; sleep 5; wait_for "Go on where you were"; shot 5-wide; tap "Go on where you were"; sleep 4; shot 6-walk-again; front || fail "stopped after going on"
$A logcat -d | grep -E "FATAL EXCEPTION|chromium: .*(Uncaught|ERROR:CONSOLE)|AndroidRuntime: .*$P" | head -5 > /tmp/bad.txt; [ -s /tmp/bad.txt ] && fail "$(tr '\n' ' ' < /tmp/bad.txt)" || say "no crash and no page errors"
say "WebView $($A shell dumpsys package com.google.android.webview | grep -m1 versionName | tr -d ' ')"; $A emu kill > /dev/null; exit $bad
