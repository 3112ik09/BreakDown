/**
 * Caps how many camera/photo scans one browser may run.
 *
 * A scan is the costly entry point once Stage 3 wires Sarvam Vision, so the public demo
 * link limits it to a few per device to protect our credit from abuse. Opening a verified
 * object from the list is NOT a scan and is never capped, so the demo flow always works.
 *
 * Counts are per anonymous device id the browser sends (falling back to IP when it sends
 * none), kept in this process's memory — enough for the single server we deploy; a restart
 * clears them. Set SCAN_LIMIT to change the cap.
 */
import { visitorOf } from './limit'

const perDevice = new Map<string, number>()

export const SCAN_LIMIT = Number(process.env.SCAN_LIMIT) || 3

/** Who to charge a scan to: the browser's device id, or its IP when it sends none. */
export function deviceOf(request: Request): string {
  const id = request.headers.get('x-device-id')?.trim()
  if (id && id.length >= 8 && id.length <= 64) return `d:${id}`
  return `ip:${visitorOf(request)}`
}

export type ScanQuota = { ok: boolean; used: number; remaining: number; limit: number }

/** Spend one scan if any are left. */
export function takeScan(device: string): ScanQuota {
  const used = perDevice.get(device) ?? 0
  if (used >= SCAN_LIMIT) {
    return { ok: false, used, remaining: 0, limit: SCAN_LIMIT }
  }
  const next = used + 1
  perDevice.set(device, next)
  // Bound memory on a long-running server.
  if (perDevice.size > 50_000) perDevice.clear()
  return { ok: true, used: next, remaining: SCAN_LIMIT - next, limit: SCAN_LIMIT }
}

/** Read the count without spending one, so the client can show "N scans left" on load. */
export function peekScan(device: string): ScanQuota {
  const used = perDevice.get(device) ?? 0
  return { ok: used < SCAN_LIMIT, used, remaining: Math.max(0, SCAN_LIMIT - used), limit: SCAN_LIMIT }
}

/** Tests only. */
export function _resetScans() {
  perDevice.clear()
}
