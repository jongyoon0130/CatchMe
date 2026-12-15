import type { ClockAlarmTrigger } from '../clockAlarmEngine'
import { loadDismissPhrase } from '../dismiss/alarmDismissPhrase'
import { resolveDismissPhraseSync } from '../dismiss/alarmDismissPhraseEngine'
import { startAlarmSoundLoop } from '../alarmSound'
import { startRingingAlarm } from '../alarmRingingStore'
import { loadUserAlarms } from '../userAlarms'
import type { NativeAlarmFiredEvent } from './types'
import { CatchMeAlarm, isNativeAlarmAvailable, simulateNativeAlarmFire } from './plugin'

export function nativeEventToTrigger(event: NativeAlarmFiredEvent): ClockAlarmTrigger {
  return {
    alarmId: event.alarmId.split(':')[0] ?? event.alarmId,
    label: event.label,
    time: event.time,
    dateKey: event.dateKey,
  }
}

/**
 * 따라치기 오버레이 + 소리 (웹 mock·iOS AlarmKit 공통).
 *
 * AlarmKit 이 알린 울림은 네이티브가 이미 "다짐 미완료" 를 검증했으므로 무조건 띄운다.
 */
export function fireNativeAlarmDismissUI(event: NativeAlarmFiredEvent): void {
  const trigger = nativeEventToTrigger(event)
  const fromNative = event.source === 'alarmkit'
  const phrase =
    event.phrase?.trim() ||
    resolveDismissPhraseSync({
      alarmId: trigger.alarmId,
      dateKey: trigger.dateKey,
      alarmLabel: trigger.label,
    })
  startRingingAlarm(trigger, phrase, event.alarmKitId, { force: fromNative })
  startAlarmSoundLoop()
}

/** Intent/슬라이드로 앱이 열렸을 때 네이티브 pending → 따라치기 UI */
export async function consumeNativePendingDismiss(): Promise<boolean> {
  if (!isNativeAlarmAvailable()) return false
  try {
    const result = await CatchMeAlarm.getPendingDismiss()
    if (!result.pending) return false
    fireNativeAlarmDismissUI(result)
    return true
  } catch {
    return false
  }
}

/** 개발용 — 첫 번째(또는 지정) 알람으로 울림 시뮬레이션 */
export async function runNativeAlarmSimulation(alarmId?: string): Promise<{
  ok: boolean
  detail?: string
}> {
  const alarms = loadUserAlarms()
  const alarm = (alarmId ? alarms.find((a) => a.id === alarmId) : null) ?? alarms[0]
  if (!alarm) {
    return { ok: false, detail: '등록된 알람이 없어요. 먼저 알람을 추가해주세요.' }
  }

  const dateKey = new Date().toISOString().slice(0, 10)
  const payload = {
    alarmId: alarm.id,
    label: alarm.label,
    time: alarm.time,
    // 밤에 적어둔 다짐이 해제 문구가 된다. 없으면 폴백.
    phrase:
      loadDismissPhrase(alarm.id, dateKey)?.phrase ??
      resolveDismissPhraseSync({
        alarmId: alarm.id,
        dateKey,
        alarmLabel: alarm.label,
      }),
  }

  const ok = await simulateNativeAlarmFire(payload)
  if (!ok) {
    fireNativeAlarmDismissUI({
      ...payload,
      dateKey,
      source: 'fallback',
    })
    return { ok: true, detail: '플러그인 없이 로컬 시뮬레이션으로 실행했어요.' }
  }

  return { ok: true }
}
