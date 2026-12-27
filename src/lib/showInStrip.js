// Phones show some tab rows as one strip that scrolls sideways. This moves only
// that strip, never the page, so the chosen item is always in view.
export function showInStrip(strip, selector) {
  const item = strip?.querySelector(selector)
  if (!item || strip.scrollWidth <= strip.clientWidth) return
  const offset = item.getBoundingClientRect().left - strip.getBoundingClientRect().left
  strip.scrollTo({ left: strip.scrollLeft + offset - (strip.clientWidth - item.offsetWidth) / 2 })
}
