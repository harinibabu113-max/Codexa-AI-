import assert from 'node:assert/strict'
import test from 'node:test'
import {
  canPracticeInterviewReport,
  computeReadinessStats,
  evaluateSubmittedAnswers,
  generateInterviewReport,
  getSubmittedInterviewAnswers,
  SKILL_LABELS,
  validateInterviewEvaluations
} from './interviewMock.js'

function makeTranscript(answeredIndexes) {
  return Array.from({ length: 8 }, (_, questionIndex) => [
    {
      speaker: 'interviewer',
      questionIndex,
      text: `Question ${questionIndex + 1}`,
      topic: `Topic ${questionIndex + 1}`
    },
    {
      speaker: 'user',
      questionIndex,
      text: answeredIndexes.includes(questionIndex) ? `Answer ${questionIndex + 1}` : '(Skipped)',
      skipped: !answeredIndexes.includes(questionIndex)
    }
  ]).flat()
}

function makeEvaluation(answer, relevantSkill = SKILL_LABELS[0]) {
  return {
    questionIndex: answer.questionIndex,
    technicalCorrectness: 75,
    problemSolving: 60,
    explanationQuality: 90,
    relevantSkill,
    strengths: ['Supported strength'],
    weaknesses: ['Supported weakness'],
    improvement: 'Supported improvement'
  }
}

function reportFor(answeredIndexes) {
  const answers = getSubmittedInterviewAnswers(makeTranscript(answeredIndexes))
  const evaluations = answers.map((answer) => makeEvaluation(answer))
  return { answers, report: generateInterviewReport({ role: 'Python Developer', round: 'Technical', durationSeconds: 30, evaluations }) }
}

test('all skipped questions produce zero scores and no evaluation feedback', () => {
  const answers = getSubmittedInterviewAnswers(makeTranscript([]))
  const report = generateInterviewReport({
    role: 'Python Developer',
    round: 'Technical',
    durationSeconds: 10,
    evaluations: [],
    skippedCount: 8
  })

  assert.equal(answers.length, 0)
  assert.equal(report.overallScore, 0)
  assert.deepEqual(report.skills.map((skill) => skill.score), [0, 0, 0, 0, 0])
  assert.equal(report.verdict, 'Not enough answers to evaluate')
  assert.equal(report.allQuestionsSkipped, true)
  assert.deepEqual(report.strengths, [])
  assert.deepEqual(report.lacked, [])
  assert.deepEqual(report.improvements, [])
})

test('only submitted answers are included for 1, 4, and 8 answered questions', () => {
  for (const answeredIndexes of [[2], [0, 2, 4, 6], [0, 1, 2, 3, 4, 5, 6, 7]]) {
    const { answers, report } = reportFor(answeredIndexes)
    assert.equal(answers.length, answeredIndexes.length)
    assert.deepEqual(answers.map((answer) => answer.questionIndex), answeredIndexes)
    assert.equal(report.answerCount, answeredIndexes.length)
    assert.equal(report.overallScore, 75)
  }
})

test('empty, null, whitespace, and skipped transcript answers are excluded', () => {
  const transcript = [
    { speaker: 'interviewer', questionIndex: 0, text: 'Question', topic: 'Topic' },
    { speaker: 'user', questionIndex: 0, text: null },
    { speaker: 'interviewer', questionIndex: 1, text: 'Question 2', topic: 'Topic 2' },
    { speaker: 'user', questionIndex: 1, text: '  \t ' },
    { speaker: 'interviewer', questionIndex: 2, text: 'Question 3', topic: 'Topic 3' },
    { speaker: 'user', questionIndex: 2, text: 'Ignored', skipped: true }
  ]

  assert.deepEqual(getSubmittedInterviewAnswers(transcript), [])
})

test('skill scores use only Gemini evaluations mapped to that skill', () => {
  const { answers } = reportFor([0, 1])
  const evaluations = [
    makeEvaluation(answers[0], SKILL_LABELS[0]),
    { ...makeEvaluation(answers[1], SKILL_LABELS[1]), technicalCorrectness: 30, problemSolving: 30, explanationQuality: 30 }
  ]
  const report = generateInterviewReport({ role: 'Python Developer', round: 'Technical', durationSeconds: 10, evaluations })

  assert.equal(report.overallScore, 53)
  assert.equal(report.skills.find((skill) => skill.label === SKILL_LABELS[0]).score, 75)
  assert.equal(report.skills.find((skill) => skill.label === SKILL_LABELS[1]).score, 30)
  assert.equal(report.skills.find((skill) => skill.label === SKILL_LABELS[2]).score, 0)
})

test('invalid or incomplete Gemini evaluations are rejected', () => {
  const answers = getSubmittedInterviewAnswers(makeTranscript([0, 1]))
  assert.throws(() => validateInterviewEvaluations([makeEvaluation(answers[0])], answers), /incomplete/)
  assert.throws(() => validateInterviewEvaluations([
    { ...makeEvaluation(answers[0]), technicalCorrectness: 101 },
    makeEvaluation(answers[1])
  ], answers), /invalid/)
})

test('Gemini API failures are surfaced instead of producing a report score', async () => {
  const answers = getSubmittedInterviewAnswers(makeTranscript([0]))
  await assert.rejects(
    evaluateSubmittedAnswers({
      role: 'Python Developer',
      round: 'Technical',
      answers,
      fetchImpl: async () => ({
        ok: false,
        json: async () => ({ error: 'Gemini evaluation unavailable.' })
      })
    }),
    /Gemini evaluation unavailable/
  )
})

test('saved mock reports are not reused for readiness or practice recommendations', () => {
  const readiness = computeReadinessStats([{ overallScore: 34, skills: [{ label: 'Problem solving', score: 32 }] }])
  assert.equal(canPracticeInterviewReport({ answerCount: 0, evaluationSource: 'none' }), false)
  assert.equal(canPracticeInterviewReport({ answerCount: 1, evaluationSource: 'gemini' }), true)
  assert.equal(canPracticeInterviewReport({ answerCount: 1 }), false)
  assert.equal(readiness.readinessScore, 0)
  assert.equal(readiness.weakestTopic, 'Complete an interview first')
  assert.match(readiness.weakestNote, /at least one answer/)
})
