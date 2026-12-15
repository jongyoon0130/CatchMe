# 웹 푸시로 알람 보내기

이 문서는 웹 앱에서 푸시를 설정하는 경우에만 사용합니다. iPhone 앱의 시스템 알람은 [AlarmKit 설정](IOS_NATIVE_ALARM.md)에서 시작하세요.

## 개발 환경에서 확인할 사항

[설정 스크립트](../../scripts/setup-alarm-push.sh)는 Supabase 프로젝트를 연결하고, 대기 중인 DB 마이그레이션을 적용하고, 비밀값을 등록한 뒤 서버 함수를 배포합니다. 기존 프로젝트에서 실행하기 전에 대상과 변경 범위를 확인하세요.

1. 저장소 루트에서 [환경 변수 예시](alarm-push.env.example)를 `.env.alarm-push.local`로 복사한 뒤 개발용 값을 입력합니다. 기존 파일이 있는 경우 덮어쓰지 마세요.
2. 스크립트는 파일을 읽기 전에 `SUPABASE_PROJECT_REF`를 확인합니다. 셸에 같은 개발 프로젝트 식별자를 내보내고 두 값이 같은지 확인하세요.
3. 예약 작업은 [cron 설정](../../supabase/migrations/20260727190100_alarm_push_cron.sql)을 참고하세요. 이미 같은 작업이 있는지 확인해 중복 발송을 피하세요.

아래 절차는 개별 구성 요소를 직접 확인할 때 사용합니다.

## 1. SQL 실행 (수동)

[알람 테이블 변경 이력](../../supabase/migrations/20260727190000_alarm_push.sql)이 이미 적용되었는지 확인하세요.

## 2. VAPID 키 생성

```bash
npx web-push generate-vapid-keys
```

| 어디 | 변수 |
|------|------|
| Vercel (Studio) | `VITE_VAPID_PUBLIC_KEY` = public key |
| Supabase Edge Function secrets | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_EMAIL` |
| Supabase Edge Function secrets | `ALARM_CRON_SECRET` (임의 문자열) |

## 3. Edge Function 배포

```bash
cd CatchMe
supabase functions deploy alarm-push --no-verify-jwt
supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_EMAIL=mailto:you@example.com ALARM_CRON_SECRET=...
```

`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`는 Supabase가 함수에 자동 주입합니다.

## 4. 매분 크론 (pg_cron)

SQL Editor 예시 (URL·시크릿은 본인 값으로):

```sql
select cron.schedule(
  'futureme-alarm-push',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://YOUR_PROJECT.supabase.co/functions/v1/alarm-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-alarm-cron-secret', 'YOUR_ALARM_CRON_SECRET'
    ),
    body := '{}'::jsonb
  );
  $$
);
```

`pg_cron` / `pg_net` 확장이 켜져 있어야 합니다 (Supabase Dashboard → Database → Extensions).

## 5. 앱에서 (iPhone)

1. Safari → **홈 화면에 추가**
2. 홈 화면 아이콘으로 열기
3. **Google 로그인**
4. **알람** 탭 → **알림 허용하기**

## 6. 동작

1. 알람·다짐 → Supabase `futureme_alarm_data` 동기화
2. 푸시 구독 → `futureme_push_subscriptions`
3. 매분 크론 → 해당 시각 사용자에게 푸시
4. 알림 탭 → `?alarm=1&...` 로 앱 열림 → **따라치기** 화면

## 제한

- **전원 완전 OFF**: 불가
- **앱 강제 종료**: iOS는 푸시는 오지만, 탭해야 따라치기 화면
- **알람음 무한 반복**: 잠금 중에는 OS 알림음 1회 → 앱 열면 반복
