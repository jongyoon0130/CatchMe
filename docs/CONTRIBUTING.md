# 처음 기여하기

[앱 소개](../README.md) · [화면에서 코드 찾기](../src/README.md) · [기능별 테스트](../tests/README.md) · [설정 파일 안내](README.md)

## 1. 작업에 필요한 환경 고르기

| 작업 | 준비할 것 | 확인할 수 있는 범위 |
| --- | --- | --- |
| 화면 수정·로컬 저장·테스트 | Git, [Bun](https://bun.sh/), 브라우저 | 홈, 계획표, 로컬 데이터와 자동 테스트 |
| 로그인·동기화 | [개발용 Supabase](SUPABASE_SETUP.md)와 테스트 계정 | Apple·Google 로그인, 기기 간 데이터 병합 |
| 앱에서 AI 대화 | Supabase 로그인과 [Gemini 서버 함수](../supabase/functions/gemini/index.ts) | 로그인한 사용자의 실제 AI 요청 |
| 네이티브 알람·앱 실행 | Mac, Xcode 26 이상, CocoaPods, [iOS 빌드 절차](CATCHME.md) | 앱 빌드와 네이티브 연결. 잠금 화면 알람은 실기기로 확인합니다. |

처음에는 서버 설정을 비워 두고 브라우저에서 시작하세요. Bun 1.3.14로 아래 흐름을 확인했습니다.

```sh
git clone https://github.com/jongyoon0130/CatchMe.git
cd CatchMe
bun install --frozen-lockfile
bun run dev
```

[홈 달력](http://127.0.0.1:5173/)을 열고 날짜를 선택해 보세요. 새로 추가한 할 일이 새로고침 후에도 남아 있는지 확인하는 것도 좋습니다. 개발 서버는 `Ctrl+C`로 종료합니다.

**로그인 화면이 먼저 뜬다면** [Supabase 연결 조건](../src/lib/shared/supabase.ts)을 확인하세요. URL과 클라이언트 키를 모두 설정하면 로그인 과정이 활성화됩니다. 로컬 모드와 로그인 모드를 비교할 때는 별도 브라우저 프로필을 사용하면 기존 작업 데이터를 분리할 수 있습니다.

## 2. 작은 변경 한 가지 따라가기

먼저 `main`에서 작업 브랜치를 만듭니다. 예를 들어 `git switch -c fix/todo-title`로 시작할 수 있습니다.

예를 들어 대화에서 고른 문장을 할 일로 옮길 때 제목의 길이 제한을 바꾼다고 가정합니다.

1. [ChatScreen.tsx](../src/components/chat/ChatScreen.tsx)에서 `todoDraftFromMessage`를 찾아 화면이 초안을 만드는 지점을 확인합니다.
2. [chatToPlan.ts](../src/lib/chat/chatToPlan.ts)에서 `messageToTodoTitle`과 `MAX_TITLE`을 확인합니다. 제목의 공백 정리와 길이 제한이 여기에 있습니다.
3. [chatToPlan.test.ts](../tests/chat/chatToPlan.test.ts)에 한도 직전·한도·한도 초과 사례를 작성합니다. `bun test ./tests/chat/chatToPlan.test.ts`로 바꾼 부분만 빠르게 확인합니다.
4. 실제 화면에서는 제목과 날짜를 수정한 뒤 취소하면 홈에 추가되지 않는지, **추가**를 누르면 선택한 날짜에 한 번만 저장되는지 확인합니다.

### 화면을 수정할 때

[화면 폴더](../src/components/)에서 실제 탭과 연결된 시작점을 확인합니다. 목표 생성은 [goals/planning/](../src/components/goals/planning/), 할 일 편집은 [goals/tasks/](../src/components/goals/tasks/)에 있습니다. 여러 탭이 함께 쓰는 UI는 [ui/](../src/components/ui/), 스타일은 [styles/](../src/styles/)에 둡니다.

### 새 로직을 둘 때

[기능별 폴더](../src/lib/)에서 가장 가까운 곳을 고릅니다. 예를 들어 알람을 해제할 때 입력한 문장을 비교하는 코드는 [alarms/dismiss/](../src/lib/alarms/dismiss/), 기기에서 알람을 예약하는 코드는 [alarms/nativeAlarm/](../src/lib/alarms/nativeAlarm/)에 둡니다. 기기 안에서만 저장하는 작업은 [storage/](../src/lib/storage/), 서버와 기록을 합치는 작업은 [sync/](../src/lib/sync/)가 담당합니다.

파일을 옮길 때는 화면의 import와 동적 import, [테스트](../tests/), [평가 도구](../eval/), [기능별 파일 안내](../src/lib/README.md)의 경로도 확인하세요.

## 3. 변경과 함께 검증 결과 남기기

새 기능이라면 [제품 원칙](PRODUCT_PRINCIPLES.md)을 먼저 읽어 보세요.

```sh
bun test
bun run tsc -p tests --noEmit
bun run lint
bun run build
git diff --check
git status --short
```

| 변경 범위 | 추가로 확인할 것 |
| --- | --- |
| 화면 | 변경 전후 화면, 좁은 화면에서 글자·버튼 잘림, 다른 탭에서 돌아온 뒤 상태 |
| 로그인·저장·동기화 | [이전 데이터 호환](../tests/auth-sync/catchMeMigration.test.ts), [계정 분리](../tests/auth-sync/localAccountScope.test.ts), 기존 앱 위에 업데이트한 뒤 로그인과 데이터 유지 |
| Swift·알람 | `bun run build:ios` 후 `bun run ios:open`. [iOS 알람](setup/IOS_NATIVE_ALARM.md)의 권한·예약·해제와 중복 울림을 기기에서 확인 |
| 지원·개인정보 페이지 | `bun run build:support` 후 `dist-support/` 확인. 운영 사이트는 현재 OAuth 복귀를 처리하므로 [웹 배포 조건](CATCHME.md)을 먼저 확인 |

PR에는 바꾼 이유, 확인 방법, 실제로 실행한 검사와 아직 확인하지 못한 환경을 적습니다. UI 변경에는 개인 정보가 없는 화면 예시를 붙이세요.

## 4. 공개 저장소에 올리기 전에

- [.env.example](../.env.example)은 변수 이름을 확인하는 예시입니다. 필요한 개발용 값은 로컬 `.env.local`에서 관리하세요. `VITE_`로 시작하는 값은 앱에 포함됩니다.
- Gemini 서버 키, Supabase 관리자 키, Apple 서명 파일, 실제 대화·사진·백업은 저장소와 `public/` 밖에 보관합니다.
- `futureme`가 들어간 기존 로그인 주소·저장 키·테이블과 앱 번들 ID에는 [호환 이유](CATCHME.md)가 있습니다. 이름 변경 전에 이전 앱이 읽고 쓰는 경로를 확인하세요.
- 소스는 `src/`와 `plugins/`에서 수정합니다. 생성되는 `dist/`, `dist-support/`, `ios/App/Pods/`와 `node_modules/`는 빌드 도구가 다시 만듭니다.
