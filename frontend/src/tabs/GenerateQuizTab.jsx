import React, { useState, useEffect } from 'react'
import { validateUrl, generateQuiz, fetchQuizById } from '../services/api'
import QuizDisplay from '../components/QuizDisplay'

export default function GenerateQuizTab() {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [validating, setValidating] = useState(false)
  const [error, setError] = useState('')
  const [quiz, setQuiz] = useState(null)
  const [urlPreview, setUrlPreview] = useState(null) // { title, exists, existing_id }

  // Debounced URL validation
  useEffect(() => {
    if (!url || !/^https?:\/\//i.test(url)) {
      setUrlPreview(null)
      return
    }

    const timeoutId = setTimeout(async () => {
      setValidating(true)
      setError('')
      try {
        const preview = await validateUrl(url)
        setUrlPreview(preview)
        if (preview.exists) {
          // If quiz already exists, offer to load it
          setError('')
        }
      } catch (err) {
        setUrlPreview(null)
        // Don't show error for validation, only for generation
      } finally {
        setValidating(false)
      }
    }, 800) // Wait 800ms after user stops typing

    return () => clearTimeout(timeoutId)
  }, [url])

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setQuiz(null)
    if (!/^https?:\/\//i.test(url)) {
      setError('Enter a valid URL')
      return
    }

    // If quiz exists, load it directly
    if (urlPreview?.exists && urlPreview.existing_id) {
      setLoading(true)
      try {
        const data = await fetchQuizById(urlPreview.existing_id)
        setQuiz(data)
      } catch (err) {
        setError(err?.response?.data?.detail || 'Failed to load existing quiz')
      } finally {
        setLoading(false)
      }
      return
    }

    setLoading(true)
    try {
      const data = await generateQuiz(url)
      setQuiz(data)
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to generate quiz')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
        <div className="flex-1 space-y-2">
          <input
            className="w-full rounded border px-3 py-2 outline-none focus:ring"
            type="url"
            placeholder="Paste Wikipedia URL..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          {validating && (
            <div className="text-xs text-neutral-500">Validating URL...</div>
          )}
          {urlPreview && !validating && (
            <div className={`rounded border p-2 text-sm ${
              urlPreview.exists
                ? 'border-blue-200 bg-blue-50'
                : 'border-green-200 bg-green-50'
            }`}>
              <div className="font-medium">
                {urlPreview.exists ? '✓ Quiz already exists' : '✓ Valid article'}
              </div>
              <div className="text-neutral-700">{urlPreview.title}</div>
              {urlPreview.exists && (
                <div className="mt-1 text-xs text-neutral-600">
                  Click "Generate Quiz" to load the existing quiz
                </div>
              )}
            </div>
          )}
        </div>
        <button
          disabled={loading || validating}
          className="rounded bg-neutral-900 px-4 py-2 text-white hover:bg-neutral-800 disabled:opacity-50"
        >
          {loading ? 'Generating…' : 'Generate Quiz'}
        </button>
      </form>
      {error && <div className="rounded border border-red-200 bg-red-50 p-3 text-red-700">{error}</div>}
      {loading && !urlPreview?.exists && (
        <div className="animate-pulse rounded-lg border bg-white p-5 text-neutral-500">
          Generating quiz…
        </div>
      )}
      {quiz && <QuizDisplay quiz={quiz} />}
    </div>
  )
}
