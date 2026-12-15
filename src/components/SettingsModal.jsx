import { useEffect, useState } from 'react'
import {
  BookOpen,
  Database,
  Download,
  Info,
  MessageSquare,
  Monitor,
  Moon,
  Sliders,
  Sun,
  Trash2,
  X
} from 'lucide-react'
import './SettingsModal.css'

const TABS = [
  { id: 'general', label: 'General', icon: Sliders },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'learning', label: 'Learning', icon: BookOpen },
  { id: 'data', label: 'Data', icon: Database },
  { id: 'about', label: 'About', icon: Info }
]

function SettingsModal({
  isOpen,
  settings,
  conversationCount,
  snippetCount,
  onUpdateSettings,
  onClearConversations,
  onClearSnippets,
  onExportAll,
  onClose
}) {
  const [activeTab, setActiveTab] = useState('general')
  const [confirmAction, setConfirmAction] = useState(null)

  useEffect(() => {
    if (!isOpen) {
      setConfirmAction(null)
      return undefined
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-modal-title">
        <div className="modal-header">
          <div>
            <h2 id="settings-modal-title">Settings</h2>
            <p>Preferences save automatically and apply immediately.</p>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close settings">
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        <div className="settings-body">
          <nav className="settings-tabs" role="tablist" aria-label="Settings categories">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={activeTab === id}
                className={`settings-tab-btn ${activeTab === id ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab(id)
                  setConfirmAction(null)
                }}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          <div className="settings-panel" role="tabpanel">
            {activeTab === 'general' && (
              <div className="settings-group">
                <div className="setting-row">
                  <div className="setting-copy">
                    <strong>Theme</strong>
                    <span>Choose dark purple, matching light theme, or system preference.</span>
                  </div>
                  <div className="segmented-control" role="group" aria-label="Theme">
                    {[
                      { value: 'dark', label: 'Dark', icon: Moon },
                      { value: 'light', label: 'Light', icon: Sun },
                      { value: 'system', label: 'System', icon: Monitor }
                    ].map(({ value, label, icon: Icon }) => (
                      <button
                        key={value}
                        type="button"
                        className={settings.theme === value ? 'active' : ''}
                        onClick={() => onUpdateSettings({ theme: value })}
                        aria-pressed={settings.theme === value}
                      >
                        <Icon size={13} aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="setting-row">
                  <div className="setting-copy">
                    <strong>Chat font size</strong>
                    <span>Adjust message readability across conversations.</span>
                  </div>
                  <select
                    aria-label="Chat font size"
                    value={settings.fontSize}
                    onChange={(event) => onUpdateSettings({ fontSize: event.target.value })}
                  >
                    <option value="small">Small</option>
                    <option value="medium">Medium</option>
                    <option value="large">Large</option>
                  </select>
                </div>

                <div className="setting-row">
                  <div className="setting-copy">
                    <strong>Code font size</strong>
                    <span>Used in the Code Canvas editor.</span>
                  </div>
                  <select
                    aria-label="Code font size"
                    value={String(settings.codeFontSize)}
                    onChange={(event) => onUpdateSettings({ codeFontSize: Number(event.target.value) })}
                  >
                    <option value="11">11 px</option>
                    <option value="12">12 px</option>
                    <option value="13">13 px</option>
                    <option value="14">14 px</option>
                  </select>
                </div>
              </div>
            )}

            {activeTab === 'chat' && (
              <div className="settings-group">
                <div className="setting-row">
                  <div className="setting-copy">
                    <strong>Default mode</strong>
                    <span>Starting mode when Codexa opens fresh.</span>
                  </div>
                  <select
                    aria-label="Default mode"
                    value={settings.defaultMode}
                    onChange={(event) => onUpdateSettings({ defaultMode: event.target.value })}
                  >
                    <option value="chat">Default Chat</option>
                    <option value="learn">Learn Programming</option>
                    <option value="codegen">Code Generator</option>
                    <option value="interview">Interview Prep</option>
                  </select>
                </div>

                <label className="setting-toggle-row">
                  <div className="setting-copy">
                    <strong>Show line numbers</strong>
                    <span>Display line numbers in the Code Canvas editor.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.lineNumbers}
                    onChange={(event) => onUpdateSettings({ lineNumbers: event.target.checked })}
                  />
                </label>

                <label className="setting-toggle-row">
                  <div className="setting-copy">
                    <strong>Wrap code by default</strong>
                    <span>Wrap long lines inside the Code Canvas editor.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.wrapCode}
                    onChange={(event) => onUpdateSettings({ wrapCode: event.target.checked })}
                  />
                </label>

                <label className="setting-toggle-row">
                  <div className="setting-copy">
                    <strong>Enter to send</strong>
                    <span>Press Enter to send (off: use Ctrl+Enter to send).</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.enterToSend}
                    onChange={(event) => onUpdateSettings({ enterToSend: event.target.checked })}
                  />
                </label>
              </div>
            )}

            {activeTab === 'learning' && (
              <div className="settings-group">
                <div className="setting-row">
                  <div className="setting-copy">
                    <strong>Default difficulty</strong>
                    <span>Sets the starting level for new conversations and front-page prompts.</span>
                  </div>
                  <select
                    aria-label="Default difficulty"
                    value={settings.defaultDifficulty}
                    onChange={(event) => onUpdateSettings({ defaultDifficulty: event.target.value })}
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
              </div>
            )}

            {activeTab === 'data' && (
              <div className="settings-group">
                <div className="setting-row">
                  <div className="setting-copy">
                    <strong>Export all data</strong>
                    <span>Download conversations, notes, interview reports, snippets, and settings as JSON.</span>
                  </div>
                  <button type="button" className="settings-btn" onClick={onExportAll}>
                    <Download size={14} aria-hidden="true" /> Export JSON
                  </button>
                </div>

                <div className="setting-row">
                  <div className="setting-copy">
                    <strong>Clear conversations ({conversationCount})</strong>
                    <span>Remove conversations from Recent Conversations. Saved notes remain available.</span>
                  </div>
                  {confirmAction === 'conversations' ? (
                    <div className="confirm-inline">
                      <button
                        type="button"
                        className="settings-btn danger"
                        onClick={() => {
                          onClearConversations()
                          setConfirmAction(null)
                        }}
                      >
                        Confirm clear
                      </button>
                      <button type="button" className="settings-btn" onClick={() => setConfirmAction(null)}>
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="settings-btn danger-outline"
                      disabled={conversationCount === 0}
                      onClick={() => setConfirmAction('conversations')}
                    >
                      <Trash2 size={14} aria-hidden="true" /> Clear all
                    </button>
                  )}
                </div>

                <div className="setting-row">
                  <div className="setting-copy">
                    <strong>Clear saved snippets ({snippetCount})</strong>
                    <span>Remove all bookmarked code snippets from localStorage.</span>
                  </div>
                  {confirmAction === 'snippets' ? (
                    <div className="confirm-inline">
                      <button
                        type="button"
                        className="settings-btn danger"
                        onClick={() => {
                          onClearSnippets()
                          setConfirmAction(null)
                        }}
                      >
                        Confirm clear
                      </button>
                      <button type="button" className="settings-btn" onClick={() => setConfirmAction(null)}>
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="settings-btn danger-outline"
                      disabled={snippetCount === 0}
                      onClick={() => setConfirmAction('snippets')}
                    >
                      <Trash2 size={14} aria-hidden="true" /> Clear snippets
                    </button>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'about' && (
              <div className="settings-about">
                <h3>Codexa AI · Student Preview</h3>
                <p>
                  A generative AI programming workspace built for students to learn concepts step by step,
                  generate and run code in the canvas, and practice technical interviews.
                </p>
                <div className="shortcuts-card">
                  <strong>Keyboard shortcuts</strong>
                  <ul>
                    <li><kbd>Ctrl + K</kbd> <span>New conversation & search</span></li>
                    <li><kbd>Ctrl + B</kbd> <span>Hide / show sidebar</span></li>
                    <li><kbd>Esc</kbd> <span>Close modal, search, or canvas</span></li>
                    <li><kbd>Enter</kbd> <span>Send message (<kbd>Shift+Enter</kbd> newline)</span></li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default SettingsModal
