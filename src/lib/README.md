# 기능별 로직

[화면과 테스트 찾기](../README.md) · [데이터 형식](../types/) · [협업 가이드](../../docs/CONTRIBUTING.md)

메시지를 **할 일로 보내는** 코드는 [chat/chatToPlan.ts](chat/chatToPlan.ts)에 있습니다. 사용자가 추가를 누르면 [goals/goalMiscTodos.ts](goals/goalMiscTodos.ts)가 저장합니다. 반대로 AI가 **계획표를 읽을** 때는 [chat/goalPlanBridge.ts](chat/goalPlanBridge.ts)를 사용합니다.

| 폴더 | 이곳에서 다루는 기능 |
| --- | --- |
| [`ai/`](ai/) | 프롬프트 조립 · 말투 예시 · 미래의 기억 · Gemini 호출과 키 선택 |
| [`chat/`](chat/) | 메시지 표시 · 답변 순서 · 메시지와 할 일의 연결 |
| [`goals/`](goals/) | 목표 생성 · 달력 · 할 일 · 루틴 |
| [`profile/`](profile/) | 프로필 만들기 · 미래 사진 · 과거 기록 |
| [`alarms/`](alarms/) | 알람 시각 · 해제 문구 · iOS 네이티브 플러그인 연결 |
| [`notifications/`](notifications/) | 할 일 알림 · 푸시 구독 · 서비스 워커 |
| [`auth/`](auth/) | Apple·Google 로그인 · 인증 복귀 주소 · 계정 분리 |
| [`storage/`](storage/) | 저장 키 호환 · 백업 · 채팅 보관 |
| [`sync/`](sync/) | 데이터 병합 · 실시간 수신 · 실패 상태 |
| [`shared/`](shared/) | Supabase 클라이언트 · 실행 환경 · 앱 이름과 테마 |

## [ai/](ai/) AI 요청과 답변 생성

| 작업 | 파일 |
| --- | --- |
| 대화 지시문과 응답 처리 | [selfEngine.ts](ai/selfEngine.ts) |
| 말투 예시와 미래의 기억 | [voiceExamples.ts](ai/voiceExamples.ts) · [futureMemory.ts](ai/futureMemory.ts) |
| 모델 요청과 인증 방식 선택 | [aiProxy.ts](ai/aiProxy.ts) · [geminiApiKey.ts](ai/geminiApiKey.ts) |

## [chat/](chat/) 채팅과 계획표 연결

| 작업 | 파일 |
| --- | --- |
| 화면 표시, 답변 순서와 위기 표현 감지 | [chatDisplay.ts](chat/chatDisplay.ts) · [chatReplyPlan.ts](chat/chatReplyPlan.ts) · [crisisDetect.ts](chat/crisisDetect.ts) |
| 메시지를 할 일 초안으로 변환 | [chatToPlan.ts](chat/chatToPlan.ts) |
| 계획표의 진행 상황을 읽어 대화에 전달 | [goalPlanBridge.ts](chat/goalPlanBridge.ts) |

## [goals/](goals/) 홈과 계획표

목표를 처음 만들 때 쓰는 질문과 계획 생성 코드는 [planning/](goals/planning/)에 있습니다.

| 작업 | 파일 |
| --- | --- |
| 계획표 소유자, 저장과 복원 | [goalAppOwner.ts](goals/goalAppOwner.ts) · [goalPlanStore.ts](goals/goalPlanStore.ts) · [goalPlanSnapshot.ts](goals/goalPlanSnapshot.ts) |
| 달력 날짜와 할 일 시간 | [goalCalendar.ts](goals/goalCalendar.ts) · [goalTaskTime.ts](goals/goalTaskTime.ts) |
| 월·주·일 집계와 항목 변경 | [goalHierarchyEngine.ts](goals/goalHierarchyEngine.ts) · [goalHierarchyMutations.ts](goals/goalHierarchyMutations.ts) · [goalPlanMutations.ts](goals/goalPlanMutations.ts) |
| 일상 할 일과 분류 이동 | [goalMiscTodos.ts](goals/goalMiscTodos.ts) · [goalHomeCategoryMove.ts](goals/goalHomeCategoryMove.ts) |
| 반복 규칙과 주간 목표 | [goalRoutines.ts](goals/goalRoutines.ts) · [goalRoutineEngine.ts](goals/goalRoutineEngine.ts) |
| 대화 프로필에 속한 기존 플래너 | [plannerStore.ts](goals/plannerStore.ts) |
| 목표 유형과 질문 순서 | [planning/goalCreationConfig.ts](goals/planning/goalCreationConfig.ts) · [planning/goalPlannerConfig.ts](goals/planning/goalPlannerConfig.ts) · [planning/goalMotivationConfig.ts](goals/planning/goalMotivationConfig.ts) |
| 계획 생성과 기간 계산, AI 초안 | [planning/goalTemplateEngine.ts](goals/planning/goalTemplateEngine.ts) · [planning/goalHorizon.ts](goals/planning/goalHorizon.ts) · [planning/planSuggestionEngine.ts](goals/planning/planSuggestionEngine.ts) |
| 동기 답변과 목표 섹션 복원 | [planning/goalMotivationRecovery.ts](goals/planning/goalMotivationRecovery.ts) · [planning/goalSectionHydration.ts](goals/planning/goalSectionHydration.ts) |

## [profile/](profile/) 온보딩과 프로필

| 작업 | 파일 |
| --- | --- |
| 질문 순서, 답변 해석과 기본 프로필 | [onboardingConfig.ts](profile/onboardingConfig.ts) · [personaModel.ts](profile/personaModel.ts) · [primaryProfile.ts](profile/primaryProfile.ts) |
| 목록과 상세 화면에 표시할 내용 | [profileSummary.ts](profile/profileSummary.ts) · [profileDetail.ts](profile/profileDetail.ts) · [profilePhrases.ts](profile/profilePhrases.ts) |
| 사진 저장과 미래 사진 생성 | [profilePhotos.ts](profile/profilePhotos.ts) · [futureVisionEngine.ts](profile/futureVisionEngine.ts) |
| 기존 대화의 고민과 행동 기록 | [growthStore.ts](profile/growthStore.ts) |

## [alarms/](alarms/) 알람 예약과 해제

[dismiss/](alarms/dismiss/)에서 문구와 해제 조건을, [nativeAlarm/](alarms/nativeAlarm/)에서 [Swift 플러그인](../../plugins/catchme-alarm/)과의 연결을 관리합니다.

| 작업 | 파일 |
| --- | --- |
| 사용자 알람 저장과 울릴 시각 계산 | [userAlarms.ts](alarms/userAlarms.ts) · [clockAlarmEngine.ts](alarms/clockAlarmEngine.ts) · [alarmTime.ts](alarms/alarmTime.ts) |
| 설정, 권한과 준비 상태 | [alarmStore.ts](alarms/alarmStore.ts) · [alarmSettingsStatus.ts](alarms/alarmSettingsStatus.ts) · [alarmBootstrap.ts](alarms/alarmBootstrap.ts) |
| 일정 시작·종료 시각, 앱 내 예약과 앱 열기 | [alarmEngine.ts](alarms/alarmEngine.ts) · [alarmScheduler.ts](alarms/alarmScheduler.ts) · [alarmDeepLink.ts](alarms/alarmDeepLink.ts) |
| 소리·진동 모드와 울림 상태 | [alarmAlertMode.ts](alarms/alarmAlertMode.ts) · [alarmSound.ts](alarms/alarmSound.ts) · [alarmRingingStore.ts](alarms/alarmRingingStore.ts) |
| 해제 문구 생성과 저장 | [dismiss/alarmDismissPhraseEngine.ts](alarms/dismiss/alarmDismissPhraseEngine.ts) · [dismiss/alarmDismissPhrase.ts](alarms/dismiss/alarmDismissPhrase.ts) |
| 해제 대상과 입력 일치 판정 | [dismiss/alarmDismissContext.ts](alarms/dismiss/alarmDismissContext.ts) · [dismiss/alarmDismissMatch.ts](alarms/dismiss/alarmDismissMatch.ts) |
| Swift 연동 규격과 플러그인 등록 | [nativeAlarm/index.ts](alarms/nativeAlarm/index.ts) · [nativeAlarm/types.ts](alarms/nativeAlarm/types.ts) · [nativeAlarm/plugin.ts](alarms/nativeAlarm/plugin.ts) |
| 네이티브 예약, 해제 처리와 웹 대체 구현 | [nativeAlarm/sync.ts](alarms/nativeAlarm/sync.ts) · [nativeAlarm/fire.ts](alarms/nativeAlarm/fire.ts) · [nativeAlarm/catchMeAlarmWeb.ts](alarms/nativeAlarm/catchMeAlarmWeb.ts) |

## [notifications/](notifications/) 알림과 웹 푸시

| 작업 | 파일 |
| --- | --- |
| 알림 권한, 구독과 시험 발송 | [notify.ts](notifications/notify.ts) · [pushSubscriptions.ts](notifications/pushSubscriptions.ts) · [pushSend.ts](notifications/pushSend.ts) |
| 할 일 알림 계산, 서버와 기기 예약 갱신 | [notifyReminders.ts](notifications/notifyReminders.ts) · [reminderSync.ts](notifications/reminderSync.ts) · [taskReminderSync.ts](notifications/taskReminderSync.ts) |
| 웹 푸시와 서비스 워커의 알람 동기화 | [alarmPushClient.ts](notifications/alarmPushClient.ts) · [alarmSwSync.ts](notifications/alarmSwSync.ts) |

## [auth/](auth/) 로그인과 계정 전환

| 작업 | 파일 |
| --- | --- |
| 네이티브 인증과 앱 복귀 | [nativeOAuth.ts](auth/nativeOAuth.ts) · [oauthRedirect.ts](auth/oauthRedirect.ts) |
| Apple 로그인과 일회용 난수 | [appleAuth.ts](auth/appleAuth.ts) · [authNonce.ts](auth/authNonce.ts) |
| 계정 작업과 사용자별 저장 영역 분리 | [accountActions.ts](auth/accountActions.ts) · [localAccountScope.ts](auth/localAccountScope.ts) |

## [storage/](storage/) 기기 저장과 복원

| 작업 | 파일 |
| --- | --- |
| 이전 버전과 호환되는 기기 저장 키 | [deviceStorage.ts](storage/deviceStorage.ts) |
| 프로필과 백업, 데이터 이전 | [storage.ts](storage/storage.ts) |
| IndexedDB 채팅 기록 | [chatDb.ts](storage/chatDb.ts) |

## [sync/](sync/) 클라우드 동기화

| 작업 | 파일 |
| --- | --- |
| 동기화 순서와 상태 | [syncOrchestrator.ts](sync/syncOrchestrator.ts) · [syncStatus.ts](sync/syncStatus.ts) |
| 서버 테이블 이름과 프로필·채팅 전송 | [cloudTables.ts](sync/cloudTables.ts) · [cloudSync.ts](sync/cloudSync.ts) |
| 목표 병합과 실시간 변경 수신 | [goalDataSync.ts](sync/goalDataSync.ts) · [goalDataRealtime.ts](sync/goalDataRealtime.ts) · [goalDataSyncState.ts](sync/goalDataSyncState.ts) |
| 사진, 알람, 설정 동기화 | [profilePhotosSync.ts](sync/profilePhotosSync.ts) · [alarmDataSync.ts](sync/alarmDataSync.ts) · [settingsSync.ts](sync/settingsSync.ts) |

## [shared/](shared/) 공통 설정

| 작업 | 파일 |
| --- | --- |
| Supabase 클라이언트 구성 | [supabase.ts](shared/supabase.ts) |
| 실행 환경, 앱 이름과 테마 | [platform.ts](shared/platform.ts) · [brand.ts](shared/brand.ts) · [themes.ts](shared/themes.ts) |

저장 키나 인증 주소를 변경하기 전에는 [업데이트 호환 조건](../../docs/CATCHME.md)을 확인하세요. 서버 함수와 접근 권한은 [Supabase 안내](../../supabase/README.md)에 정리했습니다.
