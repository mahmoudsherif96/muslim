#!/bin/bash
set -e
export JAVA_HOME=$HOME/jdk17
export PATH=$JAVA_HOME/bin:$PATH
BT=$HOME/sdk/build-tools/34.0.0
PLAT=$HOME/sdk/platforms/android-34/android.jar
cd $HOME/app
rm -rf build && mkdir -p build/gen build/classes build/dex
echo "[0/6] stage assets (كل ملف اسمه بيبدأ بـ_ بيتشال: هارنسات التصوير مش بتدخل الـAPK)"
rm -rf build/assets_stage && mkdir -p build/assets_stage
( cd assets && find . -type f ! -name '_*' -print0 | tar --null -T - -cf - ) | tar -xf - -C build/assets_stage
( cd assets && find . -type f -name '_*' | sed 's|^\./||' ) | sort > build/assets_excluded.txt
echo "  excluded: $(wc -l < build/assets_excluded.txt) file(s)"
sed 's/^/    - /' build/assets_excluded.txt
VC=$(grep -o 'android:versionCode="[0-9]*"' AndroidManifest.xml | head -1 | grep -o '[0-9]*')
sed -i "s/App.BUILD = [0-9]*;/App.BUILD = $VC;/" build/assets_stage/js/core.js
echo "  App.BUILD = $VC"
VN=$(grep -o 'android:versionName="[^"]*"' AndroidManifest.xml | head -1 | sed 's/.*="//;s/"$//')
sed -i "s/App.VERSION = '[^']*';/App.VERSION = '$VN';/" build/assets_stage/js/core.js
echo "  App.VERSION = $VN"

echo "[1/6] aapt2 compile"
$BT/aapt2 compile --dir res -o build/res.zip >/dev/null
echo "[2/6] aapt2 link"
$BT/aapt2 link -o build/base.apk -I $PLAT --manifest AndroidManifest.xml \
  -R build/res.zip --java build/gen -A build/assets_stage -0 opus -0 mp3 --auto-add-overlay >/dev/null
echo "[3/6] javac"
javac -nowarn -encoding UTF-8 -source 8 -target 8 -bootclasspath $PLAT -classpath $PLAT \
  -d build/classes $(find src build/gen -name '*.java')
echo "[4/6] d8"
$BT/d8 --release --lib $PLAT --min-api 21 --output build/dex $(find build/classes -name '*.class')
(cd build/dex && zip -q ../base.apk classes.dex)
echo "[5/6] zipalign"
$BT/zipalign -f -p 4 build/base.apk build/aligned.apk
echo "[6/6] sign"
KS_PASS=$(cat $HOME/.kspass)
$BT/apksigner sign --ks $HOME/muslim-release.keystore --ks-pass pass:"$KS_PASS" --key-pass pass:"$KS_PASS" \
  --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true \
  --out build/Muslim-release.apk build/aligned.apk
$BT/apksigner verify --print-certs build/Muslim-release.apk | head -5
echo "[7/7] فحص الكتب من داخل الـAPK"
python3 tools/daily_gate.py
python3 tools/books_check.py build/Muslim-release.apk
ls -lh build/Muslim-release.apk
