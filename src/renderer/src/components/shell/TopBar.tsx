import { Upload } from 'lucide-react'
import Button from '../ui/Button'
import QuickCopyPrompts from '../QuickCopyPrompts'
import styles from './TopBar.module.css'

/** Draggable title area of the frameless window. The Windows minimise, maximise and
 *  close buttons are drawn by the system on the right (titleBarOverlay). */
export default function TopBar({
  onImport,
  importDisabled,
  importTitle
}: {
  onImport: () => void
  importDisabled?: boolean
  importTitle?: string
}): JSX.Element {
  return (
    <header className={styles.topbar}>
      <div className={styles.actions}>
        <QuickCopyPrompts />
        <Button
          variant="primary"
          icon={<Upload size={15} />}
          onClick={onImport}
          disabled={importDisabled}
          title={importTitle}
        >
          Import
        </Button>
      </div>
    </header>
  )
}
