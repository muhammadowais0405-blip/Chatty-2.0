import { Layers, Plus, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import type { PromptSet } from '@shared/types'
import ContextMenu, { type MenuItem } from '../sidebar/ContextMenu'
import type { PromptSetsState } from './usePromptSets'

export default function PromptSetsSidebar({ state }: { state: PromptSetsState }): JSX.Element {
  const [menu, setMenu] = useState<{ x: number; y: number; setId: number } | null>(null)

  function menuItems(setId: number): MenuItem[] {
    return [
      { key: 'rename', label: 'Rename', onClick: () => state.startRename(setId) },
      { key: 'duplicate', label: 'Duplicate', onClick: () => void state.duplicate(setId) },
      { key: 'delete', label: 'Delete', danger: true, onClick: () => void state.remove(setId) }
    ]
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div
        style={{
          padding: '2px 8px 6px',
          fontSize: 11,
          fontWeight: 600,
          color: 'var(--text-muted)',
          textTransform: 'uppercase',
          letterSpacing: 0.5,
          userSelect: 'none'
        }}
      >
        Prompt sets ({state.sets.length})
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {state.sets.length === 0 && (
          <div style={{ padding: '12px 8px', color: 'var(--text-muted)', fontSize: 12, lineHeight: 1.5 }}>
            No prompt sets yet.
          </div>
        )}
        {state.sets.map((set) => (
          <SetRow
            key={set.id}
            set={set}
            selected={set.id === state.selectedSetId}
            renaming={set.id === state.renamingSetId}
            onSelect={() => state.select(set.id)}
            onStartRename={() => state.startRename(set.id)}
            onCommitRename={(name) => void state.commitRename(set.id, name)}
            onCancelRename={state.cancelRename}
            onContextMenu={(e) => {
              e.preventDefault()
              state.select(set.id)
              setMenu({ x: e.clientX, y: e.clientY, setId: set.id })
            }}
          />
        ))}
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          paddingTop: 8,
          borderTop: '1px solid var(--border-subtle)'
        }}
      >
        <button
          className="pill-button pill-button--primary"
          onClick={() => void state.create()}
          style={{ justifyContent: 'center' }}
        >
          <Plus size={13} /> New Prompt Set
        </button>
        {/* Placeholder for the future SillyTavern preset import (Batch 7). */}
        <button className="pill-button" disabled style={{ justifyContent: 'center' }}>
          <Upload size={13} /> Import preset…
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Soon</span>
        </button>
      </div>

      {menu && (
        <ContextMenu x={menu.x} y={menu.y} items={menuItems(menu.setId)} onClose={() => setMenu(null)} />
      )}
    </div>
  )
}

function SetRow({
  set,
  selected,
  renaming,
  onSelect,
  onStartRename,
  onCommitRename,
  onCancelRename,
  onContextMenu
}: {
  set: PromptSet
  selected: boolean
  renaming: boolean
  onSelect: () => void
  onStartRename: () => void
  onCommitRename: (name: string) => void
  onCancelRename: () => void
  onContextMenu: (e: React.MouseEvent) => void
}): JSX.Element {
  const [hover, setHover] = useState(false)

  return (
    <div
      onClick={onSelect}
      onDoubleClick={onStartRename}
      onContextMenu={onContextMenu}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '5px 8px',
        borderRadius: 'var(--radius-sm)',
        fontSize: 13,
        cursor: 'default',
        transition: 'background 0.1s',
        background: selected ? 'var(--accent-dim)' : hover ? 'var(--bg-hover)' : 'transparent',
        boxShadow: selected ? 'inset 3px 0 0 var(--accent)' : 'none',
        color: selected ? 'var(--text-primary)' : 'var(--text-secondary)'
      }}
    >
      <Layers
        size={13}
        color={selected ? 'var(--accent)' : 'var(--text-muted)'}
        style={{ flexShrink: 0 }}
      />
      {renaming ? (
        <RenameInput initial={set.name} onCommit={onCommitRename} onCancel={onCancelRename} />
      ) : (
        <>
          <span
            style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            title={set.name}
          >
            {set.name}
          </span>
          <span
            style={{
              color: 'var(--text-muted)',
              fontSize: 10,
              fontWeight: 500,
              background: 'var(--bg-tertiary)',
              borderRadius: 'var(--radius-pill)',
              padding: '1px 5px',
              flexShrink: 0
            }}
          >
            {set.blockCount}
          </span>
        </>
      )}
    </div>
  )
}

function RenameInput({
  initial,
  onCommit,
  onCancel
}: {
  initial: string
  onCommit: (name: string) => void
  onCancel: () => void
}): JSX.Element {
  const [draft, setDraft] = useState(initial)
  const doneRef = useRef(false) // Enter/Escape unmount the input, which fires blur: only finish once

  function finish(commit: boolean): void {
    if (doneRef.current) return
    doneRef.current = true
    if (commit) onCommit(draft)
    else onCancel()
  }

  return (
    <input
      autoFocus
      value={draft}
      onFocus={(e) => e.currentTarget.select()}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => setDraft(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') finish(true)
        if (e.key === 'Escape') finish(false)
      }}
      onBlur={() => finish(true)}
      style={{
        flex: 1,
        minWidth: 0,
        background: 'var(--bg-tertiary)',
        color: 'var(--text-primary)',
        border: '1px solid var(--accent)',
        borderRadius: 4,
        padding: '2px 5px',
        fontSize: 12,
        outline: 'none'
      }}
    />
  )
}