#!/bin/sh
set -eu
version=$(sed -n 's/^#define CARA_VERSION L"\(.*\)"$/\1/p' desktop/release.h)
fileversion=$(sed -n 's/^#define CARA_FILEVERSION //p' desktop/release.h)
[ -n "$version" ] && [ -n "$fileversion" ]
cat <<RC
1 VERSIONINFO
FILEVERSION $fileversion
PRODUCTVERSION $fileversion
FILEOS 0x40004
FILETYPE 1
BEGIN
 BLOCK "StringFileInfo"
 BEGIN
  BLOCK "040904b0"
  BEGIN
   VALUE "FileDescription", "$1"
   VALUE "FileVersion", "$version"
   VALUE "ProductVersion", "$version"
  END
 END
 BLOCK "VarFileInfo"
 BEGIN
  VALUE "Translation", 0x0409, 1200
 END
END
RC
