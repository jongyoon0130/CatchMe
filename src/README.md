# 기능별로 코드 찾기

[앱 소개](../README.md) · [화면 폴더](components/) · [기능별 로직](lib/) · [테스트 실행](../tests/README.md) · [협업 가이드](../docs/CONTRIBUTING.md)

처음에는 **화면 → 동작 → 테스트** 순서로 한 행만 따라가 보세요. 예를 들어 “계획표에 넣기”를 눌렀을 때 문장이 잘린다면 채팅 화면에서 시작해 `chatToPlan.ts`의 `MAX_TITLE`과 테스트의 길이 조건을 확인하면 됩니다.

| 바꿀 부분 | 화면 또는 시작점 | 동작을 결정하는 코드 | 관련 테스트 |
| --- | --- | --- | --- |
| 하단 탭 순서와 전환 | [BottomNav](components/nav/BottomNav.tsx) · [TabPager](components/nav/TabPager.tsx) | [탭 목록과 기본 탭](components/nav/types.ts) · [AppShell](components/nav/AppShell.tsx) | [앱에서 확인](../docs/CONTRIBUTING.md) |
| 첫 대화 전 질문 | [ChatOnboarding](components/profile/ChatOnboarding.tsx) | [질문 순서](lib/profile/onboardingConfig.ts) · [답변 해석](lib/profile/personaModel.ts) | [온보딩](../tests/profile/onboardingDisplay.test.ts) |
| AI의 말투와 답변 | [ChatScreen](components/chat/ChatScreen.tsx) · [메시지 목록](components/chat/ChatMessageList.tsx) | [프롬프트](lib/ai/selfEngine.ts) · [예시 답변](lib/ai/voiceExamples.ts) · [Gemini 호출](../supabase/functions/gemini/index.ts) | [대화](../tests/chat/) · [AI 요청](../tests/ai/) |
| 메시지를 할 일로 저장 | [ChatScreen](components/chat/ChatScreen.tsx) | [초안 만들기](lib/chat/chatToPlan.ts) · [일상 할 일 저장](lib/goals/goalMiscTodos.ts) | [초안 생성](../tests/chat/chatToPlan.test.ts) |
| 홈 달력과 날짜별 할 일 | [GoalPlanSheet](components/goals/GoalPlanSheet.tsx) · [GoalDrilldownHome](components/goals/GoalDrilldownHome.tsx) | [날짜 계산](lib/goals/goalCalendar.ts) · [기간별 집계](lib/goals/goalHierarchyEngine.ts) | [오늘 할 일](../tests/goals/goalToday.test.ts) |
| 목표 생성과 반복 일정 | [목표 만들기](components/goals/planning/GoalCreateWizard.tsx) · [루틴](components/goals/routines/GoalRoutineDashboard.tsx) | [목표 저장](lib/goals/goalPlanStore.ts) · [반복 일정](lib/goals/goalRoutines.ts) | [목표와 루틴](../tests/goals/) |
| 프로필과 미래 사진 | [ProfileScreen](components/profile/ProfileScreen.tsx) · [ProfileFutureVision](components/profile/ProfileFutureVision.tsx) | [프로필 표시](lib/profile/profileDetail.ts) · [사진 생성](lib/profile/futureVisionEngine.ts) | [프로필](../tests/profile/) |
| 알람 예약과 해제 | [AlarmScreen](components/alarms/AlarmScreen.tsx) · [해제 화면](components/alarms/dismiss/AlarmDismissOverlay.tsx) | [예약 동기화](lib/alarms/nativeAlarm/sync.ts) · [AlarmKit](../plugins/catchme-alarm/ios/Sources/CatchMeAlarmPlugin/AlarmKitBridge.swift) | [알람](../tests/alarms/) |
| 일정 알림과 웹 푸시 | [알람 설정](components/settings/alarms/AlarmSettingsContent.tsx) | [할 일 알림](lib/notifications/taskReminderSync.ts) · [구독](lib/notifications/pushSubscriptions.ts) · [서버 발송](../supabase/functions/push-send/index.ts) | [알림](../tests/notifications/) |
| 로그인과 계정 전환 | [AuthScreen](components/auth/AuthScreen.tsx) · [AuthContext](contexts/AuthContext.tsx) | [인증 복귀](lib/auth/oauthRedirect.ts) · [계정별 데이터 분리](lib/auth/localAccountScope.ts) · [동기화](lib/sync/syncOrchestrator.ts) | [인증과 저장](../tests/auth-sync/) |

## 앱이 열릴 때

1. [index.html](../index.html)이 [main.tsx](main.tsx)를 불러옵니다. 이곳에서 로그인 상태, 공통 설정, 알람 해제 화면을 앱에 연결합니다.
2. [App.tsx](App.tsx)가 세션을 확인하고 기기의 기존 데이터를 읽습니다. Supabase가 설정돼 있고 세션이 없으면 로그인 화면이 먼저 열립니다.
3. 기본 탭인 [홈](components/goals/HomeScreen.tsx)은 [GoalApp](components/goals/GoalApp.tsx)을 엽니다. 오늘 보이는 달력과 계획표는 [components/goals/](components/goals/)에서 수정합니다. 채팅 탭에서는 [프로필 목록](components/profile/list/ProfileListScreen.tsx), 온보딩, 대화 화면 사이를 이동합니다.

## 새 파일을 둘 곳

- 화면은 [components/](components/) 안의 해당 기능 폴더에 둡니다. 두 화면 이상에서 공유하는 버튼, 시간 선택 휠, 로고는 [ui/](components/ui/)에서 찾을 수 있습니다.
- 화면과 독립적인 계산·저장·통신은 [lib/](lib/), React 생명 주기와 연결되는 코드는 [hooks/](hooks/), 앱 전체가 공유하는 로그인과 설정은 [contexts/](contexts/)에 있습니다.
- 데이터 구조를 바꾸기 전에 [프로필과 채팅](types/self.ts), [목표와 일정](types/goalPlan.ts)을 확인하세요. 저장된 데이터와 맞물린다면 [이전 버전 호환 조건](../docs/CATCHME.md)도 함께 읽어 보세요.
- 색상과 글꼴은 [index.css](styles/index.css), 공통 효과는 [styles/](styles/), 홈 계획표의 상세 스타일은 [goal-app.css](styles/goal-app.css)에 있습니다.
