import { FolderOpen } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { AppInfo } from '@shared/appTypes'
import Logo from './shell/Logo'
import Button from './ui/Button'
import Modal from './ui/Modal'
import styles from './AboutDialog.module.css'

export default function AboutDialog({ onClose }: { onClose: () => void }): JSX.Element {
  const [info, setInfo] = useState<AppInfo | null>(null)

  useEffect(() => {
    window.api.app.getInfo().then(setInfo)
  }, [])

  return (
    <Modal title="About Chatty" width={440} onClose={onClose}>
      <div className={styles.about}>
        <Logo size={56} />
        <div className={styles.name}>Chatty</div>
        <div className={styles.version}>Version {info?.version ?? '…'}</div>
        <div className={styles.tagline}>Your chats. Your way.</div>

        <div className={styles.dataBox}>
          <div className={styles.dataLabel}>Library location</div>
          <div className={styles.dataPath}>{info?.dataPath ?? '…'}</div>
          <Button
            size="sm"
            icon={<FolderOpen size={14} />}
            onClick={() => void window.api.app.openDataFolder()}
          >
            Open folder
          </Button>
        </div>
      </div>
    </Modal>
  )
}
