export const MODES = ['chat', 'learn', 'codegen', 'interview']
export const WORKSPACE_MODES = ['learn', 'interview']
export const DIFFICULTIES = ['beginner', 'intermediate', 'advanced']
export const STORAGE_KEY = 'codexa-ai-store'
export const NOTES_STORAGE_KEY = 'codexa-ai-notes'

export const DEFAULT_SETTINGS = {
  theme: 'dark',
  fontSize: 'medium',
  codeFontSize: 12,
  defaultMode: 'chat',
  lineNumbers: true,
  wrapCode: false,
  enterToSend: true,
  defaultDifficulty: 'beginner'
}

export const emptyStore = {
  conversations: [],
  activeConversationId: null,
  activeMode: 'chat',
  snippets: [],
  interviewReports: [],
  settings: DEFAULT_SETTINGS,
  sidebarCollapsed: false,
  canvasWidth: null
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function getUserStorageKey(baseKey, uid) {
  if (typeof uid !== 'string' || !uid.trim()) {
    throw new Error('A Firebase user UID is required to access saved Codexa data.')
  }
  return `${baseKey}:${encodeURIComponent(uid)}`
}

export function loadStore(uid) {
  try {
    const saved = window.localStorage.getItem(getUserStorageKey(STORAGE_KEY, uid))
    if (!saved) return emptyStore

    const parsed = JSON.parse(saved)
    if (!parsed || typeof parsed !== 'object' || parsed.ownerUid !== uid) {
      throw new Error('Saved Codexa data has an invalid shape.')
    }

    const settings = {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {})
    }
    if (!['dark', 'light', 'system'].includes(settings.theme)) settings.theme = 'dark'
    if (!['small', 'medium', 'large'].includes(settings.fontSize)) settings.fontSize = 'medium'
    if (!MODES.includes(settings.defaultMode)) settings.defaultMode = 'chat'
    if (!DIFFICULTIES.includes(settings.defaultDifficulty)) settings.defaultDifficulty = 'beginner'

    const conversations = Array.isArray(parsed.conversations)
      ? parsed.conversations
          .filter(
            (conversation) =>
              conversation &&
              typeof conversation.id === 'string' &&
              conversation.ownerUid === uid &&
              typeof conversation.title === 'string' &&
              MODES.includes(conversation.mode) &&
              Array.isArray(conversation.messages) &&
              typeof conversation.createdAt === 'string' &&
              typeof conversation.updatedAt === 'string'
          )
          .map((conversation) => ({
            ...conversation,
            difficulty: DIFFICULTIES.includes(conversation.difficulty)
              ? conversation.difficulty
              : settings.defaultDifficulty
          }))
      : []

    const snippets = Array.isArray(parsed.snippets)
      ? parsed.snippets.filter(
          (snippet) =>
            snippet &&
            typeof snippet.id === 'string' &&
            typeof snippet.code === 'string' &&
            typeof snippet.language === 'string'
        )
      : []
    const interviewReports = Array.isArray(parsed.interviewReports)
      ? parsed.interviewReports.filter(
          (report) =>
            report &&
            typeof report.id === 'string' &&
            typeof report.role === 'string' &&
            typeof report.round === 'string' &&
            typeof report.overallScore === 'number' &&
            Array.isArray(report.skills)
        )
      : []

    const activeMode = MODES.includes(settings.defaultMode) ? settings.defaultMode : 'chat'

    return {
      ...emptyStore,
      conversations,
      activeConversationId: null,
      activeMode,
      snippets,
      interviewReports,
      settings,
      sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
      canvasWidth: typeof parsed.canvasWidth === 'number' && parsed.canvasWidth >= 320 ? parsed.canvasWidth : null
    }
  } catch (error) {
    console.error('Could not load saved Codexa data.', error)
    return emptyStore
  }
}

export function saveStore(store, uid) {
  try {
    window.localStorage.setItem(
      getUserStorageKey(STORAGE_KEY, uid),
      JSON.stringify({
        ...store,
        ownerUid: uid,
        conversations: store.conversations.filter((conversation) => conversation.ownerUid === uid),
        activeConversationId: null
      })
    )
    return true
  } catch (error) {
    console.error('Could not save Codexa store.', error)
    return false
  }
}

export function loadNotes(uid) {
  try {
    const saved = window.localStorage.getItem(getUserStorageKey(NOTES_STORAGE_KEY, uid))
    if (!saved) return []

    const parsed = JSON.parse(saved)
    if (!parsed || parsed.ownerUid !== uid || !Array.isArray(parsed.notes)) {
      throw new Error('Saved Codexa notes have an invalid shape.')
    }

    const uniqueNotes = new Map()
    parsed.notes.forEach((note) => {
      if (
        note &&
        typeof note.id === 'string' &&
        note.ownerUid === uid &&
        note.conversation?.id === note.id &&
        note.conversation.ownerUid === uid &&
        Array.isArray(note.conversation.messages) &&
        typeof note.savedAt === 'string' &&
        !uniqueNotes.has(note.id)
      ) {
        uniqueNotes.set(note.id, note)
      }
    })
    return [...uniqueNotes.values()]
  } catch (error) {
    console.error('Could not load saved Codexa notes.', error)
    return []
  }
}

export function saveNotes(notes, uid) {
  try {
    window.localStorage.setItem(
      getUserStorageKey(NOTES_STORAGE_KEY, uid),
      JSON.stringify({
        ownerUid: uid,
        notes: notes.filter(
          (note) => note.ownerUid === uid && note.conversation?.ownerUid === uid
        )
      })
    )
    return true
  } catch (error) {
    console.error('Could not save Codexa notes.', error)
    return false
  }
}

export function getConversationTitle(conversation) {
  const savedTitle = conversation?.title?.trim()
  if (savedTitle && savedTitle !== 'New conversation') return savedTitle
  const firstUserMessage = conversation?.messages?.find((message) => message.role === 'user')
  const content = firstUserMessage?.content?.trim()
  if (!content) return 'Untitled Note'
  return content.length > 48 ? `${content.slice(0, 48).trim()}…` : content
}

export function createConversation(mode, difficulty = 'beginner', ownerUid) {
  if (typeof ownerUid !== 'string' || !ownerUid.trim()) {
    throw new Error('A Firebase user UID is required to create a conversation.')
  }
  const now = new Date().toISOString()
  return {
    id: makeId(),
    ownerUid,
    title: 'New conversation',
    mode: MODES.includes(mode) ? mode : 'chat',
    difficulty: DIFFICULTIES.includes(difficulty) ? difficulty : 'beginner',
    messages: [],
    createdAt: now,
    updatedAt: now,
    canvas: {
      code: 'def greet(name):\n    return f"Hello, {name}!"\n\nprint(greet("world"))\n',
      language: 'python'
    },
  }
}

export function createSnippet({ title, language, code, mode }) {
  return {
    id: makeId(),
    title: (title || `${language} snippet`).trim(),
    language: language || 'python',
    code: code || '',
    mode: mode || 'chat',
    createdAt: new Date().toISOString()
  }
}

export function formatConversationAsMarkdown(conversation) {
  if (!conversation) return ''
  const lines = [
    `# ${conversation.title}`,
    '',
    `- **Mode:** ${conversation.mode}`,
    `- **Difficulty:** ${conversation.difficulty || 'beginner'}`,
    `- **Created:** ${new Date(conversation.createdAt).toLocaleString()}`,
    '',
    '---',
    ''
  ]

  conversation.messages.forEach((msg) => {
    const label = msg.role === 'user' ? 'Student' : 'Codexa AI'
    lines.push(`### ${label}`)
    lines.push('')
    lines.push(msg.content)
    if (msg.code) {
      lines.push('')
      lines.push(`\`\`\`${msg.language || 'python'}`)
      lines.push(msg.code)
      lines.push('```')
    }
    lines.push('')
  })

  return lines.join('\n')
}

export function formatConversationAsText(conversation) {
  if (!conversation) return ''
  const lines = [
    `${conversation.title}`,
    `Mode: ${conversation.mode} | Difficulty: ${conversation.difficulty || 'beginner'}`,
    `Date: ${new Date(conversation.createdAt).toLocaleString()}`,
    '========================================',
    ''
  ]

  conversation.messages.forEach((msg) => {
    const label = msg.role === 'user' ? 'You' : 'Codexa AI'
    lines.push(`[${label}]`)
    lines.push(msg.content)
    if (msg.code) {
      lines.push('')
      lines.push(`--- ${msg.language || 'code'} ---`)
      lines.push(msg.code)
      lines.push('------------')
    }
    lines.push('')
  })

  return lines.join('\n')
}
