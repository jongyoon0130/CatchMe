# 로그인, 데이터와 서버 함수

로컬에서 화면을 확인하거나 `bun test`를 실행할 때는 이 폴더에 있는 SQL을 실행할 필요가 없습니다. 서버를 처음 연결한다면 [개발용 환경 설정](../docs/SUPABASE_SETUP.md)을 먼저 읽어 보세요.

## 앱에서 서버까지

| 확인하려는 동작 | 앱 코드 | 서버 코드 |
| --- | --- | --- |
| 로그인과 세션 | [AuthContext](../src/contexts/AuthContext.tsx) · [Supabase 클라이언트](../src/lib/shared/supabase.ts) | Supabase Auth · [Apple 설정](../docs/setup/APPLE_SIGN_IN.md) |
| 데이터 읽기와 쓰기 | [동기화 순서](../src/lib/sync/syncOrchestrator.ts) · [목표 동기화](../src/lib/sync/goalDataSync.ts) | [기본 스키마와 행 단위 접근 정책](schema.sql) · [변경 이력](migrations/) |
| AI 대화와 사진 | [호출 경로](../src/lib/ai/aiProxy.ts) | [gemini](functions/gemini/index.ts)에서 세션·모델·사용량을 확인한 뒤 호출 |
| 일정 알림과 웹 푸시 | [알림 예약](../src/lib/notifications/reminderSync.ts) · [구독](../src/lib/notifications/pushSubscriptions.ts) | [push-tick](functions/push-tick/index.ts) · [push-send](functions/push-send/index.ts) · [alarm-push](functions/alarm-push/index.ts) |
| 계정 삭제 | [계정 설정](../src/lib/auth/accountActions.ts) | [delete-account](functions/delete-account/index.ts) |

[config.toml](config.toml)에서 각 함수의 인증 설정을, [functions/_shared/](functions/_shared/)에서 공통 테이블 이름을 확인할 수 있습니다. 서버 함수용 비밀값을 앱의 환경 변수나 커밋에 넣지 마세요.

## 테이블 이름이 두 가지인 이유

기존 앱은 `futureme_*` 테이블을 읽고 씁니다. [호환 뷰](migrations/20261215133000_catchme_views.sql)는 같은 데이터를 `catchme_*` 이름으로 접근할 수 있게 합니다. [이름 선택 코드](functions/_shared/tables.ts)에서 볼 수 있듯이 목표 변경을 실시간으로 수신하는 경로는 원본 테이블을 유지합니다.

`DASHBOARD_SETUP-*.md`와 `setup-ready-*.sql`은 특정 환경을 처음 설정하던 기록입니다. 기존 운영 환경에 초기화 SQL 전체를 다시 실행하면 안 됩니다. 변경 시에는 [전환과 복구 순서](../docs/CATCHME.md)를 읽고 별도 개발 환경에서 이전 버전과의 호환성, 계정별 접근 권한을 확인하세요.
