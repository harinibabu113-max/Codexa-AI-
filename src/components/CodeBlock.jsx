
import { useState } from 'react'
import { Copy, Check } from 'lucide-react'

function CodeBlock({ code, language = 'python' }) {
  const [copyState, setCopyState] = useState('idle')

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopyState('copied')
      setTimeout(() => setCopyState('idle'), 2000)
    } catch {
      setCopyState('failed')
    }
  }

  return (
    <div style={{
      background: '#11111b',
      border: '1px solid #29293a',
      borderRadius: '12px',
      overflow: 'hidden',
      marginTop: '12px'
    }}>

      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 16px',
        borderBottom: '1px solid #29293a',
        color: '#aaa',
        fontSize: '12px'
      }}>
        <span>{language}</span>

        <button
          type="button"
          onClick={handleCopy}
          aria-label={copyState === 'copied' ? 'Code copied' : 'Copy code'}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
            background: 'transparent',
            border: 'none',
            color: '#c4a5ff',
            cursor: 'pointer',
            fontSize: '11px',
            padding: '4px'
          }}
        >
          {copyState === 'copied' ? <Check size={14} /> : <Copy size={14} />}
          {copyState === 'copied'
            ? 'Copied'
            : copyState === 'failed'
              ? 'Copy failed'
              : 'Copy code'}
        </button>
      </div>

      <pre style={{
        padding: '17px',
        margin: 0,
        overflowX: 'auto',
        color: '#d4d4e0',
        fontSize: '12px',
        lineHeight: '1.8'
      }}>
        <code>{code}</code>
      </pre>

    </div>
  )
}

export default CodeBlock
