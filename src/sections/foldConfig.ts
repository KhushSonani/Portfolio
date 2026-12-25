export const fold = {
  // Palm layer: 18% left, 35% top, 32% diameter in a 386 x 590 actor.
  hotspot: {
    x: 0.34,
    y: 0.35 + (0.16 * 386) / 590,
    radius: 0.16,
    scale: 1.1,
    dwellMs: 200,
    gracePx: 40,
    closeMs: 300,
  },
  desktopSlabs: 18,
  mobileSlabs: 9, // multiples of three, one third per tier
  maxFoldAngle: 84,
  ringStagger: 60,
  zoom: 1.15,
  driftDegrees: 3,
  driftSpeed: 0.9,
  mirrorSpeed: 0.048,
  desktopScale: 0.76,
  mobileScale: 0.5,
  openDuration: 700,
  closeDuration: 500,
  fadeMs: 320,
} as const
