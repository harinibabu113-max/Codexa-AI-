export const INTERVIEW_ROLES = [
  'Python Developer',
  'Web Developer',
  'Data Analyst',
  'Java Developer'
]

export const INTERVIEW_ROUNDS = ['Technical', 'HR / Behavioral', 'Mixed']

export const SKILL_LABELS = [
  'Technical fundamentals',
  'Problem solving',
  'Data structures',
  'Communication',
  'System design'
]

const TECHNICAL_BANK = {
  'Python Developer': [
    { topic: 'Lists, tuples & mutability', question: 'What is the difference between a list and a tuple in Python, and when would you pick each?' },
    { topic: 'Dictionaries & hash lookup', question: 'How does a Python dictionary achieve O(1) average lookup, and what happens on hash collisions?' },
    { topic: 'Generators & memory', question: 'Explain how a generator function using yield differs from returning a full list.' },
    { topic: 'Decorators & closures', question: 'How do decorators work under the hood in Python, and where have you used one?' },
    { topic: 'Algorithmic problem solving', question: 'Given an array of integers and a target, how would you find two numbers that add up to the target efficiently?' },
    { topic: 'Error handling & context managers', question: 'Why should you use a with statement when opening files or database connections?' },
    { topic: 'Concurrency & the GIL', question: 'What is the Python GIL, and when would you choose multiprocessing over threading?' },
    { topic: 'API & service design', question: 'How would you design a rate-limited Python REST endpoint that handles burst traffic gracefully?' }
  ],
  'Web Developer': [
    { topic: 'Event loop & async JS', question: 'How does the JavaScript event loop handle microtasks like Promises compared to macrotasks like setTimeout?' },
    { topic: 'DOM & state management', question: 'Why do modern frameworks prefer a declarative state model over manual DOM mutations?' },
    { topic: 'Closures & scoping', question: 'What is a closure in JavaScript, and how can it help encapsulate state?' },
    { topic: 'Browser rendering & CSS', question: 'What causes layout thrashing in the browser, and how do you keep animations smooth?' },
    { topic: 'Array & map algorithms', question: 'How would you deduplicate a large array of objects by id in linear time?' },
    { topic: 'HTTP & caching', question: 'Explain the difference between Cache-Control headers and ETags when optimizing a web app.' },
    { topic: 'Web security basics', question: 'How do XSS and CSRF attacks differ, and what defenses prevent each?' },
    { topic: 'Frontend system design', question: 'How would you architect a real-time collaborative editor or live feed for thousands of users?' }
  ],
  'Data Analyst': [
    { topic: 'SQL joins & aggregation', question: 'Explain the difference between INNER JOIN, LEFT JOIN, and a window function like ROW_NUMBER().' },
    { topic: 'Data cleaning', question: 'How do you decide whether to drop, impute, or flag missing values in a dataset?' },
    { topic: 'Python & Pandas indexing', question: 'Why is vectorized Pandas filtering faster than iterating row by row with iterrows()?' },
    { topic: 'Grouping & metrics', question: 'How would you write a query to find the top 3 products by revenue in each category?' },
    { topic: 'Data structures for analytics', question: 'When analyzing streaming events, what data structure helps track unique users or moving averages?' },
    { topic: 'Statistical thinking', question: 'When is median a better summary metric than mean, and how do outliers affect both?' },
    { topic: 'A/B testing', question: 'What checks do you run before declaring an A/B test result statistically significant?' },
    { topic: 'Dashboard & pipeline design', question: 'How would you design a daily analytics pipeline so leadership dashboards load in under 2 seconds?' }
  ],
  'Java Developer': [
    { topic: 'OOP & interfaces', question: 'When would you choose an interface over an abstract class in Java?' },
    { topic: 'Collections & HashMap', question: 'Why must equals() and hashCode() stay consistent when using objects as HashMap keys?' },
    { topic: 'Memory & garbage collection', question: 'What is the difference between the Java stack and heap, and how does garbage collection reclaim objects?' },
    { topic: 'Exceptions & streams', question: 'Compare checked vs unchecked exceptions, and when you prefer Stream pipelines over loops.' },
    { topic: 'DSA & complexity', question: 'How would you detect a cycle in a linked list using constant extra memory?' },
    { topic: 'Concurrency & thread safety', question: 'What is the difference between synchronized, volatile, and ConcurrentHashMap?' },
    { topic: 'JVM & performance', question: 'How do you diagnose a memory leak or slow response time in a running Java service?' },
    { topic: 'Backend architecture', question: 'How would you design a fault-tolerant notification service in Java with retries and dead-letter queues?' }
  ]
}

const BEHAVIORAL_BANK = [
  { topic: 'Project walkthrough', question: 'Tell me about a programming project you built recently. What was your role and the hardest part?' },
  { topic: 'Debugging under pressure', question: 'Describe a stubborn bug that took you hours to track down. How did you isolate the root cause?' },
  { topic: 'Handling feedback', question: 'Tell me about a time you received critical feedback on your code. How did you respond?' },
  { topic: 'Team disagreement', question: 'How have you handled a technical disagreement with a teammate or peer?' },
  { topic: 'Learning fast', question: 'Tell me about a tool or language you had to pick up quickly for a deadline. How did you learn it?' },
  { topic: 'Trade-offs & priorities', question: 'Describe a time you had to choose between shipping quickly and refactoring for quality.' },
  { topic: 'Ownership & mistakes', question: 'Tell me about a mistake you made in code or an assignment and what you changed afterward.' },
  { topic: 'Future growth', question: 'What engineering skill are you intentionally practicing right now, and why does it matter for this role?' }
]

export function getInterviewTopics(role, round) {
  const tech = TECHNICAL_BANK[role] || TECHNICAL_BANK['Python Developer']
  if (round === 'Technical') {
    return tech.map((item) => item.topic)
  }
  if (round === 'HR / Behavioral') {
    return BEHAVIORAL_BANK.map((item) => item.topic)
  }
  // Mixed: alternate technical and behavioral
  return [
    tech[0].topic,
    BEHAVIORAL_BANK[0].topic,
    tech[1].topic,
    tech[4].topic,
    BEHAVIORAL_BANK[1].topic,
    tech[5].topic,
    BEHAVIORAL_BANK[3].topic,
    tech[7].topic
  ]
}

/**
 * Single question-source function for the Live Mock Interview screen.
 * Designed so a real AI endpoint can replace this function later.
 */
export function getNextInterviewQuestion({ role, round, questionIndex, previousAnswer = '', transcript = [] }) {
  const tech = TECHNICAL_BANK[role] || TECHNICAL_BANK['Python Developer']
  const mixedItems = [
    tech[0],
    BEHAVIORAL_BANK[0],
    tech[1],
    tech[4],
    BEHAVIORAL_BANK[1],
    tech[5],
    BEHAVIORAL_BANK[3],
    tech[7]
  ]

  const bank = round === 'Technical' ? tech : round === 'HR / Behavioral' ? BEHAVIORAL_BANK : mixedItems
  const item = bank[questionIndex % bank.length]
  const trimmedPrev = previousAnswer.trim()

  if (questionIndex > 0 && trimmedPrev && trimmedPrev !== '(Skipped)') {
    const words = trimmedPrev.split(/\s+/).length
    if (questionIndex === 2 && words >= 10) {
      return {
        topic: item.topic,
        isFollowUp: true,
        question: `Building on your last point — how would your approach hold up if the input grew 100x? Also, ${item.question.charAt(0).toLowerCase()}${item.question.slice(1)}`
      }
    }
    if (questionIndex === 5 && /\b(cache|hash|map|index|loop|async|thread|sql)\b/i.test(trimmedPrev)) {
      const match = trimmedPrev.match(/\b(cache|hash|map|index|loop|async|thread|sql)\b/i)[1]
      return {
        topic: item.topic,
        isFollowUp: true,
        question: `Earlier you mentioned ${match.toLowerCase()}. What edge case or trade-off comes with that? Next: ${item.question}`
      }
    }
  }

  return {
    topic: item.topic,
    isFollowUp: false,
    question: item.question
  }
}

export function getSubmittedInterviewAnswers(transcript) {
  if (!Array.isArray(transcript)) return []

  let questionNumber = 0
  let currentQuestion = null
  const answers = []

  transcript.forEach((turn) => {
    if (turn?.speaker === 'interviewer') {
      currentQuestion = {
        questionIndex: Number.isInteger(turn.questionIndex) ? turn.questionIndex : questionNumber,
        question: typeof turn.text === 'string' ? turn.text.trim() : '',
        topic: typeof turn.topic === 'string' ? turn.topic.trim() : ''
      }
      questionNumber += 1
      return
    }

    if (turn?.speaker !== 'user') return
    const answer = typeof turn.text === 'string' ? turn.text.trim() : ''
    const skipped = turn.skipped === true || !answer || answer === '(Skipped)'
    if (skipped || !currentQuestion?.question) return

    answers.push({
      questionIndex: Number.isInteger(turn.questionIndex)
        ? turn.questionIndex
        : currentQuestion.questionIndex,
      question: currentQuestion.question,
      topic: currentQuestion.topic,
      answer
    })
  })

  return answers
}

export function validateInterviewEvaluations(evaluations, answers) {
  if (!Array.isArray(evaluations) || !Array.isArray(answers) || evaluations.length !== answers.length) {
    throw new Error('Gemini returned an incomplete interview evaluation. Please try again.')
  }

  const answerIndexes = new Set(answers.map((answer) => answer.questionIndex))
  const evaluatedIndexes = new Set()
  const validScore = (score) => typeof score === 'number' && Number.isFinite(score) && score >= 0 && score <= 100

  evaluations.forEach((evaluation) => {
    if (
      !evaluation ||
      !Number.isInteger(evaluation.questionIndex) ||
      !answerIndexes.has(evaluation.questionIndex) ||
      evaluatedIndexes.has(evaluation.questionIndex) ||
      !validScore(evaluation.technicalCorrectness) ||
      !validScore(evaluation.problemSolving) ||
      !validScore(evaluation.explanationQuality) ||
      !SKILL_LABELS.includes(evaluation.relevantSkill) ||
      !Array.isArray(evaluation.strengths) ||
      !evaluation.strengths.every((item) => typeof item === 'string') ||
      !Array.isArray(evaluation.weaknesses) ||
      !evaluation.weaknesses.every((item) => typeof item === 'string') ||
      typeof evaluation.improvement !== 'string'
    ) {
      throw new Error('Gemini returned invalid interview evaluation data. Please try again.')
    }
    evaluatedIndexes.add(evaluation.questionIndex)
  })

  return evaluations
}

export async function evaluateSubmittedAnswers({ role, round, answers, signal, fetchImpl = fetch }) {
  const response = await fetchImpl('http://127.0.0.1:3001/api/interview/evaluate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role, round, answers }),
    signal
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(result.error || 'Gemini could not evaluate this interview. Please try again.')
  }
  return validateInterviewEvaluations(result.evaluations, answers)
}

export function canPracticeInterviewReport(report) {
  return report?.evaluationSource === 'gemini' &&
    Number.isInteger(report.answerCount) &&
    report.answerCount > 0
}

export function generateInterviewReport({ role, round, durationSeconds, evaluations = [], skippedCount = 0 }) {
  const validEvaluations = validateInterviewEvaluations(
    evaluations,
    evaluations.map((evaluation) => ({ questionIndex: evaluation.questionIndex }))
  )
  const answeredCount = validEvaluations.length
  const skills = SKILL_LABELS.map((label) => {
    const relevantAnswers = validEvaluations.filter((item) => item.relevantSkill === label)
    const score = relevantAnswers.length
      ? relevantAnswers.reduce(
        (sum, item) => sum + item.technicalCorrectness + item.problemSolving + item.explanationQuality,
        0
      ) / (relevantAnswers.length * 3)
      : 0
    return { label, score: Math.round(score) }
  })
  const overallScore = answeredCount
    ? Math.round(validEvaluations.reduce(
      (sum, item) => sum + item.technicalCorrectness + item.problemSolving + item.explanationQuality,
      0
    ) / (answeredCount * 3))
    : 0
  const uniqueText = (values) => [...new Set(values.map((value) => value.trim()).filter(Boolean))]
  const lacked = uniqueText(validEvaluations.flatMap((item) => item.weaknesses))
  const improvements = uniqueText(validEvaluations.map((item) => item.improvement))
  const strengths = uniqueText(validEvaluations.flatMap((item) => item.strengths))
  const verdict = answeredCount
    ? `Gemini evaluated ${answeredCount} submitted answer${answeredCount === 1 ? '' : 's'}.`
    : 'Not enough answers to evaluate'

  return {
    id: `report-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    role,
    round,
    durationSeconds: Math.max(1, Number.isFinite(durationSeconds) ? durationSeconds : 0),
    answerCount: answeredCount,
    skippedCount,
    allQuestionsSkipped: answeredCount === 0 && skippedCount === 8,
    evaluationSource: answeredCount ? 'gemini' : 'none',
    overallScore,
    verdict,
    remark: verdict,
    skills,
    lacked,
    improvements,
    strengths,
    createdAt: new Date().toISOString()
  }
}

export function computeReadinessStats(reports) {
  const evaluatedReports = (Array.isArray(reports) ? reports : []).filter(
    (report) => report?.evaluationSource === 'gemini' && report.answerCount > 0
  )
  if (evaluatedReports.length === 0) {
    return {
      readinessScore: 0,
      improvementLine: 'Complete an interview with at least one answer to unlock readiness insights.',
      weakestTopic: 'Complete an interview first',
      weakestNote: 'Complete an interview with at least one answer before practicing weak areas.'
    }
  }

  const readinessScore = Math.round(
    evaluatedReports.reduce((sum, r) => sum + r.overallScore, 0) / evaluatedReports.length
  )

  const totals = new Map()
  const counts = new Map()
  evaluatedReports.forEach((report) => {
    ;(report.skills || []).forEach((skill) => {
      totals.set(skill.label, (totals.get(skill.label) || 0) + skill.score)
      counts.set(skill.label, (counts.get(skill.label) || 0) + 1)
    })
  })

  let weakestTopic = 'System design'
  let weakestAvg = 101
  totals.forEach((total, label) => {
    const avg = total / (counts.get(label) || 1)
    if (avg < weakestAvg) {
      weakestAvg = avg
      weakestTopic = label
    }
  })

  const improvementLine =
    readinessScore >= 80
      ? `Ready for live interviews — keep sharpening ${weakestTopic.toLowerCase()}.`
      : readinessScore >= 65
        ? `Improving steadily; boosting ${weakestTopic.toLowerCase()} will lift your score past 80.`
        : `Focus on structured explanations and ${weakestTopic.toLowerCase()} fundamentals.`

  const weakestNote = `Average score ${Math.round(weakestAvg)}/100 across your saved reports. Review examples and edge cases next.`

  return {
    readinessScore,
    improvementLine,
    weakestTopic,
    weakestNote
  }
}

export function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function formatReportDownload(report) {
  const lines = [
    `Codexa AI — Interview Report`,
    `Role: ${report.role}`,
    `Round: ${report.round}`,
    `Duration: ${formatDuration(report.durationSeconds)}`,
    `Overall Score: ${report.overallScore}/100`,
    `Verdict: ${report.verdict}`,
    '',
    'Skill Breakdown:',
    ...(report.skills || []).map((s) => `- ${s.label}: ${s.score}/100`),
    '',
    'Where You Lacked:',
    ...(report.lacked || []).map((item, i) => `${i + 1}. ${item}`),
    '',
    'How to Improve:',
    ...(report.improvements || []).map((item, i) => `${i + 1}. ${item}`)
  ]
  return lines.join('\n')
}
