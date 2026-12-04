import { useEffect, useState } from 'react'
import type {
  BackupCheckResult,
  BackupExportResult,
  Folder,
  MergeStrategy,
  RestoreResult,
  Settings
} from '@shared/types'
import Button from '../ui/Button'
import Toggle from '../ui/Toggle'
import { ErrorMsg, Field, Notice, PathRow, SettingRow, SuccessBox, controlClass, selectClass } from './parts'
import layout from './settingsLayout.module.css'
import styles from './BackupSettings.module.css'

type Tab = 'export' | 'restore' | 'autoBackup'

const TABS: { key: Tab; label: string }[] = [
  { key: 'export', label: 'Export' },
  { key: 'restore', label: 'Restore' },
  { key: 'autoBackup', label: 'Auto-backup' }
]

export default function BackupSettings({
  folders,
  onDataChanged
}: {
  folders: Folder[]
  /** Called after a restore, so the folder tree and chat list reload. */
  onDataChanged: () => void
}): JSX.Element {
  const [tab, setTab] = useState<Tab>('export')
  return (
    <div className={layout.stack}>
      <h2 className={layout.heading}>Backup &amp; Restore</h2>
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
      {tab === 'export' && <ExportPanel folders={folders} />}
      {tab === 'restore' && <RestorePanel onDataChanged={onDataChanged} />}
      {tab === 'autoBackup' && <AutoBackupPanel />}
    </div>
  )
}

/* ─── EXPORT ─────────────────────────────────────────────── */

function ExportPanel({ folders }: { folders: Folder[] }): JSX.Element {
  const [destPath, setDestPath] = useState<string | null>(null)
  const [scopeMode, setScopeMode] = useState<'all' | 'folders'>('all')
  const [selectedFolderIds, setSelectedFolderIds] = useState<Set<number>>(new Set())
  const [includeRoot, setIncludeRoot] = useState(false)
  const [includeLinkMode, setIncludeLinkMode] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<BackupExportResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    window.api.settings.get().then((s) => {
      if (s.defaultBackupFolder) setDestPath(s.defaultBackupFolder)
    })
  }, [])

  function toggleFolder(id: number): void {
    setSelectedFolderIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const hasSelection = scopeMode === 'all' || includeRoot || selectedFolderIds.size > 0

  async function run(): Promise<void> {
    if (!destPath) return
    setBusy(true)
    setError(null)
    setResult(null)
    try {
      const scope =
        scopeMode === 'all'
          ? ('all' as const)
          : { folderIds: [...selectedFolderIds, ...(includeRoot ? [null] : [])] as (number | null)[] }
      const res = await window.api.backup.export({ destPath, scope, includeLinkMode })
      setResult(res)
      await window.api.settings.patch({ defaultBackupFolder: destPath })
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.panel}>
      <Notice>
        Images that are only linked (not copied into the library) are <b>not</b> included by default. Only
        chats imported in copy mode have their images backed up. Switch the option below on to include
        linked images too.
      </Notice>

      <Field label="Save backup to">
        <PathRow
          path={destPath}
          busy={busy}
          onPick={async () => {
            const p = await window.api.dialog.selectBackupDest()
            if (p) setDestPath(p)
          }}
        />
      </Field>

      <Field label="Scope">
        <div className={styles.radios}>
          {(['all', 'folders'] as const).map((m) => (
            <label key={m} className={styles.radio}>
              <input type="radio" checked={scopeMode === m} onChange={() => setScopeMode(m)} />
              {m === 'all' ? 'All chats' : 'Selected folders'}
            </label>
          ))}
        </div>
      </Field>

      {scopeMode === 'folders' && (
        <div className={styles.folderList}>
          <label className={styles.check}>
            <input type="checkbox" checked={includeRoot} onChange={(e) => setIncludeRoot(e.target.checked)} />
            (root, chats not in any folder)
          </label>
          {folders
            .filter((f) => !f.is_trashed)
            .map((f) => (
              <label
                key={f.id}
                className={styles.check}
                style={{ paddingLeft: f.parent_id ? 18 : 0 }}
              >
                <input
                  type="checkbox"
                  checked={selectedFolderIds.has(f.id)}
                  onChange={() => toggleFolder(f.id)}
                />
                {f.name}
                {f.chatCount ? <span className={styles.muted}>({f.chatCount})</span> : null}
              </label>
            ))}
        </div>
      )}

      <SettingRow title="Include linked image files">
        <Toggle label="Include linked image files" checked={includeLinkMode} onChange={setIncludeLinkMode} />
      </SettingRow>

      {error && <ErrorMsg>{error}</ErrorMsg>}

      {result && (
        <SuccessBox>
          <div>Backup created ✓</div>
          <div className={styles.resultMeta}>
            {result.chatCount} chat(s) · {result.fileCount} file(s)
          </div>
          <div className={styles.resultPath}>{result.path}</div>
        </SuccessBox>
      )}

      <div className={styles.actions}>
        <Button variant="primary" onClick={() => void run()} disabled={!destPath || busy || !hasSelection}>
          {busy ? 'Creating…' : 'Create backup'}
        </Button>
      </div>
    </div>
  )
}

/* ─── RESTORE ─────────────────────────────────────────────── */

function RestorePanel({ onDataChanged }: { onDataChanged: () => void }): JSX.Element {
  const [sourcePath, setSourcePath] = useState<string | null>(null)
  const [strategy, setStrategy] = useState<MergeStrategy>('skip')
  const [check, setCheck] = useState<BackupCheckResult | null>(null)
  const [checking, setChecking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<RestoreResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function pickSource(): Promise<void> {
    const p = await window.api.dialog.selectBackupFile()
    if (!p) return
    setSourcePath(p)
    setCheck(null)
    setResult(null)
    setError(null)
    setChecking(true)
    try {
      setCheck(await window.api.backup.check(p))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setChecking(false)
    }
  }

  async function run(): Promise<void> {
    if (!sourcePath) return
    setBusy(true)
    setError(null)
    setResult(null)
    try {
      setResult(await window.api.backup.restore({ sourcePath, mergeStrategy: strategy }))
      onDataChanged()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.panel}>
      <Field label="Backup file (.zip)">
        <PathRow
          path={sourcePath}
          busy={busy || checking}
          placeholder="Choose a backup .zip…"
          onPick={() => void pickSource()}
        />
      </Field>

      {checking && <div className={styles.muted}>Checking backup…</div>}

      {check && (
        <div className={styles.checkBox}>
          {check.valid ? (
            <>
              <div className={styles.checkGood}>Backup looks good ✓</div>
              <div className={styles.checkLines}>
                <div>
                  Exported:{' '}
                  {check.manifest?.exportedAt ? new Date(check.manifest.exportedAt).toLocaleString() : '—'}
                </div>
                <div>
                  Contains: {check.manifest?.chatCount} chats · {check.manifest?.fileCount} files
                </div>
                {check.manifest?.hasTags && <div>Tags included ✓</div>}
                {check.manifest?.hasPrompts && <div>Prompts included ✓</div>}
              </div>
              {check.previewTitles.length > 0 && (
                <div className={styles.preview}>
                  Preview: {check.previewTitles.join(', ')}
                  {(check.manifest?.chatCount ?? 0) > check.previewTitles.length ? '…' : ''}
                </div>
              )}
            </>
          ) : (
            <ErrorMsg>{check.error}</ErrorMsg>
          )}
        </div>
      )}

      <Field label="If a matching chat already exists">
        <select
          className={selectClass}
          value={strategy}
          onChange={(e) => setStrategy(e.target.value as MergeStrategy)}
        >
          <option value="skip">Skip, keep the existing one</option>
          <option value="duplicate">Duplicate, import as a new chat</option>
          <option value="replace">Replace, delete the existing one first</option>
        </select>
      </Field>

      {error && <ErrorMsg>{error}</ErrorMsg>}

      {result && (
        <SuccessBox>
          <div>Restore complete ✓</div>
          <div className={styles.resultMeta}>
            {result.chatsImported} imported · {result.chatsSkipped} skipped · {result.chatsReplaced} replaced
            {result.foldersCreated > 0 && ` · ${result.foldersCreated} folder(s) created`}
            {result.tagsRestored > 0 && ` · ${result.tagsRestored} tag(s) restored`}
            {result.promptsImported > 0 && ` · ${result.promptsImported} prompt(s) imported`}
          </div>
        </SuccessBox>
      )}

      <div className={styles.actions}>
        <Button variant="primary" onClick={() => void run()} disabled={!sourcePath || busy || !check?.valid}>
          {busy ? 'Restoring…' : 'Restore'}
        </Button>
      </div>
    </div>
  )
}

/* ─── AUTO-BACKUP ─────────────────────────────────────────── */

function AutoBackupPanel(): JSX.Element {
  const [settings, setSettings] = useState<Settings | null>(null)
  const [keepDraft, setKeepDraft] = useState('7')

  useEffect(() => {
    window.api.settings.get().then((s) => {
      setSettings(s)
      setKeepDraft(String(s.autoBackup.keepCount))
    })
  }, [])

  if (!settings) return <div className={styles.muted}>Loading…</div>
  const ab = settings.autoBackup

  async function saveAutoBackup(change: Partial<Settings['autoBackup']>): Promise<void> {
    setSettings(await window.api.settings.patch({ autoBackup: change }))
  }

  function commitKeep(): void {
    const n = Math.min(99, Math.max(0, Math.floor(Number(keepDraft) || 0)))
    setKeepDraft(String(n))
    if (n !== ab.keepCount) void saveAutoBackup({ keepCount: n })
  }

  return (
    <div className={styles.panel}>
      <SettingRow
        title="Enable automatic backup"
        description="Saves a zip to the backup folder at the chosen interval. A backup that was missed (for example while the app was closed) runs the next time you open it."
      >
        <Toggle
          label="Enable automatic backup"
          checked={ab.enabled}
          onChange={(enabled) => void saveAutoBackup({ enabled })}
        />
      </SettingRow>

      <Field label="Backup folder">
        <PathRow
          path={settings.defaultBackupFolder}
          placeholder="No folder set"
          onPick={async () => {
            const p = await window.api.dialog.selectBackupDest()
            if (p) setSettings(await window.api.settings.patch({ defaultBackupFolder: p }))
          }}
        />
      </Field>

      <div className={styles.twoCol}>
        <Field label="Run every">
          <select
            className={selectClass}
            value={ab.intervalHours}
            onChange={(e) => void saveAutoBackup({ intervalHours: Number(e.target.value) })}
          >
            <option value={6}>6 hours</option>
            <option value={12}>12 hours</option>
            <option value={24}>Day</option>
            <option value={72}>3 days</option>
            <option value={168}>Week</option>
          </select>
        </Field>
        <Field label="Keep the last N backups (0 = keep all)">
          <input
            className={controlClass}
            type="number"
            min={0}
            max={99}
            value={keepDraft}
            onChange={(e) => setKeepDraft(e.target.value)}
            onBlur={commitKeep}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitKeep()
            }}
          />
        </Field>
      </div>

      {ab.lastRunAt && (
        <div className={styles.muted}>Last automatic backup: {new Date(ab.lastRunAt).toLocaleString()}</div>
      )}

      {!ab.enabled && <Notice>Automatic backup is off. Turn it on above.</Notice>}
      {ab.enabled && !settings.defaultBackupFolder && (
        <Notice variant="warn">Choose a backup folder. Automatic backup does not run without one.</Notice>
      )}
    </div>
  )
}
