#!/usr/bin/env bash
# Run the instrumented Android widget tests, then preserve diagnostics and every preview we managed to produce.
# Called as one shell process by android-emulator-runner so exit status and variables survive between commands.
set -uo pipefail

OUT_DIR="widget-preview-output"
mkdir -p "$OUT_DIR/reports" "$OUT_DIR/muestras" "$OUT_DIR/webp"

if bash ./gradlew connectedDebugAndroidTest --stacktrace; then
  test_status=0
else
  test_status=$?
fi

printf 'connectedDebugAndroidTest exit: %s\n' "$test_status" > "$OUT_DIR/run-status.txt"

if [ -d app/build/reports/androidTests/connected/debug ]; then
  cp -a app/build/reports/androidTests/connected/debug "$OUT_DIR/reports/html" 2>/dev/null || true
fi
if [ -d app/build/outputs/androidTest-results/connected/debug ]; then
  cp -a app/build/outputs/androidTest-results/connected/debug "$OUT_DIR/reports/xml" 2>/dev/null || true
fi

adb logcat -d > "$OUT_DIR/emulator-logcat.txt" 2>&1 || true
adb exec-out run-as com.fiao.panama tar c -C files muestras 2>"$OUT_DIR/adb-extract-error.txt" | tar x -C "$OUT_DIR" || true

if compgen -G "$OUT_DIR/muestras/*.png" > /dev/null; then
  python ../scripts/muestras-widgets.py "$OUT_DIR/muestras" > "$OUT_DIR/webp-conversion.log" 2>&1 || true
else
  printf 'No PNG widget samples were extracted.\n' > "$OUT_DIR/webp-conversion.log"
fi

folders=(
  drawable-xxhdpi
  drawable-night-xxhdpi
  drawable-en-xxhdpi
  drawable-en-night-xxhdpi
  drawable-b+zh+Hans-xxhdpi
  drawable-b+zh+Hans-night-xxhdpi
  drawable-b+zh+Hant+TW-xxhdpi
  drawable-b+zh+Hant+TW-night-xxhdpi
)
for folder in "${folders[@]}"; do
  mkdir -p "$OUT_DIR/webp/$folder"
  shopt -s nullglob
  images=( "app/src/main/res/$folder"/muestra_*.webp )
  if [ "${#images[@]}" -gt 0 ]; then
    cp "${images[@]}" "$OUT_DIR/webp/$folder/" 2>/dev/null || true
  fi
done

printf 'Collected files:\n' >> "$OUT_DIR/run-status.txt"
find "$OUT_DIR" -maxdepth 5 -type f -printf '%p (%s bytes)\n' | sort >> "$OUT_DIR/run-status.txt"
cat "$OUT_DIR/run-status.txt"
exit "$test_status"
