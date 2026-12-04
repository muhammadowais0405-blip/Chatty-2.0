import { useCallback, useEffect, useState } from 'react'
import type { PromptSet } from '@shared/types'

export interface PromptSetsState {
  sets: PromptSet[]
  loaded: boolean
  selectedSetId: number | null
  selectedSet: PromptSet | null
  renamingSetId: number | null
  select: (id: number) => void
  refresh: () => void
  create: () => Promise<void>
  startRename: (id: number) => void
  cancelRename: () => void
  commitRename: (id: number, name: string) => Promise<void>
  duplicate: (id: number) => Promise<void>
  remove: (id: number) => Promise<void>
}

export function usePromptSets(): PromptSetsState {
  const [sets, setSets] = useState<PromptSet[]>([])
  const [loaded, setLoaded] = useState(false)
  const [selectedSetId, setSelectedSetId] = useState<number | null>(null)
  const [renamingSetId, setRenamingSetId] = useState<number | null>(null)

  const refresh = useCallback((): void => {
    window.api.promptSets.list().then((list) => {
      setSets(list)
      setLoaded(true)
      // keep the current selection if it still exists, otherwise fall back to the first set
      setSelectedSetId((prev) =>
        prev !== null && list.some((s) => s.id === prev) ? prev : (list[0]?.id ?? null)
      )
    })
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  async function create(): Promise<void> {
    const set = await window.api.promptSets.create({ name: 'New Prompt Set' })
    setSets((prev) => [...prev, set])
    setSelectedSetId(set.id)
    setRenamingSetId(set.id) // start typing the name straight away
  }

  async function commitRename(id: number, rawName: string): Promise<void> {
    setRenamingSetId(null)
    const name = rawName.trim()
    const current = sets.find((s) => s.id === id)
    if (!name || name === current?.name) return
    const updated = await window.api.promptSets.rename({ id, name })
    setSets((prev) => prev.map((s) => (s.id === id ? updated : s)))
  }

  async function duplicate(id: number): Promise<void> {
    const copy = await window.api.promptSets.duplicate(id)
    setSets((prev) => [...prev, copy])
    setSelectedSetId(copy.id)
  }

  async function remove(id: number): Promise<void> {
    const target = sets.find((s) => s.id === id)
    if (!window.confirm(`Delete "${target?.name ?? 'this prompt set'}" and all its blocks?`)) return
    await window.api.promptSets.delete(id)
    const remaining = sets.filter((s) => s.id !== id)
    setSets(remaining)
    if (selectedSetId === id) setSelectedSetId(remaining[0]?.id ?? null)
  }

  return {
    sets,
    loaded,
    selectedSetId,
    selectedSet: sets.find((s) => s.id === selectedSetId) ?? null,
    renamingSetId,
    select: setSelectedSetId,
    refresh,
    create,
    startRename: setRenamingSetId,
    cancelRename: () => setRenamingSetId(null),
    commitRename,
    duplicate,
    remove
  }
}