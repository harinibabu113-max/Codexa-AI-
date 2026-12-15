import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  Bookmark,
  Braces,
  Check,
  ArrowRight,
  ChevronDown,
  Code2,
  Command,
  GraduationCap,
  LogOut,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  X
} from 'lucide-react'
import { getConversationTitle } from '../store'
import './Sidebar.css'

const WORKSPACE_NAVIGATION = [
  { id: 'learn', name: 'Learn & Code', icon: Code2 },
  { id: 'interview', name: 'Interview Prep', icon: GraduationCap }
]

const MODE_ICONS = {
  chat: MessageSquare,
  learn: BookOpen,
  codegen: Braces,
  interview: GraduationCap
}

function Sidebar({
  isOpen,
  isCollapsed,
  isHidden,
  activeMode,
  recentChats,
  notes,
  searchOpen,
  searchQuery,
  keepLearningChat,
  activeConversationId,
  snippetCount,
  onSearchChange,
  onSearchClose,
  onNewConversation,
  onGoHome,
  onNavigate,
  onSelectRecent,
  onSelectNote,
  onRename,
  onDelete,
  onMoveNoteToRecent,
  disableNoteActions,
  onOpenSettings,
  currentUser,
  onLogout,
  onOpenSnippets
}) {
  const [recentOpen, setRecentOpen] = useState(true)
  const [notesOpen, setNotesOpen] = useState(true)
  const [editingId, setEditingId] = useState(null)
  const [editingTitle, setEditingTitle] = useState('')
  const searchRef = useRef(null)
  const renameInputRef = useRef(null)

  const filteredChats = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return query
      ? recentChats.filter((chat) => chat.title.toLowerCase().includes(query))
      : recentChats
  }, [recentChats, searchQuery])

  useEffect(() => {
    if (searchOpen) {
      requestAnimationFrame(() => searchRef.current?.focus())
    }
  }, [searchOpen])

  useEffect(() => {
    if (editingId) {
      requestAnimationFrame(() => {
        renameInputRef.current?.focus()
        renameInputRef.current?.select()
      })
    }
    
  }, [editingId])

  const commitRename = (chatId) => {
    const trimmed = editingTitle.trim()
    if (trimmed) {
      onRename(chatId, trimmed)
    }
    setEditingId(null)
    setEditingTitle('')
  }

  return (
    <aside
      className={`sidebar ${isOpen ? 'is-open' : ''} ${isCollapsed ? 'is-collapsed' : ''}`}
      aria-label="Primary navigation"
      aria-hidden={isHidden || undefined}
      inert={isHidden || undefined}
    >
      <div className="sidebar-inner">
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <button
              type="button"
              className="brand-home-button"
              onClick={onGoHome}
              aria-label="Go to Codexa AI home"
              title="Codexa AI Home"
            >
              <span className="sidebar-logo"><Command size={18} /></span>
              <span className="brand-name">Code<span className="brand-highlight">xa</span></span>
              <span className="sidebar-ai-badge">AI</span>
            </button>
          </div>

          <button className="sidebar-new-chat" onClick={onNewConversation} type="button">
            <Plus size={16} aria-hidden="true" />
            <span>New conversation</span>
            <kbd>Ctrl K</kbd>
          </button>

          {searchOpen && (
            <div className="conversation-search" role="search">
              <Search size={14} aria-hidden="true" />
              <input
                ref={searchRef}
                value={searchQuery}
                onChange={(event) => onSearchChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    event.stopPropagation()
                    onSearchClose()
                  }
                }}
                placeholder="Filter conversations…"
                aria-label="Search conversations"
              />
              <button type="button" onClick={onSearchClose} aria-label="Close search">
                <X size={14} />
              </button>
            </div>
          )}
        </div>

        <div className="sidebar-scroll">
          <div className="sidebar-navigation">
            <p className="sidebar-label">YOUR WORKSPACE</p>
            {WORKSPACE_NAVIGATION.map(({ id, name, icon: Icon }) => (
              <button
                key={id}
                className={`sidebar-link ${activeMode === id ? 'active' : ''}`}
                onClick={() => onNavigate(id)}
                type="button"
                aria-current={activeMode === id ? 'page' : undefined}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{name}</span>
              </button>
            ))}
          </div>

          <div className="recent-section">
            <div className="recent-heading">
              <p className="sidebar-label">RECENT CONVERSATIONS</p>
              <button
                className={`recent-toggle ${recentOpen ? 'is-open' : ''}`}
                onClick={() => setRecentOpen((open) => !open)}
                aria-label={recentOpen ? 'Collapse recent conversations' : 'Expand recent conversations'}
                aria-expanded={recentOpen}
                type="button"
              >
                <ChevronDown size={15} />
              </button>
            </div>

            {recentOpen && (
              <div className="recent-chat-list">
                {filteredChats.map((chat) => {
                  const Icon = MODE_ICONS[chat.mode] || MessageSquare
                  const isEditing = editingId === chat.id
                  const isActive = activeConversationId === chat.id

                  return (
                    <div key={chat.id} className={`recent-chat ${isActive ? 'active' : ''}`}>
                      {isEditing ? (
                        <form
                          className="recent-chat-edit"
                          onSubmit={(event) => {
                            event.preventDefault()
                            commitRename(chat.id)
                          }}
                        >
                          <input
                            ref={renameInputRef}
                            value={editingTitle}
                            onChange={(event) => setEditingTitle(event.target.value)}
                            onBlur={() => commitRename(chat.id)}
                            onKeyDown={(event) => {
                              if (event.key === 'Escape') {
                                event.stopPropagation()
                                setEditingId(null)
                              }
                            }}
                            aria-label="Conversation title"
                          />
                          <button type="submit" aria-label="Save title">
                            <Check size={12} />
                          </button>
                        </form>
                      ) : (
                        <>
                          <button
                            className="recent-chat-select"
                            onClick={() => onSelectRecent(chat.id)}
                            type="button"
                            title={chat.title}
                          >
                            <Icon size={14} aria-hidden="true" />
                            <span>{chat.title}</span>
                          </button>
                          <div className="recent-chat-actions">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(chat.id)
                                setEditingTitle(chat.title)
                              }}
                              title="Rename conversation"
                              aria-label={`Rename ${chat.title}`}
                            >
                              <Pencil size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(chat.id)}
                              title="Delete conversation"
                              aria-label={`Delete ${chat.title}`}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )
                })}

                {filteredChats.length === 0 && (
                  <p className="recent-empty">
                    {searchQuery ? 'No conversations match your filter.' : 'Your conversations will appear here.'}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="notes-section">
            <div className="recent-heading">
              <p className="sidebar-label">NOTES</p>
              <button
                className={`recent-toggle ${notesOpen ? 'is-open' : ''}`}
                onClick={() => setNotesOpen((open) => !open)}
                aria-label={notesOpen ? 'Collapse notes' : 'Expand notes'}
                aria-expanded={notesOpen}
                type="button"
              >
                <ChevronDown size={15} />
              </button>
            </div>

            {notesOpen && (
              <div className="recent-chat-list">
                {notes.map((note) => (
                  <div
                    key={note.id}
                    className={`recent-chat ${activeConversationId === note.id ? 'active' : ''}`}
                  >
                    <button
                      className="recent-chat-select"
                      onClick={() => onSelectNote(note.id)}
                      type="button"
                      title={getConversationTitle(note.conversation)}
                    >
                      <Bookmark size={14} aria-hidden="true" />
                      <span>{getConversationTitle(note.conversation)}</span>
                    </button>
                    <div className="recent-chat-actions">
                      <button
                        type="button"
                        onClick={() => onMoveNoteToRecent(note.id)}
                        disabled={disableNoteActions}
                        title="Move to Recent Conversations"
                        aria-label={`Move ${getConversationTitle(note.conversation)} to Recent Conversations`}
                      >
                        <ArrowRight size={13} />
                      </button>
                    </div>
                  </div>
                ))}
                {notes.length === 0 && (
                  <p className="recent-empty">Saved conversations will appear here.</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="sidebar-bottom">
          {keepLearningChat && (
            <button
              className="learning-note"
              onClick={() => onSelectRecent(keepLearningChat.id)}
              type="button"
              title={`Continue: ${keepLearningChat.title}`}
            >
              <span className="learning-note-icon"><BookOpen size={15} /></span>
              <span className="learning-note-copy">
                <strong>Keep learning</strong>
                <span>Continue: {keepLearningChat.title}</span>
              </span>
            </button>
          )}

          <div className="sidebar-footer-links">
            <button className="footer-action-link" type="button" onClick={onOpenSettings}>
              <Settings size={16} aria-hidden="true" />
              <span>Settings</span>
            </button>
            <button
              className="footer-icon-button"
              type="button"
              onClick={onOpenSnippets}
              aria-label={`Saved snippets (${snippetCount})`}
              title="Saved snippets"
            >
              <Bookmark size={15} aria-hidden="true" />
              {snippetCount > 0 && <span className="snippet-badge">{snippetCount}</span>}
            </button>
          </div>

          <div className="profile-card">
            <div className="profile-avatar" aria-hidden="true">
              {(currentUser?.displayName || currentUser?.email || 'U').charAt(0).toUpperCase()}
            </div>
            <div className="profile-info">
              <p title={currentUser?.displayName || currentUser?.email}>
                {currentUser?.displayName || currentUser?.email || 'Account'}
              </p>
              <span>Signed in</span>
            </div>
            <button
              className="profile-logout"
              type="button"
              onClick={onLogout}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
