# 테스트 실행하기

저장소 루트에서 `bun install --frozen-lockfile`을 한 번 실행한 뒤 필요한 범위만 골라 실행할 수 있습니다. 아래 테스트에는 운영 계정이나 Gemini 키가 필요 없습니다.

| 확인할 동작 | 실행 명령 |
| --- | --- |
| [AI 호출 경로, 모델, 키 노출 방지](ai/) | `bun test ./tests/ai` |
| [채팅 응답, 말투, 할 일 초안](chat/) | `bun test ./tests/chat` |
| [목표, 달력, 루틴, 대화에 전달하는 진행 상황](goals/) | `bun test ./tests/goals` |
| [온보딩, 프로필, 미래 사진](profile/) | `bun test ./tests/profile` |
| [알람 예약, 해제 조건, 중복 방지](alarms/) | `bun test ./tests/alarms` |
| [알림 시각, 푸시 구독과 발송 결과](notifications/) | `bun test ./tests/notifications` |
| [로그인 복귀, 계정 분리, 이전 버전 호환과 데이터 병합](auth-sync/) | `bun test ./tests/auth-sync` |

예를 들어 대화에서 할 일을 만드는 방식을 바꿨다면 [채팅 초안](chat/chatToPlan.test.ts)과 [대화로 돌아오는 계획표 정보](goals/goalPlanBridge.test.ts)를 함께 확인하세요.

```sh
bun test ./tests/chat/chatToPlan.test.ts ./tests/goals/goalPlanBridge.test.ts
bun test
bun run tsc -p tests --noEmit
```

새 테스트는 가까운 기능 폴더에 `이름.test.ts`로 추가합니다. [helpers/](helpers/)에는 여러 테스트가 공유하는 모의 환경만 둡니다. 저장 방식을 바꿀 때는 [이전 버전 데이터](auth-sync/catchMeMigration.test.ts)와 [삭제된 기록](auth-sync/tombstones.test.ts)이 어떻게 처리되는지도 확인하세요.

## 별도 확인이 필요한 경우

- **AI 답변 품질**은 [대화 사례](../docs/chat-cases.md)와 [평가 도구](../eval/run.ts)를 사용합니다. `bun run chat:eval`은 실제 모델을 호출하므로 별도 키가 필요하고 비용이 발생할 수 있습니다.
- **실기기 동작**은 [iOS 업데이트 안내](../docs/CATCHME.md)에 따라 확인합니다. Apple·Google 로그인 완료, 앱 업데이트 후 세션 복원, 잠금 화면에서 알람이 실제로 울리는지는 위 테스트만으로 알 수 없습니다.

[기능에서 코드 찾기](../src/README.md) · [변경 전후 점검](../docs/CONTRIBUTING.md)
