import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Menu,
  Mic,
  MicOff,
  PanelLeft,
  Play,
  Plus,
  Send,
  SkipForward,
  Sparkles,
  Square,
  Target,
  TrendingUp
} from 'lucide-react'
import ConfirmModal from './ConfirmModal'
import {
  canPracticeInterviewReport,
  computeReadinessStats,
  evaluateSubmittedAnswers,
  formatDuration,
  formatReportDownload,
  generateInterviewReport,
  getSubmittedInterviewAnswers,
  getInterviewTopics,
  getNextInterviewQuestion,
  INTERVIEW_ROLES,
  INTERVIEW_ROUNDS
} from '../interviewMock'
import './InterviewPrep.css'

const TOTAL_QUESTIONS = 8

function ScoreDonut({ score }) {
  const radius = 44
  const circumference = 2 * Math.PI * radius
  const clamped = Math.max(0, Math.min(100, score))
  const offset = circumference - (clamped / 100) * circumference

  return (
    <div className="score-donut" aria-label={`Overall score ${clamped} out of 100`}>
      <svg viewBox="0 0 112 112" className="donut-svg" aria-hidden="true">
        <circle className="donut-track" cx="56" cy="56" r={radius} />
        <circle
          className="donut-fill"
          cx="56"
          cy="56"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="donut-center">
        <strong>{clamped}</strong>
        <span>/ 100</span>
      </div>
    </div>
  )
}

function InterviewPrep({
  reports = [],
  onSaveReport,
  onPracticeTopic,
  sidebarVisible,
  onToggleSidebar,
  showTopNewButton,
  onNewConversation,
  canGoBack,
  onBack,
  onEnterLive,
  onExitLive,
  onNotify
}) {
  const [screen, setScreen] = useState('home') // 'home' | 'live' | 'report'
  const [selectedRole, setSelectedRole] = useState(INTERVIEW_ROLES[0])
  const [selectedRound, setSelectedRound] = useState(INTERVIEW_ROUNDS[0])
  const [activeReport, setActiveReport] = useState(null)

  // Live session state
  const [questionIndex, setQuestionIndex] = useState(0)
  const [currentQ, setCurrentQ] = useState(null)
  const [topics, setTopics] = useState([])
  const [transcript, setTranscript] = useState([])
  const [answerText, setAnswerText] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [confirmEndOpen, setConfirmEndOpen] = useState(false)
  const [confirmExitAction, setConfirmExitAction] = useState('report')
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [evaluationError, setEvaluationError] = useState('')

  const transcriptEndRef = useRef(null)
  const interviewRunRef = useRef(0)
  const evaluationControllerRef = useRef(null)
  const finishingRunRef = useRef(null)
  const readiness = useMemo(() => computeReadinessStats(reports), [reports])
  const recentReports = useMemo(
    () => reports
      .filter((report) =>
        Number.isInteger(report?.answerCount) &&
        (report.evaluationSource === 'gemini' || report.evaluationSource === 'none')
      )
      .sort((first, second) => second.createdAt.localeCompare(first.createdAt)),
    [reports]
  )
  const mostRecentEvaluatedReport = recentReports.find(
    canPracticeInterviewReport
  )

  // Elapsed timer during live interview
  useEffect(() => {
    if (screen !== 'live') return undefined
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1)
    }, 1000)
    return () => window.clearInterval(interval)
  }, [screen])

  // Scroll transcript to latest turn
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [transcript.length])

  // Restore sidebar if component unmounts while live
  useEffect(() => {
    return () => {
      evaluationControllerRef.current?.abort()
      interviewRunRef.current += 1
      onExitLive?.()
    }
  }, [onExitLive])

  const startInterview = () => {
    interviewRunRef.current += 1
    evaluationControllerRef.current?.abort()
    evaluationControllerRef.current = null
    finishingRunRef.current = null
    setActiveReport(null)
    setEvaluationError('')
    setIsEvaluating(false)
    const sessionTopics = getInterviewTopics(selectedRole, selectedRound)
    const firstQ = getNextInterviewQuestion({
      role: selectedRole,
      round: selectedRound,
      questionIndex: 0,
      previousAnswer: '',
      transcript: []
    })

    setTopics(sessionTopics)
    setQuestionIndex(0)
    setCurrentQ(firstQ)
    setTranscript([
      {
        id: `q-0-${Date.now()}`,
        speaker: 'interviewer',
        questionIndex: 0,
        text: firstQ.question,
        topic: firstQ.topic
      }
    ])
    setAnswerText('')
    setIsRecording(false)
    setElapsedSeconds(0)
    setScreen('live')
    onEnterLive?.()
  }

  const finishInterviewToReport = async (finalTranscript) => {
    const runId = interviewRunRef.current
    if (finishingRunRef.current === runId) return
    finishingRunRef.current = runId
    const submittedAnswers = getSubmittedInterviewAnswers(finalTranscript)
    const skippedCount = finalTranscript.filter(
      (turn) => turn?.speaker === 'user' && (
        turn.skipped === true ||
        typeof turn.text !== 'string' ||
        !turn.text.trim() ||
        turn.text.trim() === '(Skipped)'
      )
    ).length
    setActiveReport(null)
    setEvaluationError('')
    setIsEvaluating(submittedAnswers.length > 0)
    setIsRecording(false)
    setScreen('report')
    onExitLive?.()

    try {
      let evaluations = []
      if (submittedAnswers.length > 0) {
        const controller = new AbortController()
        evaluationControllerRef.current = controller
        evaluations = await evaluateSubmittedAnswers({
          role: selectedRole,
          round: selectedRound,
          answers: submittedAnswers,
          signal: controller.signal
        })
      }

      if (runId !== interviewRunRef.current) return
      const report = generateInterviewReport({
        role: selectedRole,
        round: selectedRound,
        durationSeconds: elapsedSeconds,
        evaluations,
        skippedCount
      })
      setActiveReport(report)
      onSaveReport?.(report)
      onNotify?.('Interview report saved')
    } catch (error) {
      if (runId !== interviewRunRef.current || error.name === 'AbortError') return
      setEvaluationError(error.message || 'Gemini could not evaluate this interview. Please try again.')
    } finally {
      if (runId === interviewRunRef.current) {
        evaluationControllerRef.current = null
        setIsEvaluating(false)
      }
    }
  }

  const advanceQuestion = (userAnswer, skipped = false) => {
    const normalizedAnswer = typeof userAnswer === 'string' ? userAnswer.trim() : ''
    const turnText = skipped ? '(Skipped)' : normalizedAnswer
    if (!skipped && !turnText) return

    const updatedTranscript = [
      ...transcript,
      {
        id: `u-${questionIndex}-${Date.now()}`,
        speaker: 'user',
        questionIndex,
        text: turnText,
        skipped
      }
    ]

    setAnswerText('')
    setIsRecording(false)

    if (questionIndex + 1 >= TOTAL_QUESTIONS) {
      finishInterviewToReport(updatedTranscript)
      return
    }

    const nextIdx = questionIndex + 1
    const nextQ = getNextInterviewQuestion({
      role: selectedRole,
      round: selectedRound,
      questionIndex: nextIdx,
      previousAnswer: turnText,
      transcript: updatedTranscript
    })

    setQuestionIndex(nextIdx)
    setCurrentQ(nextQ)
    setTranscript([
      ...updatedTranscript,
      {
        id: `q-${nextIdx}-${Date.now()}`,
        speaker: 'interviewer',
        questionIndex: nextIdx,
        text: nextQ.question,
        topic: nextQ.topic
      }
    ])
  }

  const toggleRecording = () => {
    setIsRecording((recording) => {
      const next = !recording
      onNotify?.(next ? 'Microphone preview only — no audio is captured.' : 'Microphone preview stopped.')
      return next
    })
  }

  const handleDownloadReport = () => {
    if (!activeReport) return
    const content = formatReportDownload(activeReport)
    const slug = `${activeReport.role}-${activeReport.round}`.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${slug}-report.txt`
    anchor.click()
    URL.revokeObjectURL(url)
    onNotify?.('Report downloaded')
  }

  const handleHeaderBack = () => {
    if (screen === 'live') {
      setConfirmExitAction('report')
      setConfirmEndOpen(true)
      return
    }
    if (screen === 'report') {
      evaluationControllerRef.current?.abort()
      setScreen('home')
      return
    }
    onBack?.()
  }

  const handleNewConversation = () => {
    if (screen === 'live') {
      setConfirmExitAction('new')
      setConfirmEndOpen(true)
      return
    }
    evaluationControllerRef.current?.abort()
    interviewRunRef.current += 1
    finishingRunRef.current = null
    setActiveReport(null)
    setEvaluationError('')
    setIsEvaluating(false)
    setScreen('home')
    onNewConversation?.()
  }

  const upcomingTopics = topics.slice(questionIndex + 1)

  return (
    <main className="chat-workspace interview-workspace">
      <header className="chat-header interview-header">
        <div className="header-left">
          <button
            type="button"
            className="header-icon-btn sidebar-toggle-btn"
            onClick={onToggleSidebar}
            disabled={screen === 'live'}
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
            onClick={handleHeaderBack}
            disabled={screen === 'home' && !canGoBack}
            aria-label="Go back"
            title="Back"
          >
            <ArrowLeft size={17} aria-hidden="true" />
          </button>

          {showTopNewButton && (
            <button
              type="button"
              className="header-icon-btn top-new-btn"
              onClick={handleNewConversation}
              aria-label="New conversation"
              title="New conversation (Ctrl+K)"
            >
              <Plus size={17} aria-hidden="true" />
            </button>
          )}

          <div className="header-copy">
            {screen === 'home' && (
              <>
                <span className="chat-header-title">Interview Prep</span>
                <span className="chat-header-subtitle">Your one-on-one interview coach</span>
              </>
            )}
            {screen === 'live' && (
              <>
                <span className="chat-header-title">
                  {selectedRole} · {selectedRound} round
                </span>
                <span className="chat-header-subtitle">Mock interview in progress</span>
              </>
            )}
            {screen === 'report' && activeReport && (
              <>
                <span className="chat-header-title">Interview Report</span>
                <span className="chat-header-subtitle">
                  {activeReport.role} · {activeReport.round} · {formatDuration(activeReport.durationSeconds)}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="header-actions">
          {screen === 'live' && (
            <div className="live-header-controls">
              <span className="live-question-count">
                Question {questionIndex + 1} of {TOTAL_QUESTIONS}
              </span>
              <span className="live-timer" aria-label={`Elapsed time ${formatDuration(elapsedSeconds)}`}>
                <Clock size={13} aria-hidden="true" />
                {formatDuration(elapsedSeconds)}
              </span>
              <button
                type="button"
                className="end-interview-btn"
                onClick={() => {
                  setConfirmExitAction('report')
                  setConfirmEndOpen(true)
                }}
              >
                <Square size={12} aria-hidden="true" />
                <span>End interview</span>
              </button>
            </div>
          )}

          {screen === 'report' && activeReport && (
            <div className="report-header-controls">
              <button type="button" className="report-action-btn" onClick={handleDownloadReport}>
                <Download size={14} aria-hidden="true" />
                <span>Download</span>
              </button>
              {canPracticeInterviewReport(activeReport) ? (
                <button
                  type="button"
                  className="report-primary-btn"
                  onClick={() => onPracticeTopic?.(activeReport)}
                >
                  <Sparkles size={14} aria-hidden="true" />
                  <span>Practice weak areas</span>
                </button>
              ) : (
                <span>Complete an interview with answers to practice weak areas.</span>
              )}
            </div>
          )}
        </div>
      </header>

      {screen === 'live' && (
        <div className="live-progress-track" aria-hidden="true">
          <span style={{ width: `${((questionIndex + 1) / TOTAL_QUESTIONS) * 100}%` }} />
        </div>
      )}

      <div className="interview-scroll-area">
        {screen === 'report' && isEvaluating && (
          <section className="interview-card" role="status" aria-live="polite">
            Evaluating your submitted answers with Gemini…
          </section>
        )}

        {screen === 'report' && evaluationError && (
          <section className="interview-card" role="alert">
            {evaluationError}
          </section>
        )}

        {screen === 'home' && (
          <div className="interview-home-grid">
            <div className="interview-col">
              <section className="interview-card setup-card">
                <span className="card-kicker">MOCK INTERVIEW</span>
                <h2>Practice like it is the real thing</h2>
                <p className="card-subtitle">
                  Pick a target role and interview round to run an 8-question session with real-time follow-ups.
                </p>

                <div className="chip-section">
                  <span className="chip-group-label">Target role</span>
                  <div className="chip-group" role="radiogroup" aria-label="Target role">
                    {INTERVIEW_ROLES.map((role) => (
                      <button
                        key={role}
                        type="button"
                        role="radio"
                        aria-checked={selectedRole === role}
                        className={`setup-chip ${selectedRole === role ? 'selected' : ''}`}
                        onClick={() => setSelectedRole(role)}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="chip-section">
                  <span className="chip-group-label">Round</span>
                  <div className="chip-group" role="radiogroup" aria-label="Interview round">
                    {INTERVIEW_ROUNDS.map((round) => (
                      <button
                        key={round}
                        type="button"
                        role="radio"
                        aria-checked={selectedRound === round}
                        className={`setup-chip ${selectedRound === round ? 'selected' : ''}`}
                        onClick={() => setSelectedRound(round)}
                      >
                        {round}
                      </button>
                    ))}
                  </div>
                </div>

                <button type="button" className="start-interview-btn" onClick={startInterview}>
                  <Play size={15} fill="currentColor" aria-hidden="true" />
                  <span>Start interview</span>
                </button>
              </section>

              <section className="interview-card reports-card">
                <div className="card-title-row">
                  <FileText size={16} aria-hidden="true" />
                  <h3>Recent reports</h3>
                </div>

                {recentReports.length === 0 ? (
                  <p className="empty-reports-note">
                    No reports saved yet. Finish a mock interview to see your feedback here.
                  </p>
                ) : (
                  <div className="recent-reports-list">
                    {recentReports.map((report) => (
                      <button
                        key={report.id}
                        type="button"
                        className="report-row-btn"
                        onClick={() => {
                          setEvaluationError('')
                          setIsEvaluating(false)
                          setActiveReport(report)
                          setScreen('report')
                        }}
                      >
                        <div className="report-row-copy">
                          <strong>
                            {report.role} · {report.round}
                          </strong>
                          <span>{report.remark}</span>
                        </div>
                        <ChevronRight size={15} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <div className="interview-col">
              <section className="interview-card readiness-card">
                <div className="card-title-row">
                  <TrendingUp size={16} aria-hidden="true" />
                  <h3>Interview readiness</h3>
                </div>
                <div className="readiness-score-row">
                  <strong>{readiness.readinessScore}</strong>
                  <span>/ 100</span>
                </div>
                <div className="readiness-bar" aria-hidden="true">
                  <span style={{ width: `${readiness.readinessScore}%` }} />
                </div>
                <p className="readiness-tip">{readiness.improvementLine}</p>
              </section>

              <section className="interview-card focus-card">
                <div className="card-title-row">
                  <Target size={16} aria-hidden="true" />
                  <h3>Focus next</h3>
                </div>
                <strong className="focus-topic">{readiness.weakestTopic}</strong>
                <p className="focus-note">{readiness.weakestNote}</p>
                <button
                  type="button"
                  className="practice-this-btn"
                  disabled={!mostRecentEvaluatedReport}
                  onClick={() => onPracticeTopic?.(mostRecentEvaluatedReport)}
                >
                  <span>Practice this</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </section>
            </div>
          </div>
        )}

        {screen === 'live' && currentQ && (
          <div className="live-interview-grid">
            <div className="live-main-col">
              <section className="interview-card interviewer-card">
                <div className="interviewer-top">
                  <div className="interviewer-identity">
                    <div className="interviewer-avatar" aria-hidden="true">
                      <Bot size={20} />
                    </div>
                    <div>
                      <strong>AI Interviewer</strong>
                      <span>{currentQ.topic}</span>
                    </div>
                  </div>
                  <div className="speaking-badge" aria-label="AI Interviewer speaking">
                    <span className="voice-wave" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                      <i />
                    </span>
                    <span>Speaking</span>
                  </div>
                </div>

                {currentQ.isFollowUp && <span className="followup-pill">Follow-up question</span>}
                <p className="live-question-text">{currentQ.question}</p>
              </section>

              <section className="interview-card answer-card">
                <div className="card-title-row">
                  <h3>Your answer</h3>
                  {isRecording && <span className="recording-pill">Mic preview · no audio captured</span>}
                </div>

                <textarea
                  className="answer-textarea"
                  rows={5}
                  value={answerText}
                  onChange={(event) => setAnswerText(event.target.value)}
                  placeholder="Talk through your approach, trade-offs, and complexity…"
                  aria-label="Your interview answer"
                />

                <div className="answer-actions">
                  <div className="answer-secondary-actions">
                    <button
                      type="button"
                      className={`record-btn ${isRecording ? 'is-recording' : ''}`}
                      onClick={toggleRecording}
                      aria-pressed={isRecording}
                    >
                      {isRecording ? <MicOff size={14} aria-hidden="true" /> : <Mic size={14} aria-hidden="true" />}
                      <span>{isRecording ? 'Stop recording' : 'Record answer'}</span>
                    </button>

                    <button
                      type="button"
                      className="skip-btn"
                      onClick={() => advanceQuestion('', true)}
                    >
                      <SkipForward size={14} aria-hidden="true" />
                      <span>Skip question</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    className="submit-answer-btn"
                    disabled={!answerText.trim()}
                    onClick={() => advanceQuestion(answerText, false)}
                  >
                    <Send size={14} aria-hidden="true" />
                    <span>Submit answer</span>
                  </button>
                </div>
              </section>
            </div>

            <div className="live-side-col">
              <section className="interview-card transcript-card">
                <div className="card-title-row">
                  <h3>Live transcript</h3>
                </div>
                <div className="transcript-list">
                  {transcript.map((turn) => (
                    <div key={turn.id} className={`transcript-turn is-${turn.speaker}`}>
                      <strong>{turn.speaker === 'interviewer' ? 'AI Interviewer' : 'You'}</strong>
                      <p className={turn.skipped ? 'is-skipped' : ''}>{turn.text}</p>
                    </div>
                  ))}
                  <div ref={transcriptEndRef} />
                </div>
              </section>

              <section className="interview-card coming-up-card">
                <div className="card-title-row">
                  <h3>Coming up</h3>
                </div>
                {upcomingTopics.length === 0 ? (
                  <p className="coming-up-empty">Final question — submit or skip to view your report.</p>
                ) : (
                  <ul className="coming-up-list">
                    {upcomingTopics.map((topic, index) => (
                      <li key={topic}>
                        <span className="coming-index">{questionIndex + 2 + index}</span>
                        <span>{topic}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        )}

        {screen === 'report' && activeReport && (
          <div className="report-grid">
            <div className="interview-col">
              <section className="interview-card overall-score-card">
                <ScoreDonut score={activeReport.overallScore} />
                <div className="overall-verdict">
                  <span className="card-kicker">OVERALL VERDICT</span>
                  <h2>{activeReport.answerCount === 0
                    ? 'Not enough answers to evaluate'
                    : activeReport.overallScore >= 80
                      ? 'Interview ready'
                      : activeReport.overallScore >= 65
                        ? 'On track'
                        : 'Needs targeted practice'}</h2>
                  <p>{activeReport.verdict}</p>
                </div>
              </section>

              <section className="interview-card breakdown-card">
                <div className="card-title-row">
                  <h3>Skill breakdown</h3>
                </div>
                <div className="skills-list">
                  {(activeReport.skills || []).map((skill) => (
                    <div key={skill.label} className="skill-bar-row">
                      <div className="skill-bar-meta">
                        <span>{skill.label}</span>
                        <strong>{skill.score}%</strong>
                      </div>
                      <div className="skill-bar-track" aria-hidden="true">
                        <span style={{ width: `${skill.score}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <div className="interview-col">
              {activeReport.answerCount === 0 ? (
                <section className="interview-card feedback-list-card">
                  <p>{activeReport.allQuestionsSkipped
                    ? 'You skipped all questions. Submit answers to receive a meaningful skill assessment.'
                    : 'No answers were submitted. Submit answers to receive a meaningful skill assessment.'}</p>
                </section>
              ) : (
                <>
                  <section className="interview-card feedback-list-card">
                    <div className="card-title-row">
                      <h3>Where you lacked</h3>
                    </div>
                    <ul className="report-points">
                      {(activeReport.lacked || []).slice(0, 3).map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </section>

                  <section className="interview-card feedback-list-card">
                    <div className="card-title-row">
                      <h3>How to improve</h3>
                    </div>
                    <ol className="report-steps">
                      {(activeReport.improvements || []).slice(0, 3).map((step, index) => (
                        <li key={index}>{step}</li>
                      ))}
                    </ol>
                  </section>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={confirmEndOpen}
        title={confirmExitAction === 'report' ? 'End interview?' : 'Start a new conversation?'}
        message={
          confirmExitAction === 'report'
            ? 'Finish now and generate your Interview Report from the answers given so far?'
            : 'Leave the current interview and start a new conversation? Your current answers will not be reported.'
        }
        confirmLabel={confirmExitAction === 'report' ? 'End & view report' : 'Leave & continue'}
        onConfirm={() => {
          setConfirmEndOpen(false)
          if (confirmExitAction === 'report') {
            finishInterviewToReport(transcript)
          } else {
            setIsRecording(false)
            setScreen('home')
            onExitLive?.()
            onNewConversation?.()
          }
        }}
        onCancel={() => setConfirmEndOpen(false)}
      />
    </main>
  )
}

export default InterviewPrep
