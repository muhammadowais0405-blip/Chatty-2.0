import type { ReactNode } from 'react'
import Button from '../ui/Button'
import styles from './parts.module.css'

/** Shared building blocks for the Settings screens. */

export function Field({ label, children }: { label: string; children: ReactNode }): JSX.Element {
  return (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      {children}
    </label>
  )
}

/** A setting with a title and description on the left and a control on the right. */
export function SettingRow({
  title,
  description,
  children
}: {
  title: string
  description?: ReactNode
  children: ReactNode
}): JSX.Element {
  return (
    <div className={styles.settingRow}>
      <div className={styles.settingText}>
        <div className={styles.settingTitle}>{title}</div>
        {description && <div className={styles.settingDescription}>{description}</div>}
      </div>
      <div className={styles.settingControl}>{children}</div>
    </div>
  )
}

export function PathRow({
  path,
  onPick,
  onClear,
  busy,
  placeholder
}: {
  path: string | null
  onPick: () => void
  onClear?: () => void
  busy?: boolean
  placeholder?: string
}): JSX.Element {
  return (
    <div className={styles.pathRow}>
      <div className={[styles.pathBox, path ? '' : styles.pathEmpty].filter(Boolean).join(' ')} title={path ?? ''}>
        {path ?? placeholder ?? 'Choose…'}
      </div>
      <Button size="sm" onClick={onPick} disabled={busy}>
        Browse…
      </Button>
      {path && onClear && (
        <Button size="sm" variant="ghost" onClick={onClear} disabled={busy} title="Clear">
          ✕
        </Button>
      )}
    </div>
  )
}

export function Notice({
  children,
  variant = 'info'
}: {
  children: ReactNode
  variant?: 'info' | 'warn'
}): JSX.Element {
  return (
    <div className={[styles.notice, variant === 'warn' ? styles.warn : ''].filter(Boolean).join(' ')}>
      {children}
    </div>
  )
}

export function ErrorMsg({ children }: { children: ReactNode }): JSX.Element {
  return <div className={styles.error}>{children}</div>
}

export function SuccessBox({ children }: { children: ReactNode }): JSX.Element {
  return <div className={styles.success}>{children}</div>
}

export const controlClass = styles.control
export const selectClass = styles.select
