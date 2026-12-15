import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, FileText, Image as ImageIcon, Loader2, Plus, Send, X } from 'lucide-react'
import './ChatInput.css'

const DIFFICULTY_OPTIONS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' }
]
const ATTACHMENT_ACCEPT =
  '.pdf,.docx,.txt,.png,.jpg,.jpeg,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,image/png,image/jpeg'
const ALLOWED_FILE_EXTENSIONS = new Set(['pdf', 'docx', 'txt', 'png', 'jpg', 'jpeg'])
const UPLOADABLE_FILE_EXTENSIONS = new Set(['pdf', 'docx', 'txt', 'png', 'jpg', 'jpeg'])
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024
const UPLOAD_ENDPOINT = 'http://127.0.0.1:3001/api/uploads'
const MIME_TYPES = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg'
}

function getAttachmentId(file) {
  return `${file.name}-${file.size}-${file.lastModified}`
}

function getAttachmentStatus(attachment) {
  if (attachment.status === 'uploading') return `Uploading ${attachment.progress}%`
  if (attachment.status === 'uploaded') return 'Uploaded'
  if (attachment.status === 'deleting') return 'Removing…'
  if (attachment.status === 'delete-error') return 'Uploaded · remove failed'
  if (attachment.status === 'not-supported') return 'This file type is not available yet'
  if (attachment.status === 'error') return 'Upload failed'
  return 'Selected'
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function ChatInput({
  onSend,
  clearAttachmentsKey = 0,
  onAttachmentsChange,
  placeholder = 'Ask Codexa anything about programming…',
  disabled = false,
  difficulty = 'beginner',
  onDifficultyChange,
  enterToSend = true
}) {
  const [input, setInput] = useState('')
  const [attachments, setAttachments] = useState([])
  const [attachmentError, setAttachmentError] = useState('')
  const textareaRef = useRef(null)
  const fileInputRef = useRef(null)
  const uploadsRef = useRef(new Map())
  const previousClearKeyRef = useRef(clearAttachmentsKey)

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`
  }, [input])

  useEffect(() => {
    if (previousClearKeyRef.current === clearAttachmentsKey) return
    previousClearKeyRef.current = clearAttachmentsKey
    setInput('')
    setAttachments([])
    setAttachmentError('')
  }, [clearAttachmentsKey])

  useEffect(() => {
    onAttachmentsChange?.(attachments.map((attachment) => {
      const extension = attachment.file.name.match(/\.([^.]+)$/)?.[1]?.toLowerCase() || ''
      return {
        id: attachment.serverId,
        name: attachment.file.name,
        extension,
        mimeType: attachment.file.type || MIME_TYPES[extension] || 'application/octet-stream',
        size: attachment.file.size,
        status: attachment.status,
        progress: attachment.progress
      }
    }))
  }, [attachments, onAttachmentsChange])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!input.trim() || disabled) return

    if (attachments.some((attachment) => ['uploading', 'deleting'].includes(attachment.status))) {
      setAttachmentError('Wait for attachments to finish uploading or removing before sending.')
      return
    }
    if (attachments.some((attachment) => attachment.status === 'error')) {
      setAttachmentError('An attachment failed to upload. Retry it or remove it before sending.')
      return
    }
    if (attachments.some((attachment) => attachment.status === 'not-supported')) {
      setAttachmentError('Image attachments are not available yet. Remove them before sending.')
      return
    }

    const uploadedAttachments = attachments.filter(
      (attachment) =>
        attachment.serverId &&
        ['uploaded', 'delete-error'].includes(attachment.status)
    )
    if (uploadedAttachments.length !== attachments.length) {
      setAttachmentError('Resolve or remove all attachments before sending.')
      return
    }

    setAttachmentError('')
    const messageAttachments = uploadedAttachments.map((attachment) => {
      const extension = attachment.file.name.match(/\.([^.]+)$/)?.[1]?.toLowerCase() || ''
      return {
        id: attachment.serverId,
        name: attachment.file.name,
        extension,
        mimeType: attachment.file.type || MIME_TYPES[extension] || 'application/octet-stream',
        size: attachment.file.size
      }
    })
    const submitted = await onSend(
      input.trim(),
      messageAttachments
    )
    if (submitted === false) return

    setInput('')
    const submittedIds = new Set(uploadedAttachments.map((attachment) => attachment.id))
    setAttachments((currentAttachments) =>
      currentAttachments.filter((attachment) => !submittedIds.has(attachment.id))
    )
  }

  const updateAttachment = (attachmentId, changes) => {
    setAttachments((currentAttachments) =>
      currentAttachments.map((attachment) =>
        attachment.id === attachmentId ? { ...attachment, ...changes } : attachment
      )
    )
  }

  const uploadAttachment = (attachment) => {
    const request = new XMLHttpRequest()
    const formData = new FormData()
    formData.append('file', attachment.file)
    request.open('POST', UPLOAD_ENDPOINT)
    request.timeout = 60000
    uploadsRef.current.set(attachment.id, request)

    request.upload.addEventListener('progress', (event) => {
      if (!event.lengthComputable) return
      const progress = Math.min(99, Math.round((event.loaded / event.total) * 100))
      updateAttachment(attachment.id, { progress })
    })

    request.addEventListener('load', () => {
      uploadsRef.current.delete(attachment.id)
      let result
      try {
        result = JSON.parse(request.responseText)
      } catch {
        result = null
      }

      if (request.status >= 200 && request.status < 300 && result?.id) {
        updateAttachment(attachment.id, {
          status: 'uploaded',
          progress: 100,
          serverId: result.id,
          error: ''
        })
        return
      }

      updateAttachment(attachment.id, {
        status: 'error',
        error: result?.error || `Upload failed with status ${request.status}.`
      })
    })

    request.addEventListener('error', () => {
      uploadsRef.current.delete(attachment.id)
      updateAttachment(attachment.id, {
        status: 'error',
        error: 'Could not reach the upload backend. Start it with `node server/server.js` and retry.'
      })
    })

    request.addEventListener('timeout', () => {
      uploadsRef.current.delete(attachment.id)
      updateAttachment(attachment.id, {
        status: 'error',
        error: 'Upload timed out. Check the backend and retry.'
      })
    })

    request.addEventListener('abort', () => {
      uploadsRef.current.delete(attachment.id)
    })

    request.send(formData)
  }

  const handleAttachmentChange = (event) => {
    const files = Array.from(event.currentTarget.files || [])
    const existingIds = new Set(attachments.map((attachment) => attachment.id))
    const newAttachments = []
    let hasUnsupportedFile = false

    files.forEach((file) => {
      const extension = file.name.match(/\.([^.]+)$/)?.[1]?.toLowerCase()
      const attachmentId = getAttachmentId(file)

      if (!ALLOWED_FILE_EXTENSIONS.has(extension)) {
        hasUnsupportedFile = true
        return
      }
      if (existingIds.has(attachmentId)) return

      existingIds.add(attachmentId)
      const isSupported = UPLOADABLE_FILE_EXTENSIONS.has(extension)
      const tooLarge = file.size > MAX_ATTACHMENT_BYTES
      const emptyFile = file.size === 0
      newAttachments.push({
        id: attachmentId,
        file,
        progress: 0,
        serverId: null,
        status: !isSupported
          ? 'not-supported'
          : tooLarge || emptyFile
            ? 'error'
            : 'uploading',
        retryable: !tooLarge && !emptyFile,
        error: tooLarge
          ? 'Each file must be 10 MB or smaller.'
          : emptyFile
            ? 'This file is empty.'
            : ''
      })
    })

    setAttachments((currentAttachments) => [...currentAttachments, ...newAttachments])
    setAttachmentError(
      hasUnsupportedFile
        ? 'Unsupported file type. Choose PDF, DOCX, TXT, PNG, JPG or JPEG files.'
        : ''
    )
    newAttachments
      .filter((attachment) => attachment.status === 'uploading')
      .forEach(uploadAttachment)

    event.currentTarget.value = ''
  }

  const removeAttachment = async (attachment) => {
    if (attachment.status === 'deleting') return

    if (attachment.status === 'uploading') {
      uploadsRef.current.get(attachment.id)?.abort()
      uploadsRef.current.delete(attachment.id)
      setAttachments((currentAttachments) =>
        currentAttachments.filter((item) => item.id !== attachment.id)
      )
      return
    }

    if (!attachment.serverId) {
      setAttachments((currentAttachments) =>
        currentAttachments.filter((item) => item.id !== attachment.id)
      )
      return
    }

    updateAttachment(attachment.id, { status: 'deleting', error: '' })
    try {
      const response = await fetch(`${UPLOAD_ENDPOINT}/${encodeURIComponent(attachment.serverId)}`, {
        method: 'DELETE'
      })
      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.error || `Removal failed with status ${response.status}.`)
      }
      setAttachments((currentAttachments) =>
        currentAttachments.filter((item) => item.id !== attachment.id)
      )
    } catch (error) {
      updateAttachment(attachment.id, {
        status: 'delete-error',
        error: error.message || 'The uploaded file could not be removed.'
      })
    }
  }

  const retryUpload = (attachment) => {
    updateAttachment(attachment.id, { status: 'uploading', progress: 0, error: '' })
    uploadAttachment(attachment)
  }

  return (
    <form className="chat-input-shell" onSubmit={handleSubmit}>
      <div className="composer-meta-row">
        <div className="difficulty-pill-wrap">
          <label className="sr-only" htmlFor="difficulty-select">
            Difficulty level
          </label>
          <select
            id="difficulty-select"
            className={`difficulty-pill level-${difficulty}`}
            value={difficulty}
            onChange={(event) => onDifficultyChange?.(event.target.value)}
            aria-label="Difficulty level"
          >
            {DIFFICULTY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown size={12} className="difficulty-chevron" aria-hidden="true" />
        </div>
        <span className="composer-hint">
          {enterToSend ? 'Enter to send · Shift+Enter for new line' : 'Ctrl+Enter to send · Enter for new line'}
        </span>
      </div>

      {attachments.length > 0 && (
        <div className="attachment-area">
          <div
            className="attachment-list"
            role="list"
            aria-label="Selected attachments"
            aria-live="polite"
          >
            {attachments.map((attachment) => {
              const { file } = attachment
              const extension = file.name.match(/\.([^.]+)$/)?.[1]?.toLowerCase() || ''
              const isImage = ['png', 'jpg', 'jpeg'].includes(extension)
              return (
                <div
                  className="attachment-chip"
                  key={attachment.id}
                  title={file.name}
                  role="listitem"
                >
                  {isImage
                    ? <ImageIcon size={14} aria-hidden="true" />
                    : <FileText size={14} aria-hidden="true" />}
                  <div className="attachment-info">
                    <span className="attachment-name">{file.name}</span>
                    <span className="attachment-details">
                      {(extension || 'FILE').toUpperCase()}
                      {' · '}
                      {formatFileSize(file.size)}
                    </span>
                    <span
                      className={`attachment-status status-${attachment.status}`}
                      title={attachment.error || undefined}
                    >
                      {attachment.status === 'uploaded' && (
                        <Check size={11} aria-hidden="true" />
                      )}
                      {attachment.status === 'uploading' && (
                        <Loader2 size={11} className="attachment-spinner" aria-hidden="true" />
                      )}
                      {getAttachmentStatus(attachment)}
                    </span>
                    {attachment.error && (
                      <span className="attachment-error-text">
                        {attachment.error}
                      </span>
                    )}
                    {attachment.status === 'uploading' && (
                      <span
                        className="attachment-progress"
                        role="progressbar"
                        aria-label={`Uploading ${file.name}`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={attachment.progress}
                      >
                        <span style={{ width: `${attachment.progress}%` }} />
                      </span>
                    )}
                  </div>
                  {attachment.status === 'error' && attachment.retryable !== false && (
                    <button
                      type="button"
                      className="attachment-retry"
                      onClick={() => retryUpload(attachment)}
                      aria-label={`Retry upload for ${file.name}`}
                    >
                      Retry
                    </button>
                  )}
                  <button
                    type="button"
                    className="attachment-remove"
                    onClick={() => removeAttachment(attachment)}
                    disabled={disabled || attachment.status === 'deleting'}
                    aria-label={`Remove ${file.name}`}
                    title={`Remove ${file.name}`}
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                </div>
              )
            })}
          </div>
          <p className="attachment-note">
            Document text and supported images are sent to Gemini with your message. Images are not OCR-processed.
          </p>
        </div>
      )}
      {attachmentError && (
        <p className="attachment-error" role="alert">
          {attachmentError}
        </p>
      )}

      <div className="chat-input-container">
        <input
          ref={fileInputRef}
          className="attachment-file-input"
          type="file"
          accept={ATTACHMENT_ACCEPT}
          multiple
          disabled={disabled}
          onChange={handleAttachmentChange}
          tabIndex={-1}
          aria-label="Choose attachment files"
        />
        <button
          type="button"
          className="attachment-button"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled}
          aria-label="Attach files"
          title="Attach files"
        >
          <Plus size={18} aria-hidden="true" />
        </button>
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          rows={1}
          aria-label="Message Codexa"
          onKeyDown={(event) => {
            if (enterToSend) {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                event.currentTarget.form.requestSubmit()
              }
            } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault()
              event.currentTarget.form.requestSubmit()
            }
          }}
        />

        <div className="input-actions">
          <button
            type="submit"
            className="send-button"
            disabled={!input.trim() || disabled}
            aria-label="Send message"
            title="Send message"
          >
            <Send size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </form>
  )
}

export default ChatInput
