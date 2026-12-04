import type { ReactNode } from 'react'
import styles from './NavRow.module.css'

/** A big sidebar navigation row: icon, label and an optional count badge. */
export default function NavRow({
  icon,
  label,
  badge,
  selected = false,
  onClick
}: {
  icon: ReactNode
  label: string
  badge?: number | null
  selected?: boolean
  onClick: () => void
}): JSX.Element {
  return (
    <button
      type="button"
      className={[styles.row, selected ? styles.selected : ''].filter(Boolean).join(' ')}
      aria-current={selected ? 'page' : undefined}
      onClick={onClick}
    >
      <span className={styles.icon}>{icon}</span>
      <span className={styles.label}>{label}</span>
      {typeof badge === 'number' && badge > 0 && <span className={styles.badge}>{badge}</span>}
    </button>
  )
}
