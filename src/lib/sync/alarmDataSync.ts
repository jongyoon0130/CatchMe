import { deviceStorage } from '../storage/deviceStorage'
import type { AlarmDismissPhrase } from '../alarms/dismiss/alarmDismissPhrase'
import { applyDismissPhrases, loadAllDismissPhrases, phraseRecordKey } from '../alarms/dismiss/alarmDismissPhrase'
import {
  fetchRemoteAlarmData,
  isCloudSyncAvailable,
  pushAlarmDataToCloud,
  type RemoteAlarmDataRow,
} from './cloudSync'
import { loadAlarmSettings, DEFAULT_ALARM_SETTINGS, type AlarmSettings } from '../alarms/alarmStore'
import { loadUserAlarmsWithDeleted, type UserAlarm } from '../alarms/userAlarms'

const REVISION_KEY = 'catchme-alarm-data-revision'
export const ALARM_DATA_SYNC_EVENT = 'catchme-alarm-data-synced'

export type AlarmDataBundle = {
  alarms: UserAlarm[]
  dismissPhrases: AlarmDismissPhrase[]
  settings: AlarmSettings
  updatedAt: number
}

let pushTimer: ReturnType<typeof setTimeout> | null = null

export function getAlarmDataRevision(): number {
  try {
    return Number(deviceStorage.getItem(REVISION_KEY) || 0)
  } catch {
    return 0
  }
}

export function markAlarmDataRevision(ts = Date.now()): number {
  try {
    deviceStorage.setItem(REVISION_KEY, String(ts))
  } catch {
    /* ignore */
  }
  return ts
}

export function loadLocalAlarmDataBundle(): AlarmDataBundle {
  return {
    // 툼스톤(삭제 기록) 포함 — 삭제도 다른 기기로 퍼져야 한다
    alarms: loadUserAlarmsWithDeleted(),
    dismissPhrases: loadAllDismissPhrases(),
    settings: loadAlarmSettings(),
    updatedAt: getAlarmDataRevision(),
  }
}

export function hasLocalAlarmData(): boolean {
  const bundle = loadLocalAlarmDataBundle()
  return bundle.alarms.length > 0 || bundle.dismissPhrases.length > 0
}

export function applyLocalAlarmDataBundle(bundle: AlarmDataBundle): void {
  deviceStorage.setItem('catchme-user-alarms', JSON.stringify(bundle.alarms))
  deviceStorage.setItem('catchme-alarm-settings', JSON.stringify(bundle.settings))
  applyDismissPhrases(bundle.dismissPhrases)
  markAlarmDataRevision(bundle.updatedAt)
  window.dispatchEvent(new CustomEvent('catchme-user-alarms-change'))
  window.dispatchEvent(new CustomEvent('catchme-alarm-settings-change'))
  window.dispatchEvent(new CustomEvent(ALARM_DATA_SYNC_EVENT))
  // 다른 기기에서 지운 알람이 이 기기의 네이티브 예약에 남아 울리지 않게 바로 재동기화
  void import('../alarms/nativeAlarm').then(({ autoSyncAlarmsToNative }) => {
    void autoSyncAlarmsToNative(true)
  })
}

/**
 * 알람은 번들 시각(preferLocal)이 아니라 **알람별 updatedAt**으로 병합한다.
 * 삭제는 툼스톤(deletedAt + 새 updatedAt)이므로, 원격에 살아 있는 옛 사본이
 * 더 최신인 삭제 기록을 되돌리지 못한다.
 */
function mergeAlarms(local: UserAlarm[], remote: UserAlarm[]): UserAlarm[] {
  const byId = new Map<string, UserAlarm>()
  for (const alarm of remote) byId.set(alarm.id, alarm)
  for (const alarm of local) {
    const existing = byId.get(alarm.id)
    if (!existing || (alarm.updatedAt ?? 0) >= (existing.updatedAt ?? 0)) {
      byId.set(alarm.id, alarm)
    }
  }
  return [...byId.values()].sort((a, b) => a.time.localeCompare(b.time) || a.createdAt - b.createdAt)
}

/**
 * 문구도 알람과 같은 원칙 — 레코드별 generatedAt이 최신인 쪽이 이긴다.
 * (번들 시각으로 우회하면 다른 기기에서 새로 쓴 다짐이 옛 사본으로 되돌아간다)
 */
function mergeDismissPhrases(
  local: AlarmDismissPhrase[],
  remote: AlarmDismissPhrase[],
): AlarmDismissPhrase[] {
  const byKey = new Map<string, AlarmDismissPhrase>()
  for (const record of remote) byKey.set(phraseRecordKey(record.alarmId, record.dateKey), record)
  for (const record of local) {
    const key = phraseRecordKey(record.alarmId, record.dateKey)
    const existing = byKey.get(key)
    if (!existing || record.generatedAt >= existing.generatedAt) {
      byKey.set(key, record)
    }
  }
  return [...byKey.values()]
}

export function mergeAlarmDataBundles(local: AlarmDataBundle, remote: AlarmDataBundle): AlarmDataBundle {
  const preferLocal = local.updatedAt >= remote.updatedAt
  const updatedAt = Math.max(local.updatedAt, remote.updatedAt, Date.now())
  return {
    alarms: mergeAlarms(local.alarms, remote.alarms),
    dismissPhrases: mergeDismissPhrases(local.dismissPhrases, remote.dismissPhrases),
    settings: preferLocal ? local.settings : remote.settings,
    updatedAt,
  }
}

export function remoteRowToAlarmBundle(row: RemoteAlarmDataRow): AlarmDataBundle {
  return {
    alarms: Array.isArray(row.alarms) ? (row.alarms as UserAlarm[]) : [],
    dismissPhrases: Array.isArray(row.dismiss_phrases) ? (row.dismiss_phrases as AlarmDismissPhrase[]) : [],
    settings:
      row.alarm_settings && typeof row.alarm_settings === 'object'
        ? { ...DEFAULT_ALARM_SETTINGS, ...(row.alarm_settings as Partial<AlarmSettings>) }
        : { ...DEFAULT_ALARM_SETTINGS },
    updatedAt: row.updated_at,
  }
}

export async function pushLocalAlarmData(): Promise<void> {
  const { isCloudSyncAvailableAsync } = await import('./cloudSync')
  if (!(await isCloudSyncAvailableAsync())) return
  const bundle = loadLocalAlarmDataBundle()
  const updatedAt = markAlarmDataRevision()
  await pushAlarmDataToCloud({
    alarms: bundle.alarms,
    dismissPhrases: bundle.dismissPhrases,
    settings: bundle.settings,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Seoul',
    updatedAt,
  })
}

export function scheduleAlarmDataSync(): void {
  if (!isCloudSyncAvailable()) return
  markAlarmDataRevision()
  if (pushTimer) clearTimeout(pushTimer)
  pushTimer = setTimeout(() => {
    pushTimer = null
    void pushLocalAlarmData().catch(() => {})
  }, 800)
}

let foregroundPullAt = 0

/**
 * 앱을 다시 볼 때 다른 기기의 알람 변경(추가·삭제)을 끌어온다.
 * 같은 계정이면 어느 기기서 봐도 알람 목록이 같아지게 하는 장치 (30초 스로틀).
 */
export async function pullAlarmDataOnForeground(): Promise<void> {
  if (Date.now() - foregroundPullAt < 30_000) return
  foregroundPullAt = Date.now()
  const { isCloudSyncAvailableAsync, getActiveSyncUser } = await import('./cloudSync')
  if (!(await isCloudSyncAvailableAsync())) return
  const userId = getActiveSyncUser()
  if (!userId) return
  await syncAlarmDataOnLogin(userId).catch(() => {})
}

export async function syncAlarmDataOnLogin(userId: string): Promise<'uploaded' | 'downloaded' | 'merged' | 'empty'> {
  const local = loadLocalAlarmDataBundle()
  const remoteRow = await fetchRemoteAlarmData(userId)
  const localHas = hasLocalAlarmData()
  const remoteHas = remoteRow != null

  if (localHas && !remoteHas) {
    await pushLocalAlarmData()
    return 'uploaded'
  }

  if (!localHas && remoteHas) {
    applyLocalAlarmDataBundle(remoteRowToAlarmBundle(remoteRow))
    return 'downloaded'
  }

  if (localHas && remoteHas) {
    const remote = remoteRowToAlarmBundle(remoteRow)
    const merged = mergeAlarmDataBundles(local, remote)
    applyLocalAlarmDataBundle(merged)
    await pushAlarmDataToCloud({
      alarms: merged.alarms,
      dismissPhrases: merged.dismissPhrases,
      settings: merged.settings,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Seoul',
      updatedAt: merged.updatedAt,
    })
    return 'merged'
  }

  return 'empty'
}
