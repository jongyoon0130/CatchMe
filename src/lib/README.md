# 기능별 로직 찾기

[화면에서 시작하기](../README.md) · [데이터 형식](../types/) · [테스트 목록](../../tests/README.md)

같은 기능이라도 데이터를 보내는 방향에 따라 파일이 달라집니다. 메시지를 계획표에 넣을 때는 [chatToPlan.ts](chatToPlan.ts), 계획표에서 읽은 내용을 AI에게 전할 때는 [goalPlanBridge.ts](goalPlanBridge.ts)를 엽니다. 홈의 목표 저장은 [goalPlanStore.ts](goalPlanStore.ts)가 맡습니다.

[프로필과 AI 대화](#프로필과-ai-대화) · [홈과 계획표](#홈과-계획표) · [알람과 알림](#알람과-알림) · [로그인과 저장](#로그인과-저장)

## 프로필과 AI 대화

| 작업 | 파일 |
| --- | --- |
| 질문과 답변을 프로필로 구성 | [onboardingConfig.ts](onboardingConfig.ts) · [personaModel.ts](personaModel.ts) · [primaryProfile.ts](primaryProfile.ts) |
| 프로필 목록과 상세 화면에 표시할 문구 | [profileSummary.ts](profileSummary.ts) · [profileDetail.ts](profileDetail.ts) · [profilePhrases.ts](profilePhrases.ts) |
| 프로필 사진 저장과 미래 사진 생성 | [profilePhotos.ts](profilePhotos.ts) · [futureVisionEngine.ts](futureVisionEngine.ts) |
| 대화 지시문, 말투 예시, 미래의 기억 | [selfEngine.ts](selfEngine.ts) · [voiceExamples.ts](voiceExamples.ts) · [futureMemory.ts](futureMemory.ts) |
| 메시지 표시와 답변 순서, 위기 표현 감지 | [chatDisplay.ts](chatDisplay.ts) · [chatReplyPlan.ts](chatReplyPlan.ts) · [crisisDetect.ts](crisisDetect.ts) |
| 서버 프록시 또는 기기에 저장한 개발자 키 선택 | [geminiApiKey.ts](geminiApiKey.ts) · [aiProxy.ts](aiProxy.ts) |
| 대화에서 할 일 초안 만들기 | [chatToPlan.ts](chatToPlan.ts) |
| 목표 진행 상황을 읽어 대화에 전달 | [goalPlanBridge.ts](goalPlanBridge.ts) |
| 과거 대화에서 남긴 고민과 행동 기록 | [growthStore.ts](growthStore.ts) |

## 홈과 계획표

| 작업 | 파일 |
| --- | --- |
| 계획표 소유자와 목표 데이터 저장·복원 | [goalAppOwner.ts](goalAppOwner.ts) · [goalPlanStore.ts](goalPlanStore.ts) · [goalPlanSnapshot.ts](goalPlanSnapshot.ts) |
| 새 목표 종류와 질문 순서 | [goalCreationConfig.ts](goalCreationConfig.ts) · [goalPlannerConfig.ts](goalPlannerConfig.ts) · [goalMotivationConfig.ts](goalMotivationConfig.ts) |
| 계획 생성, 기간 계산, AI 제안 | [goalTemplateEngine.ts](goalTemplateEngine.ts) · [goalHorizon.ts](goalHorizon.ts) · [planSuggestionEngine.ts](planSuggestionEngine.ts) |
| 월·주·일 단위 집계와 항목 변경 | [goalHierarchyEngine.ts](goalHierarchyEngine.ts) · [goalHierarchyMutations.ts](goalHierarchyMutations.ts) · [goalPlanMutations.ts](goalPlanMutations.ts) |
| 기존 목표의 동기 답변과 섹션 복원 | [goalMotivationRecovery.ts](goalMotivationRecovery.ts) · [goalSectionHydration.ts](goalSectionHydration.ts) |
| 일상 할 일과 분류 이동 | [goalMiscTodos.ts](goalMiscTodos.ts) · [goalHomeCategoryMove.ts](goalHomeCategoryMove.ts) |
| 달력 날짜와 할 일 시간 | [goalCalendar.ts](goalCalendar.ts) · [goalTaskTime.ts](goalTaskTime.ts) |
| 반복 규칙과 주간 목표 횟수 | [goalRoutines.ts](goalRoutines.ts) · [goalRoutineEngine.ts](goalRoutineEngine.ts) |
| 대화 프로필에 속한 기존 플래너 데이터 | [plannerStore.ts](plannerStore.ts) |

## 알람과 알림

| 작업 | 파일 |
| --- | --- |
| 사용자 알람 저장과 울릴 시각 계산 | [userAlarms.ts](userAlarms.ts) · [clockAlarmEngine.ts](clockAlarmEngine.ts) · [alarmTime.ts](alarmTime.ts) |
| 알람 설정, 권한과 준비 상태 | [alarmStore.ts](alarmStore.ts) · [alarmSettingsStatus.ts](alarmSettingsStatus.ts) · [alarmBootstrap.ts](alarmBootstrap.ts) |
| 일정 시작·종료 시각과 앱 내 실행 예약 | [alarmEngine.ts](alarmEngine.ts) · [alarmScheduler.ts](alarmScheduler.ts) |
| 소리·진동 모드, 울림 상태 | [alarmAlertMode.ts](alarmAlertMode.ts) · [alarmSound.ts](alarmSound.ts) · [alarmRingingStore.ts](alarmRingingStore.ts) |
| 해제 문구 생성과 저장 | [alarmDismissPhraseEngine.ts](alarmDismissPhraseEngine.ts) · [alarmDismissPhrase.ts](alarmDismissPhrase.ts) |
| 해제 대상과 입력 일치 판정, 알림에서 앱 열기 | [alarmDismissContext.ts](alarmDismissContext.ts) · [alarmDismissMatch.ts](alarmDismissMatch.ts) · [alarmDeepLink.ts](alarmDeepLink.ts) |
| Swift 연동 규격과 플러그인 등록 | [nativeAlarm/index.ts](nativeAlarm/index.ts) · [nativeAlarm/types.ts](nativeAlarm/types.ts) · [nativeAlarm/plugin.ts](nativeAlarm/plugin.ts) |
| 네이티브 예약 동기화, 해제 처리, 웹 대체 구현 | [nativeAlarm/sync.ts](nativeAlarm/sync.ts) · [nativeAlarm/fire.ts](nativeAlarm/fire.ts) · [nativeAlarm/catchMeAlarmWeb.ts](nativeAlarm/catchMeAlarmWeb.ts) |
| 웹 푸시와 서비스 워커의 알람 동기화 | [alarmPushClient.ts](alarmPushClient.ts) · [alarmSwSync.ts](alarmSwSync.ts) |
| 알림 권한, 구독 정보와 시험 발송 | [notify.ts](notify.ts) · [pushSubscriptions.ts](pushSubscriptions.ts) · [pushSend.ts](pushSend.ts) |
| 할 일 알림 계산, 서버와 기기의 예약 갱신 | [notifyReminders.ts](notifyReminders.ts) · [reminderSync.ts](reminderSync.ts) · [taskReminderSync.ts](taskReminderSync.ts) |

## 로그인과 저장

| 작업 | 파일 |
| --- | --- |
| Supabase 연결, 로그인 복귀 주소, 네이티브 인증 | [supabase.ts](supabase.ts) · [oauthRedirect.ts](oauthRedirect.ts) · [nativeOAuth.ts](nativeOAuth.ts) |
| Apple 로그인과 일회용 난수 | [appleAuth.ts](appleAuth.ts) · [authNonce.ts](authNonce.ts) |
| 계정 작업과 사용자별 저장 영역 분리 | [accountActions.ts](accountActions.ts) · [localAccountScope.ts](localAccountScope.ts) |
| 기기 저장 키 호환, 프로필과 백업, 채팅 기록 | [deviceStorage.ts](deviceStorage.ts) · [storage.ts](storage.ts) · [chatDb.ts](chatDb.ts) |
| 동기화 순서와 실패 상태 | [syncOrchestrator.ts](syncOrchestrator.ts) · [syncStatus.ts](syncStatus.ts) |
| 서버 테이블 이름과 프로필·채팅 전송 | [cloudTables.ts](cloudTables.ts) · [cloudSync.ts](cloudSync.ts) |
| 목표 병합, 실시간 변경 수신과 적용 상태 | [goalDataSync.ts](goalDataSync.ts) · [goalDataRealtime.ts](goalDataRealtime.ts) · [goalDataSyncState.ts](goalDataSyncState.ts) |
| 사진, 알람, 설정 동기화 | [profilePhotosSync.ts](profilePhotosSync.ts) · [alarmDataSync.ts](alarmDataSync.ts) · [settingsSync.ts](settingsSync.ts) |
| 실행 환경, 앱 이름과 테마 | [platform.ts](platform.ts) · [brand.ts](brand.ts) · [themes.ts](themes.ts) |

기존 저장 키나 인증 주소를 바꾸기 전에는 [업데이트 호환 조건](../../docs/CATCHME.md)을 확인하세요. 서버 함수와 권한은 [Supabase 안내](../../supabase/README.md)에 정리했습니다.
