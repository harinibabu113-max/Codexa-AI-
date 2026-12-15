import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  BookmarkPlus,
  Copy,
  FileCode2,
  FileText,
  Link2,
  Menu,
  MoreVertical,
  PanelLeft,
  Plus,
  Printer,
  RotateCcw,
  Sparkles,
  X
} from 'lucide-react'
import MessageBubble from './MessageBubble'
import ChatInput from './ChatInput'
import ModeHome from './ModeHome'
import CodeCanvas from './CodeCanvas'
import './ChatView.css'

const MODE_LABELS = {
  chat: 'Codexa Chat',
  learn: 'Learn & Code',
  codegen: 'Code Generator'
}

const MODE_SUBTITLES = {
  chat: 'Ask anything about code',
  learn: 'Structured lessons, one step at a time',
  codegen: 'Describe it, get working code'
}

function ChatView({
  messages,
  mode,
  conversationTitle,
  hasConversation,
  difficulty,
  onDifficultyChange,
  onSend,
  onCodeAction,
  sidebarVisible,
  onToggleSidebar,
  showTopNewButton,
  onNewConversation,
  canGoBack,
  onBack,
  isLoading,
  error,
  onDismissError,
  onRetryLast,
  clearAttachmentsKey,
  canvasOpen,
  canvasLoadKey = 0,
  onOpenCanvas,
  onCloseCanvas,
  code,
  language,
  onCodeChange,
  onLanguageChange,
  canvasWidth,
  onCanvasWidthChange,
  actionLoading,
  actionResult,
  onClearActionResult,
  onSaveSnippet,
  onSaveNote,
  isSavedNote,
  onExportMarkdown,
  onExportText,
  onExportPdf,
  onCopyConversation,
  onCopyShareLink,
  onNotify,
  settings
}) {
  const conversationRef = useRef(null)
  const layoutRef = useRef(null)
  const menuRef = useRef(null)
  const composerAttachmentsRef = useRef([])
  const prevMsgCountRef = useRef(messages.length)
  const [menuOpen, setMenuOpen] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [liveWidth, setLiveWidth] = useState(canvasWidth)
  const [composerAttachmentError, setComposerAttachmentError] = useState('')

  const handleComposerAttachmentsChange = useCallback((attachments) => {
    composerAttachmentsRef.current = attachments
  }, [])

  const handleModeHomeSend = useCallback((content) => {
    const attachments = composerAttachmentsRef.current
    if (attachments.some((attachment) => ['uploading', 'deleting'].includes(attachment.status))) {
      setComposerAttachmentError('Wait for attachments to finish uploading or removing before sending.')
      return false
    }
    if (attachments.some((attachment) => attachment.status === 'error')) {
      setComposerAttachmentError('An attachment failed to upload. Retry it or remove it before sending.')
      return false
    }
    if (attachments.some((attachment) => attachment.status === 'not-supported')) {
      setComposerAttachmentError('Remove unsupported attachments before sending.')
      return false
    }

    const uploadedAttachments = attachments.filter(
      (attachment) =>
        attachment.id &&
        ['uploaded', 'delete-error'].includes(attachment.status)
    )
    if (uploadedAttachments.length !== attachments.length) {
      setComposerAttachmentError('Resolve or remove all attachments before sending.')
      return false
    }

    setComposerAttachmentError('')
    return onSend(
      content,
      uploadedAttachments.map(({ id, name, extension, mimeType, size }) => ({
        id,
        name,
        extension,
        mimeType,
        size
      }))
    )
  }, [onSend])

  const showCanvas = canvasOpen
  useEffect(() => {
    setLiveWidth(canvasWidth)
  }, [canvasWidth])

  useEffect(() => {
    const conversation = conversationRef.current
    if (!conversation) return
    const grew = messages.length > prevMsgCountRef.current
    prevMsgCountRef.current = messages.length
    if (grew || isLoading) {
      conversation.scrollTo({ top: conversation.scrollHeight, behavior: 'smooth' })
    }
  }, [messages.length, isLoading])

  useEffect(() => {
    if (!menuOpen) return undefined
    const handleOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false)
      }
    }
    const handleEsc = (event) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleEsc)
    return () => {
      window.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleEsc)
    }
  }, [menuOpen])

  const clampCanvasWidth = (targetWidth) => {
    const layoutWidth = layoutRef.current?.getBoundingClientRect().width || 1100
    const maxCanvas = Math.max(320, layoutWidth - 360 - 24)
    return Math.round(Math.min(Math.max(320, targetWidth), maxCanvas))
  }

  const handleDividerPointerDown = (event) => {
    if (window.innerWidth <= 768) return
    event.preventDefault()
    const layoutEl = layoutRef.current
    const canvasEl = layoutEl?.querySelector('.code-workspace')
    if (!layoutEl || !canvasEl) return

    const startX = event.clientX
    const startWidth = canvasEl.getBoundingClientRect().width
    let currentWidth = startWidth

    setIsResizing(true)

    const onMove = (moveEvent) => {
      const delta = startX - moveEvent.clientX
      currentWidth = clampCanvasWidth(startWidth + delta)
      setLiveWidth(currentWidth)
    }

    const onUp = () => {
      setIsResizing(false)
      onCanvasWidthChange?.(currentWidth)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  const handleDividerKeyDown = (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      const base = liveWidth || 460
      const step = event.key === 'ArrowLeft' ? 24 : -24
      const next = clampCanvasWidth(base + step)
      setLiveWidth(next)
      onCanvasWidthChange?.(next)
    }
  }

  const effectiveCanvasWidth = liveWidth ? clampCanvasWidth(liveWidth) : null

  return (
    <main className={`chat-workspace ${showCanvas ? 'code-mode' : ''} ${isResizing ? 'is-resizing' : ''}`}>
      <header className="chat-header">
        <div className="header-left">
          <button
            type="button"
            className="header-icon-btn sidebar-toggle-btn"
            onClick={onToggleSidebar}
            aria-label={sidebarVisible ? 'Hide sidebar' : 'Show sidebar'}
            aria-expanded={sidebarVisible}
            title={sidebarVisible ? 'Hide sidebar (Ctrl+B)' : 'Show sidebar (Ctrl+B)'}
          >
            <PanelLeft size={18} className="desktop-only-icon" aria-hidden="true" />
            <Menu size={18} className="mobile-only-icon" aria-hidden="true" />
          </button>

          <button
            type="button"
            className="header-icon-btn"
            onClick={onBack}
            disabled={!canGoBack}
            aria-label="Go back"
            title="Back"
          >
            <ArrowLeft size={17} aria-hidden="true" />
          </button>

          {showTopNewButton && (
            <button
              type="button"
              className="header-icon-btn top-new-btn"
              onClick={onNewConversation}
              aria-label="New conversation"
              title="New conversation (Ctrl+K)"
            >
              <Plus size={17} aria-hidden="true" />
            </button>
          )}

          <div className="header-copy">
            <div className="header-title-row">
              <span className="chat-header-title">
                {hasConversation && messages.length ? conversationTitle : MODE_LABELS[mode]}
              </span>
              <span className={`header-difficulty-badge level-${difficulty}`} title={`Difficulty: ${difficulty}`}>
                {difficulty}
              </span>
            </div>
            <span className="chat-header-subtitle">{MODE_SUBTITLES[mode] || MODE_SUBTITLES.chat}</span>
          </div>
        </div>

        
<div className="header-actions">
  <div className="conversation-menu-wrap" ref={menuRef}>
    <button
      type="button"
      className="header-icon-btn"
      onClick={() => setMenuOpen((open) => !open)}
      aria-label="Conversation options"
      aria-expanded={menuOpen}
      aria-haspopup="menu"
      title="Export & share"
    >
      <MoreVertical size={17} aria-hidden="true" />
    </button>

    {menuOpen && (
      <div className="conversation-menu" role="menu" aria-label="Conversation actions">
        <button
          type="button"
          role="menuitem"
          disabled={messages.length === 0 || isLoading || actionLoading}
          onClick={() => {
            setMenuOpen(false)
            onSaveNote?.()
          }}
        >
          <BookmarkPlus size={14} aria-hidden="true" />
          <span>{isSavedNote ? 'Move to Recent Conversations' : 'Move to Notes'}</span>
        </button>
        <div className="menu-divider" />
        <button
          type="button"
          role="menuitem"
          disabled={messages.length === 0}
          onClick={() => {
            setMenuOpen(false)
            onExportMarkdown?.()
          }}
        >
          <FileCode2 size={14} aria-hidden="true" />
          <span>Export as Markdown</span>
        </button>
        <button
          type="button"
          role="menuitem"
          disabled={messages.length === 0}
          onClick={() => {
            setMenuOpen(false)
            onExportPdf?.()
          }}
        >
          <Printer size={14} aria-hidden="true" />
          <span>Export as PDF (Print)</span>
        </button>
        <button
          type="button"
          role="menuitem"
          disabled={messages.length === 0}
          onClick={() => {
            setMenuOpen(false)
            onExportText?.()
          }}
        >
          <FileText size={14} aria-hidden="true" />
          <span>Export as .txt</span>
        </button>
        <div className="menu-divider" />
        <button
          type="button"
          role="menuitem"
          disabled={messages.length === 0}
          onClick={() => {
            setMenuOpen(false)
            onCopyConversation?.()
          }}
        >
          <Copy size={14} aria-hidden="true" />
          <span>Copy conversation</span>
        </button>
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setMenuOpen(false)
            onCopyShareLink?.()
          }}
        >
          <Link2 size={14} aria-hidden="true" />
          <span>Copy share link</span>
        </button>
      </div>
    )}
  </div>
</div>

      </header>

      <div className="chat-layout" ref={layoutRef}>
        <section className="chat-column">
          <section className="conversation-area" ref={conversationRef}>
            {messages.length === 0 ? (
              <ModeHome mode={mode} difficulty={difficulty} onSend={handleModeHomeSend} />
            ) : (
              <div className="messages-container" aria-live="polite">
                {messages.map((message) => (
                  <MessageBubble
                    key={message.id}
                    message={message}
                    onOpenCanvas={onOpenCanvas}
                    onCodeAction={onCodeAction}
                    disabled={isLoading}
                  />
                ))}
                {isLoading && (
                  <div className="typing-indicator" role="status" aria-label="Codexa is preparing a response">
                    <Sparkles size={16} aria-hidden="true" />
                    <span />
                    <span />
                    <span />
                  </div>
                )}
              </div>
            )}
          </section>

          <div className="chat-composer-area">
            {error && (
              <div className="chat-error" role="alert">
                <span>{error}</span>
                <div className="chat-error-actions">
                  {onRetryLast && (
                    <button type="button" onClick={onRetryLast} aria-label="Retry last message">
                      <RotateCcw size={12} aria-hidden="true" /> Retry
                    </button>
                  )}
                  <button type="button" onClick={onDismissError} aria-label="Dismiss error">
                    <X size={13} aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {composerAttachmentError && (
              <p className="attachment-error" role="alert">
                {composerAttachmentError}
              </p>
            )}

            <ChatInput
              onSend={handleModeHomeSend}
              clearAttachmentsKey={clearAttachmentsKey}
              onAttachmentsChange={handleComposerAttachmentsChange}
              disabled={isLoading}
              difficulty={difficulty}
              onDifficultyChange={onDifficultyChange}
              enterToSend={settings?.enterToSend ?? true}
              placeholder="Ask a question, paste code or an error, or keep exploring…"
            />

          </div>
        </section>

        {showCanvas && (
          <>
            <div
              className="canvas-divider"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize code canvas. Double-click to reset width."
              tabIndex={0}
              onPointerDown={handleDividerPointerDown}
              onDoubleClick={() => {
                setLiveWidth(null)
                onCanvasWidthChange?.(null)
                onNotify?.('Canvas width reset')
              }}
              onKeyDown={handleDividerKeyDown}
              title="Drag to resize · Double-click to reset"
            >
              <span className="divider-grip" />
            </div>

            <CodeCanvas
              code={code}
              language={language}
              canvasLoadKey={canvasLoadKey}
              width={effectiveCanvasWidth}
              showLineNumbers={settings?.lineNumbers ?? true}
              defaultWrap={settings?.wrapCode ?? false}
              codeFontSize={settings?.codeFontSize ?? 12}
              isLanguageLocked={isLoading}
              actionLoading={actionLoading}
              actionResult={actionResult}
              onClearActionResult={onClearActionResult}
              onCodeChange={onCodeChange}
              onLanguageChange={onLanguageChange}
              onClose={onCloseCanvas}
              onSaveSnippet={onSaveSnippet}
              onCodeAction={onCodeAction}
              onNotify={onNotify}
            />
          </>
        )}
      </div>
    </main>
  )
}

export default ChatView
