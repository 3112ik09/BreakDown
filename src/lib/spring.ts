import { Vector3 } from 'three'

/** Critically/under-damped spring for smooth RebuildIt-style motion. */
export class Spring1 {
  current: number
  target: number
  velocity = 0
  private k: number
  private d: number

  constructor(initial: number, opts?: { stiffness?: number; damping?: number }) {
    this.current = initial
    this.target = initial
    this.k = opts?.stiffness ?? 140
    this.d = opts?.damping ?? 0.78
  }

  step(dt: number) {
    const h = Math.min(dt, 0.05)
    const force = (this.target - this.current) * this.k
    const damp = this.velocity * 2 * Math.sqrt(this.k) * this.d
    this.velocity += (force - damp) * h
    this.current += this.velocity * h
    return this.current
  }
}

export class Spring3 {
  current: Vector3
  target: Vector3
  velocity = new Vector3()
  private k: number
  private d: number

  constructor(initial: [number, number, number], opts?: { stiffness?: number; damping?: number }) {
    this.current = new Vector3(...initial)
    this.target = new Vector3(...initial)
    this.k = opts?.stiffness ?? 120
    this.d = opts?.damping ?? 0.76
  }

  step(dt: number) {
    const h = Math.min(dt, 0.05)
    const c = 2 * Math.sqrt(this.k) * this.d
    const ax = (this.target.x - this.current.x) * this.k - this.velocity.x * c
    const ay = (this.target.y - this.current.y) * this.k - this.velocity.y * c
    const az = (this.target.z - this.current.z) * this.k - this.velocity.z * c
    this.velocity.x += ax * h
    this.velocity.y += ay * h
    this.velocity.z += az * h
    this.current.x += this.velocity.x * h
    this.current.y += this.velocity.y * h
    this.current.z += this.velocity.z * h
    return this.current
  }
}

export function damp(a: number, b: number, lambda: number, dt: number): number {
  return a + (b - a) * (1 - Math.exp(-lambda * Math.min(dt, 0.05)))
}
