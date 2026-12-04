import { useDraggable, useDroppable } from '@dnd-kit/core'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { Folder } from '@shared/types'
import { getFolderIcon } from './icons'
import styles from './FolderRow.module.css'

export default function FolderRow({
  folder,
  depth,
  hasChildren,
  expanded,
  selected,
  isRenaming,
  onToggleExpand,
  onSelect,
  onContextMenu,
  onRenameCommit,
  onRenameCancel
}: {
  folder: Folder
  depth: number
  hasChildren: boolean
  expanded: boolean
  selected: boolean
  isRenaming: boolean
  onToggleExpand: () => void
  onSelect: () => void
  onContextMenu: (e: React.MouseEvent) => void
  onRenameCommit: (name: string) => void
  onRenameCancel: () => void
}): JSX.Element {
  const dragId = `folder-${folder.id}`
  const { attributes, listeners, setNodeRef: setDragRef, isDragging } = useDraggable({ id: dragId })
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: dragId })

  const Icon = getFolderIcon(folder.icon)
  const [draftName, setDraftName] = useState(folder.name)
  const inputRef = useRef<HTMLInputElement>(null)
  const doneRef = useRef(false) // Enter/Escape unmount the input, which fires blur: only finish once

  useEffect(() => {
    if (isRenaming) {
      doneRef.current = false
      setDraftName(folder.name)
      requestAnimationFrame(() => inputRef.current?.select())
    }
  }, [isRenaming, folder.name])

  function finish(commit: boolean): void {
    if (doneRef.current) return
    doneRef.current = true
    if (commit) onRenameCommit(draftName)
    else onRenameCancel()
  }

  const cls = [
    styles.row,
    selected ? styles.selected : '',
    isOver ? styles.over : '',
    isDragging ? styles.dragging : ''
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      ref={(node) => {
        setDragRef(node)
        setDropRef(node)
      }}
      {...attributes}
      {...listeners}
      className={cls}
      style={{ '--depth': depth } as CSSProperties}
      onClick={onSelect}
      onContextMenu={onContextMenu}
    >
      <span
        className={[styles.chevron, hasChildren ? '' : styles.hidden].filter(Boolean).join(' ')}
        onClick={(e) => {
          e.stopPropagation()
          if (hasChildren) onToggleExpand()
        }}
      >
        {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
      </span>

      <Icon size={17} color={folder.color ?? 'var(--accent)'} fill={folder.color ?? 'var(--accent)'} fillOpacity={0.28} />

      {isRenaming ? (
        <input
          ref={inputRef}
          className={styles.rename}
          value={draftName}
          onChange={(e) => setDraftName(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === 'Enter') finish(true)
            if (e.key === 'Escape') finish(false)
          }}
          onBlur={() => finish(true)}
        />
      ) : (
        <span className={styles.name}>{folder.name}</span>
      )}

      {typeof folder.chatCount === 'number' && folder.chatCount > 0 && !isRenaming && (
        <span className={styles.count}>{folder.chatCount}</span>
      )}
    </div>
  )
}
