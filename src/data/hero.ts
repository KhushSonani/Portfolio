// Original 2512 x 1544 photo cropped to [420, 2030) horizontally.
const anchor = (x: number, y: number) => ({ x: (x - 420) / 1610, y: y / 1544 })
export const heroFigure = {
  desktop: '/art/hero-standing.webp',
  mobile: '/art/hero-standing-mobile.webp',
  chest: anchor(1204, 625),
  pendant: anchor(1212, 800),
  eyes: [anchor(1152, 265), anchor(1250, 265)],
  mandalaWidthRatio: 1.24,
}
