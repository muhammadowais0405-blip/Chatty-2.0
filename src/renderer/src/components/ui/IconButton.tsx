import type { ButtonHTMLAttributes, ReactNode } from 'react'
import styles from './IconButton.module.css'

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  /** Accessible name; also used as the tooltip unless `title` is given. */
  label: string
  size?: 'sm' | 'md'
  active?: boolean
  children: ReactNode
}

export default function IconButton({
  label,
  size = 'md',
  active = false,
  className,
  title,
  type = 'button',
  children,
  ...rest
}: IconButtonProps): JSX.Element {
  const cls = [styles.iconButton, size === 'sm' ? styles.sm : styles.md, active ? styles.active : '', className]
    .filter(Boolean)
    .join(' ')
  return (
    <button type={type} className={cls} aria-label={label} title={title ?? label} {...rest}>
      {children}
    </button>
  )
}
