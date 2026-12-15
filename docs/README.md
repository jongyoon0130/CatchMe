# Catch Me. 문서 안내

[앱 소개와 실행](../README.md) · [기능별 코드 찾기](../src/README.md) · [첫 변경부터 PR까지](CONTRIBUTING.md)

## 지금 하려는 일에 맞춰 읽기

| 궁금한 점 | 먼저 읽을 문서 | 더 살펴볼 곳 |
| --- | --- | --- |
| 사용자가 대화한 뒤 무엇을 하게 되나요? | [제품 원칙](PRODUCT_PRINCIPLES.md) | [좋은 답변의 예시](chat-cases.md) |
| 화면과 데이터는 어떻게 연결되나요? | [기능별 소스와 테스트](../src/README.md) | [상세 설계](ARCHITECTURE.md) · [기능별 로직](../src/lib/README.md) |
| 앱을 내려받고 처음 수정하려면? | [협업 가이드](CONTRIBUTING.md) | [테스트 명령](../tests/README.md) |
| iPhone에서 실행하거나 기존 앱을 업데이트하려면? | [iOS 빌드와 호환 조건](CATCHME.md) | [AlarmKit 설정](setup/IOS_NATIVE_ALARM.md) |
| 로그인이나 AI 대화를 연결하려면? | [Supabase 설정](SUPABASE_SETUP.md) | [Apple 로그인](setup/APPLE_SIGN_IN.md) · [서버 코드](../supabase/README.md) |
| 웹 푸시가 동작하는 방식을 보려면? | [웹 푸시 설정](setup/ALARM_PUSH_SETUP.md) | [환경 변수 예시](setup/alarm-push.env.example) · [발송 함수](../supabase/functions/push-send/) |
| 빌드·출시 도구는 어떤 일을 하나요? | [도구별 실행 영향](../scripts/README.md) | [App Store Connect 도구](../scripts/app-store/) |

**현재 앱을 업데이트할 때는 [CATCHME.md](CATCHME.md)를 먼저 읽으세요.** [setup/](setup/)은 Apple 로그인과 알림을 설정할 때, [archive/](archive/)는 과거의 결정과 배경을 확인할 때 엽니다. [images/](images/)에는 첫 화면에 쓰는 앱 스크린샷이 있습니다.

## 저장소 첫 화면의 설정 파일

| 파일 | 하는 일 | 언제 확인하나요? |
| --- | --- | --- |
| [package.json](../package.json) · [bun.lock](../bun.lock) | 실행 명령과 의존성, 재현 가능한 설치 버전 | 명령어를 찾거나 패키지를 추가할 때 |
| [index.html](../index.html) · [vite.config.ts](../vite.config.ts) | 앱 화면을 불러오는 HTML과 개발 서버·빌드 설정 | 시작 화면, 로컬 주소, 빌드 문제를 볼 때 |
| [capacitor.config.ts](../capacitor.config.ts) | iOS 앱 식별자와 앱에 담을 웹 빌드 경로 | 웹 화면과 Xcode 연동을 확인할 때 |
| [tsconfig.json](../tsconfig.json) · [app](../tsconfig.app.json) · [node](../tsconfig.node.json) · [tests](../tests/tsconfig.json) | 앱, 빌드 도구, 테스트의 TypeScript 설정 | 편집기와 타입 검사 결과가 다를 때 |
| [.oxlintrc.json](../.oxlintrc.json) | 코드 검사 규칙 | `bun run lint`에서 경고가 나올 때 |
| [.env.example](../.env.example) · [.gitignore](../.gitignore) | 공개 가능한 설정 이름과 Git에서 제외할 로컬 파일 | 서버에 연결하거나 파일을 커밋하기 전 |
| [vercel.json](../vercel.json) · [.vercelignore](../.vercelignore) | 지원·개인정보 페이지의 빌드 방법과 배포 제외 목록 | 공개 웹을 점검할 때. 현재 `main` 자동 배포는 보류 중입니다. |

## 이전 기록

[초기 로드맵](archive/ROADMAP.md) · [웹 푸시 설계](archive/NOTIFICATIONS.md) · [백그라운드 알람 검토](archive/ALARM_WHEN_APP_CLOSED.md) · [첫 App Store 등록 과정](archive/APP_STORE_LAUNCH.md)

이 문서들은 당시 기획과 운영 환경을 설명합니다. 현재 빌드에는 별도 앱 등록이나 웹 푸시 설정이 필요하지 않습니다.
