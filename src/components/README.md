# 화면 코드 찾기

[앱 시작과 탭 전환](../App.tsx) · [화면별 로직과 테스트](../README.md) · [데이터와 동작](../lib/)

## 홈과 목표

[HomeScreen](goals/HomeScreen.tsx)이 [GoalApp](goals/GoalApp.tsx)을 열고, [GoalPlanSheet](goals/GoalPlanSheet.tsx)가 홈과 목표 생성 화면을 전환합니다. 달력에서 날짜를 고르거나 목표를 눌러 상세 화면을 여는 동작은 [GoalDrilldownHome](goals/GoalDrilldownHome.tsx)에서 시작합니다.

| 수정할 부분 | 폴더 | 시작 파일 |
| --- | --- | --- |
| 목표 생성, 동기 작성, 계획 수정 | [goals/planning/](goals/planning/) | [GoalCreateWizard](goals/planning/GoalCreateWizard.tsx) · [GoalEditPlanForm](goals/planning/GoalEditPlanForm.tsx) |
| 할 일의 날짜, 시간, 체크리스트 | [goals/tasks/](goals/tasks/) | [GoalTodoActionSheet](goals/tasks/GoalTodoActionSheet.tsx) · [GoalTaskTimeSheet](goals/tasks/GoalTaskTimeSheet.tsx) |
| 반복 주기와 루틴 현황 | [goals/routines/](goals/routines/) | [GoalRoutineFrequencyPicker](goals/routines/GoalRoutineFrequencyPicker.tsx) · [GoalRoutineDashboard](goals/routines/GoalRoutineDashboard.tsx) |
| 목표 화면에서 공유하는 달력, 아이콘, 목록 동작 | [goals/shared/](goals/shared/) | [GoalShell](goals/shared/GoalShell.tsx) · [GoalBatteryIcon](goals/shared/GoalBatteryIcon.tsx) |

## 알람과 설정

- [알람 화면](alarms/AlarmScreen.tsx)과 [시계 패널](alarms/AlarmClockPanel.tsx)에서 알람 목록을 표시합니다.
- [alarms/editor/](alarms/editor/)에서 시각과 다짐 문구를 편집합니다. 알람이 울린 뒤의 해제 화면은 [alarms/dismiss/](alarms/dismiss/)에 있습니다.
- [전체 설정](settings/GlobalSettingsSheet.tsx)에서 여는 소리·진동·권한 설정은 [settings/alarms/](settings/alarms/)에 있습니다. iOS 예약과 해제 처리는 [네이티브 알람 연동](../lib/alarms/nativeAlarm/)에서 확인하세요.

## 로그인, 대화와 프로필

| 수정할 부분 | 시작 파일 |
| --- | --- |
| 로그인 화면 | [AuthScreen](auth/AuthScreen.tsx) · [인증 상태](../contexts/AuthContext.tsx) |
| 채팅 프로필 목록과 첫 질문 | [ProfileListScreen](profile/list/ProfileListScreen.tsx) · [ChatOnboarding](profile/ChatOnboarding.tsx) |
| 메시지 표시와 선택 | [ChatScreen](chat/ChatScreen.tsx) · [ChatMessageList](chat/ChatMessageList.tsx) |
| 내 프로필과 미래 사진 | [ProfileScreen](profile/ProfileScreen.tsx) · [ProfileFutureVision](profile/ProfileFutureVision.tsx) |
| 하단 탭과 화면 이동 | [nav/](nav/) · [탭 순서](nav/types.ts) |

여러 기능이 함께 쓰는 로고, 버튼과 시간 선택 휠은 [ui/](ui/)에 있습니다. 색상과 레이아웃은 [styles/](../styles/)에서 관리합니다.

## 보관된 화면

[archive/](archive/)에는 [앱 시작점](../main.tsx)에서 현재 불러오지 않는 화면과 요소를 보관합니다. 소스는 타입 검사에 계속 포함됩니다. 예를 들어 이전 [PlannerScreen](archive/goals/PlannerScreen.tsx)은 과거 프로필의 플래너를 다룹니다. 현재 홈 계획표를 수정할 때는 [goals/](goals/)에서 시작하세요.
