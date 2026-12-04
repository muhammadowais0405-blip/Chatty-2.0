import { useEffect, useRef, useState } from 'react'
import { Check, Clipboard, Plus, Trash2 } from 'lucide-react'
import type { PromptBlock, PromptRole, PromptSet } from '@shared/types'
import BlockList from './prompts/BlockList'
import type { PromptSetsState } from './prompts/usePromptSets'

export default function PromptsLibrary({ sets }: { sets: PromptSetsState }): JSX.Element {
  const { selectedSet, loaded } = sets

  if (!loaded) return <div />

  if (!selectedSet) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        height: '100%', gap: 14, color: 'var(--text-muted)'
      }}>
        <Clipboard size={32} strokeWidth={1.5} />
        <div style={{ textAlign: 'center', maxWidth: 320 }}>
          <div style={{ fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 4 }}>No prompt sets yet</div>
          <div style={{ fontSize: 12, lineHeight: 1.5 }}>
            A set mirrors a SillyTavern completion preset: an ordered stack of named blocks.
          </div>
        </div>
        <button className="pill-button pill-button--primary" onClick={() => void sets.create()}>
          <Plus size={13} /> New Prompt Set
        </button>
      </div>
    )
  }

  return <BlockEditor set={selectedSet} onBlocksChanged={sets.refresh} />
}

function BlockEditor({
  set,
  onBlocksChanged
}: {
  set: PromptSet
  onBlocksChanged: () => void
}): JSX.Element {
  const [blocks, setBlocks] = useState<PromptBlock[]>([])
  const [selectedBlockId, setSelectedBlockId] = useState<number | null>(null)
  const [copied, setCopied] = useState(false)

  function refreshBlocks(): void {
    window.api.promptBlocks.list(set.id).then((list) => {
      setBlocks(list)
      setSelectedBlockId((prev) => (prev && list.some((b) => b.id === prev) ? prev : (list[0]?.id ?? null)))
    })
  }

  useEffect(() => { refreshBlocks() }, [set.id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleAddBlock(): Promise<void> {
    const block = await window.api.promptBlocks.create({
      setId: set.id, name: 'New Block', role: 'system', content: ''
    })
    setBlocks((prev) => [...prev, block])
    setSelectedBlockId(block.id)
    onBlocksChanged() // refresh the block count shown in the sidebar
  }

  async function handleDeleteBlock(id: number): Promise<void> {
    if (!window.confirm('Delete this block?')) return
    await window.api.promptBlocks.delete(id)
    const remaining = blocks.filter((b) => b.id !== id)
    setBlocks(remaining)
    if (selectedBlockId === id) setSelectedBlockId(remaining[0]?.id ?? null)
    onBlocksChanged()
  }

  async function handleToggleEnabled(block: PromptBlock): Promise<void> {
    const updated = await window.api.promptBlocks.setEnabled({ id: block.id, enabled: !block.enabled })
    setBlocks((prev) => prev.map((b) => (b.id === block.id ? updated : b)))
  }

  async function handleReorder(reordered: PromptBlock[]): Promise<void> {
    setBlocks(reordered)
    await window.api.promptBlocks.reorder({ setId: set.id, orderedIds: reordered.map((b) => b.id) })
  }

  async function copyAssembled(): Promise<void> {
    const text = blocks
      .filter((b) => b.enabled)
      .map((b) => b.content)
      .filter(Boolean)
      .join('\n\n')
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const selectedBlock = blocks.find((b) => b.id === selectedBlockId) ?? null
  const enabledCount = blocks.filter((b) => b.enabled).length

  return (
    <div style={{ display: 'flex', height: '100%', minHeight: 0 }}>
      {/* Left: filters, search, block list, Add Block */}
      <BlockList
        blocks={blocks}
        selectedBlockId={selectedBlockId}
        onSelect={setSelectedBlockId}
        onToggleEnabled={handleToggleEnabled}
        onAdd={handleAddBlock}
        onReorder={handleReorder}
      />

      {/* Right: toolbar + block content editor */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0 }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px',
          borderBottom: '1px solid var(--border-subtle)', flexShrink: 0
        }}>
          <div style={{ fontWeight: 600, fontSize: 14, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {set.name}
          </div>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {enabledCount}/{blocks.length} enabled
          </span>
          <button className="pill-button" onClick={copyAssembled} disabled={blocks.length === 0} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
            {copied ? <Check size={12} color="var(--success)" /> : <Clipboard size={12} />}
            {copied ? 'Copied!' : 'Copy Assembled'}
          </button>
        </div>

        <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            {selectedBlock ? (
              <BlockContentEditor
                key={selectedBlock.id}
                block={selectedBlock}
                onSave={async (patch) => {
                  const updated = await window.api.promptBlocks.update({ id: selectedBlock.id, ...patch })
                  // The block may have been deleted while an autosave was pending.
                  if (!updated) return
                  setBlocks((prev) => prev.map((b) => (b.id === updated.id ? updated : b)))
                }}
                onDelete={() => handleDeleteBlock(selectedBlock.id)}
              />
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', fontSize: 12 }}>
                {blocks.length === 0 ? 'Add a block to get started.' : 'Select a block to edit.'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function BlockContentEditor({
  block, onSave, onDelete
}: {
  block: PromptBlock
  onSave: (patch: { name: string; role: PromptRole; content: string }) => Promise<void>
  onDelete: () => void
}): JSX.Element {
  const [name, setName] = useState(block.name)
  const [role, setRole] = useState<PromptRole>(block.role)
  const [content, setContent] = useState(block.content)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)

  // Always-current values, used by the autosave timer and the unmount flush.
  const latest = useRef({ name, role, content, dirty, onSave })
  latest.current = { name, role, content, dirty, onSave }

  function mark<T>(setter: (v: T) => void): (v: T) => void {
    return (v) => { setter(v); setDirty(true) }
  }

  async function save(): Promise<void> {
    const snap = latest.current
    setSaving(true)
    try {
      await snap.onSave({ name: snap.name, role: snap.role, content: snap.content })
      const cur = latest.current
      // only clear "dirty" if nothing was typed while the save was running
      if (cur.name === snap.name && cur.role === snap.role && cur.content === snap.content) {
        setDirty(false)
      }
    } finally {
      setSaving(false)
    }
  }

  // Autosave 0.8s after the last keystroke.
  useEffect(() => {
    if (!dirty) return
    const t = setTimeout(() => { void save() }, 800)
    return () => clearTimeout(t)
  }, [name, role, content, dirty]) // eslint-disable-line react-hooks/exhaustive-deps

  // Flush pending edits when switching blocks/sets or leaving the view.
  useEffect(() => {
    return () => {
      const l = latest.current
      if (l.dirty) void l.onSave({ name: l.name, role: l.role, content: l.content })
    }
  }, [])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: 16, gap: 10 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          value={name}
          onChange={(e) => mark(setName)(e.target.value)}
          placeholder="Block name"
          style={{ ...inputStyle, flex: 1, fontWeight: 600 }}
        />
        <select value={role} onChange={(e) => mark(setRole)(e.target.value as PromptRole)} style={{ ...inputStyle, minWidth: 110 }}>
          <option value="system">System</option>
          <option value="user">User</option>
          <option value="assistant">Assistant</option>
        </select>
      </div>

      <textarea
        className="selectable"
        value={content}
        onChange={(e) => mark(setContent)(e.target.value)}
        placeholder="Block content…"
        style={{
          flex: 1, padding: '10px 12px', background: 'var(--bg-tertiary)', color: 'var(--text-primary)',
          border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-sm)',
          fontSize: 13, lineHeight: 1.6, resize: 'none', outline: 'none', fontFamily: 'var(--font-sans)'
        }}
      />

      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{content.length} chars</span>
        <div style={{ flex: 1 }} />
        <button className="pill-button" onClick={onDelete} style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }} title="Delete block">
          <Trash2 size={13} />
        </button>
        <button className="pill-button pill-button--primary" onClick={save} disabled={!dirty || saving}>
          {saving ? 'Saving…' : dirty ? 'Save' : 'Saved'}
        </button>
      </div>
    </div>
  )
}

const inputStyle: React.CSSProperties = {
  padding: '8px 10px',
  background: 'var(--bg-tertiary)',
  color: 'var(--text-primary)',
  border: '1px solid var(--border-strong)',
  borderRadius: 'var(--radius-sm)',
  fontSize: 13,
  outline: 'none'
}