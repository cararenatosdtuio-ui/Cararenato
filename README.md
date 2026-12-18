# Cararenato 0.1

무료 UGC 플랫폼입니다. 현금 구매 없이 100 Canto를 50 Canato로 교환합니다.

## 웹과 데이터

Node 24, Vinext, React, Cloudflare Workers, D1과 R2를 사용합니다. npm ci 후 npm run build로 빌드합니다. DB와 BUCKET을 바인딩하고 drizzle SQL을 파일명 순서대로 각 데이터베이스에 한 번만 적용합니다. 테스트용 SQLite는 node tests/integration.mjs 명령으로 생성하며 메모리에서만 유지됩니다. 관리자 권한은 신뢰할 수 있는 관리자 계정의 UUID를 서버 환경 CARARENATO_OWNER_ID에 설정한 경우만 부여됩니다. 기본값은 관리자 없음입니다.

## 앱

Windows는 Zig 0.13의 Python 패키지를 설치하고 bash desktop/build.sh로 빌드합니다. Windows 시작 메뉴 등록은 사용자 선택 사항입니다. Windows 앱은 로컬 OpenGL 실행 파일이며 웹 프로필과 동기화하지 않습니다. Studio 프로젝트 형식은 24행 7열의 0 또는 1로 구성된 168바이트입니다. 첫 행 가운데가 시작점입니다. Studio에서 편집하는 행은 앞 9행입니다. 프로젝트를 웹 만들기 페이지에 업로드하면 해당 사이트 계정으로 게시됩니다.

Android는 Android SDK 35 android-35, build-tools 35 android-15, Eclipse ECJ 3.38 ecj.jar를 SDK 환경 변수 경로에 설치하고 bash android/build.sh를 실행합니다. 테스트 서명만 사용합니다. 서명 파일은 프로젝트 외부에 보관합니다. Three.js 0.160.0은 MIT 라이선스를 따릅니다. public/three-license.txt를 참고하세요.

## 한계

브라우저 버전은 약 1.8초 주기로 접속 위치를 공유합니다. 플레이 보상은 한국 시간 기준 매일 각 게임에서 이동이 감지된 최대 세 시간에 대해 3분당 2 Canto로 설정했습니다. Windows와 Android 테스트용 앱은 자동 업데이트, 멀티플레이, 실제 결제, 정산, 사용자 보호와 신고 검수, 이메일 복구를 제공하지 않습니다. 미디어는 건당 25 MB로 제한됩니다. 저작권과 개인정보 검토 전 외부 공개를 보류하세요. 기존 데이터와 시크릿, 테스트 키는 소스에 포함하지 않습니다.

## 미디어 테스트

웹 빌드 후 임시 MP4와 WAV를 다음 명령으로 준비하고 로컬 D1 및 R2 에뮬레이터에서 검증합니다.

```sh
ffmpeg -loglevel error -f lavfi -i color=blue:s=160x90:d=1 -y /tmp/clip.mp4
ffmpeg -loglevel error -f lavfi -i sine=frequency=220:duration=1 -y /tmp/music.wav
node tests/media.mjs
```

## Studio 0.7 및 계정 인증

Windows에서 Studio를 설치하고 사이트의 만들기 → Studio 실행 및 연결을 선택합니다. 연결 코드는 3분 동안 한 번만 사용할 수 있습니다. Studio에서 계정을 확인하면 현재 프로젝트와 이후 변경 사항을 비공개로 저장합니다. 공개된 게임은 게시 버튼으로 갱신합니다. 웹 플레이어는 7×24 발판 배치만 지원합니다. Studio에서 계정 이름을 누르면 비공개 원본을 다시 열 수 있습니다. 프로젝트를 전환하거나 종료하기 전에 계정 저장 상태를 확인하세요. 오프라인 백업에는 Ctrl+S를 사용합니다. 웹 세션 만료 또는 로그아웃 후에는 다시 연결해야 합니다.

이메일 인증은 서버 비밀 설정에 RESEND_API_KEY 및 CARARENATO_MAIL_FROM(인증된 발신 주소)이 있어야 발송됩니다. 이 값을 소스에 저장하지 마세요. node tests/integration.mjs는 실제 메일을 보내지 않고 인증과 Studio API를 검사합니다.

## Studio 0.8 및 프로필

관리자 계정에 연결한 Windows Studio에서는 RBXL 가져오기를 이용할 수 있습니다. 비압축, LZ4 및 Zstandard 압축 바이너리의 Part, SpawnLocation을 최대 300개까지 정적 파트로 변환합니다. 메시, Terrain, 스크립트, 계층 구조는 지원하지 않습니다. 원본 RBXL은 수정하지 않습니다. 자신의 저작물이거나 이용 허락을 받은 맵만 가져오세요. 서비스의 웹 플레이어는 기존 발판 격자 게시 방식을 사용합니다.

모먼트는 신규 등록과 공개 목록에서 제거됐습니다. 과거 파일은 소유자에게만 접근 권한이 유지됩니다. 프로필에는 소개, 친구 및 팔로우 수와 공개 게임이 표시됩니다. 온라인 게임은 로그인 후 서버/글로벌 채팅을 사용할 수 있으며 오프라인 모드에서는 네트워크 기능을 사용할 수 없습니다.


## Studio 0.9 대용량 파일

Windows Studio에서 .rbxl 및 .cstudio 파일을 열 때 앱 자체의 파일 크기 및 전체 파트 개수 제한을 제거했습니다. RBXL은 관리자 연결 권한을 확인하고 PC에서 필요한 바이너리 조각을 직접 읽습니다. 메모리와 디스크의 물리적 한계는 적용됩니다. 큰 프로젝트는 IndexedDB에 로컬 자동 저장되며, 클라우드에서는 개별 조각을 저장하고 완성된 조각 목록을 게시합니다. 조각 크기는 분할 전송을 위한 내부 값이며 전체 프로젝트 파일 용량 제한은 아닙니다. 클라우드 호스팅 저장공간, 요청 및 처리 한도는 여전히 적용됩니다. 기존 Studio 0.8 서버 가져오기는 호환용이며 기존 제한이 유지됩니다. 파일 형식 지원 범위와 웹 플레이어의 격자 게시 방식은 변경되지 않았습니다.

### Studio 1.0
- Redesigned desktop editor: creation, modeling, character, view and script tabs, object library, editable explorer/inspector, viewport and command console.
- Original R6 (six segments) and R15 (15 segments) rigs, individual joint rotations, idle/walk/jump/wave previews, selectable test character and accessory preview. Joint edits persist in the existing version-1 project format.
- Existing local/cloud project and accessory storage remain intact. Published web games still use the existing grid-based player; full 3D rig rendering is available in Studio, not the public game runtime. Roblox scripts and assets are not bundled.
- Automated model checks and browser editor preview verified; Windows physical-device launch remains unverified.

### Windows app / Studio 1.1
First run installs to the existing per-user `%LOCALAPPDATA%\Cararenato` directory without an install-choice prompt, creates separate desktop and Start menu shortcuts and opens the installed copy. Existing project files and WebView2 profiles are kept. On subsequent launches the installed app checks its own HTTPS release manifest; only a greater version with a matching SHA-256, expected size and matching executable version resource is applied. Failed checks leave the installed version available. The update helper waits for the current process to exit and replaces the executable without elevation. No update is forced during active editing. Windows binaries are not Authenticode-signed; HTTPS and hashes from the same origin protect transport/integrity but are not independent publisher signatures. Physical Windows installation/update flow still needs device testing.

For each later native release, increment `CARA_RELEASE` and corresponding version fields in `desktop/release.h`, build both EXEs, then run `node desktop/publish-release.mjs` and publish the website and matching manifests together. Do not overwrite a released version without incrementing it.

### World remake (1.2)
All six official online worlds now have original open exploration layouts, themed landmarks, differing elevations and obstacle collision; existing published grid maps keep their layouts. The game runtime does not spawn collectibles, score gems or complete a session. Reset returns to spawn, falls respawn, equal-height gaps up to five studs remain walkable, and account/chat/reward persistence is unchanged. Downloadable world thumbnails are rendered from the actual new scenes. The standalone Windows Player has six revised tile layouts and no collectible objective; Studio tests no longer collect gems, and existing user-created Gem objects remain decorative. The old signed Android APKs retain their previous offline bundled scenes because the original Android SDK/signing keys are not available in this environment; the connected Android app loads the new online site. Android source was updated for the next signed offline release.
