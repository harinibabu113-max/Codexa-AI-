import { useEffect } from 'react'
import { Bookmark, Code2, Copy, Trash2, X } from 'lucide-react'
import './SavedSnippetsModal.css'

function SavedSnippetsModal({
  isOpen,
  snippets,
  onOpenSnippet,
  onCopySnippet,
  onDeleteSnippet,
  onClose
}) {
  useEffect(() => {
    if (!isOpen) return undefined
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
      <div className="snippets-modal" role="dialog" aria-modal="true" aria-labelledby="snippets-modal-title">
        <div className="modal-header">
          <div>
            <h2 id="snippets-modal-title">Saved snippets</h2>
            <p>Bookmarked code from your canvas, stored locally.</p>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close saved snippets">
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        <div className="snippets-body">
          {snippets.length === 0 ? (
            <div className="snippets-empty">
              <Bookmark size={22} aria-hidden="true" />
              <strong>No saved snippets yet</strong>
              <span>Use the bookmark icon in the Code Canvas toolbar to save reusable snippets.</span>
            </div>
          ) : (
            <div className="snippets-list">
              {snippets.map((snippet) => (
                <div key={snippet.id} className="snippet-card">
                  <div className="snippet-card-top">
                    <div className="snippet-meta">
                      <strong>{snippet.title}</strong>
                      <span className="snippet-lang">{snippet.language}</span>
                    </div>
                    <div className="snippet-actions">
                      <button
                        type="button"
                        onClick={() => onOpenSnippet(snippet)}
                        aria-label={`Open ${snippet.title} in canvas`}
                        title="Open in canvas"
                      >
                        <Code2 size={13} aria-hidden="true" />
                        <span>Open</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onCopySnippet(snippet)}
                        aria-label={`Copy ${snippet.title}`}
                        title="Copy code"
                      >
                        <Copy size={13} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="snippet-delete-btn"
                        onClick={() => onDeleteSnippet(snippet.id)}
                        aria-label={`Delete ${snippet.title}`}
                        title="Delete snippet"
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <pre className="snippet-preview">
                    <code>{snippet.code.split('\n').slice(0, 4).join('\n')}</code>
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default SavedSnippetsModal
