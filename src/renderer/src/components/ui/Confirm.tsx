import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import Button from './Button'
import Modal from './Modal'

export interface ConfirmOptions {
  title: string
  message?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  /** Red confirm button; focus starts on Cancel so Enter cannot delete by accident. */
  danger?: boolean
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>

const ConfirmContext = createContext<ConfirmFn>(() => Promise.resolve(false))

/** Replacement for window.confirm (which can leave text fields unfocusable on Windows). */
export function useConfirm(): ConfirmFn {
  return useContext(ConfirmContext)
}

export function ConfirmProvider({ children }: { children: ReactNode }): JSX.Element {
  const [options, setOptions] = useState<ConfirmOptions | null>(null)
  const pending = useRef<((result: boolean) => void) | null>(null)

  const confirm = useCallback<ConfirmFn>((opts) => {
    pending.current?.(false) // a newer question replaces an unanswered one
    return new Promise<boolean>((resolve) => {
      pending.current = resolve
      setOptions(opts)
    })
  }, [])

  function answer(result: boolean): void {
    pending.current?.(result)
    pending.current = null
    setOptions(null)
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {options && (
        <Modal
          title={options.title}
          width={420}
          onClose={() => answer(false)}
          footer={
            <>
              <Button autoFocus={options.danger} onClick={() => answer(false)}>
                {options.cancelLabel ?? 'Cancel'}
              </Button>
              <Button
                autoFocus={!options.danger}
                variant={options.danger ? 'danger' : 'primary'}
                onClick={() => answer(true)}
              >
                {options.confirmLabel ?? 'OK'}
              </Button>
            </>
          }
        >
          {options.message && (
            <div style={{ fontSize: 13, lineHeight: 1.55, color: 'var(--text-secondary)' }}>
              {options.message}
            </div>
          )}
        </Modal>
      )}
    </ConfirmContext.Provider>
  )
}
