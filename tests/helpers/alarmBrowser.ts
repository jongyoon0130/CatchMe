class MemoryStorage implements Storage {
  private map = new Map<string, string>()
  get length() { return this.map.size }
  clear() { this.map.clear() }
  getItem(key: string) { return this.map.get(key) ?? null }
  key(index: number) { return [...this.map.keys()][index] ?? null }
  removeItem(key: string) { this.map.delete(key) }
  setItem(key: string, value: string) { this.map.set(key, value) }
}

/** 알람 저장 시 발생하는 이벤트와 백그라운드 동기화에 필요한 브라우저 API만 제공한다. */
export function installAlarmBrowser() {
  if (typeof globalThis.CustomEvent === 'undefined') {
    Object.assign(globalThis, { CustomEvent: class CustomEvent extends Event {} })
  }
  Object.assign(globalThis, {
    localStorage: new MemoryStorage(),
    window: {
      dispatchEvent: () => true,
      location: { origin: 'http://localhost' },
      navigator: {},
      matchMedia: () => ({ matches: false }),
      setTimeout: globalThis.setTimeout.bind(globalThis),
      clearTimeout: globalThis.clearTimeout.bind(globalThis),
    },
  })
}
