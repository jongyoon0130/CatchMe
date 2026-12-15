<div align="center">
  <img src="public/icon.png" alt="" width="72" height="72">
  <h1>Catch Me.</h1>
  <p><strong>5년 뒤의 나와 대화하고, 대화 속 한 문장을 오늘의 할 일로 옮기는 iOS 앱</strong></p>
  <p>React와 TypeScript로 화면을 만들고 Capacitor로 iPhone에서 실행합니다.<br>
  대화는 Gemini가, 로그인과 동기화는 Supabase가, 시스템 알람은 Swift와 AlarmKit이 맡습니다.</p>

  <p>
    <a href="https://apps.apple.com/kr/app/id6798162633">App Store</a> ·
    <a href="#로컬에서-실행하기">로컬 실행</a> ·
    <a href="src/README.md">기능별 코드 찾기</a> ·
    <a href="docs/CONTRIBUTING.md">협업 가이드</a> ·
    <a href="docs/README.md">문서 목록</a>
  </p>

  <img src="docs/images/chat.png" width="23%" alt="5년 뒤의 나에게 고민을 털어놓는 대화 화면">
  <img src="docs/images/goal.png" width="23%" alt="습관과 프로젝트 중에서 새 목표를 고르는 화면">
  <img src="docs/images/home.png" width="23%" alt="날짜별 달성도를 배터리로 표시한 홈 달력">
  <img src="docs/images/alarm.png" width="23%" alt="미래의 내가 보낸 문구가 담긴 알람 화면">
</div>

## 한 문장이 할 일이 되기까지

채팅 프로필을 만들 때 지금의 생활과 5년 뒤에 보내고 싶은 하루를 적습니다. AI는 그 답변과 목표 진행 상황을 바탕으로, 그 시간을 먼저 살아본 나의 입장에서 대화합니다.

예를 들어 취업 준비가 막막한 날, 대화에서 **“오늘은 이력서 첫 줄만 고쳐 보자”**라는 문장이 마음에 들었다면 이렇게 쓸 수 있습니다.

1. 메시지를 길게 누르고 **계획표에 넣기**를 고릅니다. [채팅 화면](src/components/chat/ChatScreen.tsx)이 선택한 문장을 [할 일 초안](src/lib/chat/chatToPlan.ts)으로 만듭니다.
2. 제목을 **이력서 첫 줄 고치기**로 다듬고 날짜를 고릅니다. **추가**를 누른 시점에 [일상 할 일](src/lib/goals/goalMiscTodos.ts)로 저장합니다.
3. 홈에서 할 일을 마치면 [계획표 읽기 코드](src/lib/chat/goalPlanBridge.ts)가 진행 상황을 요약해 [다음 대화](src/lib/ai/selfEngine.ts)에 반영합니다.

이 흐름은 [초안 생성 테스트](tests/chat/chatToPlan.test.ts)와 [계획표 연동 테스트](tests/goals/goalPlanBridge.test.ts)에서 확인할 수 있습니다.

## 어떻게 만들었나요?

| 영역 | 구현 방식 | 코드 |
| --- | --- | --- |
| 화면과 탐색 | React 19와 TypeScript로 홈·채팅·알람·프로필을 구성합니다. Vite로 빌드하고 Capacitor로 iOS 앱에 담습니다. | [앱 시작](src/main.tsx) → [화면 전환](src/App.tsx) |
| 미래의 나 | 온보딩 답변과 최근 기록을 조합해 Gemini에 보낼 지시문을 만듭니다. 기본 경로에서는 서버 함수가 로그인과 사용량을 확인하고 AI를 호출합니다. | [대화 구성](src/lib/ai/selfEngine.ts) → [서버 함수](supabase/functions/gemini/index.ts) |
| 저장과 동기화 | 기기에 프로필과 채팅을 저장합니다. Apple·Google로 로그인하면 Supabase를 통해 기기와 서버의 기록을 합칩니다. | [기기 저장](src/lib/storage/storage.ts) → [동기화](src/lib/sync/syncOrchestrator.ts) |
| iPhone 알람 | 직접 만든 Capacitor 플러그인이 알람 시각과 반복 요일을 Swift로 전달합니다. iOS 26의 AlarmKit이 예약을 처리합니다. | [예약 전달](src/lib/alarms/nativeAlarm/sync.ts) → [Swift 구현](plugins/catchme-alarm/ios/Sources/CatchMeAlarmPlugin/AlarmKitBridge.swift) |

[설계와 구현 배경](docs/ARCHITECTURE.md) · [제품 원칙](docs/PRODUCT_PRINCIPLES.md) · [실제 화면별 소스와 테스트](src/README.md)

## 로컬에서 실행하기

[Bun](https://bun.sh/)을 설치한 뒤 아래 명령을 실행하세요. **앱 화면을 둘러보고 테스트를 실행할 때는 계정이나 API 키가 필요 없습니다.**

```sh
git clone https://github.com/jongyoon0130/CatchMe.git
cd CatchMe
bun install --frozen-lockfile
bun run dev
```

[로컬 미리보기](http://127.0.0.1:5173/)에서 홈 달력을 열어 보세요. 다른 터미널에서 저장소 루트로 이동해 `bun test`를 실행하면 전체 테스트가 시작됩니다.

- **로그인·동기화·AI 대화**를 시험하려면 [개발용 Supabase 설정](docs/SUPABASE_SETUP.md)을 따르세요. 앱에 서버용 AI 키를 넣지 않습니다.
- **iOS 앱**을 빌드하려면 Mac, Xcode 26 이상, CocoaPods가 필요합니다. [빌드와 기존 앱 업데이트](docs/CATCHME.md)에서 이어가세요.

## 어떤 폴더를 열면 되나요?

| 하고 싶은 일 | 열어 볼 곳 |
| --- | --- |
| 화면이나 기능 수정 | [`src/components/`](src/components/) 화면 · [`src/lib/`](src/lib/) 기능별 로직 · [`src/types/`](src/types/) 데이터 형식 |
| iPhone에서 실행하거나 알람 수정 | [`ios/`](ios/) Xcode 프로젝트 · [`plugins/catchme-alarm/`](plugins/catchme-alarm/) Swift 플러그인 |
| 서버와 데이터 구조 확인 | [`supabase/`](supabase/README.md) 데이터베이스와 서버 함수 |
| 코드 검증 또는 AI 답변 비교 | [`tests/`](tests/README.md) 자동 테스트 · [`eval/`](eval/) 실제 모델 응답 평가 |
| 지원 페이지나 배포 도구 확인 | [`public/`](public/) 정적 파일 · [`scripts/`](scripts/README.md) 빌드·출시 도구 |

[루트 설정 파일과 전체 문서](docs/README.md) · [첫 변경부터 PR까지](docs/CONTRIBUTING.md)

---

**함께 만든 사람**　[장지웅](https://github.com/jiwoong83) · [박종윤](https://github.com/jongyoon0130)<br>
[앱 지원](https://future-me-studio.vercel.app/support.html) · [개인정보 처리방침](https://future-me-studio.vercel.app/privacy.html)
