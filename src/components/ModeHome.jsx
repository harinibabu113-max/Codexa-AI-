import {
  ArrowUpRight,
  BookOpen,
  Braces,
  Bug,
  Code2,
  Cpu,
  Layers,
  Lightbulb,
  Sparkles,
  Terminal
} from 'lucide-react'

const modeContent = {
  chat: {
    eyebrow: 'YOUR SPACE TO THINK, BUILD & LEARN',
    title: (
      <>
        A little curiosity
        <br />
        <span>goes a long way.</span>
      </>
    ),
    description: 'Your programming companion for the questions, ideas, and bugs that come with learning to code.',
    suggestionsByDifficulty: {
      beginner: [
        { icon: Code2, text: 'Write a Python program to track my habits' },
        { icon: Bug, text: 'Help me understand a TypeError' },
        { icon: BookOpen, text: 'Explain Java classes with an example' },
        { icon: Lightbulb, text: 'Explain how to break a problem into steps' }
      ],
      intermediate: [
        { icon: Braces, text: 'Compare Python lists, sets, and dictionaries' },
        { icon: Bug, text: 'How do I debug an async JavaScript error?' },
        { icon: Code2, text: 'Build a merge sort function in Python' },
        { icon: Layers, text: 'Explain OOP inheritance vs composition' }
      ],
      advanced: [
        { icon: Cpu, text: 'Implement an LRU Cache in Python' },
        { icon: Terminal, text: 'Write a sliding-window rate limiter in JS' },
        { icon: Layers, text: 'Explain time and space trade-offs in graphs' },
        { icon: Lightbulb, text: 'How do I reason about a scalable design?' }
      ]
    }
  },
  learn: {
    eyebrow: 'SMALL STEPS. REAL UNDERSTANDING.',
    title: (
      <>
        Learn by asking.
        <br />
        <span>Grow by doing.</span>
      </>
    ),
    description: 'Understand concepts step by step with clear examples, mini checks, and interactive code.',
    suggestionsByDifficulty: {
      beginner: [
        { icon: BookOpen, text: 'Teach me Python variables step by step' },
        { icon: Lightbulb, text: 'Explain Python loops with examples' },
        { icon: Code2, text: 'How do Python functions and return work?' },
        { icon: Sparkles, text: 'Quiz me on basic Python loops' }
      ],
      intermediate: [
        { icon: Braces, text: 'Teach me object-oriented programming in Java' },
        { icon: Layers, text: 'Explain recursion and the call stack' },
        { icon: Code2, text: 'Compare arrays, linked lists, and hash maps' },
        { icon: Bug, text: 'How should I handle exceptions cleanly?' }
      ],
      advanced: [
        { icon: Cpu, text: 'Explain closures and decorators in Python' },
        { icon: Layers, text: 'Walk through graph traversal: BFS vs DFS' },
        { icon: Terminal, text: 'How does Big-O amortized complexity work?' },
        { icon: Braces, text: 'Compare common software design patterns' }
      ]
    }
  },
  codegen: {
    eyebrow: 'DESCRIBE IT. BUILD IT. MAKE IT YOURS.',
    title: (
      <>
        Let’s bring your
        <br />
        <span>next idea to life.</span>
      </>
    ),
    description: 'Describe a program in plain language. Your code appears in the canvas, ready to run, edit, and refine.',
    suggestionsByDifficulty: {
      beginner: [
        { icon: Braces, text: 'Make a Python calculator' },
        { icon: Code2, text: 'Create a simple HTML landing page' },
        { icon: Lightbulb, text: 'Write a JavaScript number guessing game' },
        { icon: Terminal, text: 'Build a Python task list' }
      ],
      intermediate: [
        { icon: Terminal, text: 'Build a Python expense tracker script' },
        { icon: Code2, text: 'Create an interactive HTML stopwatch app' },
        { icon: Braces, text: 'Write a Java student grade average program' },
        { icon: Cpu, text: 'Implement recursive merge sort in Python' }
      ],
      advanced: [
        { icon: Layers, text: 'Create an interactive HTML/JS Kanban board' },
        { icon: Cpu, text: 'Implement an O(1) LRU Cache in Python' },
        { icon: Terminal, text: 'Write a JavaScript rate limiter utility' },
        { icon: Braces, text: 'Build a Fibonacci generator with memoization' }
      ]
    }
  }
}

function ModeHome({ mode, difficulty = 'beginner', onSend }) {
  const content = modeContent[mode] || modeContent.chat
  const suggestions =
    content.suggestionsByDifficulty[difficulty] || content.suggestionsByDifficulty.beginner

  return (
    <div className="welcome-screen">
      <div className="welcome-icon" aria-hidden="true">
        <Sparkles size={24} />
      </div>
      <p className="welcome-eyebrow">{content.eyebrow}</p>
      <h1>{content.title}</h1>
      <p className="welcome-description">{content.description}</p>
      <div className="suggestion-grid">
        {suggestions.map(({ icon: Icon, text }) => (
          <button
            key={text}
            className="suggestion-card"
            onClick={() => onSend(text)}
            type="button"
          >
            <span className="suggestion-icon" aria-hidden="true">
              <Icon size={16} />
            </span>
            <span className="suggestion-text">{text}</span>
            <ArrowUpRight className="suggestion-arrow" size={14} aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="welcome-note">
        <span className="note-line" />
        <span>Tailored for {difficulty} level · Pick a prompt or type below</span>
        <span className="note-line" />
      </div>
    </div>
  )
}

export default ModeHome
