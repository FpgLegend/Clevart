#!/usr/bin/env bash
set -euo pipefail

android_dir=$(cd -- "$(dirname -- "$0")" && pwd)
root=$(dirname -- "$android_dir")
sdk=${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}
platform="$sdk/platforms/android-35/android.jar"
tools="$sdk/build-tools/35.0.0"
build="$android_dir/build"

if [[ ! -f "$platform" || ! -x "$tools/aapt2" ]]; then
  echo 'Install Android SDK Platform 35 and Build Tools 35.0.0 and set ANDROID_SDK_ROOT.' >&2
  exit 1
fi

if [[ -n ${CLEVART_ECJ_JAR:-} ]]; then
  compiler=(java -jar "$CLEVART_ECJ_JAR")
else
  compiler=(javac)
fi

mkdir -p "$build"
temp=$(mktemp -d "$build/rebuild.XXXXXXXX")
trap 'rm -rf -- "$temp"' EXIT
mkdir "$temp/assets" "$temp/classes" "$temp/test-classes" "$temp/dex"
node "$root/build.mjs" "$temp/assets/index.html"

sources=("$android_dir"/src/kw/clevart/model6/*.java)
"${compiler[@]}" -encoding UTF-8 -source 8 -target 8 -cp "$platform" -d "$temp/classes" "${sources[@]}"
"${compiler[@]}" -encoding UTF-8 -source 8 -target 8 -cp "$temp/classes" -d "$temp/test-classes" "$android_dir/test/kw/clevart/model6/BleMathTest.java"
java -cp "$temp/test-classes:$temp/classes" kw.clevart.model6.BleMathTest

python3 - "$temp/classes" "$temp/classes.jar" <<'PY'
import sys
from pathlib import Path
from zipfile import ZipFile
classes = Path(sys.argv[1])
with ZipFile(sys.argv[2], 'w') as archive:
    for path in sorted(classes.rglob('*.class')):
        archive.write(path, path.relative_to(classes))
PY

"$tools/d8" --min-api 26 --lib "$platform" --output "$temp/dex" "$temp/classes.jar"
"$tools/aapt2" compile --dir "$android_dir/res" -o "$temp/resources.zip"
"$tools/aapt2" link -I "$platform" --manifest "$android_dir/AndroidManifest.xml" -A "$temp/assets" -o "$temp/unsigned.apk" "$temp/resources.zip"
python3 - "$temp/unsigned.apk" "$temp/dex/classes.dex" <<'PY'
import sys
from zipfile import ZipFile
with ZipFile(sys.argv[1], 'a') as archive:
    archive.write(sys.argv[2], 'classes.dex')
PY

"$tools/zipalign" -f -p 4 "$temp/unsigned.apk" "$temp/aligned.apk"
keystore="$build/debug.p12"
if [[ ! -f "$keystore" ]]; then
  keytool -genkeypair -keystore "$keystore" -storetype PKCS12 -storepass android -alias clevartdebug \
    -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=Clevart Model 6 Debug, O=Clevart' >/dev/null
fi

apk="$build/Clevart_Model_6.apk"
"$tools/apksigner" sign --ks "$keystore" --ks-key-alias clevartdebug --ks-pass pass:android --key-pass pass:android \
  --out "$apk" "$temp/aligned.apk"
"$tools/apksigner" verify --verbose "$apk"
printf 'Built %s\n' "$apk"
