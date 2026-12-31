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
adb shell pm list packages | grep -Ei 'fiao|panama' > "$OUT_DIR/installed-fiao-packages.txt" || true
target_package=$(sed -nE 's/.*TARGET_PACKAGE=([A-Za-z0-9._]+).*/\1/p' "$OUT_DIR/emulator-logcat.txt" | tail -n 1)
if [ -z "$target_package" ]; then
  target_package=$(sed -nE 's/^package:([A-Za-z0-9._]+)$/\1/p' "$OUT_DIR/installed-fiao-packages.txt" | grep -v '\.test
  for tema in dia noche; do
    for widget in resumen anotar cobrar dia; do
      nombre="muestra_"$widget"-"$idioma"-"$tema".png"
      destino="$OUT_DIR/muestras/$nombre"
      if adb exec-out run-as "$target_package" cat "files/muestras/$nombre" > "$destino" 2>>"$OUT_DIR/adb-extract-error.txt" && [ -s "$destino" ]; then
        printf "copied %s (%s bytes)\n" "$nombre" "$(wc -c < "$destino")" >> "$OUT_DIR/adb-extract-error.txt"
      else
        rm -f "$destino"
        printf "missing or empty: %s\n" "$nombre" >> "$OUT_DIR/adb-extract-error.txt"
      fi
    done
  done
done
png_count=$(find "$OUT_DIR/muestras" -maxdepth 1 -type f -name "*.png" | wc -l)
printf "PNG files extracted: %s / 32\n" "$png_count" >> "$OUT_DIR/run-status.txt"
if [ "$png_count" -eq 32 ]; then
  python ../scripts/muestras-widgets.py "$OUT_DIR/muestras" > "$OUT_DIR/webp-conversion.log" 2>&1 || true
else
  printf "Expected 32 PNG files; conversion skipped until extraction is complete.\n" > "$OUT_DIR/webp-conversion.log"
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
 | head -n 1)
fi
printf 'Selected target package: %s\n' "$target_package" > "$OUT_DIR/android-muestras-list.txt"
if [ -n "$target_package" ]; then
  adb shell run-as "$target_package" sh -c 'pwd; ls -la files/muestras' >> "$OUT_DIR/android-muestras-list.txt" 2>&1 || true
else
  printf 'No installed FIAO package found by test log or package list.\n' >> "$OUT_DIR/android-muestras-list.txt"
fi
: > "$OUT_DIR/adb-extract-error.txt"
for idioma in es en zh-Hans zh-Hant-TW; do
  for tema in dia noche; do
    for widget in resumen anotar cobrar dia; do
      nombre="muestra_"$widget"-"$idioma"-"$tema".png"
      destino="$OUT_DIR/muestras/$nombre"
      if adb exec-out run-as com.fiao.panama cat "files/muestras/$nombre" > "$destino" 2>>"$OUT_DIR/adb-extract-error.txt" && [ -s "$destino" ]; then
        printf "copied %s (%s bytes)\n" "$nombre" "$(wc -c < "$destino")" >> "$OUT_DIR/adb-extract-error.txt"
      else
        rm -f "$destino"
        printf "missing or empty: %s\n" "$nombre" >> "$OUT_DIR/adb-extract-error.txt"
      fi
    done
  done
done
png_count=$(find "$OUT_DIR/muestras" -maxdepth 1 -type f -name "*.png" | wc -l)
printf "PNG files extracted: %s / 32\n" "$png_count" >> "$OUT_DIR/run-status.txt"
if [ "$png_count" -eq 32 ]; then
  python ../scripts/muestras-widgets.py "$OUT_DIR/muestras" > "$OUT_DIR/webp-conversion.log" 2>&1 || true
else
  printf "Expected 32 PNG files; conversion skipped until extraction is complete.\n" > "$OUT_DIR/webp-conversion.log"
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
