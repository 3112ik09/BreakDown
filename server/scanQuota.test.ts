import { beforeEach, describe, expect, it } from 'vitest'
import { SCAN_LIMIT, _resetScans, deviceOf, peekScan, takeScan } from './scanQuota'

beforeEach(() => _resetScans())

describe('scan quota', () => {
  it('allows exactly SCAN_LIMIT scans per device, then refuses', () => {
    const d = 'd:abc'
    for (let i = 1; i <= SCAN_LIMIT; i++) {
      const r = takeScan(d)
      expect(r.ok).toBe(true)
      expect(r.remaining).toBe(SCAN_LIMIT - i)
    }
    const over = takeScan(d)
    expect(over.ok).toBe(false)
    expect(over.remaining).toBe(0)
  })

  it('counts each device separately', () => {
    for (let i = 0; i < SCAN_LIMIT; i++) takeScan('d:one')
    expect(takeScan('d:one').ok).toBe(false)
    // A different device still has its full allowance.
    expect(takeScan('d:two').ok).toBe(true)
  })

  it('peek reports remaining without spending a scan', () => {
    const d = 'd:peek'
    takeScan(d)
    expect(peekScan(d)).toMatchObject({ used: 1, remaining: SCAN_LIMIT - 1 })
    // Peeking again does not change the count.
    expect(peekScan(d).used).toBe(1)
  })

  it('charges the device id header, falling back to IP when absent', () => {
    const withId = new Request('http://x/api/scan', {
      method: 'POST',
      headers: { 'x-device-id': 'device-1234', 'x-forwarded-for': '9.9.9.9' },
    })
    expect(deviceOf(withId)).toBe('d:device-1234')

    const noId = new Request('http://x/api/scan', {
      method: 'POST',
      headers: { 'x-forwarded-for': '9.9.9.9' },
    })
    expect(deviceOf(noId)).toBe('ip:9.9.9.9')
  })

  it('ignores an implausibly short or long device id and uses IP instead', () => {
    const shortId = new Request('http://x/api/scan', {
      headers: { 'x-device-id': 'abc', 'x-real-ip': '1.2.3.4' },
    })
    expect(deviceOf(shortId)).toBe('ip:1.2.3.4')
  })
})
