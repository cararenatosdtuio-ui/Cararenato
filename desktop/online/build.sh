set -eu
dest="$PWD/public/Cararenato-Windows.exe"
tmp=$(mktemp -d ./studio-tmp-XXXXXX)
trap 'rm -rf "$tmp"' EXIT
sdk="$tmp/build/native"
if [ -n "${WEBVIEW_SDK:-}" ]; then cp "$WEBVIEW_SDK" "$tmp/sdk.zip"; else
 curl -fsSL https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg -o "$tmp/sdk.zip"
fi
echo "ef128016dd1e51c59178c827ed5b8aa3322c57afa8675d930f8109505542ad74  $tmp/sdk.zip" | sha256sum -c -
unzip -oq "$tmp/sdk.zip" 'build/native/include/*' 'build/native/x64/WebView2Loader.dll' LICENSE.txt -d "$tmp"
echo 'typedef struct EventRegistrationToken { __int64 value; } EventRegistrationToken;' >"$sdk/include/EventToken.h"
printf '1 ICON "%s/desktop/icons/app.ico"\n102 RCDATA "%s/x64/WebView2Loader.dll"\n103 RCDATA "%s/LICENSE.txt"\n' "." "$sdk" "$tmp" >"$tmp/app.rc"
sh desktop/version-resource.sh "Cararenato App" >>"$tmp/app.rc"
python -m ziglang cc -target x86_64-windows-gnu -Os -s -Wl,--subsystem,windows -DONLINE -I"$sdk/include" desktop/main.c "$tmp/app.rc" -lshell32 -luser32 -lgdi32 -lopengl32 -lole32 -luuid -lcomdlg32 -ladvapi32 -lshlwapi -lwinhttp -lbcrypt -lversion -o "$dest"
