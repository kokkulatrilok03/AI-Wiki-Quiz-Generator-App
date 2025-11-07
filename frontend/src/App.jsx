import React, { useState } from 'react'
import './index.css'
import GenerateQuizTab from './tabs/GenerateQuizTab'
import HistoryTab from './tabs/HistoryTab'

export default function App() {
  const [tab, setTab] = useState('generate')
  return (
    <div className="mx-auto min-h-full max-w-5xl p-4 sm:p-8">
      <header className="mb-6">
        <h1 className="text-3xl font-bold">AI Wiki Quiz Generator</h1>
        <p className="text-neutral-600">Paste a Wikipedia URL to generate a quiz with Gemini.</p>
      </header>

      <div className="mb-6 inline-flex rounded-lg border bg-white p-1 shadow-sm">
        <button
          className={`rounded-md px-4 py-2 text-sm ${tab==='generate' ? 'bg-neutral-900 text-white' : 'hover:bg-neutral-100'}`}
          onClick={() => setTab('generate')}
        >Generate Quiz</button>
        <button
          className={`rounded-md px-4 py-2 text-sm ${tab==='history' ? 'bg-neutral-900 text-white' : 'hover:bg-neutral-100'}`}
          onClick={() => setTab('history')}
        >History</button>
      </div>

      <main className="transition-all">
        {tab === 'generate' ? <GenerateQuizTab /> : <HistoryTab />}
      </main>
    </div>
  )
}


