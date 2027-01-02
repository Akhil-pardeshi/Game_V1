#!/bin/sh
# Builds the install file (APK) of the game. Usage: ./build.sh <version number> <version name> <keystore> <password file>
# Needs: aapt, zipalign, apksigner, dalvik-exchange and Java (all in Ubuntu), and the full Android classes:
# org/robolectric/android-all 15 from Maven Central as android-all.jar in $LIB, used to compile only.
set -e; cd "$(dirname "$0")"; CODE=$1; NAME=$2; KEY=$3; PASS=$4; LIB=${LIB:-/tmp/androidlib}; B=${BUILD:-/tmp/androidbuild}; SDK=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf "$B"; mkdir -p "$B/assets" "$B/classes"; cp -r ../prototypes/dim-flats/page "$B/assets/page"
sed "s/VERSION/$NAME/" web/app.js > "$B/assets/page/app.js"; sed -i 's#<script src="engine.js"></script>#<script src="app.js"></script>&#' "$B/assets/page/index.html"; grep -q 'src="app.js"' "$B/assets/page/index.html"
javac -nowarn --release 8 -cp "$LIB/android-all.jar" -d "$B/classes" src/com/gamev1/dimflats/*.java 2>&1 | grep -v "JAVA_TOOL\|^warning\|^Note\|^[0-9] warning" || true
dalvik-exchange --dex --min-sdk-version=26 --output="$B/classes.dex" "$B/classes"
aapt package -f -M AndroidManifest.xml -S res -A "$B/assets" -I $SDK --min-sdk-version 26 --target-sdk-version 35 --version-code "$CODE" --version-name "$NAME" -0 webp -0 woff2 -F "$B/raw.apk"
(cd "$B" && aapt add raw.apk classes.dex >/dev/null); zipalign -f -p 4 "$B/raw.apk" "$B/aligned.apk"
apksigner sign --ks "$KEY" --ks-pass "file:$PASS" --min-sdk-version 26 --out "$B/dim-flats-$NAME.apk" "$B/aligned.apk"; ls -la "$B/dim-flats-$NAME.apk"
