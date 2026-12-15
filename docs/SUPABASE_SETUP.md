# Catch Me — Supabase + Google / Apple 로그인 설정

출시 앱은 기존 Supabase 프로젝트를 유지한다. 새 개발 환경에만 아래 초기 설정을 사용한다. [운영 전환 주의 사항](./CATCHME.md)을 먼저 확인한다.

## 1. Supabase 프로젝트 만들기

1. [supabase.com](https://supabase.com) → **New project** (예: `catchme`)
2. **SQL Editor** → `supabase/schema.sql` 내용 붙여넣고 **Run**
   - 이미 프로젝트가 있으면, 파일 맨 아래 `futureme_goal_data` 블록만 추가 실행해도 됩니다.
   - **2026-07-22 추가:** 반복 일정용 `routines` 컬럼. 이미 테이블을 만들었다면 아래 한 줄만 더 실행하세요.
     안 해도 앱은 돌아갑니다 — 반복 일정만 이 기기에 남고 클라우드로 안 넘어갑니다.

     ```sql
     alter table public.futureme_goal_data
       add column if not exists routines jsonb not null default '[]'::jsonb;
     ```
3. **Project Settings → API** 에서 복사:
   - Project URL → `VITE_SUPABASE_URL`
   - anon public key → `VITE_SUPABASE_ANON_KEY`

## 2. Google OAuth (Supabase)

1. Supabase **Authentication → Providers → Google** 활성화
2. [Google Cloud Console](https://console.cloud.google.com/) → OAuth 클라이언트 ID (웹) 생성
3. **Authorized redirect URIs**:
   ```
   https://YOUR_PROJECT.supabase.co/auth/v1/callback
   ```
4. Client ID / Secret → Supabase Google provider 입력

## 2b. Sign in with Apple (Supabase)

App Store 제출을 위해 Google과 함께 Apple 로그인이 필요합니다.  
**상세:** [`docs/setup/APPLE_SIGN_IN.md`](setup/APPLE_SIGN_IN.md)

요약:

1. Apple Developer: App ID `app.futureme.studio` + Services ID + `.p8` Key
2. Supabase **Authentication → Providers → Apple** — Services ID를 Client IDs **첫 번째**로
3. iOS: Xcode → Sign in with Apple capability

## 3. Redirect URL (Supabase Auth)

**Authentication → URL Configuration**

| 항목 | 값 |
|------|-----|
| Site URL | `https://future-me-studio.vercel.app` (2026년 12월 16일부터 CatchMe 운영 기본값) |
| Redirect URLs | 기존 운영 허용 목록 7개 유지. 아래는 호환에 필요한 일부 주소다. |

전체 허용 목록은 대시보드에서 확인한다. 일부 주소만으로 덮어쓰지 않는다.

- `https://futureme-beta.vercel.app`
- `https://future-me-studio.vercel.app`
- `http://localhost:5173`
- `app.futureme.studio://auth/callback` ← **iOS/Android Capacitor OAuth**

[Supabase의 기본 주소 처리](https://supabase.com/docs/guides/auth/redirect-urls)에 따라 명시한 복귀 주소가 허용되면 그 주소를 사용한다. iOS의 Google 로그인은 기존 앱 스킴을 사용한다. Apple 네이티브 로그인은 기존 번들 ID와 Supabase 콜백으로 인증한다. 구 Mac 앱과 웹은 `futureme-beta.vercel.app`을 직접 열고 그 주소로 돌아간다. 이 도메인은 기존 Vercel 배포에 남겨 뒀다.

전환 전후 Google·Apple 인증 시작과 취소 시 복귀 경로를 확인했다. 실기기에서 기존 계정 로그인, 세션 재개, 이전 데이터 표시와 동기화는 별도 확인이 필요하다. 지원 전용 HTML로 운영 루트를 교체하면 인증 응답을 처리할 수 없다.

### 기본 주소 복구

기본 주소로 돌아오는 흐름에 문제가 있으면 구 사이트가 같은 프로젝트에 연결돼 있고 정상 응답하는지 먼저 확인한다. 기존 운영 프로젝트의 **Authentication → URL Configuration → Site URL**만 `https://futureme-beta.vercel.app`으로 되돌린다. 허용 주소, Apple·Google 설정, 키와 세션은 그대로 유지한다. 기본 복귀와 기존 iOS 및 웹의 명시적 복귀를 각각 재검증한다.

## 4. 환경 변수

### 로컬

홈과 로컬 저장만 둘러볼 때는 환경 변수 없이 실행한다. 로그인과 서버 기능을 연결할 때만 저장소 루트의 [.env.example](../.env.example)을 참고해 `.env.local`에 개발용 `VITE_SUPABASE_URL`과 `VITE_SUPABASE_ANON_KEY`를 설정하고 `bun run dev`를 다시 실행한다.

개발 서버의 기본 주소는 `http://127.0.0.1:5173`이다. 로그인 후 돌아올 주소가 개발 프로젝트의 허용 목록과 일치하는지 확인한다. `localhost`와 `127.0.0.1`은 브라우저에서 별도 주소로 취급한다.

### Vercel

현재 [지원 전용 빌드](../scripts/build-support.ts)는 로그인 응답을 처리하지 않는다. 개발 환경을 연결할 때 운영 배포나 운영 허용 목록을 변경할 필요가 없다. [운영 주소와 배포 조건](./CATCHME.md)을 확인한다.

### Xcode Cloud (iOS 앱) ← 빠뜨리기 쉬움

**웹(Vercel)에 넣은 것과 별개로 여기에도 넣어야 합니다.** 앱은 Vercel이 아니라
Xcode Cloud가 따로 빌드하기 때문에, 웹이 잘 된다고 앱도 되는 게 아닙니다.

App Store Connect → **Xcode Cloud** → 워크플로 **[Edit]** → **[Environment]**
→ *Environment Variables* 에 `+` 로 두 개:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

> 값에 따옴표를 붙이지 마세요. `.env` 파일에서 복사할 때 `VITE_...=` 앞부분과
> 따옴표는 빼고 **값만** 넣습니다.

**넣지 않으면 어떻게 되나 (2026-08-13에 실제로 겪음):**
빌드는 그냥 성공하는데, 나온 앱에는 **로그인 화면이 아예 없고**(`AccountSettingsSection`이
`configured=false`면 아무것도 안 그림) **AI도 안 됩니다**(AI는 로그인한 사람만 쓰는
서버 프록시를 거친다 — §5b). 그런 앱이 TestFlight까지 나갔다.

지금은 [`ios/App/ci_scripts/ci_post_clone.sh`](../ios/App/ci_scripts/ci_post_clone.sh)가
빌드 앞에서 이 값을 확인하고, 없으면 **빌드를 멈추고** 무엇이 없는지 알려준다.
값이 있으면 빌드 로그에 이렇게 찍히므로 TestFlight를 기다리지 않고 확인할 수 있다:

```
==> Supabase 환경변수 확인
    VITE_SUPABASE_URL      = https://<프로젝트>.supabase.co
    VITE_SUPABASE_ANON_KEY = (설정됨 · 208자)
```

환경변수를 바꿨으면 **빌드를 다시 돌려야** 반영됩니다.

## 5. 동작

| 상황 | 동작 |
|------|------|
| env 없음 | 로그인 없이 로컬 전용 |
| Google 로그인 | 프로필·채팅·홈 목표·할 일 클라우드 동기화 |
| Apple 로그인 | Google과 동일 (웹 OAuth / iOS 네이티브) |
| Gemini API 키 | **기기 localStorage만** — 클라우드로 보내지 않는다 (§5b 프록시를 켜면 유저는 넣을 필요도 없다) |

## 5b. AI 프록시 (`gemini` 함수) — 유저가 키를 넣지 않아도 되게

서버가 **우리 키 하나**로 구글을 대신 부른다. 유저 기기에는 키가 가지 않고,
우리도 유저 키를 갖지 않는다.

### 별도 개발 환경의 AI 연결

1. 개발 프로젝트에 [사용량 테이블](../supabase/migrations/20260812090000_ai_proxy_usage.sql)과 [대화·이미지 구분](../supabase/migrations/20260813210000_ai_usage_by_kind.sql)이 순서대로 적용됐는지 확인한다. 서버 함수는 `consume_ai_quota`의 `p_kind` 인자를 사용한다.
2. Supabase의 서버 함수 비밀값에 `GEMINI_API_KEY`를 설정한다. `VITE_` 환경 변수에 넣으면 앱 파일에 포함된다.
3. [gemini 함수](../supabase/functions/gemini/index.ts)를 개발 프로젝트에 배포한다. [인증 설정](../supabase/config.toml)의 `verify_jwt = true`를 유지한다.
4. 테스트 계정으로 로그인해 메시지를 한 번 보내고, 세션이 없는 요청은 거절되는지 확인한다. 실제 모델 호출에는 비용이 들 수 있다.

### 한도

함수의 코드 기본값은 사용자당 하루 텍스트 요청 `AI_DAILY_LIMIT` 200회, 이미지 요청 `AI_IMAGE_DAILY_LIMIT` 1회다. 환경별 설정에 따라 달라진다. 요약과 분석 요청이 추가될 수 있어 대화 횟수와 호출 횟수는 다르다.

## 6. TalkBack과 분리

- DB 테이블: `futureme_profiles`, `futureme_chats`, `futureme_settings`, `futureme_goal_data`
- TalkBack(`talkback_*`)과 **데이터 섞이지 않음**
