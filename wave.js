export function wave() {
  let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 660 240" fill="#ff5819">'
  for (let j = 0; j < 24; j++) {
    for (let k = 0; k < 85; k++) {
      const u = k / 84,
        v = j / 23
      const x = u * 630 + v * 23
      const h = Math.sin(Math.PI * (u * 0.95 + 0.02)) ** 0.65
      const y =
        119 +
        (v - 0.5) * (41 + 52 * h) +
        h * (52 * Math.sin(u * 8.8 - 1.45 + v * 2.1) + 26 * Math.cos(u * 14.2 + v * 2.3))
      const a = Math.sin(u * Math.PI) ** 0.65
      const r = (0.6 + 2.55 * a) * (0.58 + (0.42 * (1 + Math.sin(u * 12 + v * 3.9 - 1))) / 2)
      s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(1) + '"/>'
    }
  }
  return s + '</svg>'
}
