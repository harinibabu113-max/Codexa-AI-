import { useEffect, useMemo, useRef, useState } from 'react'
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter'
import python from 'react-syntax-highlighter/dist/esm/languages/prism/python'
import javascript from 'react-syntax-highlighter/dist/esm/languages/prism/javascript'
import markup from 'react-syntax-highlighter/dist/esm/languages/prism/markup'
import java from 'react-syntax-highlighter/dist/esm/languages/prism/java'
import { oneDark, oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism'
import {
  BookmarkPlus,
  Check,
  ChevronDown,
  Copy,
  Download,
  Loader2,
  MessageSquareText,
  Play,
  RotateCcw,
  Sparkles,
  Terminal,
  WrapText,
  X
} from 'lucide-react'
import { useTheme } from './ThemeProvider'
import './CodeCanvas.css'

const LANGUAGE_OPTIONS = ['python', 'javascript', 'html', 'java']
const STARTER_CODE = {
  python: 'print("Hello, world!")\n',
  javascript: 'console.log("Hello, world!")\n',
  html: '<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="utf-8">\n    <title>Hello, world!</title>\n  </head>\n  <body>\n    <h1>Hello, world!</h1>\n  </body>\n</html>\n',
  java: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, world!");\n    }\n}\n'
}
SyntaxHighlighter.registerLanguage('python', python)
SyntaxHighlighter.registerLanguage('javascript', javascript)
SyntaxHighlighter.registerLanguage('markup', markup)
SyntaxHighlighter.registerLanguage('java', java)

function getCodeFrame(code, isLight) {
  const encoded = JSON.stringify(code).replace(/</g, '\\u003c')
  const bg = isLight ? '#f4f1fb' : '#0d0e16'
  const fg = isLight ? '#1c162b' : '#dad8e5'
  const err = isLight ? '#dc2626' : '#fb7185'
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; form-action 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'"><style>body{margin:0;padding:16px;background:${bg};color:${fg};font:13px/1.6 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere}.error{color:${err}}</style></head><body><pre id="output"></pre><script>
const output = document.getElementById('output');
const write = (value) => { output.textContent += (output.textContent ? '\\n' : '') + String(value); };
console.log = (...values) => write(values.map(value => typeof value === 'string' ? value : JSON.stringify(value)).join(' '));
console.info = console.log; console.warn = (...values) => write('Warning: ' + values.join(' '));
window.onerror = (message) => { const line = document.createElement('span'); line.className = 'error'; line.textContent = String(message); output.appendChild(line); };
try { new Function(${encoded})() } catch (error) { const line = document.createElement('span'); line.className = 'error'; line.textContent = error.name + ': ' + error.message; output.appendChild(line); }
</script></body></html>`
}

function getHtmlFrame(code) {
  const policy =
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; font-src data:; connect-src \'none\'; form-action \'none\'; frame-src \'none\'; object-src \'none\'; base-uri \'none\'">'
  if (/<head(?:\s[^>]*)?>/i.test(code)) {
    return code.replace(/<head(?:\s[^>]*)?>/i, (head) => `${head}${policy}`)
  }
  return `<!doctype html><head>${policy}</head>${code}`
}

function CodeCanvas({
  code,
  language,
  canvasLoadKey = 0,
  width,
  showLineNumbers = true,
  defaultWrap = false,
  codeFontSize = 12,
  isLanguageLocked = false,
  actionLoading = false,
  actionResult = null,
  onClearActionResult,
  onCodeChange,
  onLanguageChange,
  onClose,
  onSaveSnippet,
  onCodeAction,
  onNotify
}) {
  const { resolvedTheme } = useTheme()
  const [activeTab, setActiveTab] = useState('editor')
  const [output, setOutput] = useState(null)
  const [runKey, setRunKey] = useState(0)
  const [isRunning, setIsRunning] = useState(false)
  const [copied, setCopied] = useState(false)
  const [wrapLines, setWrapLines] = useState(defaultWrap)
  const [selection, setSelection] = useState(null)

  const timerRef = useRef(null)
  const editorRef = useRef(null)
  const canvasLanguage = language
  const lineCount = useMemo(() => Math.max(1, code.split('\n').length), [code])
  const lineHeightPx = Math.round((Number(codeFontSize) || 12) * 1.8 * 10) / 10

  useEffect(() => {
    setWrapLines(defaultWrap)
  }, [defaultWrap])

  useEffect(() => {
    if (!canvasLoadKey) return
    setActiveTab('editor')
    setOutput(null)
    setRunKey(0)
    setSelection(null)
  }, [canvasLoadKey])

  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  const handleRun = async () => {
    setActiveTab('output')
    setRunKey((key) => key + 1)

    if (canvasLanguage === 'html') {
      setOutput(null)
      return
    }

    if (canvasLanguage === 'javascript') {
      setOutput(null)
      return
    }

    setOutput('Running…')
    setIsRunning(true)
    try {
      const response = await fetch('http://127.0.0.1:3001/api/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language: canvasLanguage })
      })
      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.error || `Execution request failed with status ${response.status}.`)
      }
      const details = [result.stdout, result.stderr].filter(Boolean).join('\n')
      const outputParts = [details, result.notice].filter(Boolean)
      setOutput(
        outputParts.join('\n\n') ||
          (result.exitCode === 0
            ? 'Program completed successfully with no output.'
            : `Program exited with status ${result.exitCode}.`)
      )
    } catch (error) {
      setOutput(
        error instanceof TypeError
          ? 'Could not reach the local code-execution backend. Start it with `node server/server.js` and try again.'
          : error.message
      )
    } finally {
      setIsRunning(false)
    }
  }

  const handleLanguageChange = (nextLanguage) => {
    if (nextLanguage === canvasLanguage) return
    const confirmed = window.confirm(
      `Switch the editor to ${nextLanguage} and replace its current code with a ${nextLanguage} starter?`
    )
    if (!confirmed) return

    setOutput(null)
    setRunKey(0)
    setActiveTab('editor')
    setSelection(null)
    onCodeChange(STARTER_CODE[nextLanguage])
    onLanguageChange(nextLanguage)
    onNotify?.(`Switched editor to ${nextLanguage}`)
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      onNotify?.('Code copied')
      timerRef.current = window.setTimeout(() => setCopied(false), 1800)
    } catch (error) {
      setOutput(`Could not copy code: ${error.message}`)
      setActiveTab('output')
    }
  }

  const handleDownload = () => {
    const extension = { python: 'py', javascript: 'js', html: 'html', java: 'java' }[canvasLanguage] || 'txt'
    const javaClassName =
      code.match(/^\s*public\s+(?:(?:abstract|final|sealed|non-sealed)\s+)?class\s+([A-Za-z_$][\w$]*)/m)?.[1] ||
      code.match(/^\s*class\s+([A-Za-z_$][\w$]*)/m)?.[1] ||
      'Main'
    const filename = canvasLanguage === 'java' ? `${javaClassName}.java` : `codexa-program.${extension}`
    const url = URL.createObjectURL(new Blob([code], { type: 'text/plain;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    anchor.click()
    URL.revokeObjectURL(url)
    onNotify?.(`Downloaded ${filename}`)
  }

  const updateSelectionState = () => {
    const el = editorRef.current
    if (!el) return
    const { selectionStart, selectionEnd } = el
    if (selectionStart === selectionEnd) {
      setSelection(null)
      return
    }
    const selectedText = code.slice(selectionStart, selectionEnd)
    if (!selectedText.trim()) {
      setSelection(null)
      return
    }
    const startLine = code.slice(0, selectionStart).split('\n').length
    const endLine = code.slice(0, selectionEnd).split('\n').length
    setSelection({
      text: selectedText,
      start: startLine,
      end: endLine
    })
  }

  const handleEditorKeyDown = (event) => {
    if (event.key === 'Tab') {
      event.preventDefault()
      const { selectionStart, selectionEnd } = event.currentTarget
      const updated = `${code.slice(0, selectionStart)}  ${code.slice(selectionEnd)}`
      onCodeChange(updated)
      requestAnimationFrame(() => {
        if (!editorRef.current) return
        editorRef.current.selectionStart = selectionStart + 2
        editorRef.current.selectionEnd = selectionStart + 2
      })
    }
  }

  const triggerCanvasAction = (action) => {
    if (actionLoading) return
    onCodeAction?.({
      action,
      code,
      language: canvasLanguage,
      fromCanvas: true
    })
  }

  const triggerSelectionAction = (action) => {
    if (!selection || actionLoading) return
    onCodeAction?.({
      action,
      code: selection.text,
      language: canvasLanguage,
      lineRange: { start: selection.start, end: selection.end },
      fromCanvas: true
    })
    setSelection(null)
  }

  const canvasStyle = width ? { width: `${width}px`, flex: `0 0 ${width}px` } : undefined

  return (
    <aside className="code-workspace" style={canvasStyle} aria-label="Code canvas">
      <div className="workspace-heading">
        <div className="heading-title-wrap">
          <div>
            <span className="workspace-kicker">YOUR WORKSPACE</span>
            <h2>Code canvas</h2>
          </div>
        </div>
        <div className="canvas-heading-actions">
          <span className="autosave-indicator">
            <span /> Ready
          </span>
          <button
            type="button"
            className="canvas-close"
            onClick={onClose}
            aria-label="Close code canvas"
            title="Close code canvas (Esc)"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="code-toolbar">
        <div className="language-picker-wrap">
          <select
            aria-label="Programming language"
            value={canvasLanguage}
            disabled={isLanguageLocked || isRunning}
            onChange={(event) => handleLanguageChange(event.target.value)}
          >
            {LANGUAGE_OPTIONS.map((option) => (
              <option value={option} key={option}>
                {option}
              </option>
            ))}
          </select>
          <ChevronDown size={13} aria-hidden="true" />
        </div>
        <div className="toolbar-actions">
          <button
            type="button"
            className={wrapLines ? 'active' : ''}
            onClick={() => setWrapLines((enabled) => !enabled)}
            title={wrapLines ? 'Disable line wrapping' : 'Enable line wrapping'}
            aria-label="Toggle line wrapping"
            aria-pressed={wrapLines}
          >
            <WrapText size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            title="Copy code"
            aria-label="Copy code"
          >
            {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            title="Download code"
            aria-label="Download code"
          >
            <Download size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onSaveSnippet?.({ code, language: canvasLanguage })}
            title="Save snippet"
            aria-label="Save snippet"
          >
            <BookmarkPlus size={15} aria-hidden="true" />
          </button>
          <button type="button" className="run-button" onClick={handleRun} disabled={isRunning} aria-label="Run code">
            {isRunning ? <Loader2 size={13} className="spin" aria-hidden="true" /> : <Play size={13} fill="currentColor" aria-hidden="true" />} {isRunning ? 'Running' : 'Run'}
          </button>
        </div>
      </div>

      <div className="canvas-ai-toolbar" role="group" aria-label="Canvas AI actions">
        <button
          type="button"
          className="canvas-ai-chip"
          disabled={actionLoading}
          onClick={() => triggerCanvasAction('explain')}
        >
          <Sparkles size={12} aria-hidden="true" />
          <span>Explain</span>
        </button>
        <button
          type="button"
          className="canvas-ai-chip"
          disabled={actionLoading}
          onClick={() => triggerCanvasAction('comments')}
        >
          <MessageSquareText size={12} aria-hidden="true" />
          <span>Add comments</span>
        </button>
      </div>

      {selection && activeTab === 'editor' && (
        <div className="selection-menu" role="toolbar" aria-label="Selected lines actions">
          <span className="selection-range">
            Lines {selection.start}
            {selection.end !== selection.start ? `–${selection.end}` : ''}
          </span>
          <button
            type="button"
            className="selection-btn"
            disabled={actionLoading}
            onClick={() => triggerSelectionAction('explain-selection')}
          >
            <Sparkles size={12} aria-hidden="true" /> Explain selection
          </button>
        </div>
      )}

      <div className="workspace-tabs" role="tablist" aria-label="Code canvas panels">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'editor'}
          className={activeTab === 'editor' ? 'selected' : ''}
          onClick={() => setActiveTab('editor')}
        >
          Editor
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'output'}
          className={activeTab === 'output' ? 'selected' : ''}
          onClick={() => setActiveTab('output')}
        >
          <Terminal size={13} aria-hidden="true" /> Preview
        </button>
        <button
          type="button"
          className="reset-code"
          aria-label="Reset starter code"
          title="Reset starter code"
          disabled={isLanguageLocked || isRunning}
          onClick={() => {
            onCodeChange(STARTER_CODE[canvasLanguage])
            setOutput(null)
            setRunKey(0)
            setActiveTab('editor')
            setSelection(null)
            onNotify?.('Reset to starter code')
          }}
        >
          <RotateCcw size={13} aria-hidden="true" />
        </button>
      </div>

      {activeTab === 'editor' ? (
        <div className="editor-container">
          {showLineNumbers && (
            <div className="line-numbers" aria-hidden="true">
              {Array.from({ length: lineCount }, (_, index) => (
                <span key={index} style={{ height: `${lineHeightPx}px`, lineHeight: `${lineHeightPx}px`, fontSize: `${Math.max(10, Number(codeFontSize) - 1)}px` }}>
                  {index + 1}
                </span>
              ))}
            </div>
          )}
          <div className="editor-layer">
            <SyntaxHighlighter
              language={canvasLanguage === 'html' ? 'markup' : canvasLanguage}
              style={resolvedTheme === 'light' ? oneLight : oneDark}
              customStyle={{
                margin: 0,
                padding: '16px',
                background: 'transparent',
                fontSize: `${Number(codeFontSize) || 12}px`,
                lineHeight: '1.8',
                minHeight: '100%',
                overflow: 'visible'
              }}
              codeTagProps={{ style: { fontFamily: 'inherit', background: 'transparent' } }}
              showLineNumbers={false}
              wrapLines={wrapLines}
              wrapLongLines={wrapLines}
              className={wrapLines ? 'wrapped-code' : ''}
            >
              {code || ' '}
            </SyntaxHighlighter>
            <textarea
              ref={editorRef}
              className={`code-editor-input ${wrapLines ? 'wrap-lines' : ''}`}
              style={{
                fontSize: `${Number(codeFontSize) || 12}px`,
                lineHeight: '1.8'
              }}
              aria-label="Edit your code"
              spellCheck="false"
              disabled={isRunning}
              autoCapitalize="off"
              autoComplete="off"
              value={code}
              onChange={(event) => {
                setOutput(null)
                setRunKey(0)
                onCodeChange(event.target.value)
                setSelection(null)
              }}
              onSelect={updateSelectionState}
              onMouseUp={updateSelectionState}
              onKeyUp={updateSelectionState}
              onKeyDown={handleEditorKeyDown}
              wrap={wrapLines ? 'soft' : 'off'}
            />
          </div>
        </div>
      ) : canvasLanguage === 'html' && runKey > 0 ? (
        <div className="output-panel html-output">
          <iframe
            key={runKey}
            title="Sandboxed HTML preview"
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
            srcDoc={getHtmlFrame(code)}
          />
        </div>
      ) : canvasLanguage === 'javascript' && runKey > 0 ? (
        <div className="output-panel">
          {output && <pre className="runtime-note">{output}</pre>}
          <iframe
            key={runKey}
            title="Sandboxed JavaScript output"
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
            srcDoc={getCodeFrame(code, resolvedTheme === 'light')}
          />
        </div>
      ) : (canvasLanguage === 'python' || canvasLanguage === 'java') && runKey > 0 ? (
        <div className="output-panel">
          {output && <pre className="runtime-note">{output}</pre>}
        </div>
      ) : (
        <div className="output-panel">
          {output ? (
            <pre className="runtime-note">{output}</pre>
          ) : (
            <div className="output-empty">
              <Terminal size={20} aria-hidden="true" />
              <strong>Ready when you are</strong>
              <span>
                {canvasLanguage === 'python' || canvasLanguage === 'java'
                  ? 'Click Run to execute with the local backend.'
                  : 'Click Run to preview HTML or JavaScript in a sandboxed frame.'}
              </span>
            </div>
          )}
        </div>
      )}

      {(actionLoading || actionResult) && (
        <div className="canvas-result-card" role="status" aria-live="polite">
          {actionLoading ? (
            <div className="result-card-loading">
              <Loader2 size={14} className="spin" aria-hidden="true" />
              <span>Analyzing code with Codexa…</span>
            </div>
          ) : (
            <>
              <div className="result-card-header">
                <div className="result-card-title">
                  <Sparkles size={13} aria-hidden="true" />
                  <strong>{actionResult.title}</strong>
                  {actionResult.badge && <span className="result-card-badge">{actionResult.badge}</span>}
                </div>
                <button
                  type="button"
                  className="result-card-close"
                  onClick={onClearActionResult}
                  aria-label="Dismiss result"
                >
                  <X size={13} aria-hidden="true" />
                </button>
              </div>
              <p className="result-card-summary">{actionResult.summary}</p>
              <div className="result-card-actions">
                {actionResult.suggestedCode ? (
                  <button
                    type="button"
                    className="apply-code-btn"
                    onClick={() => {
                      onCodeChange(actionResult.suggestedCode)
                      setOutput(null)
                      setRunKey(0)
                      onNotify?.('Applied suggested changes to editor')
                    }}
                  >
                    Apply to editor
                  </button>
                ) : (
                  <button
                    type="button"
                    className="apply-code-btn mobile-chat-jump"
                    onClick={onClose}
                  >
                    View full explanation in chat
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}

      <div className="workspace-footer">
        <span>
          <span className="footer-dot" /> Local workspace
        </span>
        <span>
          {lineCount} {lineCount === 1 ? 'line' : 'lines'} · Saved locally
        </span>
      </div>
    </aside>
  )
}

export default CodeCanvas
