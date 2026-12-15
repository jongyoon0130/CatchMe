import { expect, test, afterEach } from 'bun:test'
import { IDBFactory } from 'fake-indexeddb'
import { compatibleStorage } from '../src/lib/deviceStorage'
import { loadChatFromDb, saveChatToDb, deleteChatFromDb, clearAllChatsFromDb } from '../src/lib/chatDb'
import { loadAllDismissPhrases } from '../src/lib/alarmDismissPhrase'
import { loadAlarmSettings } from '../src/lib/alarmStore'
import { loadProfilePhotos } from '../src/lib/profilePhotos'
import { loadProfileSummaries, parseBackup } from '../src/lib/storage'
import { readGoalPlanSnapshot } from '../src/lib/goalPlanSnapshot'
import { isNativeOAuthCallback, parseOAuthCallbackUrl } from '../src/lib/oauthRedirect'
import { goalRealtimeTable, tableNames } from '../supabase/functions/_shared/tables'
import { getLastAuthUserId, clearLocalAppData } from '../src/lib/localAccountScope'

function memoryStore() {
  const rows = new Map<string, string>()
  return {
    get length() { return rows.size },
    key: (i: number) => [...rows.keys()][i] ?? null,
    getItem: (k: string) => rows.get(k) ?? null,
    setItem: (k: string, v: string) => { rows.set(k, v) },
    removeItem: (k: string) => { rows.delete(k) },
    clear: () => rows.clear(),
  }
}

const originals = new Map<string, PropertyDescriptor | undefined>()
function mock(name: string, value: unknown) {
  originals.set(name, Object.getOwnPropertyDescriptor(globalThis, name))
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })
}
afterEach(() => {
  for (const [k, descriptor] of originals) {
    if (descriptor) Object.defineProperty(globalThis, k, descriptor)
    else Reflect.deleteProperty(globalThis, k)
  }
  originals.clear()
})

test('legacy keys migrate on read, preserve newer values and mirror changes for rollback', () => {
  const raw = memoryStore()
  const storage = compatibleStorage(() => raw)
  raw.setItem('futureme-profile-A', 'first')
  expect(storage.getItem('catchme-profile-A')).toBe('first')
  expect(raw.getItem('catchme-profile-A')).toBe('first')
  raw.setItem('catchme-profile-A', 'newer')
  expect(storage.getItem('catchme-profile-A')).toBe('newer')
  storage.setItem('catchme-profile-A', 'changed')
  expect(raw.getItem('futureme-profile-A')).toBe('changed')
  expect(storage.keys()).toEqual(['catchme-profile-A'])
  storage.removeItem('catchme-profile-A')
  expect(storage.getItem('catchme-profile-A')).toBeNull()
  expect(raw.length).toBe(0)
})

test('quota failures leave the original photo readable and writable', () => {
  const raw = memoryStore()
  const storage = compatibleStorage(() => raw)
  raw.setItem('futureme-profile-photos-A', 'photo')
  const put = raw.setItem
  raw.setItem = (key, value) => {
    if (key.startsWith('catchme-')) throw new Error('quota')
    put(key, value)
  }
  expect(storage.getItem('catchme-profile-photos-A')).toBe('photo')
  storage.setItem('catchme-profile-photos-A', 'new')
  expect(storage.getItem('catchme-profile-photos-A')).toBe('new')
})

test('upgrade preserves the profile, goal snapshot, photo, alarms, account and session scope', async () => {
  const raw = memoryStore()
  const session = memoryStore()
  mock('localStorage', raw)
  mock('sessionStorage', session)
  mock('indexedDB', new IDBFactory())
  raw.setItem('futureme-last-auth-user-id', 'userA')
  raw.setItem('futureme-profiles-index', '[{"id":"A"}]')
  raw.setItem('futureme-goals-snapshot-v1', '{"ownerId":"A","plans":[{"id":"p"}]}')
  raw.setItem('futureme-profile-photos-A', '{"presentDataUrl":"photo"}')
  raw.setItem('futureme-alarm-settings', '{"enabled":false}')
  raw.setItem('futureme-alarm-dismiss-a:pinned', '{"alarmId":"a","dateKey":"pinned","phrase":"시작"}')
  raw.setItem('unrelated', 'unchanged')
  session.setItem('futureme_last_full_sync_userA', '100')
  expect(getLastAuthUserId()).toBe('userA')
  expect(loadProfileSummaries()[0].id).toBe('A')
  expect(readGoalPlanSnapshot()?.plans[0].id).toBe('p')
  expect(loadProfilePhotos('A').presentDataUrl).toBe('photo')
  expect(loadAlarmSettings().enabled).toBe(false)
  expect(loadAllDismissPhrases()).toHaveLength(1)
  expect(loadAllDismissPhrases()).toHaveLength(1)
  await clearLocalAppData()
  expect(session.length).toBe(0)
  expect(getLastAuthUserId()).toBe('userA')
  expect(raw.getItem('unrelated')).toBe('unchanged')
  expect(raw.getItem('futureme-profile-photos-A')).toBeNull()
  expect(loadProfileSummaries()).toEqual([])
})

async function chatRow(dbName: string, value?: unknown[]) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(dbName, 1)
    req.onupgradeneeded = () => req.result.createObjectStore('chat')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('chat', 'readwrite')
      const store = tx.objectStore('chat')
      if (value) store.put(value, 'A')
      const result = store.get('A')
      tx.oncomplete = () => resolve(result.result)
      tx.onabort = () => reject(tx.error)
    })
  } finally { db.close() }
}

test('chat upgrades on demand, newest non-missing row wins and deletion never resurrects', async () => {
  mock('indexedDB', new IDBFactory())
  await chatRow('talkback', [{ text: 'old' }])
  await chatRow('futureme', [{ text: 'prior' }])
  expect(await loadChatFromDb('A')).toEqual([{ text: 'prior' }])
  expect(await chatRow('catchme')).toEqual([{ text: 'prior' }])
  await saveChatToDb('A', [])
  expect(await chatRow('futureme')).toEqual([])
  expect(await loadChatFromDb('A')).toEqual([])
  await deleteChatFromDb('A')
  expect(await loadChatFromDb('A')).toEqual([])
  await chatRow('aime', [{ text: 'first' }])
  expect(await loadChatFromDb('A')).toEqual([{ text: 'first' }])
  await clearAllChatsFromDb()
  expect(await loadChatFromDb('A')).toEqual([])
})

test('version 1 backups and both native callback schemes are accepted', () => {
  expect(parseBackup('{"version":1,"profile":{"name":"A","completedAt":1},"messages":[]}')?.profile.name).toBe('A')
  for (const scheme of ['app.catchme.studio', 'app.futureme.studio']) {
    const url = scheme + '://auth/callback?code=test'
    expect(isNativeOAuthCallback(url)).toBe(true)
    expect(parseOAuthCallbackUrl(url).code).toBe('test')
    expect(isNativeOAuthCallback(scheme + '://auth/callback-extra')).toBe(false)
  }
})

test('view switch does not change the published Realtime relation', () => {
  expect(tableNames(false)('profiles')).toBe('futureme_profiles')
  expect(tableNames(true)('profiles')).toBe('catchme_profiles')
  expect(goalRealtimeTable).toBe('futureme_goal_data')
})
