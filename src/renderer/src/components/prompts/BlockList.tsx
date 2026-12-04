import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Eye, EyeOff, GripVertical, Plus, Search } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { PromptBlock, PromptRole } from '@shared/types'
import { estimateTokens, formatTokens } from '../../utils/tokens'

type BlockFilter = 'all' | PromptRole | 'disabled'

const ROLE_COLORS: Record<PromptRole, string> = {
  system: '#8b5cf6',
  user: '#4a6fc2',
  assistant: '#2d7a5e'
}

const FILTERS: { key: BlockFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'system', label: 'System' },
  { key: 'user', label: 'User' },
  { key: 'assistant', label: 'Assistant' },
  { key: 'disabled', label: 'Disabled' }
]

function matchesFilter(block: PromptBlock, filter: BlockFilter): boolean {
  if (filter === 'all') return true
  if (filter === 'disabled') return !block.enabled
  return block.role === filter
}

export default function BlockList({
  blocks,
  selectedBlockId,
  onSelect,
  onToggleEnabled,
  onAdd,
  onReorder
}: {
  blocks: PromptBlock[]
  selectedBlockId: number | null
  onSelect: (id: number) => void
  onToggleEnabled: (block: PromptBlock) => void
  onAdd: () => void
  onReorder: (reordered: PromptBlock[]) => void
}): JSX.Element {
  const [filter, setFilter] = useState<BlockFilter>('all')
  const [query, setQuery] = useState('')
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const counts: Record<BlockFilter, number> = {
    all: blocks.length,
    system: blocks.filter((b) => b.role === 'system').length,
    user: blocks.filter((b) => b.role === 'user').length,
    assistant: blocks.filter((b) => b.role === 'assistant').length,
    disabled: blocks.filter((b) => !b.enabled).length
  }

  const q = query.trim().toLowerCase()
  const visible = blocks.filter(
    (b) =>
      matchesFilter(b, filter) &&
      (q === '' || b.name.toLowerCase().includes(q) || b.content.toLowerCase().includes(q))
  )

  // Reordering a filtered/searched subset would renumber only that subset, so it is
  // only allowed while the full list is showing.
  const canReorder = filter === 'all' && q === ''

  function handleDragEnd(event: DragEndEvent): void {
    if (!canReorder) return
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = blocks.findIndex((b) => b.id === active.id)
    const newIndex = blocks.findIndex((b) => b.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return
    onReorder(arrayMove(blocks, oldIndex, newIndex))
  }

  return (
    <div
      style={{
        width: 250,
        flexShrink: 0,
        borderRight: '1px solid var(--border-subtle)',
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0
      }}
    >
      {/* Filters */}
      <div style={{ padding: '12px 10px 6px', flexShrink: 0 }}>
        <SectionLabel>Filters</SectionLabel>
        {FILTERS.map((f) => (
          <FilterRow
            key={f.key}
            label={f.label}
            count={counts[f.key]}
            active={filter === f.key}
            onClick={() => setFilter(f.key)}
          />
        ))}
      </div>

      {/* Blocks header + search */}
      <div style={{ padding: '8px 10px 8px', flexShrink: 0 }}>
        <SectionLabel>Blocks</SectionLabel>
        <div style={{ position: 'relative' }}>
          <Search
            size={13}
            color="var(--text-muted)"
            style={{
              position: 'absolute',
              left: 10,
              top: '50%',
              transform: 'translateY(-50%)',
              pointerEvents: 'none'
            }}
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setQuery('')
            }}
            onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--accent)')}
            onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--border-strong)')}
            placeholder="Search blocks…"
            style={{
              width: '100%',
              padding: '6px 10px 6px 30px',
              borderRadius: 'var(--radius-pill)',
              border: '1px solid var(--border-strong)',
              background: 'var(--bg-tertiary)',
              color: 'var(--text-primary)',
              fontSize: 12.5,
              outline: 'none'
            }}
          />
        </div>
      </div>

      {/* List */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0 6px 6px' }}>
        {visible.length === 0 ? (
          <div style={{ padding: '14px 8px', fontSize: 12, color: 'var(--text-muted)' }}>
            {blocks.length === 0 ? 'No blocks yet.' : 'No blocks match.'}
          </div>
        ) : (
          <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
            <SortableContext
              items={visible.map((b) => b.id)}
              strategy={verticalListSortingStrategy}
            >
              {visible.map((block) => (
                <BlockRow
                  key={block.id}
                  block={block}
                  selected={block.id === selectedBlockId}
                  sortable={canReorder}
                  onSelect={() => onSelect(block.id)}
                  onToggleEnabled={() => onToggleEnabled(block)}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </div>

      {/* Pinned footer */}
      <div style={{ padding: 8, borderTop: '1px solid var(--border-subtle)', flexShrink: 0 }}>
        <button
          className="pill-button"
          onClick={onAdd}
          style={{ width: '100%', justifyContent: 'center' }}
        >
          <Plus size={13} /> Add Block
        </button>
      </div>
    </div>
  )
}

/* ─── pieces ───────────────────────────────────────────── */

function SectionLabel({ children }: { children: ReactNode }): JSX.Element {
  return (
    <div
      style={{
        padding: '0 4px 6px',
        fontSize: 11,
        fontWeight: 700,
        color: 'var(--text-muted)',
        textTransform: 'uppercase',
        letterSpacing: 0.6,
        userSelect: 'none'
      }}
    >
      {children}
    </div>
  )
}

function FilterRow({
  label,
  count,
  active,
  onClick
}: {
  label: string
  count: number
  active: boolean
  onClick: () => void
}): JSX.Element {
  const [hover, setHover] = useState(false)
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '5px 10px',
        marginBottom: 2,
        borderRadius: 'var(--radius-pill)',
        fontSize: 13,
        cursor: 'default',
        userSelect: 'none',
        background: active ? 'var(--accent)' : hover ? 'var(--bg-hover)' : 'transparent',
        color: active
          ? 'var(--accent-text)'
          : count === 0
            ? 'var(--text-muted)'
            : 'var(--text-secondary)',
        fontWeight: active ? 600 : 400
      }}
    >
      <span>{label}</span>
      <span
        style={{
          fontSize: 11,
          fontVariantNumeric: 'tabular-nums',
          color: active ? 'rgba(244,240,255,0.85)' : 'var(--text-muted)'
        }}
      >
        {count}
      </span>
    </div>
  )
}

function BlockRow({
  block,
  selected,
  sortable,
  onSelect,
  onToggleEnabled
}: {
  block: PromptBlock
  selected: boolean
  sortable: boolean
  onSelect: () => void
  onToggleEnabled: () => void
}): JSX.Element {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: block.id,
    disabled: !sortable
  })
  const [hover, setHover] = useState(false)
  const showControls = hover || isDragging
  const mutedOnSelected = 'rgba(244,240,255,0.8)'

  return (
    <div
      ref={setNodeRef}
      onClick={onSelect}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.4 : block.enabled ? 1 : selected ? 0.75 : 0.5
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '7px 8px',
          marginBottom: 2,
          borderRadius: 'var(--radius-sm)',
          cursor: 'default',
          background: selected ? 'var(--accent)' : hover ? 'var(--bg-hover)' : 'transparent'
        }}
      >
        {/* drag handle: hover only, and only while reordering is allowed */}
        <span
          {...attributes}
          {...listeners}
          style={{
            display: 'flex',
            cursor: 'grab',
            touchAction: 'none',
            visibility: sortable && showControls ? 'visible' : 'hidden',
            color: selected ? mutedOnSelected : 'var(--text-muted)'
          }}
        >
          <GripVertical size={13} />
        </span>

        {/* role dot (ringed so it stays visible on the purple selection) */}
        <span
          title={block.role}
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            flexShrink: 0,
            background: ROLE_COLORS[block.role],
            boxShadow: selected ? '0 0 0 2px rgba(255,255,255,0.45)' : 'none'
          }}
        />

        <span
          style={{
            flex: 1,
            minWidth: 0,
            fontSize: 13,
            fontWeight: selected ? 600 : 400,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            color: selected
              ? 'var(--accent-text)'
              : hover
                ? 'var(--text-primary)'
                : 'var(--text-secondary)'
          }}
        >
          {block.name}
        </span>

        <span
          title="Estimated tokens (about 4 characters each)"
          style={{
            fontSize: 11,
            flexShrink: 0,
            fontVariantNumeric: 'tabular-nums',
            color: selected ? mutedOnSelected : 'var(--text-muted)'
          }}
        >
          {formatTokens(estimateTokens(block.content))}
        </span>

        {/* eye: hover only, except disabled blocks keep a visible "hidden" icon */}
        <span
          onClick={(e) => {
            e.stopPropagation()
            onToggleEnabled()
          }}
          title={block.enabled ? 'Enabled — click to disable' : 'Disabled — click to enable'}
          style={{
            display: 'flex',
            cursor: 'pointer',
            visibility: showControls || !block.enabled ? 'visible' : 'hidden',
            color: selected ? mutedOnSelected : 'var(--text-muted)'
          }}
        >
          {block.enabled ? <Eye size={13} /> : <EyeOff size={13} />}
        </span>
      </div>
    </div>
  )
}