import { DndContext, MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core'
import { FolderOpen, MessageSquare, Search, Tag, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ChatSummary, Folder, FolderView, ImportResult } from '@shared/types'
import type { ChatCounts } from '@shared/appTypes'
import AboutDialog from './components/AboutDialog'
import EmptyState from './components/EmptyState'
import ImportDialog from './components/ImportDialog'
import LibraryChatList from './components/chatlist/ChatList'
import ChatViewer from './components/viewer/ChatViewer'
import PromptsLibrary from './components/PromptsLibrary'
import PromptSetsSidebar from './components/prompts/PromptSetsSidebar'
import { usePromptSets } from './components/prompts/usePromptSets'
import AppSidebar, { type AppView } from './components/shell/AppSidebar'
import TopBar from './components/shell/TopBar'
import SettingsView from './components/settings/SettingsView'
import FolderTree from './components/sidebar/FolderTree'
import TagsSection from './components/sidebar/TagsSection'
import SearchInput from './components/ui/SearchInput'
import { handleAppDragEnd } from './dnd/handleAppDragEnd'
import styles from './App.module.css'

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; folders: Folder[] }
  | { status: 'error'; message: string }

export default function App(): JSX.Element {
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [view, setView] = useState<AppView>('library')
  const [selectedFolderView, setSelectedFolderView] = useState<FolderView>('all')
  const [activeTagId, setActiveTagId] = useState<number | null>(null)
  const [selectedChatId, setSelectedChatId] = useState<number | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [lastImport, setLastImport] = useState<ImportResult | null>(null)
  const [chats, setChats] = useState<ChatSummary[]>([])
  const [counts, setCounts] = useState<ChatCounts>({ total: 0, trashed: 0 })
  const [tagsVersion, setTagsVersion] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const promptSets = usePromptSets()

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } })
  )

  function refreshCounts(): void {
    window.api.chats.count().then(setCounts)
  }

  function refreshFolders(): void {
    window.api.folders.list().then((folders) =>
      setState((prev) => (prev.status === 'ready' ? { ...prev, folders } : prev))
    )
    refreshCounts()
  }

  function refreshChats(): void {
    const q = searchQuery.trim()
    if (q) window.api.chats.search(q).then(setChats)
    else if (activeTagId !== null) window.api.chats.listByTag(activeTagId).then(setChats)
    else window.api.chats.listByFolder(selectedFolderView).then(setChats)
    refreshCounts()
  }

  useEffect(() => {
    window.api.folders
      .list()
      .then((folders) => setState({ status: 'ready', folders }))
      .catch((err: Error) => setState({ status: 'error', message: err.message }))
    refreshCounts()
  }, [])

  useEffect(() => {
    const t = setTimeout(refreshChats, searchQuery ? 200 : 0)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFolderView, activeTagId, searchQuery])

  // Ctrl+P: jump to the prompts library from anywhere (not while typing in a text field)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent): void {
      if (!((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p')) return
      const el = document.activeElement
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT')) return
      e.preventDefault()
      setView((prev) => (prev === 'prompts' ? 'library' : 'prompts'))
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Re-read prompt sets when entering the prompt library (fresh block counts,
  // and picks up sets added by a backup restore).
  useEffect(() => {
    if (view === 'prompts') promptSets.refresh()
  }, [view, promptSets.refresh]) // eslint-disable-line react-hooks/exhaustive-deps

  function openFolderView(next: FolderView): void {
    setView('library')
    setSelectedFolderView(next)
    setActiveTagId(null)
    setSelectedChatId(null)
  }

  function handleSelectTag(tagId: number | null): void {
    setView('library')
    setActiveTagId(tagId)
    setSelectedChatId(null)
    if (tagId !== null) setSelectedFolderView('all')
  }

  function handleOpenChats(): void {
    setSearchQuery('')
    openFolderView('all')
  }

  // Determine the right empty state for the current chat list context
  function chatListEmptyProps(): { label: string; icon: React.ReactNode } {
    if (searchQuery.trim()) return { label: 'No results', icon: <Search size={26} /> }
    if (activeTagId !== null) return { label: 'No chats with this tag', icon: <Tag size={26} /> }
    if (selectedFolderView === 'trash') return { label: 'Trash is empty', icon: <Trash2 size={26} /> }
    if (typeof selectedFolderView === 'number') {
      return { label: 'Folder is empty', icon: <FolderOpen size={26} /> }
    }
    return { label: 'No chats yet', icon: <MessageSquare size={26} /> }
  }

  const emptyProps = chatListEmptyProps()

  if (state.status === 'loading') return <div className={styles.centered}>Loading…</div>
  if (state.status === 'error') {
    return <div className={styles.error}>Failed to reach main process: {state.message}</div>
  }

  const folders = state.folders

  return (
    <DndContext
      sensors={sensors}
      onDragEnd={(event) =>
        handleAppDragEnd(event, {
          folders,
          onFoldersChanged: refreshFolders,
          onChatMoved: () => {
            refreshChats()
            refreshFolders()
          },
          onChatTrashed: (chatId) => {
            if (selectedChatId === chatId) setSelectedChatId(null)
          }
        })
      }
    >
      <div className={styles.app}>
        <AppSidebar
          view={view}
          chatsSelected={selectedFolderView === 'all' && activeTagId === null}
          trashSelected={selectedFolderView === 'trash'}
          chatCount={counts.total}
          trashCount={counts.trashed}
          onOpenChats={handleOpenChats}
          onOpenPrompts={() => setView('prompts')}
          onOpenTrash={() => openFolderView('trash')}
          onOpenSettings={() => setView('settings')}
          onOpenAbout={() => setAboutOpen(true)}
        >
          {view === 'prompts' ? (
            <PromptSetsSidebar state={promptSets} />
          ) : (
            <>
              <FolderTree
                folders={folders}
                selectedView={view === 'library' ? selectedFolderView : 'all'}
                onSelectView={openFolderView}
                onFoldersChanged={refreshFolders}
              />
              <TagsSection activeTagId={activeTagId} onSelectTag={handleSelectTag} version={tagsVersion} />
            </>
          )}
        </AppSidebar>

        <div className={styles.main}>
          <TopBar
            onImport={() => setImportOpen(true)}
            importDisabled={view === 'prompts'}
            importTitle={view === 'prompts' ? 'Prompt preset import is not available yet' : undefined}
          />

          <div className={styles.content}>
            {view === 'settings' ? (
              <SettingsView
                folders={folders}
                onDataChanged={() => {
                  refreshFolders()
                  refreshChats()
                }}
                onTagsChanged={() => setTagsVersion((v) => v + 1)}
              />
            ) : view === 'prompts' ? (
              <main className={styles.promptsMain}>
                <PromptsLibrary sets={promptSets} />
              </main>
            ) : (
              <>
                <section className={styles.listColumn}>
                  <div className={styles.listHeader}>
                    <SearchInput
                      value={searchQuery}
                      onChange={setSearchQuery}
                      placeholder="Search conversations…"
                    />
                  </div>
                  <LibraryChatList
                    chats={chats}
                    folders={folders}
                    selectedChatId={selectedChatId}
                    onOpenChat={setSelectedChatId}
                    isTrashView={selectedFolderView === 'trash'}
                    emptyLabel={emptyProps.label}
                    emptyIcon={emptyProps.icon}
                    onChatsChanged={refreshChats}
                    onBulkChanged={() => {
                      refreshChats()
                      refreshFolders()
                    }}
                    onImportClick={() => setImportOpen(true)}
                    onTrash={(chatId) => {
                      window.api.chats.trash(chatId).then(() => {
                        if (selectedChatId === chatId) setSelectedChatId(null)
                        refreshChats()
                        refreshFolders()
                      })
                    }}
                    onRestore={(chatId) => {
                      window.api.chats.restore(chatId).then(() => {
                        if (selectedChatId === chatId) setSelectedChatId(null)
                        refreshChats()
                        refreshFolders()
                      })
                    }}
                    onDeletePermanent={(chatId) => {
                      window.api.chats.deletePermanent(chatId).then(() => {
                        if (selectedChatId === chatId) setSelectedChatId(null)
                        refreshChats()
                      })
                    }}
                  />
                </section>

                <main className={styles.viewer}>
                  {selectedChatId !== null ? (
                    <ChatViewer chatId={selectedChatId} />
                  ) : (
                    <EmptyState
                      icon={<MessageSquare size={28} />}
                      title="No chat open"
                      body={
                        lastImport
                          ? `Last import: chat #${lastImport.chatId} · ${lastImport.messageCount} messages`
                          : 'Select a chat from the list, or import one to get started.'
                      }
                      action={
                        !lastImport ? { label: 'Import chat', onClick: () => setImportOpen(true) } : undefined
                      }
                    />
                  )}
                </main>
              </>
            )}
          </div>
        </div>

        {importOpen && (
          <ImportDialog
            folders={folders}
            onClose={() => setImportOpen(false)}
            onImported={(result) => {
              setLastImport(result)
              refreshFolders()
              refreshChats()
            }}
          />
        )}

        {aboutOpen && <AboutDialog onClose={() => setAboutOpen(false)} />}
      </div>
    </DndContext>
  )
}
