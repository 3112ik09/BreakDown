/**
 * Decoupled simulation clock: slow-motion stretches mechanical motion and
 * physics overlays without slowing camera damping or UI springs.
 */
export const SPEEDS = [1, 0.5, 0.25] as const
export type Speed = (typeof SPEEDS)[number]

export const machine = {
  t: 0,
  speed: 1 as Speed,
  live: false,
}

export function resetMachine() {
  machine.t = 0
}

export function stepMachine(dt: number, live: boolean, speed: Speed) {
  machine.live = live
  machine.speed = speed
  if (live) {
    machine.t += Math.min(dt, 0.05) * speed
  }
}
