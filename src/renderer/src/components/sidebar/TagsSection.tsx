import { ChevronDown, ChevronRight, Tag as TagIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Tag } from '@shared/types'
import TagChip from '../TagChip'
import styles from './TagsSection.module.css'

export default function TagsSection({
  activeTagId,
  onSelectTag,
  version
}: {
  activeTagId: number | null
  onSelectTag: (tagId: number | null) => void
  /** Bump to re-read the tag list (after tags were created, renamed or deleted in Settings). */
  version: number
}): JSX.Element {
  const [tags, setTags] = useState<Tag[]>([])
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    window.api.tags.list().then(setTags)
  }, [version])

  if (tags.length === 0) return <></>

  return (
    <div className={styles.section}>
      <button type="button" className={styles.header} onClick={() => setCollapsed((c) => !c)}>
        <TagIcon size={12} />
        <span>Tags</span>
        <span className={styles.chevron}>
          {collapsed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
        </span>
      </button>

      {!collapsed && (
        <div className={styles.chips}>
          {tags.map((tag) => {
            const active = activeTagId === tag.id
            return (
              <button
                key={tag.id}
                type="button"
                className={[styles.chip, active ? styles.active : ''].filter(Boolean).join(' ')}
                style={active ? { outlineColor: tag.color ?? 'var(--accent)' } : undefined}
                aria-pressed={active}
                onClick={() => onSelectTag(active ? null : tag.id)}
              >
                <TagChip tag={tag} small />
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
