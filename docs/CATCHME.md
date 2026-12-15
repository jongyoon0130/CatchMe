# Catch Me. iOS 개발과 업데이트

개발 저장소는 [jongyoon0130/CatchMe](https://github.com/jongyoon0130/CatchMe)다. 이 문서를 초기 출시 기록보다 우선한다. 기존 앱 ID 6798162633과 번들 ID `app.futureme.studio`로 업데이트한다. 새 App ID나 새 인증 프로젝트를 만들지 않는다.

## 빌드

1. 저장소 루트에서 `bun install --frozen-lockfile`을 실행한다. 서버 키, 서명 키와 복구 데이터는 소스 트리 밖에 둔다. 로컬 환경 변수는 이미 있는 파일을 덮어쓰지 않고 `.env.example`의 이름만 참고한다.
2. `bun test`와 `bun run lint`로 확인하고 `bun run build:ios`로 React 화면을 빌드한 뒤 Capacitor와 CocoaPods를 동기화한다. Xcode 26 이상과 CocoaPods가 필요하다.
3. `ios/App/App.xcworkspace`의 `App` 스킴을 연다. 서명 없는 빌드는 아래 명령으로 검사할 수 있다.

```sh
xcodebuild -workspace ios/App/App.xcworkspace -scheme App -configuration Debug \
  -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
```

`bun run dev`는 개발용 미리보기다. `dist/`는 앱에 포함되는 화면이다. `bun run build:support`가 만드는 `dist-support/`에 지원, 개인정보 처리방침, 아이콘만 들어간다. Vercel 설정이 이 출력을 사용한다. Git의 기존 Vercel 프로젝트에서 Output Directory와 Build Command를 별도로 덮어쓰는지 먼저 확인한다. 운영 전환 전에는 기존 웹 이용자의 로컬 내보내기와 인증·알림 경로가 유지되는지 확인한다. 새 버전의 App Store 제출은 별도 작업이다.

## 운영 로그인 주소와 웹 배포

2026년 12월 16일 Supabase의 Site URL을 `https://future-me-studio.vercel.app`으로 옮겼다. 현재 CatchMe가 운영 중이고 같은 Supabase 세션을 처리하는 주소다. [인증 설정과 복구 방법](./SUPABASE_SETUP.md#3-redirect-url-supabase-auth)을 참고한다.

**현재 운영 웹과 iOS 빌드를 분리한다.** `vercel.json`의 `git.deploymentEnabled.main`을 `false`로 설정해 main 병합이 운영 웹을 교체하지 않게 했다. 다른 브랜치의 미리보기와 Xcode Cloud 설정은 그대로 유지한다. 이 브랜치의 `vercel.json`은 루트를 지원 페이지로 보낸다. 이대로 운영 배포를 교체하면 기본 주소로 돌아오는 사용자의 로그인 응답을 처리할 수 없다. 인증을 처리하는 루트를 유지하거나 동작을 검증한 별도 인증 주소로 옮긴 뒤 지원 전용 배포로 전환한다. 전환이 끝나면 해당 브랜치 설정을 제거해 자동 배포를 재개한다. 미리보기를 운영으로 승격하는 경우에도 먼저 인증 복귀를 확인한다.

## 호환 범위와 제거 조건

| 대상 | 유지 이유와 전환 조건 |
| --- | --- |
| 번들 ID와 Apple 로그인 | 출시 빌드와 Apple ID 토큰 검증에 쓰는 `app.futureme.studio`는 영구 유지한다. 기존 Apple Services ID는 공급자 설정과 계정 연속성을 검증하기 전까지 유지한다. |
| OAuth | 기존 `app.futureme.studio://auth/callback`과 `app.catchme.studio://auth/callback`을 수신한다. Supabase 허용 목록에 새 주소를 **추가**하고 실기기에서 두 공급자의 로그인을 검증한 뒤 `VITE_CATCHME_OAUTH=true`로 전환한다. 구버전이 남아 있는 동안 이전 주소도 허용한다. |
| 서비스 주소 | `future-me-studio.vercel.app`은 현재 CatchMe 기본 인증·지원·개인정보·푸시 주소다. `futureme-beta.vercel.app`은 구 Mac 앱과 웹이 직접 열고 로그인 후 돌아오는 주소다. 구 버전의 이용 종료와 데이터 이전을 확인할 때까지 해당 배포와 허용 목록을 유지한다. |
| 기기 저장소 | `deviceStorage.ts`가 이전 `futureme-` 설정·프로필·사진·알람과 세션 키를 읽을 때 복사하고 변경을 양쪽에 반영한다. 공간이 부족하면 기존 읽기를 유지한다. `goal-*`는 계속 사용하는 목표 엔진의 키다. `chatDb.ts`는 해당 프로필이 없을 때만 과거 IndexedDB에서 가져온다. 이전 버전으로 돌아갈 수 있는 동안 예전 이름을 유지한다. 프로필 전환·삭제 시 이전 캐시가 되살아나지 않도록 두 이름을 정리한다. 이전 `talkback`, `aime` 데이터와 v1 백업 가져오기는 이전 가능한 최저 버전을 올리기 전까지 지원한다. |
| 알람 | `CatchMeAlarm`이 Swift 모듈이며 `CatchmeAlarm`은 Capacitor가 패키지명에서 만드는 Pod 이름이다. `AlarmDefaults`가 이전 UserDefaults를 읽고 함께 기록한다. 설치 전에 예약한 알람을 위해 기존 무음 파일명, App Intent 영구 ID, 알림 식별자와 `fm-task-`를 인식한다. 기존 예약이 만료 또는 갱신된 뒤에만 정리한다. 이전 서비스 워커 메시지와 중복 방지 DB도 기존 워커가 남아 있는 동안 유지한다. |
| 서버 | 테이블의 물리 이름, 마이그레이션 이력, 예약 작업과 서버 함수 URL은 기존 클라이언트가 사용한다. 목표 Realtime은 뷰가 아닌 원본 테이블 발행을 유지한다. 기존 발신 작업을 복제하면 같은 알림이 두 번 발송될 수 있다. 이전 버전, 예약 작업, 구독이 모두 전환되기 전에는 원본을 제거하지 않는다. |

## DB 전환 순서

기본 설정에서는 기존 물리 테이블을 사용한다. PostgreSQL 15 이상에서 `supabase/migrations/20261215133000_catchme_views.sql`이 원본 12개에 대해 호출자 권한으로 동작하는 뷰를 추가한다. 원본 행 복사나 삭제는 없다. 기존 초기화 이력의 SQL 전체를 운영 DB에 재실행하지 않는다.

1. 격리 DB에서 기존 테이블, RLS, 계정별 읽기·쓰기와 고유 키를 검증한다. 운영 변경 전에 백업 및 복구 가능성을 확인한다.
2. 2026년 12월 15일 운영 DB에 이 파일을 적용했다. 뷰의 원본 연결과 사용자별 권한, 원본 정책과 Realtime 발행 설정을 확인했다. 전환 전 익명 역할 차단, 두 테스트 계정 간 접근 차단, PostgREST upsert, 목표 Realtime, 예약 발송 중복 방지를 확인한다.
3. 앱은 `VITE_CATCHME_VIEWS=true`, Edge Functions는 `CATCHME_VIEWS=true`로 독립 전환한다. 문제가 생기면 각 값을 해제하고 재빌드하거나 다시 배포한다. 원본 테이블과 데이터는 그대로 둔다.

## 출시 전 기기 확인

실기기 테스트 계정으로 구버전의 목표·프로필·채팅·사진·설정·예약 알람을 만든 뒤 앱 삭제 없이 덮어 설치한다. 로그인 재개와 다른 기기에서의 양방향 동기화, 잠금 상태에서 예약 알람 울림·해제·중복 방지, 알림을 누른 뒤 이동을 점검한다. 클라우드나 화면을 끈 로컬 운영 모드의 결과와 출시 빌드 결과를 구분한다.
