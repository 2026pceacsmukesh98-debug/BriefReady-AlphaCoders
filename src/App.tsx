import { useState } from 'react'
import './App.css'

type Status = 'Confirmed' | 'Unclear' | 'Missing' | 'Excluded'

type Finding = {
  id: string
  label: string
  status: Status
  quote: string
  question?: string
}

const sampleRequest =
  'Hi, we need a modern website for our bakery quickly. It should have a home page, a menu page and a contact form. We will send the photos. Keep it simple. We would like it live before our Diwali sale.'

const featurePatterns = [
  { label: 'Website', pattern: /\bwebsite\b/i },
  { label: 'Home page', pattern: /\bhome\s?page\b/i },
  { label: 'Menu page', pattern: /\bmenu\s?page\b/i },
  { label: 'Contact form', pattern: /\bcontact\s?form\b/i },
  { label: 'Blog', pattern: /\bblog\b/i },
  { label: 'Online payment', pattern: /\bonline\s?payment\b/i },
  { label: 'Login', pattern: /\blogin\b/i },
  { label: 'Dashboard', pattern: /\bdashboard\b/i },
  { label: 'Booking', pattern: /\bbooking\b/i },
  { label: 'Mobile app', pattern: /\bmobile\s?app\b/i },
]

const vaguePatterns = [
  { label: 'Visual style', pattern: /\bmodern\b/i, question: 'What visual style do you want? Can you share references?' },
  { label: 'Complexity', pattern: /\bsimple\b/i, question: 'What exactly should be kept simple?' },
  { label: 'Delivery speed', pattern: /\bquickly\b|\basap\b/i, question: 'What is the exact delivery date?' },
  { label: 'Design quality', pattern: /\bbeautiful\b|\bnice\b|\bprofessional\b/i, question: 'Can you share examples of your preferred design?' },
  { label: 'Usability', pattern: /\buser-friendly\b/i, question: 'Who are the intended users and what tasks must be easy?' },
  { label: 'Relative deadline', pattern: /\bnext week\b|\bnext month\b|\bbefore our [^.!,;]+/i, question: 'What is the exact deadline date?' },
  { label: 'Uncertain requirement', pattern: /\bmaybe\b|\bif possible\b|\bsomething like\b/i, question: 'Should this be included as a definite requirement?' },
]

const checklist = [
  { label: 'Scope and pages', pattern: /\bpage\b|\bpages\b|\bscope\b/i, question: 'What is the complete list of pages or deliverables?' },
  { label: 'Required features', pattern: /\bform\b|\blogin\b|\bpayment\b|\bbooking\b|\bfeatures?\b/i, question: 'Which features are required?' },
  { label: 'Exact deadline', pattern: /\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b|\b\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{4}\b/i, question: 'What is the exact delivery date?' },
  { label: 'Definition of done', pattern: /\bacceptance criteria\b|\bdefinition of done\b|\bfinished when\b/i, question: 'What must be true for you to accept the finished project?' },
  { label: 'Budget', pattern: /\bbudget\b|\b₹\s?\d|\bRs\.?\s?\d/i, question: 'What is your budget range?' },
  { label: 'Content provider', pattern: /\bphotos?\b|\bcontent\b|\btext\b|\bcopywriting\b/i, question: 'Who will provide the written content and images?' },
  { label: 'Hosting', pattern: /\bhosting\b|\bhosted\b/i, question: 'Who will provide hosting?' },
  { label: 'Domain', pattern: /\bdomain\b/i, question: 'Do you already have a domain name?' },
  { label: 'Approval owner', pattern: /\bapproval\b|\bapprover\b|\bsign.off\b/i, question: 'Who will approve the final work?' },
]

function analyse(text: string): Finding[] {
  const results: Finding[] = []
  let counter = 0

  function add(
    label: string,
    status: Status,
    quote = '',
    question = ''
  ) {
    results.push({
      id: String(++counter),
      label,
      status,
      quote,
      question,
    })
  }

  // Match exact phrases from the original input.
  for (const feature of featurePatterns) {
    const match = feature.pattern.exec(text)

    if (!match) continue

    const start = match.index
    const prefix = text.slice(Math.max(0, start - 45), start)

    const negated =
      /\b(?:do not|don't|does not|doesn't|no|without|not required|not needed)\s+(?:(?:need|want|require|include|have)\s+)?(?:an?\s+)?$/i.test(prefix)

    add(
      feature.label,
      negated ? 'Excluded' : 'Confirmed',
      match[0]
    )
  }

  // Identify vague language.
  for (const item of vaguePatterns) {
    const match = item.pattern.exec(text)

    if (match) {
      add(item.label, 'Unclear', match[0], item.question)
    }
  }

  // Detect conflicting page counts.
  const pageCounts = [
    ...text.matchAll(/\b(\d+)\s+pages?\b/gi),
  ]

  const distinctCounts = [
    ...new Set(pageCounts.map((match) => match[1])),
  ]

  if (distinctCounts.length > 1) {
    add(
      'Conflicting page count',
      'Unclear',
      pageCounts.map((match) => match[0]).join(' | '),
      'How many pages are required in the final website?'
    )
  }

  // Check for missing decisions.
  const isWebsite = /\bwebsite\b|\bweb\s?app\b/i.test(text)

  for (const item of checklist) {
    if (!isWebsite && ['Hosting', 'Domain'].includes(item.label)) {
      continue
    }

    if (!item.pattern.test(text)) {
      add(item.label, 'Missing', '', item.question)
    }
  }

  if (results.length === 0) {
    add(
      'Project details',
      'Missing',
      '',
      'Please describe the project, required features and expected outcome.'
    )
  }

  return results
}

function App() {
  const [request, setRequest] = useState('')
  const [findings, setFindings] = useState<Finding[]>([])
  const [analysed, setAnalysed] = useState(false)
  const [error, setError] = useState('')
  const [brief, setBrief] = useState('')
  const [completed, setCompleted] = useState<string[]>([])
  const [copyMessage, setCopyMessage] = useState('')

  function runAnalysis() {
    if (!request.trim()) {
      setError('Please enter a project request first.')
      setAnalysed(false)
      return
    }

    if (request.length > 10000) {
      setError('Request must be under 10,000 characters.')
      return
    }

    const output = analyse(request)

    setFindings(output)
    setCompleted([])
    setAnalysed(true)
    setError('')
    setCopyMessage('')

    const confirmed = output.filter(
      (item) => item.status === 'Confirmed'
    )

    const excluded = output.filter(
      (item) => item.status === 'Excluded'
    )

    setBrief(
      [
        'PROJECT BRIEF',
        '',
        'Confirmed requirements:',
        ...confirmed.map((item) => `- ${item.label}`),
        '',
        'Explicit exclusions:',
        ...excluded.map((item) => `- ${item.label}`),
        '',
        'Open decisions:',
        ...output
          .filter(
            (item) =>
              item.status === 'Missing' ||
              item.status === 'Unclear'
          )
          .map((item) => `- ${item.label}: To be confirmed`),
        '',
        'Note: This is a draft. Confirm open items with the client.',
      ].join('\n')
    )
  }

  function updateFinding(id: string, label: string) {
    setFindings((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, label } : item
      )
    )
  }

  async function copyText(text: string, name: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopyMessage(`${name} copied successfully!`)
    } catch {
      setCopyMessage('Copy failed. Please select and copy manually.')
    }
  }

  const confirmed = findings.filter(
    (item) => item.status === 'Confirmed'
  )

  const unclear = findings.filter(
    (item) => item.status === 'Unclear'
  )

  const missing = findings.filter(
    (item) => item.status === 'Missing'
  )

  const excluded = findings.filter(
    (item) => item.status === 'Excluded'
  )

  const questions = [
    ...new Set(
      findings
        .filter((item) => item.question)
        .map((item) => item.question as string)
    ),
  ].slice(0, 8)

  const deliverables = confirmed.filter(
    (item) =>
      /page|form|blog|payment|login|dashboard|booking|app/i.test(
        item.label
      )
  )

  function renderFindings(items: Finding[]) {
    if (items.length === 0) {
      return <p>No items detected.</p>
    }

    return items.map((item) => (
      <div key={item.id} style={{ marginBottom: 16 }}>
        <input
          aria-label={`Edit ${item.label}`}
          value={item.label}
          onChange={(event) =>
            updateFinding(item.id, event.target.value)
          }
          style={{
            width: '100%',
            padding: 9,
            border: '1px solid #cbd5e1',
            borderRadius: 7,
            fontSize: 15,
          }}
        />

        {item.quote && (
          <p style={{ fontSize: 13, color: '#475569' }}>
            Source quote: <strong>"{item.quote}"</strong>
          </p>
        )}

        {!item.quote && (
          <p style={{ fontSize: 13, color: '#64748b' }}>
            No source quote. To be confirmed.
          </p>
        )}
      </div>
    ))
  }

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>BriefReady</h1>
          <p>Turn unclear project requests into clear requirements.</p>
        </div>
        <span className="badge">AlphaCoders</span>
      </header>

      <main className="container">
        <section className="card">
          <h2>Client Project Request</h2>
          <p>Paste the client's project requirements below.</p>

          <textarea
            value={request}
            onChange={(event) => {
              setRequest(event.target.value)
              setAnalysed(false)
            }}
            placeholder="Example: We need a modern website quickly..."
            rows={7}
            maxLength={10000}
          />

          <div className="actions">
            <button
              className="secondary"
              onClick={() => {
                setRequest(sampleRequest)
                setAnalysed(false)
              }}
            >
              Try Sample
            </button>

            <button className="primary" onClick={runAnalysis}>
              Analyse Requirements
            </button>
          </div>

          {error && <p className="error">{error}</p>}
        </section>

        {analysed && (
          <>
            <section className="results">
              <div className="card confirmed">
                <h2>✅ Confirmed</h2>
                {renderFindings(confirmed)}
              </div>

              <div className="card unclear">
                <h2>⚠️ Unclear</h2>
                {renderFindings(unclear)}
              </div>

              <div className="card missing">
                <h2>❌ Missing</h2>
                {renderFindings(missing)}
              </div>
            </section>

            <section className="card">
              <h2>🚫 Explicitly Excluded</h2>
              {renderFindings(excluded)}
            </section>

            <section className="card">
              <h2>📝 Editable Project Brief</h2>

              <textarea
                value={brief}
                onChange={(event) => setBrief(event.target.value)}
                rows={14}
              />

              <div className="actions">
                <button
                  className="primary"
                  onClick={() => copyText(brief, 'Brief')}
                >
                  Copy Brief
                </button>
              </div>
            </section>

            <section className="card">
              <h2>📋 Deliverables Checklist</h2>

              {deliverables.length === 0 && (
                <p>No deliverables identified.</p>
              )}

              {deliverables.map((item) => (
                <label
                  key={item.id}
                  style={{ display: 'block', marginBottom: 12 }}
                >
                  <input
                    type="checkbox"
                    checked={completed.includes(item.id)}
                    onChange={(event) => {
                      setCompleted((previous) =>
                        event.target.checked
                          ? [...previous, item.id]
                          : previous.filter((id) => id !== item.id)
                      )
                    }}
                  />
                  {' '}
                  {item.label}
                </label>
              ))}

              <button
                className="primary"
                onClick={() =>
                  copyText(
                    deliverables
                      .map(
                        (item) =>
                          `${completed.includes(item.id) ? '[x]' : '[ ]'} ${item.label}`
                      )
                      .join('\n'),
                    'Checklist'
                  )
                }
              >
                Copy Checklist
              </button>
            </section>

            <section className="card">
              <h2>💬 Questions for the Client</h2>

              {questions.length === 0 ? (
                <p>No questions generated.</p>
              ) : (
                <ol>
                  {questions.map((question) => (
                    <li key={question}>{question}</li>
                  ))}
                </ol>
              )}

              <button
                className="primary"
                onClick={() =>
                  copyText(
                    questions
                      .map((question, index) => `${index + 1}. ${question}`)
                      .join('\n'),
                    'Questions'
                  )
                }
              >
                Copy Questions
              </button>
            </section>

            {copyMessage && (
              <p role="status" style={{ color: '#166534' }}>
                {copyMessage}
              </p>
            )}
          </>
        )}
      </main>

      <footer>
        BriefReady © 2026 | Built by Team AlphaCoders
      </footer>
    </div>
  )
}

export default App