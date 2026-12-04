import { useEffect, useState } from 'react'
import type { Tag } from '@shared/types'
import TagChip from '../TagChip'
import Button from '../ui/Button'
import { useConfirm } from '../ui/Confirm'
import { TAG_COLORS } from '../../utils/tags'
import { controlClass, ErrorMsg } from './parts'
import layout from './settingsLayout.module.css'
import styles from './TagsSettings.module.css'

export default function TagsSettings({ onChanged }: { onChanged: () => void }): JSX.Element {
  const confirm = useConfirm()
  const [tags, setTags] = useState<Tag[]>([])
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState(TAG_COLORS[0])
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [error, setError] = useState<string | null>(null)

  function refresh(): void {
    window.api.tags.list().then(setTags)
  }

  useEffect(() => {
    refresh()
  }, [])

  function changed(): void {
    refresh()
    onChanged()
  }

  async function run(action: () => Promise<unknown>): Promise<boolean> {
    setError(null)
    try {
      await action()
      return true
    } catch {
      setError('A tag with that name already exists.')
      return false
    }
  }

  async function handleCreate(): Promise<void> {
    const name = newName.trim()
    if (!name) return
    if (await run(() => window.api.tags.create(name, newColor))) {
      setNewName('')
      changed()
    }
  }

  async function handleRename(tag: Tag): Promise<void> {
    const name = editName.trim()
    setEditingId(null)
    if (name && name !== tag.name) {
      if (await run(() => window.api.tags.rename(tag.id, name))) changed()
    }
  }

  async function handleSetColor(tag: Tag, color: string): Promise<void> {
    await window.api.tags.setColor(tag.id, color)
    changed()
  }

  async function handleDelete(tag: Tag): Promise<void> {
    const ok = await confirm({
      title: 'Delete tag?',
      message: `"${tag.name}" will be removed from every chat that uses it.`,
      confirmLabel: 'Delete tag',
      danger: true
    })
    if (!ok) return
    await window.api.tags.delete(tag.id)
    changed()
  }

  return (
    <div className={layout.stack}>
      <h2 className={layout.heading}>Tags</h2>
      <p className={styles.intro}>
        Tags are a flat list. Assign them from a chat&apos;s right-click menu or in bulk with the
        selection tools.
      </p>

      <div className={styles.create}>
        <div className={styles.createTitle}>Create tag</div>
        <div className={styles.createRow}>
          <input
            className={controlClass}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleCreate()
            }}
            placeholder="Tag name…"
          />
          <div className={styles.swatches}>
            {TAG_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Color ${c}`}
                className={[styles.swatch, newColor === c ? styles.swatchOn : ''].filter(Boolean).join(' ')}
                style={{ background: c }}
                onClick={() => setNewColor(c)}
              />
            ))}
          </div>
          <Button variant="primary" onClick={() => void handleCreate()} disabled={!newName.trim()}>
            Add tag
          </Button>
        </div>
        {error && <ErrorMsg>{error}</ErrorMsg>}
      </div>

      <div className={styles.list}>
        {tags.length === 0 && <div className={styles.empty}>No tags yet.</div>}
        {tags.map((tag) => (
          <div key={tag.id} className={styles.item}>
            <TagChip tag={tag} />

            {editingId === tag.id ? (
              <input
                autoFocus
                className={controlClass}
                style={{ flex: 1 }}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleRename(tag)
                  if (e.key === 'Escape') setEditingId(null)
                }}
                onBlur={() => void handleRename(tag)}
              />
            ) : (
              <button
                type="button"
                className={styles.name}
                title="Click to rename"
                onClick={() => {
                  setEditingId(tag.id)
                  setEditName(tag.name)
                }}
              >
                {tag.name}
              </button>
            )}

            <div className={styles.swatches}>
              {TAG_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Color ${c}`}
                  title={c}
                  className={[styles.swatchSm, tag.color === c ? styles.swatchOn : ''].filter(Boolean).join(' ')}
                  style={{ background: c }}
                  onClick={() => void handleSetColor(tag, c)}
                />
              ))}
            </div>

            <Button size="sm" variant="danger" onClick={() => void handleDelete(tag)}>
              Delete
            </Button>
          </div>
        ))}
      </div>
    </div>
  )
}
