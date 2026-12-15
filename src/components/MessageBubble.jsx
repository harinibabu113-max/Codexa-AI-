import { Children, isValidElement, useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  FileText,
  Image as ImageIcon,
  MessageSquareText,
  Sparkles,
  User
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter'
import python from 'react-syntax-highlighter/dist/esm/languages/prism/python'
import javascript from 'react-syntax-highlighter/dist/esm/languages/prism/javascript'
import markup from 'react-syntax-highlighter/dist/esm/languages/prism/markup'
import java from 'react-syntax-highlighter/dist/esm/languages/prism/java'
import { oneDark, oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { normalizeCodeLanguage } from '../codeLanguage'
import { useTheme } from './ThemeProvider'
import './MessageBubble.css'

SyntaxHighlighter.registerLanguage('python', python)
SyntaxHighlighter.registerLanguage('javascript', javascript)
SyntaxHighlighter.registerLanguage('markup', markup)
SyntaxHighlighter.registerLanguage('java', java)

function extractReactText(node) {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(extractReactText).join('')
  if (isValidElement(node)) return extractReactText(node.props?.children)
  return ''
}

function InlineCodeBlock({
  code,
  rawLanguage,
  onOpenCanvas,
  onCodeAction,
  disabled = false
}) {
  const { resolvedTheme } = useTheme()
  const [copied, setCopied] = useState(false)
  const copyTimerRef = useRef(null)

  useEffect(() => () => window.clearTimeout(copyTimerRef.current), [])

  const runnableLanguage = normalizeCodeLanguage(rawLanguage)
  const displayLanguage = runnableLanguage || rawLanguage || 'output'
  const lineCount = Math.max(1, code.split('\n').length)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  }

  return (
    <div className="message-code-block-wrap">
      <div className="message-code-block">
        <div className="message-code-block-header">
          <span className="message-code-lang">{displayLanguage}</span>
          <button
            type="button"
            className="message-code-copy"
            onClick={handleCopy}
            aria-label={copied ? 'Code copied' : 'Copy code'}
          >
            {copied ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        {runnableLanguage ? (
          <SyntaxHighlighter
            language={runnableLanguage === 'html' ? 'markup' : runnableLanguage}
            style={resolvedTheme === 'light' ? oneLight : oneDark}
            customStyle={{
              margin: 0,
              padding: '12px 14px',
              background: 'transparent',
              fontSize: 'var(--code-font-size, 12px)',
              lineHeight: '1.65',
              overflowX: 'auto'
            }}
            codeTagProps={{ style: { fontFamily: 'inherit', background: 'transparent' } }}
            showLineNumbers={false}
          >
            {code}
          </SyntaxHighlighter>
        ) : (
          <pre className="message-plain-pre">
            <code>{code}</code>
          </pre>
        )}
      </div>

      {runnableLanguage && (
        <div className="message-code-actions">
          <div className="code-attachment-bar">
            <button
              type="button"
              className="open-canvas-chip"
              onClick={() =>
                onOpenCanvas?.({
                  code,
                  language: runnableLanguage
                })
              }
            >
              <Code2 size={13} aria-hidden="true" />
              <span>
                Open in canvas · {runnableLanguage} ({lineCount}{' '}
                {lineCount === 1 ? 'line' : 'lines'})
              </span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </button>
          </div>

          <div className="code-action-chips" role="group" aria-label="Code actions">
            <button
              type="button"
              className="action-chip"
              disabled={disabled}
              onClick={() =>
                onCodeAction?.({
                  action: 'explain',
                  code,
                  language: runnableLanguage
                })
              }
            >
              <Sparkles size={12} aria-hidden="true" />
              <span>Explain</span>
            </button>
            <button
              type="button"
              className="action-chip"
              disabled={disabled}
              onClick={() =>
                onCodeAction?.({
                  action: 'comments',
                  code,
                  language: runnableLanguage
                })
              }
            >
              <MessageSquareText size={12} aria-hidden="true" />
              <span>Add comments</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function MessageBubble({
  message,
  onOpenCanvas,
  onCodeAction,
  disabled = false
}) {
  const isUser = message.role === 'user'
  const lineCount = message.code ? Math.max(1, message.code.split('\n').length) : 0
  const attachments = isUser && Array.isArray(message.attachments)
    ? message.attachments.filter((attachment) => attachment && typeof attachment.name === 'string')
    : []

  const renderMarkdown = isUser
    ? undefined
    : {
        pre: ({ children }) => {
          const codeElement = Children.toArray(children).find((child) => isValidElement(child))
          if (!codeElement) return <pre>{children}</pre>
          const className = codeElement.props?.className || ''
          const rawLanguage = /language-([a-zA-Z0-9+#.-]+)/.exec(className)?.[1]?.toLowerCase() || ''
          const snippet = extractReactText(codeElement.props?.children).replace(/\n$/, '')
          return (
            <InlineCodeBlock
              code={snippet}
              rawLanguage={rawLanguage}
              onOpenCanvas={onOpenCanvas}
              onCodeAction={onCodeAction}
              disabled={disabled}
            />
          )
        },
        code: ({ className, children, ...props }) => {
          if (className && /language-/.test(className)) {
            return (
              <code className={className} {...props}>
                {children}
              </code>
            )
          }
          return (
            <code className="inline-code" {...props}>
              {children}
            </code>
          )
        }
      }

  const handleAction = (action) => {
    if (!message.code || disabled) return
    onCodeAction?.({
      action,
      code: message.code,
      language: message.language || 'python'
    })
  }

  return (
    <article
      className={`message-row ${isUser ? 'user-row' : 'ai-row'}`}
      aria-label={isUser ? 'Your message' : 'Assistant response'}
    >
      <div
        className={`message-avatar ${isUser ? 'user-avatar' : 'ai-avatar'}`}
        aria-hidden="true"
      >
        {isUser ? <User size={16} /> : <Sparkles size={16} />}
      </div>

      <div className={`message-content ${isUser ? 'user-content' : 'ai-content'}`}>
        <div className="message-text">
          {isUser ? (
            message.content
          ) : (
            <ReactMarkdown components={renderMarkdown}>{message.content}</ReactMarkdown>
          )}
        </div>

        {attachments.length > 0 && (
          <div className="message-attachments" role="list" aria-label="Message attachments">
            {attachments.map((attachment, index) => {
              const isImage = attachment.mimeType?.startsWith('image/')
              const type = attachment.extension?.toUpperCase() || (isImage ? 'IMAGE' : 'FILE')
              const size = Number.isFinite(attachment.size) ? attachment.size : 0
              const formattedSize = size < 1024
                ? `${size} B`
                : size < 1024 * 1024
                  ? `${(size / 1024).toFixed(1)} KB`
                  : `${(size / (1024 * 1024)).toFixed(1)} MB`

              return (
                <div
                  className="message-attachment-card"
                  key={attachment.id || `${attachment.name}-${index}`}
                  role="listitem"
                >
                  <span className="message-attachment-icon" aria-hidden="true">
                    {isImage ? <ImageIcon size={16} /> : <FileText size={16} />}
                  </span>
                  <span className="message-attachment-details">
                    <span className="message-attachment-name" title={attachment.name}>
                      {attachment.name}
                    </span>
                    <span className="message-attachment-meta">
                      {type} · {formattedSize}
                    </span>
                  </span>
                </div>
              )
            })}
          </div>
        )}

        {!isUser && message.code && (
          <div className="message-code-actions">
            <div className="code-attachment-bar">
              <button
                type="button"
                className="open-canvas-chip"
                onClick={() =>
                  onOpenCanvas?.({
                    code: message.code,
                    language: message.language || 'python'
                  })
                }
              >
                <Code2 size={13} aria-hidden="true" />
                <span>
                  Open in canvas · {message.language || 'code'} ({lineCount}{' '}
                  {lineCount === 1 ? 'line' : 'lines'})
                </span>
                <ArrowUpRight size={13} aria-hidden="true" />
              </button>
            </div>

            <div className="code-action-chips" role="group" aria-label="Code actions">
              <button
                type="button"
                className="action-chip"
                disabled={disabled}
                onClick={() => handleAction('explain')}
              >
                <Sparkles size={12} aria-hidden="true" />
                <span>Explain</span>
              </button>
              <button
                type="button"
                className="action-chip"
                disabled={disabled}
                onClick={() => handleAction('comments')}
              >
                <MessageSquareText size={12} aria-hidden="true" />
                <span>Add comments</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  )
}

export default MessageBubble
