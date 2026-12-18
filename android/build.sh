set -eu
BASE=$PWD
SDK=${SDK:-/tmp/android}
export PATH="$SDK/android-15:$PATH"
JAR="$SDK/android-35/android.jar"
cd "$(mktemp -d)"
mkdir -p assets res/drawable classes
cp "$BASE"/public/{game,software,three,world,rig}.js "$BASE"/public/three-license.txt "$BASE"/android/index.html assets/
cp "$BASE"/public/small.png res/drawable/icon.png
java -jar "$SDK/ecj.jar" -proc:none -source 1.8 -target 1.8 -classpath "$JAR" -d classes "$BASE/android/Main.java"
d8 --min-api 26 --lib "$JAR" --output . classes/studio/cararenato/player/*.class
aapt package -f -M "$BASE/android/AndroidManifest.xml" -S res -A assets -I "$JAR" -F raw.apk
aapt add raw.apk classes.dex
zipalign -f 4 raw.apk final.apk
KEY="$SDK/test.jks"
[ -f "$KEY" ] || keytool -genkeypair -keystore "$KEY" -alias cararenato -storepass android -keypass android -keyalg RSA -keysize 2048 -validity 3650 -dname "CN=Cararenato Test"
apksigner sign --ks "$KEY" --ks-pass pass:android --out "$BASE/public/Cararenato-Android-3D.apk" final.apk
apksigner verify --verbose "$BASE/public/Cararenato-Android-3D.apk"
rm -f "$BASE/public/Cararenato-Android-3D.apk.idsig"
