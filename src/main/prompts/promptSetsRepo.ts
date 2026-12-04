import type Database from 'better-sqlite3'
import type {
  CreatePromptBlockInput,
  CreatePromptSetInput,
  PromptBlock,
  PromptSet,
  RenamePromptSetInput,
  ReorderPromptBlocksInput,
  SetPromptBlockEnabledInput,
  UpdatePromptBlockInput
} from '@shared/types'

// ---- Prompt sets ----

/** Set rows plus a computed blockCount, so the UI can show it next to the name. */
const SET_SELECT = `SELECT s.*,
       (SELECT COUNT(*) FROM prompt_blocks b WHERE b.set_id = s.id) AS blockCount
  FROM prompt_sets s`

function getPromptSet(db: Database.Database, id: number): PromptSet {
  return db.prepare(`${SET_SELECT} WHERE s.id = ?`).get(id) as PromptSet
}

export function listPromptSets(db: Database.Database): PromptSet[] {
  return db.prepare(`${SET_SELECT} ORDER BY s.created_at ASC, s.id ASC`).all() as PromptSet[]
}

export function createPromptSet(db: Database.Database, input: CreatePromptSetInput): PromptSet {
  const result = db
    .prepare(`INSERT INTO prompt_sets (name) VALUES (?)`)
    .run(input.name.trim() || 'New Prompt Set')
  return getPromptSet(db, Number(result.lastInsertRowid))
}

export function renamePromptSet(db: Database.Database, input: RenamePromptSetInput): PromptSet {
  db.prepare(`UPDATE prompt_sets SET name = ?, updated_at = datetime('now') WHERE id = ?`).run(
    input.name.trim() || 'New Prompt Set',
    input.id
  )
  return getPromptSet(db, input.id)
}

/** Copies a set and all its blocks (same order, same enabled flags) as "<name> (copy)". */
export function duplicatePromptSet(db: Database.Database, id: number): PromptSet {
  const source = db.prepare(`SELECT name FROM prompt_sets WHERE id = ?`).get(id) as
    | { name: string }
    | undefined
  if (!source) throw new Error(`Prompt set ${id} not found`)

  const run = db.transaction((): number => {
    const result = db
      .prepare(`INSERT INTO prompt_sets (name) VALUES (?)`)
      .run(`${source.name} (copy)`)
    const newId = Number(result.lastInsertRowid)
    db.prepare(
      `INSERT INTO prompt_blocks (set_id, name, role, content, enabled, position)
       SELECT ?, name, role, content, enabled, position
         FROM prompt_blocks WHERE set_id = ? ORDER BY position ASC, id ASC`
    ).run(newId, id)
    return newId
  })
  return getPromptSet(db, run())
}

export function deletePromptSet(db: Database.Database, id: number): void {
  db.prepare(`DELETE FROM prompt_sets WHERE id = ?`).run(id) // cascades to prompt_blocks
}

// ---- Prompt blocks ----

export function listPromptBlocks(db: Database.Database, setId: number): PromptBlock[] {
  return db
    .prepare(`SELECT * FROM prompt_blocks WHERE set_id = ? ORDER BY position ASC`)
    .all(setId) as PromptBlock[]
}

export function createPromptBlock(db: Database.Database, input: CreatePromptBlockInput): PromptBlock {
  const nextPosition = (
    db
      .prepare(`SELECT COALESCE(MAX(position), -1) + 1 AS next FROM prompt_blocks WHERE set_id = ?`)
      .get(input.setId) as { next: number }
  ).next

  const result = db
    .prepare(
      `INSERT INTO prompt_blocks (set_id, name, role, content, position)
       VALUES (@set_id, @name, @role, @content, @position)`
    )
    .run({
      set_id: input.setId,
      name: input.name.trim() || 'New Block',
      role: input.role,
      content: input.content,
      position: nextPosition
    })
  return db.prepare(`SELECT * FROM prompt_blocks WHERE id = ?`).get(result.lastInsertRowid) as PromptBlock
}

export function updatePromptBlock(db: Database.Database, input: UpdatePromptBlockInput): PromptBlock {
  db.prepare(
    `UPDATE prompt_blocks SET name = @name, role = @role, content = @content,
       updated_at = datetime('now') WHERE id = @id`
  ).run({
    id: input.id,
    name: input.name.trim() || 'New Block',
    role: input.role,
    content: input.content
  })
  return db.prepare(`SELECT * FROM prompt_blocks WHERE id = ?`).get(input.id) as PromptBlock
}

export function deletePromptBlock(db: Database.Database, id: number): void {
  db.prepare(`DELETE FROM prompt_blocks WHERE id = ?`).run(id)
}

export function setPromptBlockEnabled(
  db: Database.Database,
  input: SetPromptBlockEnabledInput
): PromptBlock {
  db.prepare(`UPDATE prompt_blocks SET enabled = ?, updated_at = datetime('now') WHERE id = ?`).run(
    input.enabled ? 1 : 0,
    input.id
  )
  return db.prepare(`SELECT * FROM prompt_blocks WHERE id = ?`).get(input.id) as PromptBlock
}

/** Renumbers every block in a set to match orderedIds, 0..n-1 (drag reorder). */
export function reorderPromptBlocks(db: Database.Database, input: ReorderPromptBlocksInput): void {
  const update = db.prepare(
    `UPDATE prompt_blocks SET position = ?, updated_at = datetime('now') WHERE id = ? AND set_id = ?`
  )
  const run = db.transaction(() => {
    input.orderedIds.forEach((id, index) => update.run(index, id, input.setId))
  })
  run()
}
