# 빌드와 출시 도구

일반적인 화면 개발은 루트의 [package.json](../package.json)에 정의한 `bun run dev`로 시작합니다. 아래 명령도 저장소 루트에서 실행합니다.

## 로컬 빌드

| 명령 또는 파일 | 실행 결과 |
| --- | --- |
| `bun run build` | TypeScript와 Vite로 앱에 포함할 웹 화면을 `dist/`에 빌드합니다. |
| `bun run build:ios` | 앱 화면을 빌드하고 [로컬 플러그인](sync-plugin.ts)을 반영한 뒤 Capacitor와 CocoaPods를 동기화합니다. |
| `bun run ios:open` | Xcode에서 [App.xcworkspace](../ios/App/App.xcworkspace/)를 엽니다. |
| `bun run build:support` | [지원 페이지 빌드](build-support.ts)가 `dist-support/`를 다시 만들고 지원·개인정보 HTML과 파비콘을 복사합니다. |
| [setup-ios.sh](setup-ios.sh) | iOS 프로젝트의 초기 구성을 돕습니다. 기존 프로젝트는 [iOS 빌드 절차](../docs/CATCHME.md)를 사용하세요. |

## 외부 서비스와 연결되는 도구

[app-store/](app-store/)의 `asc`는 App Store Connect를 뜻합니다. [asc-client.ts](app-store/asc-client.ts)가 인증과 API 요청을 담당합니다. Apple 서명 파일과 발급 정보는 로컬 환경에서만 제공하세요.

| 파일 | 영향 |
| --- | --- |
| [asc-diagnose.ts](app-store/asc-diagnose.ts) | 앱 버전과 빌드 상태를 조회합니다. |
| [asc-submission-audit.ts](app-store/asc-submission-audit.ts) | 제출에 필요한 항목이 빠졌는지 조회합니다. |
| [asc-xcode-cloud.ts](app-store/asc-xcode-cloud.ts) | 워크플로를 조회합니다. `--fix`는 설정을 바꾸고 `--start`는 빌드를 시작합니다. |
| [asc-await-build.ts](app-store/asc-await-build.ts) | 빌드를 기다린 뒤 수출 규정 값을 설정하고 앱 버전에 연결합니다. |
| [asc-export-compliance.ts](app-store/asc-export-compliance.ts) | 빌드의 수출 규정 정보를 변경합니다. |
| [asc-update-review-notes.ts](app-store/asc-update-review-notes.ts) | App Store 심사 메모를 업데이트합니다. |
| [setup-alarm-push.sh](setup-alarm-push.sh) | 지정한 Supabase 프로젝트에 [웹 푸시 설정](../docs/setup/ALARM_PUSH_SETUP.md)을 적용합니다. |

[공개 웹의 로그인 복귀 경로](../docs/CATCHME.md)를 확인한 뒤 배포 여부를 결정하세요. 지원 페이지 빌드에는 인증 처리 코드가 포함되지 않습니다.
