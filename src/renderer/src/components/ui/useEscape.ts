import { useEffect, useRef } from 'react'

type Handler = () => void

// A small stack so that with a dialog open on top of another dialog, Esc only
// closes the top one.
const stack: Handler[] = []
let listening = false

function onKeyDown(e: KeyboardEvent): void {
  if (e.key !== 'Escape') return
  const top = stack[stack.length - 1]
  if (top) {
    e.stopPropagation()
    top()
  }
}

export function useEscape(handler: Handler, active = true): void {
  const ref = useRef(handler)
  ref.current = handler

  useEffect(() => {
    if (!active) return
    const entry: Handler = () => ref.current()
    stack.push(entry)
    if (!listening) {
      document.addEventListener('keydown', onKeyDown)
      listening = true
    }
    return () => {
      const i = stack.indexOf(entry)
      if (i >= 0) stack.splice(i, 1)
      if (stack.length === 0) {
        document.removeEventListener('keydown', onKeyDown)
        listening = false
      }
    }
  }, [active])
}
