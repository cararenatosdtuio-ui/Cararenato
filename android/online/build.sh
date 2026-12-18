set -eu
BASE=$PWD
SDK=${SDK:-/tmp/android}
export PATH="$SDK/android-15:$PATH"
JAR="$SDK/android-35/android.jar"
OUT="$BASE/public/Cararenato-Mobile.apk"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
mkdir -p assets res/drawable classes
cp "$BASE"/public/{game,software,three,world,rig}.js "$BASE"/public/three-license.txt "$BASE"/android/index.html assets/
cp "$BASE"/public/small.png res/drawable/icon.png
java -jar "$SDK/ecj.jar" -proc:none -source 1.8 -target 1.8 -classpath "$JAR" -d classes "$BASE/android/Main.java" "$BASE/android/online/Online.java"
d8 --min-api 26 --lib "$JAR" --output . classes/studio/cararenato/{player,online}/*.class
aapt package -f -M "$BASE/android/online/AndroidManifest.xml" -S res -A assets -I "$JAR" -F raw.apk
aapt add raw.apk classes.dex
zipalign -f 4 raw.apk final.apk
KEY="${CARARENATO_KEYSTORE:-$SDK/online-test.jks}"
export KEY_PASS="${KEY_PASS:-android}"
if [ ! -f "$KEY" ] && [ -z "${CARARENATO_KEYSTORE:-}" ]; then
 keytool -genkeypair -keystore "$KEY" -alias cararenato -storepass:env KEY_PASS -keypass:env KEY_PASS -keyalg RSA -keysize 2048 -validity 3650 -dname "CN=Cararenato Mobile Test"
fi
apksigner sign --ks "$KEY" --ks-pass env:KEY_PASS --out signed.apk final.apk
apksigner verify --verbose signed.apk
cp signed.apk "$OUT"
