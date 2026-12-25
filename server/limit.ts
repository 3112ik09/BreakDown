/**
 * Keeps one visitor, and the site as a whole, from draining our Sarvam credit.
 *
 * The counts live in this process's memory. That is enough for one server, which is what
 * we deploy. If the site ever runs on several at once, this needs a shared store - noted
 * in ARCHITECTURE.md rather than pretended away.
 */
type Bucket = { count: number; resetAt: number }

const perVisitor = new Map<string, Bucket>()
let perDay: Bucket = { count: 0, resetAt: Date.now() + 86_400_000 }

export const LIMITS = { visitorPerMinute: 12, sitePerDay: 600 } as const

function take(b: Bucket, max: number, windowMs: number, now: number) {
  if (now > b.resetAt) {
    b.count = 0
    b.resetAt = now + windowMs
  }
  if (b.count >= max) return false
  b.count++
  return true
}

/** Who is asking. Behind a proxy the first hop in x-forwarded-for is the visitor. */
export function visitorOf(request: Request) {
  const fwd = request.headers.get('x-forwarded-for')
  return (fwd ? fwd.split(',')[0] : null)?.trim() || request.headers.get('x-real-ip') || 'local'
}

export function allowed(request: Request, now = Date.now()): boolean {
  if (!take(perDay, LIMITS.sitePerDay, 86_400_000, now)) return false

  const who = visitorOf(request)
  let b = perVisitor.get(who)
  if (!b) {
    b = { count: 0, resetAt: now + 60_000 }
    perVisitor.set(who, b)
  }
  // Keep the map from growing without bound on a long-running server.
  if (perVisitor.size > 5_000) {
    for (const [k, v] of perVisitor) if (now > v.resetAt) perVisitor.delete(k)
  }
  return take(b, LIMITS.visitorPerMinute, 60_000, now)
}

/** Tests only. */
export function _reset() {
  perVisitor.clear()
  perDay = { count: 0, resetAt: Date.now() + 86_400_000 }
}
