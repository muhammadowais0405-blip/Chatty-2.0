import { useDroppable } from '@dnd-kit/core'
import { Info, MessageSquare, ScrollText, Settings, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import Logo from './Logo'
import NavRow from './NavRow'
import SidebarBanner from './SidebarBanner'
import styles from './AppSidebar.module.css'

export type AppView = 'library' | 'settings' | 'prompts'

export default function AppSidebar({
  view,
  chatsSelected,
  trashSelected,
  chatCount,
  trashCount,
  onOpenChats,
  onOpenPrompts,
  onOpenTrash,
  onOpenSettings,
  onOpenAbout,
  children
}: {
  view: AppView
  /** True when the "all chats" list is showing (no folder, tag or trash selected). */
  chatsSelected: boolean
  trashSelected: boolean
  chatCount: number
  trashCount: number
  onOpenChats: () => void
  onOpenPrompts: () => void
  onOpenTrash: () => void
  onOpenSettings: () => void
  onOpenAbout: () => void
  /** Scrollable middle section: folders and tags, or prompt sets. */
  children: ReactNode
}): JSX.Element {
  // Dropping a chat card on the Trash row moves it to Trash (see handleAppDragEnd).
  const { setNodeRef: setTrashRef, isOver: isOverTrash } = useDroppable({ id: 'trash-dropzone' })

  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <Logo />
        <span className={styles.brandName}>Chatty</span>
      </div>

      <nav className={styles.nav} aria-label="Main">
        <NavRow
          icon={<MessageSquare size={19} />}
          label="Chats"
          badge={chatCount}
          selected={view === 'library' && chatsSelected}
          onClick={onOpenChats}
        />
        <NavRow
          icon={<ScrollText size={19} />}
          label="Prompt Library"
          selected={view === 'prompts'}
          onClick={onOpenPrompts}
        />
      </nav>

      <div className={styles.divider} />

      <div className={styles.middle}>{children}</div>

      <div className={styles.bottom}>
        <div ref={setTrashRef} className={isOverTrash ? styles.dropOver : undefined}>
          <NavRow
            icon={<Trash2 size={19} />}
            label="Trash"
            badge={trashCount}
            selected={view === 'library' && trashSelected}
            onClick={onOpenTrash}
          />
        </div>
        <NavRow
          icon={<Settings size={19} />}
          label="Settings"
          selected={view === 'settings'}
          onClick={onOpenSettings}
        />
        <NavRow icon={<Info size={19} />} label="About" onClick={onOpenAbout} />
      </div>

      <SidebarBanner />
    </aside>
  )
}
