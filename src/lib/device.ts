/**
 * A stable anonymous id for this browser, so the server can count scans per device without
 * any login. It lives in localStorage, so it survives reloads but resets if the user clears
 * site data — the accepted tradeoff for a no-sign-in quota. Never ties back to a person.
 */
const KEY = 'bd_device'

export function getDeviceId(): string {
  try {
    let id = localStorage.getItem(KEY)
    if (!id) {
      id = crypto.randomUUID()
      localStorage.setItem(KEY, id)
    }
    return id
  } catch {
    // Private mode or storage disabled: the server falls back to counting by IP.
    return 'anon'
  }
}
