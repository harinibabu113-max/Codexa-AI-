const RUNNABLE_LANGUAGE_ALIASES = {
  python: 'python',
  py: 'python',
  python3: 'python',
  javascript: 'javascript',
  js: 'javascript',
  jsx: 'javascript',
  html: 'html',
  htm: 'html',
  markup: 'html',
  java: 'java'
}

export function normalizeCodeLanguage(language) {
  if (typeof language !== 'string') return null
  return RUNNABLE_LANGUAGE_ALIASES[language.trim().toLowerCase()] || null
}

export function extractRunnableCodeBlocks(content) {
  if (typeof content !== 'string' || !content) return []
  const blocks = []
  const matches = content.matchAll(/```([a-zA-Z0-9+#.-]*)\s*\n([\s\S]*?)```/g)
  for (const match of matches) {
    const normalized = normalizeCodeLanguage(match[1])
    if (!normalized) continue
    const code = match[2].replace(/\n$/, '')
    if (!code.trim()) continue
    blocks.push({
      language: normalized,
      code
    })
  }
  return blocks
}

export function detectCodeLanguage(code) {
  const source = typeof code === 'string' ? code.trim() : ''
  if (!source) return null

  if (/^(?:<!doctype\s+html\b|<(?:html|head|body|main|section|article|div|form|button|style|script)\b)/i.test(source)) {
    return 'html'
  }

  if (
    /\bSystem\.(?:out|err)\b/.test(source) ||
    /^\s*(?:public|private|protected)\s+(?:static\s+)?(?:class|interface|enum)\b/m.test(source) ||
    /\b(?:class|interface|enum)\s+\w+\s*\{[\s\S]*\b(?:void|int|String|boolean)\b/.test(source)
  ) {
    return 'java'
  }

  if (
    /^\s*(?:def\s+\w+\s*\(|from\s+\w+\s+import\s+|import\s+\w+)|\bprint\s*\(|\bif\s+__name__\s*==/m.test(source) ||
    /^\s*(?:for|while|if|elif)\s+.+:\s*$/m.test(source)
  ) {
    return 'python'
  }

  if (
    /\bconsole\.(?:log|warn|error)\s*\(|\b(?:const|let|var)\s+[\w$]+\s*=|\bfunction\s+[\w$]+\s*\(|=>/.test(source)
  ) {
    return 'javascript'
  }

  if (/<\s*!doctype\s+html\b|^\s*<(?:html|head|body|main|section|article|div|form|button|style|script)\b/i.test(source)) {
    return 'html'
  }

  return null
}
