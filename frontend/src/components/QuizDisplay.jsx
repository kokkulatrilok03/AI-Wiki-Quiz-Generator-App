import React, { useState } from 'react'

export default function QuizDisplay({ quiz }) {
  const [mode, setMode] = useState('view') // 'view' or 'quiz'
  const [answers, setAnswers] = useState({}) // { questionIndex: selectedAnswer }
  const [showResults, setShowResults] = useState(false)

  if (!quiz) return null

  // Group questions by section
  const groupQuestionsBySection = () => {
    const grouped = {}
    const noSection = []
    
    quiz.questions?.forEach((q, idx) => {
      const section = q.section || 'General'
      if (!grouped[section]) {
        grouped[section] = []
      }
      grouped[section].push({ ...q, originalIndex: idx })
    })
    
    return grouped
  }

  const groupedQuestions = groupQuestionsBySection()
  const sections = quiz.sections || Object.keys(groupedQuestions)

  const handleAnswerSelect = (questionIndex, answer) => {
    if (showResults) return
    setAnswers({ ...answers, [questionIndex]: answer })
  }

  const calculateScore = () => {
    let correct = 0
    let total = quiz.questions?.length || 0
    
    quiz.questions?.forEach((q, idx) => {
      if (answers[idx] === q.answer) {
        correct++
      }
    })
    
    return { correct, total, percentage: Math.round((correct / total) * 100) }
  }

  const handleSubmit = () => {
    setShowResults(true)
  }

  const handleReset = () => {
    setAnswers({})
    setShowResults(false)
    setMode('view')
  }

  const score = showResults ? calculateScore() : null

  return (
    <div className="space-y-4">
      <div className="rounded-lg border bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="mb-2 text-2xl font-semibold">{quiz.title}</h2>
            <p className="text-neutral-700">{quiz.summary}</p>
            {quiz.key_entities && (
              <div className="mt-3 space-y-1 text-sm text-neutral-700">
                {quiz.key_entities.people?.length > 0 && (
                  <div>
                    <span className="font-medium">People:</span>
                    <span> {quiz.key_entities.people.join(', ')}</span>
                  </div>
                )}
                {quiz.key_entities.organizations?.length > 0 && (
                  <div>
                    <span className="font-medium">Organizations:</span>
                    <span> {quiz.key_entities.organizations.join(', ')}</span>
                  </div>
                )}
                {quiz.key_entities.locations?.length > 0 && (
                  <div>
                    <span className="font-medium">Locations:</span>
                    <span> {quiz.key_entities.locations.join(', ')}</span>
                  </div>
                )}
              </div>
            )}
            {quiz.related_topics?.length ? (
              <div className="mt-3 text-sm text-neutral-700">
                <span className="font-medium">Related topics:</span>
                <span> {quiz.related_topics.join(', ')}</span>
              </div>
            ) : null}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setMode('view')
                setShowResults(false)
                setAnswers({})
              }}
              className={`rounded-md px-4 py-2 text-sm ${
                mode === 'view'
                  ? 'bg-neutral-900 text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              View
            </button>
            <button
              onClick={() => {
                setMode('quiz')
                setShowResults(false)
                setAnswers({})
              }}
              className={`rounded-md px-4 py-2 text-sm ${
                mode === 'quiz'
                  ? 'bg-neutral-900 text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              Take Quiz
            </button>
          </div>
        </div>
      </div>

      {mode === 'quiz' && !showResults && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
          <p className="text-sm text-blue-800">
            Select your answers below. Click "Submit Quiz" when you're done.
          </p>
          <div className="mt-2 text-sm text-blue-700">
            Progress: {Object.keys(answers).length} / {quiz.questions?.length || 0} answered
          </div>
        </div>
      )}

      {mode === 'quiz' && showResults && score && (
        <div className={`rounded-lg border p-5 shadow-sm ${
          score.percentage >= 80
            ? 'border-green-200 bg-green-50'
            : score.percentage >= 60
            ? 'border-yellow-200 bg-yellow-50'
            : 'border-red-200 bg-red-50'
        }`}>
          <h3 className="mb-2 text-xl font-semibold">Quiz Results</h3>
          <div className="text-3xl font-bold">
            {score.correct} / {score.total}
          </div>
          <div className="text-lg font-medium">
            {score.percentage}% Correct
          </div>
          <button
            onClick={handleReset}
            className="mt-4 rounded-md bg-neutral-900 px-4 py-2 text-sm text-white hover:bg-neutral-800"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Section-wise question display */}
      <div className="space-y-6">
        {sections.map((sectionName) => {
          const sectionQuestions = groupedQuestions[sectionName] || []
          if (sectionQuestions.length === 0) return null

          return (
            <div key={sectionName} className="space-y-4">
              <h3 className="text-lg font-semibold text-neutral-800 border-b pb-2">
                {sectionName}
              </h3>
              {sectionQuestions.map((q, localIdx) => {
                const globalIdx = q.originalIndex
                const userAnswer = answers[globalIdx]
                const isCorrect = userAnswer === q.answer
                const showAnswer = mode === 'view' || showResults

                return (
                  <div
                    key={globalIdx}
                    className={`rounded-lg border bg-white p-5 shadow-sm ${
                      showResults
                        ? isCorrect
                          ? 'border-green-300 bg-green-50'
                          : 'border-red-300 bg-red-50'
                        : ''
                    }`}
                  >
                    <h4 className="mb-3 font-medium">
                      Q{globalIdx + 1}. {q.question}
                    </h4>
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {q.options?.map((opt, i) => {
                        const isSelected = userAnswer === opt
                        const isCorrectAnswer = opt === q.answer
                        let className = 'rounded border px-3 py-2 cursor-pointer transition-colors'

                        if (mode === 'quiz' && !showResults) {
                          className += isSelected
                            ? ' border-blue-500 bg-blue-100'
                            : ' bg-neutral-50 hover:bg-neutral-100'
                        } else if (showResults) {
                          if (isCorrectAnswer) {
                            className += ' border-green-500 bg-green-100 font-medium'
                          } else if (isSelected && !isCorrectAnswer) {
                            className += ' border-red-500 bg-red-100'
                          } else {
                            className += ' bg-neutral-50'
                          }
                        } else {
                          className += ' bg-neutral-50'
                        }

                        return (
                          <li
                            key={i}
                            onClick={() => mode === 'quiz' && !showResults && handleAnswerSelect(globalIdx, opt)}
                            className={className}
                          >
                            {opt}
                            {showResults && isCorrectAnswer && (
                              <span className="ml-2 text-green-700">✓</span>
                            )}
                            {showResults && isSelected && !isCorrectAnswer && (
                              <span className="ml-2 text-red-700">✗</span>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                    {showAnswer && (
                      <>
                        <div className={`mt-3 text-sm ${
                          showResults
                            ? isCorrect
                              ? 'text-green-700 font-medium'
                              : 'text-red-700 font-medium'
                            : 'text-emerald-700'
                        }`}>
                          {showResults ? (
                            isCorrect ? '✓ Correct!' : `✗ Incorrect. Correct answer: ${q.answer}`
                          ) : (
                            `Answer: ${q.answer}`
                          )}
                        </div>
                        {q.explanation ? (
                          <div className="mt-1 text-sm text-neutral-700">
                            Explanation: {q.explanation}
                          </div>
                        ) : null}
                      </>
                    )}
                    {q.difficulty ? (
                      <div className="mt-1 text-xs uppercase tracking-wide text-neutral-500">
                        Difficulty: {q.difficulty}
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>

      {mode === 'quiz' && !showResults && (
        <div className="flex justify-end">
          <button
            onClick={handleSubmit}
            disabled={Object.keys(answers).length === 0}
            className="rounded-md bg-neutral-900 px-6 py-2 text-white hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Submit Quiz
          </button>
        </div>
      )}
    </div>
  )
}
