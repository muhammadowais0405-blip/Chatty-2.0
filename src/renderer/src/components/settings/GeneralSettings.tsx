import { FolderOpen } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Settings } from '@shared/types'
import type { AppInfo, SettingsPatch } from '@shared/appTypes'
import Button from '../ui/Button'
import Toggle from '../ui/Toggle'
import { PathRow, SettingRow } from './parts'
import styles from './settingsLayout.module.css'

export default function GeneralSettings(): JSX.Element {
  const [settings, setSettings] = useState<Settings | null>(null)
  const [info, setInfo] = useState<AppInfo | null>(null)

  useEffect(() => {
    window.api.settings.get().then(setSettings)
    window.api.app.getInfo().then(setInfo)
  }, [])

  async function patch(change: SettingsPatch): Promise<void> {
    setSettings(await window.api.settings.patch(change))
  }

  if (!settings) return <div className={styles.loading}>Loading settings…</div>

  return (
    <div className={styles.stack}>
      <h2 className={styles.heading}>General</h2>

      <SettingRow
        title="Link to original files by default"
        description="New imports keep pointing at the original image files instead of copying them into the library. Linked images are not included in backups unless you choose so when exporting."
      >
        <Toggle
          label="Link to original files by default"
          checked={settings.linkModeDefault}
          onChange={(checked) => patch({ linkModeDefault: checked })}
        />
      </SettingRow>

      <div className={styles.block}>
        <div className={styles.blockTitle}>SillyTavern folder</div>
        <div className={styles.blockHint}>
          Needed to find images whose references start with /user/images/…. It is also asked for in the
          import dialog.
        </div>
        <PathRow
          path={settings.sillytavernBasePath}
          placeholder="Not set"
          onPick={async () => {
            const p = await window.api.dialog.selectFolder('Select your SillyTavern installation folder')
            if (p) await patch({ sillytavernBasePath: p })
          }}
          onClear={() => patch({ sillytavernBasePath: null })}
        />
      </div>

      <div className={styles.block}>
        <div className={styles.blockTitle}>Library location</div>
        <div className={styles.blockHint}>
          Your chats, images and settings are stored here. Back this folder up if you want a full copy.
        </div>
        <div className={styles.inline}>
          <div className={styles.pathText} title={info?.dataPath ?? ''}>
            {info?.dataPath ?? '…'}
          </div>
          <Button
            size="sm"
            icon={<FolderOpen size={14} />}
            onClick={() => void window.api.app.openDataFolder()}
          >
            Open folder
          </Button>
        </div>
      </div>
    </div>
  )
}
