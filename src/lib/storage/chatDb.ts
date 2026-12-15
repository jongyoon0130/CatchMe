import type { ChatMessage } from '../../types/self'

const DB_NAME = 'catchme'
const PREVIOUS_DB = 'futureme'
const DATABASES = [DB_NAME, PREVIOUS_DB, 'talkback', 'aime']
const STORE = 'chat'
const LEGACY_CHAT_KEY = 'main'

function openDb(name: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, 1)
    req.onerror = () => reject(req.error)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
  })
}

// Keep each database open only for the lifetime of its transaction. A write
// counts as successful only after commit (including quota checks).
async function run(
  name: string,
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest,
): Promise<unknown> {
  const db = await openDb(name)
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      const req = action(tx.objectStore(STORE))
      tx.oncomplete = () => resolve(req.result)
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

export async function loadChatFromDb(profileId: string): Promise<ChatMessage[]> {
  for (const name of DATABASES) {
    try {
      const row = await run(name, 'readonly', (store) => store.get(profileId))
      if (!Array.isArray(row)) continue
      // An empty array is a deliberate clear. Only copy missing rows. add()
      // cannot overwrite a newer save that committed while reading old data.
      if (name !== DB_NAME) {
        await run(DB_NAME, 'readwrite', (store) => store.add(row, profileId)).catch(() => {})
      }
      return row as ChatMessage[]
    } catch {
      // A legacy store may not exist or be accessible in private mode.
    }
  }
  return []
}

export function loadLegacyChatFromDb(): Promise<ChatMessage[]> {
  return loadChatFromDb(LEGACY_CHAT_KEY)
}

export async function saveChatToDb(profileId: string, messages: ChatMessage[]): Promise<boolean> {
  try {
    await run(DB_NAME, 'readwrite', (store) => store.put(messages, profileId))
  } catch {
    // Do not overwrite the last readable backup if the primary write failed.
    return false
  }
  await run(PREVIOUS_DB, 'readwrite', (store) => store.put(messages, profileId)).catch(() => {})
  return true
}

// Only explicit profile removal or an account switch clears old copies.
// Otherwise they could reappear on the next launch or under another account.
export async function deleteChatFromDb(profileId: string): Promise<void> {
  await Promise.all(DATABASES.map((name) =>
    run(name, 'readwrite', (store) => store.delete(profileId)).catch(() => {}),
  ))
}

export function clearLegacyChatDb(): Promise<void> {
  return deleteChatFromDb(LEGACY_CHAT_KEY)
}

export async function clearAllChatsFromDb(): Promise<void> {
  await Promise.all(DATABASES.map((name) =>
    run(name, 'readwrite', (store) => store.clear()).catch(() => {}),
  ))
}
