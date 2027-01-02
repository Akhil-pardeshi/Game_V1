# The Android app

Shows the game in `prototypes/dim-flats/page` full screen. All files are inside the app, so it works without internet. The walk, upgrades and play records stay on the phone.

- Build: `./build.sh <number> <name> <keystore> <password file>`. The number has to go up with every version. An update only installs over the last one if it is signed with the same key, which is not in this repository.
- `web/app.js` is added to the page only in the app: records, sharing them (small map, "Share play records") and the back button.
- Checks: `test/page.js` opens the packed page in a browser, and `test/emulator.sh` starts the app in an Android emulator (GitHub does this for every pull request).
