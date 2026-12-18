set -e
for app in Player Studio; do
opt=""
if [ "$app" = Studio ]; then bash desktop/studio/build.sh; continue; fi
python -m ziglang cc -target x86_64-windows-gnu -Os -s -Wl,--subsystem,windows $opt desktop/main.c app.rc -lshell32 -luser32 -lgdi32 -lopengl32 -lole32 -luuid -lcomdlg32 -ladvapi32 -o "public/Cararenato-$app.exe"
done
