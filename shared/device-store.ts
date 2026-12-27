// One versioned key per game. The game validates and migrates its own data.
export function deviceStore(key: string) {
  return {
    read(): unknown {
      try {
        return JSON.parse(localStorage.getItem(key) ?? 'null')
      } catch {
        return null
      }
    },
    write(value: unknown): boolean {
      try {
        localStorage.setItem(key, JSON.stringify(value))
        return true
      } catch {
        return false
      }
    },
  }
}
