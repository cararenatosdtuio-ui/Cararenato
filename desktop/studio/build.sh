set -eu
dest="$PWD/public/Cararenato-Studio.exe"
tmp=$(mktemp -d ./studio-tmp-XXXXXX)
trap 'rm -rf "$tmp"' EXIT
sdk="$tmp/build/native"
if [ -n "${WEBVIEW_SDK:-}" ]; then cp "$WEBVIEW_SDK" "$tmp/sdk.zip"; else
 curl -fsSL https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg -o "$tmp/sdk.zip"
fi
echo "ef128016dd1e51c59178c827ed5b8aa3322c57afa8675d930f8109505542ad74  $tmp/sdk.zip" | sha256sum -c -
unzip -oq "$tmp/sdk.zip" 'build/native/include/*' 'build/native/x64/WebView2Loader.dll' LICENSE.txt -d "$tmp"
echo 'typedef struct EventRegistrationToken { __int64 value; } EventRegistrationToken;' >"$sdk/include/EventToken.h"
node desktop/studio/bundle.cjs "$tmp/Studio.html"
cat "$tmp/LICENSE.txt" public/three-license.txt node_modules/lucide-react/LICENSE vendor/fzstd-LICENSE.txt >"$tmp/licenses.txt"
printf '1 ICON "%s/desktop/icons/studio.ico"\n101 RCDATA "%s/Studio.html"\n102 RCDATA "%s/x64/WebView2Loader.dll"\n103 RCDATA "%s/licenses.txt"\n' "." "$tmp" "$sdk" "$tmp" >"$tmp/studio.rc"
sh desktop/version-resource.sh "Cararenato Studio" >>"$tmp/studio.rc"
python -m ziglang cc -target x86_64-windows-gnu -Os -s -Wl,--subsystem,windows -DSTUDIO -I"$sdk/include" desktop/main.c "$tmp/studio.rc" -lshell32 -luser32 -lgdi32 -lopengl32 -lole32 -luuid -lcomdlg32 -ladvapi32 -lshlwapi -lwinhttp -lbcrypt -lversion -o "$dest"
