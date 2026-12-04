import { useState } from 'react'
import type { Folder } from '@shared/types'
import FieldMappingsSettings from '../FieldMappingsSettings'
import LibraryStatsView from '../LibraryStatsView'
import BackupSettings from './BackupSettings'
import GeneralSettings from './GeneralSettings'
import TagsSettings from './TagsSettings'
import styles from './SettingsView.module.css'

type Tab = 'general' | 'fieldMappings' | 'tags' | 'backup' | 'stats'

const TABS: { key: Tab; label: string }[] = [
  { key: 'general', label: 'General' },
  { key: 'fieldMappings', label: 'Field Mappings' },
  { key: 'tags', label: 'Tags' },
  { key: 'backup', label: 'Backup & Restore' },
  { key: 'stats', label: 'Library Stats' }
]

export default function SettingsView({
  folders,
  onDataChanged,
  onTagsChanged
}: {
  folders: Folder[]
  onDataChanged: () => void
  onTagsChanged: () => void
}): JSX.Element {
  const [tab, setTab] = useState<Tab>('general')

  return (
    <div className={styles.view}>
      <div className={styles.tabs} role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={[styles.tab, tab === t.key ? styles.tabOn : ''].filter(Boolean).join(' ')}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className={styles.body}>
        {tab === 'general' && <GeneralSettings />}
        {tab === 'fieldMappings' && <FieldMappingsSettings />}
        {tab === 'tags' && <TagsSettings onChanged={onTagsChanged} />}
        {tab === 'backup' && <BackupSettings folders={folders} onDataChanged={onDataChanged} />}
        {tab === 'stats' && <LibraryStatsView />}
      </div>
    </div>
  )
}
