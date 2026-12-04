import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import styles from './ContextMenu.module.css'

export interface MenuItem {
  key: string
  label: string
  shortcut?: string
  danger?: boolean
  disabled?: boolean
  onClick?: () => void
  submenu?: MenuItem[]
  /** Custom content instead of a plain label (used for color/icon pickers). */
  render?: () => React.ReactNode
}

export default function ContextMenu({
  x,
  y,
  items,
  onClose
}: {
  x: number
  y: number
  items: MenuItem[]
  onClose: () => void
}): JSX.Element {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)

  // Keep the menu inside the window: measure it once, then shift it back if it overflows.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    setPos({
      left: Math.max(8, Math.min(x, window.innerWidth - rect.width - 8)),
      top: Math.max(8, Math.min(y, window.innerHeight - rect.height - 8))
    })
  }, [x, y, items.length])

  useEffect(() => {
    function handleClick(e: MouseEvent): void {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    function handleEscape(e: KeyboardEvent): void {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [onClose])

  return (
    <div
      ref={ref}
      className={styles.root}
      style={{ left: pos?.left ?? x, top: pos?.top ?? y, visibility: pos ? 'visible' : 'hidden' }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <MenuList items={items} onDone={onClose} />
    </div>
  )
}

function MenuList({ items, onDone }: { items: MenuItem[]; onDone: () => void }): JSX.Element {
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(null)

  return (
    <div className={styles.list} role="menu">
      {items.map((item) => {
        const cls = [
          styles.item,
          item.disabled ? styles.disabled : '',
          item.danger ? styles.danger : '',
          openSubmenu === item.key ? styles.open : ''
        ]
          .filter(Boolean)
          .join(' ')
        return (
          <div key={item.key} className={styles.itemWrap}>
            <div
              className={cls}
              role="menuitem"
              aria-disabled={item.disabled || undefined}
              onMouseEnter={() => setOpenSubmenu(item.submenu ? item.key : null)}
              onClick={() => {
                if (item.disabled || item.submenu) return
                item.onClick?.()
                onDone()
              }}
              onMouseDown={(e) => {
                // prevent losing focus/selection before onClick fires for plain items
                if (!item.submenu) e.stopPropagation()
              }}
            >
              {item.render ? (
                item.render()
              ) : (
                <>
                  <span>{item.label}</span>
                  <span className={styles.meta}>
                    {item.shortcut && <span className={styles.shortcut}>{item.shortcut}</span>}
                    {item.submenu && <span className={styles.arrow}>▸</span>}
                  </span>
                </>
              )}
            </div>

            {item.submenu && openSubmenu === item.key && (
              <div className={styles.submenu}>
                <MenuList items={item.submenu} onDone={onDone} />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
