import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

const QUESTIONS = [
  {
    id: 'goal',
    title: 'What are you trying to accomplish right now?',
    multi: true,
    options: [
      'Validate an idea',
      'Get my first users',
      'Grow an existing product',
      'Build an audience',
      'Generate leads',
    ],
  },
  {
    id: 'stage',
    title: 'Which best describes your current situation?',
    multi: false,
    options: [
      'I only have an idea',
      "I'm building an MVP",
      "I've launched but have few users",
      'I have active users/customers',
      "I'm running multiple products",
    ],
  },
  {
    id: 'activity',
    title: 'How are you currently getting your product in front of people?',
    multi: true,
    options: [
      'Posting on X',
      'Posting on LinkedIn',
      'Posting on Reddit',
      'Posting on multiple platforms',
      'Mostly word of mouth',
      "I'm not marketing yet",
    ],
  },
  {
    id: 'frequency',
    title: 'How often are you posting content?',
    multi: false,
    options: [
      'Multiple times per day',
      'Daily',
      'A few times per week',
      'Rarely',
      "I don't post at all",
    ],
  },
  {
    id: 'bottleneck',
    title: "What's stopping you from posting more consistently?",
    multi: true,
    options: [
      'Creating content takes too long',
      'Designing slides is annoying',
      'I run out of ideas',
      "I'm focused on building",
      "I don't know what to post",
      'Managing multiple platforms is difficult',
    ],
  },
]

const TOTAL_STEPS = QUESTIONS.length + 1 // questions + recommendation

export default function Onboarding() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState({})

  const isRecommendation = step === QUESTIONS.length
  const question = QUESTIONS[step]
  const selected = question ? answers[question.id] || [] : []
  const canAdvance = selected.length > 0

  function toggle(option) {
    setAnswers((prev) => {
      const current = prev[question.id] || []
      if (question.multi) {
        const next = current.includes(option)
          ? current.filter((o) => o !== option)
          : [...current, option]
        return { ...prev, [question.id]: next }
      }
      return { ...prev, [question.id]: [option] }
    })
  }

  function next() {
    if (!canAdvance) return
    setStep((s) => Math.min(s + 1, QUESTIONS.length))
  }

  function start() {
    navigate('/dashboard')
  }

  return (
    <div className="onb">
      <div className="onb__left">
        <div className="onb__top">
          <span className="onb__step">Step {step + 1} of {TOTAL_STEPS}</span>
          <div className="onb__bars">
            {Array.from({ length: TOTAL_STEPS }, (_, i) => (
              <span key={i} className={i <= step ? 'on' : ''} />
            ))}
          </div>
        </div>

        {isRecommendation ? (
          <div className="onb__rec">
            <h1 className="onb__title">You're all set.</h1>
            <p className="onb__rec-body">
              Slidr helps founders automate slide creation and publishing so they
              can stay visible online without spending hours creating content.
            </p>
            <button className="btn btn--primary onb__start" onClick={start}>
              Start
            </button>
          </div>
        ) : (
          <>
            <h1 className="onb__title">{question.title}</h1>
            <p className="onb__helper">
              {question.multi ? 'Select all that apply' : 'Select one'}
            </p>

            <div className="onb__options">
              {question.options.map((option) => {
                const active = selected.includes(option)
                return (
                  <button
                    key={option}
                    type="button"
                    className={`onb__option${active ? ' is-active' : ''}`}
                    onClick={() => toggle(option)}
                    aria-pressed={active}
                  >
                    <span className={`onb__mark${question.multi ? '' : ' onb__mark--radio'}`} />
                    {option}
                  </button>
                )
              })}
            </div>

            <div className="onb__actions">
              <button className="btn btn--primary onb__next" onClick={next} disabled={!canAdvance}>
                Next
              </button>
            </div>
          </>
        )}

        <Link to="/" className="onb__exit">← Back to home</Link>
      </div>

      <div className="onb__right">
        <div className="onb__graphic" aria-hidden="true" />
      </div>
    </div>
  )
}
