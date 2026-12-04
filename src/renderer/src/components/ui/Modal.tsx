import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import IconButton from './IconButton'
import { useEscape } from './useEscape'
import styles from './Modal.module.css'

export default function Modal({
  title,
  onClose,
  children,
  footer,
  width = 560
}: {
  title: string
  onClose: () => void
  children: ReactNode
  /** Optional action row pinned to the bottom of the dialog. */
  footer?: ReactNode
  width?: number
}): JSX.Element {
  useEscape(onClose)

  return (
    <div
      className={styles.backdrop}
      role="presentation"
      onMouseDown={(e) => {
        // Only a press that starts on the backdrop closes the dialog, so selecting
        // text and releasing outside the panel does not dismiss it.
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className={styles.panel} style={{ width }} role="dialog" aria-modal="true" aria-label={title}>
        <header className={styles.header}>
          <h2 className={styles.title}>{title}</h2>
          <IconButton label="Close" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </header>
        <div className={styles.body}>{children}</div>
        {footer && <footer className={styles.footer}>{footer}</footer>}
      </div>
    </div>
  )
}
