// Schematic silhouettes for the ten sample lines, not scale drawings.
const socket =
  '<path d="M-5-8h8v16h-8zM-2-8V8"/><ellipse cx="-5" rx="3" ry="8" fill="#faf9f6"/><ellipse cx="-5" rx="1.6" ry="5.6" fill="#858681"/>'
const end = (x, y, angle) =>
  `<g transform="translate(${x} ${y}) rotate(${angle})">${socket}</g>`
const pipe = '<path d="M-17-6H16Q21 0 16 6H-17ZM-12-3H16M-12 4H16"/>'
export function drawing(id) {
  let shape = pipe + end(-14, 0, 0)
  if (id === 3 || id === 4) {
    const angle = id === 3 ? 45 : 85
    shape = `<g transform="translate(0 5)"><path d="M-14-6H1V6H-14Z"/><g transform="rotate(-${angle})"><path d="M-2-6H11V6H-2"/>${end(11, 0, 180)}</g>${end(-12, 0, 0)}</g>`
  }
  if ([5, 10].includes(id))
    shape =
      pipe +
      '<path d="M-5-6 7-18 15-10 5 0"/>' +
      end(9, -12, 135) +
      end(-14, 0, 0)
  if (id === 6) shape = pipe + end(12, 0, 180) + end(-12, 0, 0)
  if (id === 7)
    shape =
      '<path d="M-6-10H7Q14 0 7 10H-6Z"/><ellipse cx="-6" rx="5" ry="10"/><ellipse cx="-6" rx="3" ry="8" fill="#858681"/>'
  if (id === 9)
    shape =
      pipe + end(-14, 0, 0) + '<path d="M-8-10H9L7 9H-6ZM-10-13H11V-9H-10Z"/>'
  return `<svg class="part" viewBox="-26 -26 52 52" aria-hidden="true"><g transform="rotate(-26) scale(${id === 2 ? '.84' : '1'} ${id === 8 ? '1.4' : '1'})">${shape}</g></svg>`
}
