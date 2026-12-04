import type { AutoBackupSettings, FieldMappingsConfig, Settings } from './types'

/** Returned by app:getInfo (About dialog and General settings). */
export interface AppInfo {
  name: string
  version: string
  /** Folder that holds library.db, attachments/ and the settings files. */
  dataPath: string
}

/** Returned by chats:count (sidebar badges). */
export interface ChatCounts {
  total: number
  trashed: number
}

/** A partial settings update. Only the keys that are present are changed, so a
 *  screen that holds an old copy of the settings can never overwrite newer values
 *  (for example the auto-backup's lastRunAt). autoBackup is merged field by field. */
export type SettingsPatch = Partial<Omit<Settings, 'autoBackup' | 'fieldMappings'>> & {
  autoBackup?: Partial<AutoBackupSettings>
  fieldMappings?: FieldMappingsConfig
}
