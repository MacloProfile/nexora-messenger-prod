#!/usr/bin/env bash
# Compile Java and resources only. No signing material or native bridge required.
set -euo pipefail
cd "$(dirname "$0")/../apps/android"
sdk="${ANDROID_HOME:?Android SDK is required}"
jar="$sdk/platforms/android-35/android.jar"
out=$(mktemp -d)
trap 'rm -rf -- "$out"' EXIT
mkdir "$out/gen" "$out/classes"
"$sdk/build-tools/35.0.0/aapt" package -f -m -M AndroidManifest.xml -S res -I "$jar" -J "$out/gen"
javac -encoding UTF-8 --release 11 -classpath "$jar" -d "$out/classes" ./*.java "$out/gen/dev/maclo/messenger/R.java"
test -s "$out/classes/dev/maclo/messenger/MainActivity.class"
