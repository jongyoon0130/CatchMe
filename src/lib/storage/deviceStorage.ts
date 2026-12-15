// Capacitor keeps the same origin across upgrades. Read old values lazily and
// mirror changes for rollback. Never rename data owned by Supabase or other apps.
const legacy = 'futureme'
const current = 'catchme'

export function currentKey(key: string): string {
  return key.replace(/^futureme(?=[-_])/, current)
}

function previousKey(key: string): string {
  return key.replace(/^catchme(?=[-_])/, legacy)
}

export function compatibleStorage(getStorage: () => Storage) {
  return {
    keys(): string[] {
      const store = getStorage()
      const keys = new Set<string>()
      for (let i = 0; i < store.length; i++) {
        const key = store.key(i)
        if (key !== null) keys.add(currentKey(key))
      }
      return [...keys]
    },
    getItem(key: string): string | null {
      const store = getStorage()
      const value = store.getItem(key)
      const oldKey = previousKey(key)
      if (value !== null || key === oldKey) return value
      const original = store.getItem(oldKey)
      if (original !== null) {
        try {
          store.setItem(key, original)
        } catch {
          // A large photo can fill the quota. The original is still readable.
        }
      }
      return original
    },
    setItem(key: string, value: string): void {
      const store = getStorage()
      const oldKey = previousKey(key)
      if (key === oldKey) return store.setItem(key, value)
      try {
        store.setItem(key, value)
      } catch (error) {
        // A legacy-only device may have room to update just the existing copy.
        if (store.getItem(key) !== null || store.getItem(oldKey) === null) throw error
        store.setItem(oldKey, value)
        return
      }
      try {
        store.setItem(oldKey, value)
      } catch {
        // The current copy has committed. Never discard it on mirror failure.
      }
    },
    removeItem(key: string): void {
      const store = getStorage()
      store.removeItem(previousKey(key))
      store.removeItem(key)
    },
  }
}

export const deviceStorage = compatibleStorage(() => localStorage)
export const syncSession = compatibleStorage(() => sessionStorage)
