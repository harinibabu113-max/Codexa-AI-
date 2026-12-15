import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import Sidebar from './components/Sidebar'
import ChatView from './components/ChatView'
import InterviewPrep from './components/InterviewPrep'
import AuthScreen, { AuthLoadingScreen } from './components/AuthScreen'
import SettingsModal from './components/SettingsModal'
import SavedSnippetsModal from './components/SavedSnippetsModal'
import ConfirmModal from './components/ConfirmModal'
import ToastContainer from './components/Toast'
import { ThemeProvider } from './components/ThemeProvider'
import {
  createConversation,
  createSnippet,
  formatConversationAsMarkdown,
  formatConversationAsText,
  emptyStore,
  loadStore,
  loadNotes,
  MODES,
  saveNotes,
  saveStore
} from './store'
import { getRunnableCode } from './mockAssistant'
import { auth } from './firebase'
import { logout } from './auth'
import {
  detectCodeLanguage,
  extractRunnableCodeBlocks,
  normalizeCodeLanguage
} from './codeLanguage'
import { canPracticeInterviewReport } from './interviewMock'
import './App.css'

function serializeHistoryForApi(messagesList) {
  return messagesList.map(({ role, content, code: msgCode, language: msgLang }) => ({
    role,
    content:
      msgCode && !content.includes(msgCode)
        ? `${content}\n\n\`\`\`${msgLang || 'python'}\n${msgCode}\n\`\`\``
        : content
  }))
}

const STARTER_CODE = 'def greet(name):\n    return f"Hello, {name}!"\n\nprint(greet("world"))\n'
function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function downloadFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

function App() {
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authError, setAuthError] = useState('')
  const [store, setStore] = useState(emptyStore)
  const [notes, setNotes] = useState([])
  const [userDataReady, setUserDataReady] = useState(false)
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 768px)').matches : false
  )
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [interviewLive, setInterviewLive] = useState(false)
  const [interviewViewKey, setInterviewViewKey] = useState(0)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [canvasOpen, setCanvasOpen] = useState(false)
  const [canvasLoadKey, setCanvasLoadKey] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [lastPrompt, setLastPrompt] = useState('')
  const [lastAttachmentMetadata, setLastAttachmentMetadata] = useState([])
  const [clearAttachmentsKey, setClearAttachmentsKey] = useState(0)
  const [draftDifficulty, setDraftDifficulty] = useState(
    () => store.settings?.defaultDifficulty || 'beginner'
  )
  const [historyStack, setHistoryStack] = useState([])
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [snippetsOpen, setSnippetsOpen] = useState(false)
  const [deleteTargetId, setDeleteTargetId] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [actionResult, setActionResult] = useState(null)
  const [toasts, setToasts] = useState([])
  const [printConversation, setPrintConversation] = useState(null)

  const toastTimersRef = useRef(new Map())
  const userUidRef = useRef(null)

  const updateStore = useCallback((updater) => {
    const uid = user?.uid
    if (!uid) return
    setStore((currentStore) =>
      userUidRef.current === uid ? updater(currentStore) : currentStore
    )
  }, [user?.uid])

  const updateNotes = useCallback((updater) => {
    const uid = user?.uid
    if (!uid) return
    setNotes((currentNotes) =>
      userUidRef.current === uid ? updater(currentNotes) : currentNotes
    )
  }, [user?.uid])

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (currentUser) => {
        userUidRef.current = currentUser?.uid || null
        setUser(currentUser)
        setStore(emptyStore)
        setNotes([])
        setHistoryStack([])
        setCanvasOpen(false)
        setActionResult(null)
        setIsLoading(false)
        setActionLoading(false)
        setError('')
        setLastPrompt('')
        setLastAttachmentMetadata([])
        setClearAttachmentsKey((key) => key + 1)
        setInterviewLive(false)
        setSettingsOpen(false)
        setSnippetsOpen(false)
        setPrintConversation(null)
        setDeleteTargetId(null)
        setSearchOpen(false)
        setSearchQuery('')
        setMobileSidebarOpen(false)
        setUserDataReady(false)
        const loadedStore = currentUser ? loadStore(currentUser.uid) : emptyStore
        const loadedNotes = currentUser ? loadNotes(currentUser.uid) : []
        if (currentUser) {
          const noteIds = new Set(loadedNotes.map((note) => note.id))
          setStore({
            ...loadedStore,
            conversations: loadedStore.conversations.filter((conversation) => !noteIds.has(conversation.id))
          })
          setNotes(loadedNotes)
        }
        setDraftDifficulty(loadedStore.settings.defaultDifficulty || 'beginner')
        setUserDataReady(true)
        setAuthError('')
        setAuthLoading(false)
      },
      (error) => {
        userUidRef.current = null
        setUser(null)
        setStore(emptyStore)
        setNotes([])
        setUserDataReady(false)
        setHistoryStack([])
        setCanvasOpen(false)
        setActionResult(null)
        setAuthError('We could not verify your session. Please try signing in again.')
        setAuthLoading(false)
        console.error('Firebase authentication state error:', error)
      }
    )
    return unsubscribe
  }, [])

  const activeMode = store.activeMode
  const activeConversation = useMemo(() => {
    const recentConversation = store.conversations.find(
      (conversation) => conversation.id === store.activeConversationId && conversation.mode === activeMode
    )
    if (recentConversation) return recentConversation
    return notes.find(
      (note) =>
        note.id === store.activeConversationId &&
        note.ownerUid === user?.uid &&
        note.conversation.mode === activeMode
    )?.conversation || null
  }, [store.conversations, notes, store.activeConversationId, activeMode, user?.uid])

  const messages = activeConversation?.messages || []
  const code = activeConversation?.canvas?.code ?? STARTER_CODE
  const language = activeConversation?.canvas?.language ?? 'python'
  const activeDifficulty = activeConversation?.difficulty || draftDifficulty

  const recentChats = useMemo(
    () =>
      [...store.conversations]
        .filter((chat) => chat.mode !== 'interview' && chat.messages.length > 0)
        .sort((first, second) => second.updatedAt.localeCompare(first.updatedAt)),
    [store.conversations]
  )

  const keepLearningChat = useMemo(
    () =>
      recentChats.find((chat) => chat.mode === 'learn') || recentChats[0] || null,
    [recentChats]
  )

  const notify = useCallback((message) => {
    const id = makeId()
    setToasts((prev) => [...prev.slice(-3), { id, message }])
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id))
      toastTimersRef.current.delete(id)
    }, 2600)
    toastTimersRef.current.set(id, timer)
  }, [])

  const dismissToast = useCallback((id) => {
    const timer = toastTimersRef.current.get(id)
    if (timer) window.clearTimeout(timer)
    toastTimersRef.current.delete(id)
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  useEffect(() => {
    const timers = toastTimersRef.current
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer))
      timers.clear()
    }
  }, [])

  useEffect(() => {
    if (!user?.uid || !userDataReady) return
    saveStore(store, user.uid)
  }, [store, user?.uid, userDataReady])

  useEffect(() => {
    if (!user?.uid || !userDataReady) return
    saveNotes(notes, user.uid)
  }, [notes, user?.uid, userDataReady])

  useEffect(() => {
    const media = window.matchMedia('(max-width: 768px)')
    const onChange = (event) => {
      setIsMobile(event.matches)
      if (!event.matches) setMobileSidebarOpen(false)
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  const pushHistory = useCallback((prevMode, prevConversationId, nextMode, nextConversationId) => {
    if (prevMode === nextMode && prevConversationId === nextConversationId) return
    setHistoryStack((prev) => {
      const top = prev[prev.length - 1]
      if (top && top.mode === prevMode && top.conversationId === prevConversationId) return prev
      return [...prev.slice(-19), { mode: prevMode, conversationId: prevConversationId }]
    })
  }, [])

  const startNewConversation = useCallback(
    (targetMode = activeMode) => {
      if (targetMode === 'interview') setInterviewViewKey((key) => key + 1)
      pushHistory(activeMode, store.activeConversationId, targetMode, null)
      updateStore((current) => ({
        ...current,
        activeMode: targetMode,
        activeConversationId: null
      }))
      setDraftDifficulty(store.settings.defaultDifficulty || 'beginner')
      setCanvasOpen(false)
      setActionResult(null)
      setError('')
      setIsLoading(false)
    },
    [activeMode, store.activeConversationId, store.settings.defaultDifficulty, pushHistory, updateStore]
  )

  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        startNewConversation()
        setSearchOpen(true)
        setSearchQuery('')
        if (isMobile) {
          setMobileSidebarOpen(true)
        } else {
          updateStore((current) => ({ ...current, sidebarCollapsed: false }))
        }
        return
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') {
        event.preventDefault()
        if (isMobile) {
          setMobileSidebarOpen((open) => !open)
        } else {
          updateStore((current) => ({ ...current, sidebarCollapsed: !current.sidebarCollapsed }))
        }
        return
      }

      if (event.key === 'Escape') {
        if (deleteTargetId) {
          setDeleteTargetId(null)
        } else if (settingsOpen) {
          setSettingsOpen(false)
        } else if (snippetsOpen) {
          setSnippetsOpen(false)
        } else if (searchOpen) {
          setSearchOpen(false)
          setSearchQuery('')
        } else if (canvasOpen) {
          setCanvasOpen(false)
        } else if (mobileSidebarOpen) {
          setMobileSidebarOpen(false)
        }
      }
    }

    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [
    isMobile,
    deleteTargetId,
    settingsOpen,
    snippetsOpen,
    searchOpen,
    canvasOpen,
    mobileSidebarOpen,
    startNewConversation,
    updateStore
  ])

  const sendMessage = async (content, attachments = [], options = {}) => {
    const text = content.trim()
    if (!text || isLoading) return false
    const messageAttachments = Array.isArray(attachments)
      ? attachments
          .filter(
            (attachment) =>
              attachment &&
              typeof attachment.id === 'string' &&
              typeof attachment.name === 'string'
          )
          .map((attachment) => ({
            id: attachment.id,
            name: attachment.name,
            extension: typeof attachment.extension === 'string' ? attachment.extension : '',
            mimeType: typeof attachment.mimeType === 'string' ? attachment.mimeType : '',
            size: Number.isFinite(attachment.size) ? attachment.size : 0
          }))
      : []
    const uploadedAttachmentIds = [...new Set(messageAttachments.map((attachment) => attachment.id))]

    const ownerUid = user.uid
    const targetMode = options.modeOverride || activeMode
    const requestedLanguage = language
    const usedDifficulty = options.difficultyOverride || activeDifficulty
    const userMessage = {
      id: makeId(),
      role: 'user',
      content: text,
      difficulty: usedDifficulty,
      createdAt: new Date().toISOString()
    }

    let conversation = options.forceNewConversation ? null : activeConversation
    if (!conversation || conversation.mode !== targetMode) {
      conversation = createConversation(targetMode, usedDifficulty, ownerUid)
    }

    const conversationId = conversation.id
    const history = [...conversation.messages, userMessage]
    const priorAttachmentIds = conversation.messages.flatMap((message) =>
      Array.isArray(message.attachments)
        ? message.attachments
            .map((attachment) => attachment?.id)
            .filter((id) => typeof id === 'string')
        : []
    )
    const requestAttachmentIds = [...new Set([...priorAttachmentIds, ...uploadedAttachmentIds])]
    const derivedTitle =
      conversation.title === 'New conversation'
        ? text.length > 48
          ? `${text.slice(0, 48).trim()}…`
          : text
        : conversation.title

    setError('')
    setLastPrompt(text)
    setLastAttachmentMetadata(messageAttachments)
    setIsLoading(true)

    if (notes.some((note) => note.id === conversationId)) {
      updateConversation(conversationId, (item) => ({
        ...item,
        title: derivedTitle,
        difficulty: usedDifficulty,
        messages: history,
        updatedAt: new Date().toISOString()
      }))
      updateStore((current) => ({
        ...current,
        activeConversationId: conversationId,
        activeMode: conversation.mode
      }))
    } else updateStore((current) => {
      const exists = current.conversations.some(
        (item) => item.id === conversationId && item.ownerUid === user.uid
      )
      const now = new Date().toISOString()
      return {
        ...current,
        activeMode: targetMode,
        conversations: exists
          ? current.conversations.map((item) =>
              item.id === conversationId && item.ownerUid === user.uid
                ? { ...item, title: derivedTitle, difficulty: usedDifficulty, messages: history, updatedAt: now }
                : item
            )
          : [
              { ...conversation, title: derivedTitle, difficulty: usedDifficulty, messages: history, updatedAt: now },
              ...current.conversations
            ],
        activeConversationId: conversationId
      }
    })

    try {
      const response = await fetch('http://127.0.0.1:3001/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          mode: targetMode,
          language: requestedLanguage,
          difficulty: usedDifficulty,
          attachmentIds: requestAttachmentIds,
          history: serializeHistoryForApi(conversation.messages)
        })
      })
      if (userUidRef.current !== ownerUid) return false
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || `Chat API request failed with status ${response.status}.`)
      }
      if (!data || typeof data.reply !== 'string') {
        throw new Error('Chat API response did not include a reply.')
      }
      const reply = data.reply
      let assistantMessage
      let nextCanvas = null
      let shouldOpenCanvas = false

      if (targetMode === 'learn') {
        const runnableBlocks = extractRunnableCodeBlocks(reply)
        assistantMessage = {
          id: makeId(),
          role: 'assistant',
          content: reply
        }
        if (runnableBlocks.length > 0) {
          nextCanvas = {
            code: runnableBlocks[0].code,
            language: runnableBlocks[0].language
          }
          setCanvasLoadKey((key) => key + 1)
        }
      } else {
        const runnable = getRunnableCode(reply)
        const detectedLanguage = runnable ? detectCodeLanguage(runnable.code) : null
        if (targetMode === 'codegen') {
          if (!runnable || runnable.language !== requestedLanguage) {
            throw new Error(
              `The response did not contain a ${requestedLanguage} code block. The selected language was kept unchanged; please retry.`
            )
          }
          if (detectedLanguage && detectedLanguage !== requestedLanguage) {
            throw new Error(
              `Generated code did not match the selected ${requestedLanguage} language. The canvas was not changed; please retry.`
            )
          }
        }
        assistantMessage = {
          id: makeId(),
          role: 'assistant',
          content: runnable
            ? runnable.summary || reply
            : reply,
          ...(runnable ? { code: runnable.code, language: runnable.language } : {})
        }
        if (runnable) {
          nextCanvas = { code: runnable.code, language: runnable.language }
          shouldOpenCanvas = true
        }
      }

      const sentUserMessage = messageAttachments.length
        ? { ...userMessage, attachments: messageAttachments }
        : userMessage
      const nextMessages = [...conversation.messages, sentUserMessage, assistantMessage]
      updateConversation(conversationId, (item) => ({
        ...item,
        title: derivedTitle,
        messages: nextMessages,
        updatedAt: new Date().toISOString(),
        canvas: nextCanvas || item.canvas
      }))

      if (shouldOpenCanvas) {
        setCanvasLoadKey((key) => key + 1)
        setCanvasOpen(true)
      }
      setClearAttachmentsKey((key) => key + 1)
      return true
    } catch (replyError) {
      if (userUidRef.current !== ownerUid) return false
      console.error('Could not create a Codexa response.', replyError)
      const errorMessage = replyError instanceof TypeError
        ? 'Could not reach the Codexa backend. Check that the server is running and retry.'
        : replyError instanceof Error
          ? replyError.message
          : 'Something went wrong while preparing a response. Please try again.'
      setError(errorMessage)
      return false
    } finally {
      if (userUidRef.current === ownerUid) setIsLoading(false)
    }
  }

  const handleCodeAction = async ({
    action,
    code: targetCode,
    language: targetLang,
    lineRange = null,
    fromCanvas = false
  }) => {
    if (isLoading || actionLoading || typeof targetCode !== 'string' || !targetCode.trim()) return

    const ownerUid = user.uid
    const usedDifficulty = activeDifficulty
    const resolvedLanguage =
      normalizeCodeLanguage(targetLang) || detectCodeLanguage(targetCode) || 'python'
    const lineCount = Math.max(1, targetCode.split('\n').length)

    const promptText = action === 'explain-selection' && lineRange
      ? `Explain lines ${lineRange.start}–${lineRange.end} of this ${resolvedLanguage} code:\n\n${targetCode}`
      : action === 'explain'
        ? `Explain this ${resolvedLanguage} code:\n\n${targetCode}`
        : `Add clear explanatory comments to this ${resolvedLanguage} code:\n\n${targetCode}`

    let conversation = activeConversation
    if (!conversation || conversation.mode !== activeMode) {
      conversation = createConversation(activeMode, usedDifficulty, ownerUid)
    }

    const conversationId = conversation.id
    const userMessage = {
      id: makeId(),
      role: 'user',
      content: promptText,
      difficulty: usedDifficulty,
      createdAt: new Date().toISOString()
    }
    const history = [...conversation.messages, userMessage]
    const derivedTitle =
      conversation.title === 'New conversation'
        ? `${action.replace('-', ' ')} (${resolvedLanguage})`
        : conversation.title

    setError('')
    setIsLoading(true)
    if (fromCanvas) {
      setActionLoading(true)
      setActionResult(null)
    }

    if (notes.some((note) => note.id === conversationId)) {
      updateConversation(conversationId, (item) => ({
        ...item,
        title: derivedTitle,
        messages: history,
        updatedAt: new Date().toISOString()
      }))
      updateStore((current) => ({
        ...current,
        activeConversationId: conversationId,
        activeMode: conversation.mode
      }))
    } else updateStore((current) => {
      const exists = current.conversations.some(
        (item) => item.id === conversationId && item.ownerUid === user.uid
      )
      const now = new Date().toISOString()
      return {
        ...current,
        conversations: exists
          ? current.conversations.map((item) =>
              item.id === conversationId && item.ownerUid === user.uid
                ? { ...item, title: derivedTitle, messages: history, updatedAt: now }
                : item
            )
          : [{ ...conversation, title: derivedTitle, messages: history, updatedAt: now }, ...current.conversations],
        activeConversationId: conversationId
      }
    })

    try {
      const response = await fetch('http://127.0.0.1:3001/api/code-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          code: targetCode,
          language: resolvedLanguage,
          difficulty: usedDifficulty,
          lineRange,
          history: serializeHistoryForApi(conversation.messages)
        })
      })
      if (userUidRef.current !== ownerUid) return
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || `Code action request failed with status ${response.status}.`)
      }

      if (action === 'comments') {
        const commentedCode = typeof data.commentedCode === 'string' ? data.commentedCode : ''
        if (!commentedCode.trim()) {
          throw new Error('Code action response did not include commented code.')
        }
        const finalLang = normalizeCodeLanguage(data.language) || resolvedLanguage
        const assistantMessage = {
          id: makeId(),
          role: 'assistant',
          content: `Here is your ${finalLang} code with explanatory comments:\n\n\`\`\`${finalLang}\n${commentedCode}\n\`\`\``
        }

        updateConversation(conversationId, (item) => ({
          ...item,
          messages: [...history, assistantMessage],
          updatedAt: new Date().toISOString(),
          canvas: { code: commentedCode, language: finalLang }
        }))

        if (fromCanvas || canvasOpen) {
          setActionResult({
            action,
            title: 'Added Comments',
            badge: `${lineCount} lines`,
            summary: data.summary || 'Added explanatory comments while preserving the original logic.',
            suggestedCode: commentedCode
          })
        }
        return
      }

      const explanation = typeof data.explanation === 'string' ? data.explanation.trim() : ''
      if (!explanation) {
        throw new Error('Code action response did not include an explanation.')
      }

      const assistantMessage = {
        id: makeId(),
        role: 'assistant',
        content: explanation
      }

      updateConversation(conversationId, (item) => ({
        ...item,
        messages: [...history, assistantMessage],
        updatedAt: new Date().toISOString()
      }))

      if (fromCanvas || canvasOpen) {
        setActionResult({
          action,
          title:
            action === 'explain-selection' && lineRange
              ? `Explanation (Lines ${lineRange.start}–${lineRange.end})`
              : 'Code Explanation',
          badge: usedDifficulty,
          summary: data.summary || `Generated a ${usedDifficulty}-level explanation.`
        })
      }
    } catch (actionError) {
      if (userUidRef.current !== ownerUid) return
      console.error('Could not run code action.', actionError)
      const errorMessage = actionError instanceof TypeError
        ? 'Could not reach the Codexa backend. Check that the server is running and retry.'
        : actionError instanceof Error
          ? actionError.message
          : 'Could not complete the code action. Please try again.'
      setError(errorMessage)
    } finally {
      if (userUidRef.current === ownerUid) {
        setIsLoading(false)
        setActionLoading(false)
      }
    }
  }

  const updateConversation = (conversationId, updater) => {
    if (notes.some((note) => note.id === conversationId && note.ownerUid === user.uid)) {
      updateNotes((currentNotes) =>
        currentNotes.map((note) =>
          note.id === conversationId && note.ownerUid === user.uid
            ? { ...note, conversation: updater(note.conversation) }
            : note
        )
      )
      return
    }

    updateStore((current) => ({
      ...current,
      conversations: current.conversations.map((conversation) =>
        conversation.id === conversationId && conversation.ownerUid === user.uid
          ? updater(conversation)
          : conversation
      )
    }))
  }

  const updateCanvas = (changes) => {
    const existingLanguage = activeConversation?.canvas?.language ?? 'python'
    const nextCanvas = {
      ...changes,
      language: changes.language ?? existingLanguage
    }

    if (!activeConversation) {
      const conversation = createConversation(activeMode, activeDifficulty, user.uid)
      updateStore((current) => ({
        ...current,
        conversations: [
          {
            ...conversation,
            canvas: { ...conversation.canvas, ...nextCanvas },
            updatedAt: new Date().toISOString()
          },
          ...current.conversations
        ],
        activeConversationId: conversation.id
      }))
      return
    }
    updateConversation(activeConversation.id, (conversation) => ({
      ...conversation,
      canvas: { ...conversation.canvas, ...nextCanvas },
      updatedAt: new Date().toISOString()
    }))
  }

  const handleOpenCanvas = (payload) => {
    if (payload && typeof payload.code === 'string') {
      const resolvedLanguage =
        normalizeCodeLanguage(payload.language) ||
        detectCodeLanguage(payload.code) ||
        language
      updateCanvas({
        code: payload.code,
        language: resolvedLanguage
      })
      setCanvasLoadKey((key) => key + 1)
    }
    setCanvasOpen(true)
  }

  const selectMode = (mode) => {
    if (!MODES.includes(mode)) return
    pushHistory(activeMode, store.activeConversationId, mode, null)
    updateStore((current) => ({
      ...current,
      activeMode: mode,
      activeConversationId: null
    }))
    setCanvasOpen(false)
    setActionResult(null)
    setError('')
    setIsLoading(false)
    setMobileSidebarOpen(false)
    setSearchOpen(false)
    setSearchQuery('')
  }

  const goHome = () => {
    pushHistory(activeMode, store.activeConversationId, 'chat', null)
    updateStore((current) => ({
      ...current,
      activeMode: 'chat',
      activeConversationId: null
    }))
    setDraftDifficulty(store.settings.defaultDifficulty || 'beginner')
    setCanvasOpen(false)
    setActionResult(null)
    setError('')
    setIsLoading(false)
    setMobileSidebarOpen(false)
    setSearchOpen(false)
    setSearchQuery('')
  }

  const selectConversation = (conversationId) => {
    const conversation = store.conversations.find((item) => item.id === conversationId)
    if (!conversation || conversation.ownerUid !== user.uid) return
    pushHistory(activeMode, store.activeConversationId, conversation.mode, conversation.id)
    updateStore((current) => ({
      ...current,
      activeConversationId: conversation.id,
      activeMode: conversation.mode
    }))
    setCanvasOpen(false)
    setActionResult(null)
    setError('')
    setIsLoading(false)
    setMobileSidebarOpen(false)
    setSearchOpen(false)
    setSearchQuery('')
  }

  const selectNote = (noteId) => {
    const note = notes.find((item) => item.id === noteId && item.ownerUid === user.uid)
    if (!note || note.conversation.ownerUid !== user.uid) return
    pushHistory(activeMode, store.activeConversationId, note.conversation.mode, noteId)
    updateStore((current) => ({
      ...current,
      activeConversationId: noteId,
      activeMode: note.conversation.mode
    }))
    setCanvasOpen(false)
    setActionResult(null)
    setError('')
    setIsLoading(false)
    setMobileSidebarOpen(false)
    setSearchOpen(false)
    setSearchQuery('')
  }

  const handleBack = () => {
    if (historyStack.length === 0) return
    const stackCopy = [...historyStack]
    let target = null
    while (stackCopy.length > 0) {
      const candidate = stackCopy.pop()
      if (candidate.conversationId === null) {
        target = candidate
        break
      }
      const exists =
        store.conversations.some((conversation) => conversation.id === candidate.conversationId) ||
        notes.some((note) => note.id === candidate.conversationId && note.ownerUid === user.uid)
      if (exists) {
        target = candidate
        break
      }
    }
    setHistoryStack(stackCopy)
    if (!target) return
    updateStore((current) => ({
      ...current,
      activeMode: target.mode,
      activeConversationId: target.conversationId
    }))
    setCanvasOpen(false)
    setActionResult(null)
    setError('')
  }

  const handlePracticeTopic = (report) => {
    if (!canPracticeInterviewReport(report)) {
      notify('Complete an interview with at least one answer before practicing weak areas.')
      return
    }

    const weakestSkill = [...report.skills].sort((first, second) => first.score - second.score)[0]?.label
    const evaluatorFeedback = [...report.lacked, ...report.improvements].filter(Boolean).join('\n- ')
    const prompt = `Create a personalized interview practice session for a ${report.role} candidate, focused on ${weakestSkill || 'the evaluated weak areas'}.

Base the exercises and coaching on these evaluation notes from the candidate's submitted interview answers. Do not invent additional weaknesses:
- ${evaluatorFeedback || `Strengthen ${weakestSkill || 'the lowest-scoring evaluated skill'} with targeted interview practice.`}

Give the candidate a short explanation, one realistic question, and a chance to answer before revealing a model approach.`
    const difficulty = store.settings.defaultDifficulty || 'beginner'
    pushHistory(activeMode, store.activeConversationId, 'learn', null)
    setDraftDifficulty(difficulty)
    setCanvasOpen(false)
    setActionResult(null)
    setError('')
    setMobileSidebarOpen(false)
    sendMessage(prompt, [], {
      modeOverride: 'learn',
      forceNewConversation: true,
      difficultyOverride: difficulty
    })
  }

  const handleSaveInterviewReport = useCallback((report) => {
    updateStore((current) => ({
      ...current,
      interviewReports: [
        report,
        ...current.interviewReports.filter((savedReport) => savedReport.id !== report.id)
      ]
    }))
  }, [updateStore])

  const handleEnterLiveInterview = useCallback(() => {
    setInterviewLive(true)
    setMobileSidebarOpen(false)
  }, [])

  const handleExitLiveInterview = useCallback(() => {
    setInterviewLive(false)
  }, [])

  const renameConversation = (conversationId, newTitle) => {
    if (!newTitle?.trim()) return
    updateConversation(conversationId, (item) => ({ ...item, title: newTitle.trim() }))
    notify('Conversation renamed')
  }

  const moveNoteToRecent = (noteId) => {
    const note = notes.find((item) => item.id === noteId && item.ownerUid === user.uid)
    if (!note || note.conversation.ownerUid !== user.uid) return

    updateStore((current) =>
      current.conversations.some(
        (conversation) => conversation.id === noteId && conversation.ownerUid === user.uid
      )
        ? current
        : { ...current, conversations: [note.conversation, ...current.conversations] }
    )
    updateNotes((currentNotes) =>
      currentNotes.filter((item) => item.id !== noteId || item.ownerUid !== user.uid)
    )
    notify('Moved conversation to Recent Conversations')
  }

  const saveActiveNote = () => {
    if (
      !activeConversation ||
      activeConversation.ownerUid !== user.uid ||
      !activeConversation.messages.length
    ) return
    if (notes.some((note) => note.id === activeConversation.id)) {
      moveNoteToRecent(activeConversation.id)
      return
    }
    const conversationSnapshot = activeConversation
    updateNotes((currentNotes) => {
      if (currentNotes.some((note) => note.id === conversationSnapshot.id)) return currentNotes
      return [
        {
          id: conversationSnapshot.id,
          ownerUid: user.uid,
          conversation: conversationSnapshot,
          savedAt: new Date().toISOString()
        },
        ...currentNotes
      ]
    })
    updateStore((current) => ({
      ...current,
      conversations: current.conversations.filter(
        (conversation) =>
          conversation.id !== conversationSnapshot.id || conversation.ownerUid !== user.uid
      )
    }))
    notify('Moved conversation to Notes')
  }

  const confirmDeleteConversation = () => {
    const conversationId = deleteTargetId
    setDeleteTargetId(null)
    if (!conversationId) return

    const target = store.conversations.find(
      (item) => item.id === conversationId && item.ownerUid === user.uid
    )
    if (!target || target.ownerUid !== user.uid) return

    updateStore((current) => {
      const conversations = current.conversations.filter(
        (item) => item.id !== conversationId || item.ownerUid !== user.uid
      )
      if (current.activeConversationId !== conversationId) {
        return { ...current, conversations }
      }
      const latest = conversations
        .filter((item) => item.mode === target.mode && item.messages.length > 0)
        .sort((first, second) => second.updatedAt.localeCompare(first.updatedAt))[0]
      return {
        ...current,
        conversations,
        activeConversationId: latest?.id || null
      }
    })
    if (conversationId === store.activeConversationId) {
      setCanvasOpen(false)
    }
    notify('Conversation deleted')
  }

  const handleDifficultyChange = (nextLevel) => {
    if (activeConversation) {
      updateConversation(activeConversation.id, (item) => ({
        ...item,
        difficulty: nextLevel
      }))
    } else {
      setDraftDifficulty(nextLevel)
    }
  }

  const handleSaveSnippet = ({ code: snippetCode, language: snippetLang }) => {
    const title = activeConversation?.title && activeConversation.title !== 'New conversation'
      ? activeConversation.title
      : `${snippetLang} snippet`
    const snippet = createSnippet({
      title,
      language: snippetLang,
      code: snippetCode,
      mode: activeMode
    })
    updateStore((current) => ({
      ...current,
      snippets: [snippet, ...current.snippets]
    }))
    notify('Snippet saved')
  }

  const handleOpenSnippet = (snippet) => {
    setSnippetsOpen(false)
    handleOpenCanvas({ code: snippet.code, language: snippet.language })
    notify('Loaded snippet into canvas')
  }

  const handleCopySnippet = async (snippet) => {
    try {
      await navigator.clipboard.writeText(snippet.code)
      notify('Snippet copied')
    } catch {
      notify('Could not copy snippet')
    }
  }

  const handleDeleteSnippet = (snippetId) => {
    updateStore((current) => ({
      ...current,
      snippets: current.snippets.filter((item) => item.id !== snippetId)
    }))
    notify('Snippet removed')
  }

  const handleExportMarkdown = () => {
    if (!activeConversation) return
    const md = formatConversationAsMarkdown(activeConversation)
    const slug = activeConversation.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'conversation'
    downloadFile(`${slug}.md`, md, 'text/markdown;charset=utf-8')
    notify('Exported as Markdown')
  }

  const handleExportText = () => {
    if (!activeConversation) return
    const txt = formatConversationAsText(activeConversation)
    const slug = activeConversation.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'conversation'
    downloadFile(`${slug}.txt`, txt, 'text/plain;charset=utf-8')
    notify('Exported as .txt')
  }

  const handleExportPdf = () => {
    if (!activeConversation) return
    setPrintConversation(activeConversation)
    requestAnimationFrame(() => {
      window.print()
      notify('Opened print view for PDF')
    })
  }

  const handleCopyConversation = async () => {
    if (!activeConversation) return
    try {
      await navigator.clipboard.writeText(formatConversationAsText(activeConversation))
      notify('Conversation copied')
    } catch {
      notify('Could not copy conversation')
    }
  }

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}/?share=${activeConversation?.id || activeMode}`
    try {
      await navigator.clipboard.writeText(shareUrl)
    } catch {
      // Fallback still notifies placeholder link action
    }
    notify('Link copied')
  }

  const handleUpdateSettings = (patch) => {
    updateStore((current) => ({
      ...current,
      settings: { ...current.settings, ...patch }
    }))
    if (patch.defaultDifficulty && !activeConversation) {
      setDraftDifficulty(patch.defaultDifficulty)
    }
  }

  const handleClearConversations = () => {
    updateStore((current) => ({
      ...current,
      conversations: [],
      activeConversationId: null
    }))
    setHistoryStack([])
    setCanvasOpen(false)
    notify('Cleared all conversations')
  }

  const handleClearSnippets = () => {
    updateStore((current) => ({
      ...current,
      snippets: []
    }))
    notify('Cleared saved snippets')
  }

  const handleExportAll = () => {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        conversations: store.conversations,
        notes,
        interviewReports: store.interviewReports,
        snippets: store.snippets,
        settings: store.settings
      },
      null,
      2
    )
    downloadFile('codexa-ai-backup.json', payload, 'application/json;charset=utf-8')
    notify('Exported all data')
  }

  const handleLogout = async () => {
    try {
      await logout()
    } catch (logoutError) {
      notify('Unable to sign out. Please try again.')
      console.error('Firebase sign-out error:', logoutError)
    }
  }

  const sidebarHidden = interviewLive || (isMobile ? !mobileSidebarOpen : store.sidebarCollapsed)
  const deleteTarget = store.conversations.find((conversation) => conversation.id === deleteTargetId)

  if (authLoading) return <AuthLoadingScreen />
  if (!user) return <AuthScreen initialError={authError} />

  return (
    <ThemeProvider
      theme={store.settings.theme}
      fontSize={store.settings.fontSize}
      codeFontSize={store.settings.codeFontSize}
    >
      <div className="app-layout">
        {isMobile && mobileSidebarOpen && (
          <button
            type="button"
            className="sidebar-backdrop"
            aria-label="Close navigation"
            onClick={() => setMobileSidebarOpen(false)}
          />
        )}

        <Sidebar
          isOpen={mobileSidebarOpen}
          isCollapsed={!isMobile && (store.sidebarCollapsed || interviewLive)}
          isHidden={sidebarHidden}
          activeMode={activeMode}
          recentChats={recentChats}
          notes={notes}
          searchOpen={searchOpen}
          searchQuery={searchQuery}
          keepLearningChat={keepLearningChat}
          activeConversationId={store.activeConversationId}
          snippetCount={store.snippets.length}
          onSearchChange={setSearchQuery}
          onSearchClose={() => {
            setSearchOpen(false)
            setSearchQuery('')
          }}
          onNewConversation={() => {
            startNewConversation()
            setMobileSidebarOpen(false)
            setSearchOpen(false)
            setSearchQuery('')
          }}
          onGoHome={goHome}
          onNavigate={selectMode}
          onSelectRecent={selectConversation}
          onSelectNote={selectNote}
          onRename={renameConversation}
          onDelete={setDeleteTargetId}
          onMoveNoteToRecent={moveNoteToRecent}
          disableNoteActions={isLoading || actionLoading}
          onOpenSettings={() => {
            setSettingsOpen(true)
            setMobileSidebarOpen(false)
          }}
          currentUser={user}
          onLogout={handleLogout}
          onOpenSnippets={() => {
            setSnippetsOpen(true)
            setMobileSidebarOpen(false)
          }}
        />

        <div className="main-panel">
          {activeMode === 'interview' ? (
            <InterviewPrep
              key={interviewViewKey}
              reports={store.interviewReports}
              onSaveReport={handleSaveInterviewReport}
              onPracticeTopic={handlePracticeTopic}
              sidebarVisible={!sidebarHidden}
              onToggleSidebar={() => {
                if (isMobile) {
                  setMobileSidebarOpen((open) => !open)
                } else {
                  updateStore((current) => ({ ...current, sidebarCollapsed: !current.sidebarCollapsed }))
                }
              }}
              showTopNewButton={sidebarHidden}
              onNewConversation={() => startNewConversation('interview')}
              canGoBack={historyStack.length > 0}
              onBack={handleBack}
              onEnterLive={handleEnterLiveInterview}
              onExitLive={handleExitLiveInterview}
              onNotify={notify}
            />
          ) : (
          <ChatView
            messages={messages}
            mode={activeMode}
            conversationTitle={activeConversation?.title}
            hasConversation={Boolean(activeConversation)}
            difficulty={activeDifficulty}
            onDifficultyChange={handleDifficultyChange}
            onSend={sendMessage}
            onCodeAction={handleCodeAction}
            sidebarVisible={!sidebarHidden}
            onToggleSidebar={() => {
              if (isMobile) {
                setMobileSidebarOpen((open) => !open)
              } else {
                updateStore((current) => ({ ...current, sidebarCollapsed: !current.sidebarCollapsed }))
              }
            }}
            showTopNewButton={sidebarHidden}
            onNewConversation={() => startNewConversation()}
            canGoBack={historyStack.length > 0}
            onBack={handleBack}
            isLoading={isLoading}
            error={error}
            onDismissError={() => setError('')}
            onRetryLast={lastPrompt ? () => sendMessage(lastPrompt, lastAttachmentMetadata) : undefined}
            clearAttachmentsKey={clearAttachmentsKey}
            canvasOpen={canvasOpen}
            canvasLoadKey={canvasLoadKey}
            onOpenCanvas={handleOpenCanvas}
            onCloseCanvas={() => setCanvasOpen(false)}
            code={code}
            language={language}
            onCodeChange={(nextCode) => updateCanvas({ code: nextCode })}
            onLanguageChange={(nextLang) => updateCanvas({ language: nextLang })}
            canvasWidth={store.canvasWidth}
            onCanvasWidthChange={(nextWidth) =>
              updateStore((current) => ({ ...current, canvasWidth: nextWidth }))
            }
            actionLoading={actionLoading}
            actionResult={actionResult}
            onClearActionResult={() => setActionResult(null)}
            onSaveSnippet={handleSaveSnippet}
            onSaveNote={saveActiveNote}
            isSavedNote={notes.some((note) => note.id === activeConversation?.id)}
            onExportMarkdown={handleExportMarkdown}
            onExportText={handleExportText}
            onExportPdf={handleExportPdf}
            onCopyConversation={handleCopyConversation}
            onCopyShareLink={handleCopyShareLink}
            onNotify={notify}
            settings={store.settings}
          />
          )}
        </div>

        <SettingsModal
          isOpen={settingsOpen}
          settings={store.settings}
          conversationCount={store.conversations.length}
          snippetCount={store.snippets.length}
          onUpdateSettings={handleUpdateSettings}
          onClearConversations={handleClearConversations}
          onClearSnippets={handleClearSnippets}
          onExportAll={handleExportAll}
          onClose={() => setSettingsOpen(false)}
        />

        <SavedSnippetsModal
          isOpen={snippetsOpen}
          snippets={store.snippets}
          onOpenSnippet={handleOpenSnippet}
          onCopySnippet={handleCopySnippet}
          onDeleteSnippet={handleDeleteSnippet}
          onClose={() => setSnippetsOpen(false)}
        />

        <ConfirmModal
          isOpen={Boolean(deleteTarget)}
          title="Delete conversation?"
          message={
            deleteTarget
              ? `Delete "${deleteTarget.title}" from Recent Conversations? This action cannot be undone.`
              : ''
          }
          confirmLabel="Delete"
          onConfirm={confirmDeleteConversation}
          onCancel={() => setDeleteTargetId(null)}
        />

        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>

      {printConversation && (
        <div className="print-sheet" aria-hidden="true">
          <h1>{printConversation.title}</h1>
          <p>
            Mode: {printConversation.mode} · Difficulty: {printConversation.difficulty} ·{' '}
            {new Date(printConversation.createdAt).toLocaleString()}
          </p>
          <hr />
          {printConversation.messages.map((msg) => (
            <div key={msg.id} style={{ marginBottom: 16 }}>
              <strong>{msg.role === 'user' ? 'Student' : 'Codexa AI'}</strong>
              <p style={{ whiteSpace: 'pre-wrap', marginTop: 4 }}>{msg.content}</p>
              {msg.code && (
                <pre style={{ background: '#f5f5f5', padding: 10, borderRadius: 6, overflowX: 'auto' }}>
                  <code>{msg.code}</code>
                </pre>
              )}
            </div>
          ))}
        </div>
      )}
    </ThemeProvider>
  )
}

export default App
