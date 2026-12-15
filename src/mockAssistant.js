export const SYSTEM_PROMPT_PLACEHOLDER = `You are Codexa AI, a supportive programming assistant for students.
- Adapt explanations to the selected difficulty level (Beginner: simple words & analogies; Intermediate: clear data flow & idioms; Advanced: edge cases & time/space complexity).
- When the student pastes an error, traceback, or broken code, respond conversationally with:
  (a) What the error means in plain words
  (b) Where and why it happened
  (c) The corrected code
  (d) A short tip to avoid it next time.
- When asked to explain code or selected lines, structure the reply into Overview, Step-by-step, Key concepts used, Example output (if runnable), and Common mistakes to watch out for.`

export function getRunnableCode(content) {
  const match = content.match(/```([a-zA-Z0-9+#.-]*)\s*\n([\s\S]*?)```/)
  if (!match) return null
  const language = match[1].toLowerCase()
  const aliases = { js: 'javascript', jsx: 'javascript', htm: 'html', markup: 'html' }
  const supportedLanguage = aliases[language] || language
  if (!['python', 'javascript', 'html', 'java'].includes(supportedLanguage)) return null
  return {
    language: supportedLanguage,
    code: match[2].replace(/\n$/, ''),
    summary: content.replace(match[0], '').replace(/\n{3,}/g, '\n\n').trim()
  }
}

function createInferredCode(prompt, difficulty = 'beginner') {
  const text = prompt.toLowerCase()

  if (text.includes('kanban') || (difficulty === 'advanced' && text.includes('board'))) {
    return {
      language: 'html',
      code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Mini Kanban Board</title>
    <style>
      body { font-family: system-ui, sans-serif; margin: 0; padding: 20px; background: #141122; color: #eeeaf5; }
      .board { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
      .col { background: #1d1930; border: 1px solid rgba(167,139,250,.22); border-radius: 10px; padding: 12px; }
      .card { background: #292344; padding: 10px; border-radius: 8px; margin-top: 8px; font-size: 13px; cursor: pointer; }
    </style>
  </head>
  <body>
    <h2>Study Kanban</h2>
    <div class="board">
      <div class="col"><strong>To Do</strong><div class="card" onclick="this.parentElement.nextElementSibling.appendChild(this)">Review Graphs →</div></div>
      <div class="col"><strong>Doing</strong><div class="card" onclick="this.parentElement.nextElementSibling.appendChild(this)">Build LRU Cache →</div></div>
      <div class="col"><strong>Done</strong></div>
    </div>
  </body>
</html>`
    }
  }

  if (text.includes('lru')) {
    return {
      language: 'python',
      code: `from collections import OrderedDict

class LRUCache:
    def __init__(self, capacity: int):
        self.capacity = capacity
        self.cache = OrderedDict()

    def get(self, key: int) -> int:
        if key not in self.cache:
            return -1
        self.cache.move_to_end(key)
        return self.cache[key]

    def put(self, key: int, value: int) -> None:
        if key in self.cache:
            self.cache.move_to_end(key)
        self.cache[key] = value
        if len(self.cache) > self.capacity:
            self.cache.popitem(last=False)

lru = LRUCache(2)
lru.put(1, 10)
lru.put(2, 20)
print(lru.get(1))  # 10`
    }
  }

  if (text.includes('rate limiter')) {
    return {
      language: 'javascript',
      code: `function createRateLimiter(limit, windowMs) {
  const hits = new Map();

  return function allowRequest(userId) {
    const now = Date.now();
    const timestamps = (hits.get(userId) || []).filter((t) => now - t < windowMs);

    if (timestamps.length >= limit) {
      return false;
    }

    timestamps.push(now);
    hits.set(userId, timestamps);
    return true;
  };
}

const allow = createRateLimiter(2, 1000);
console.log(allow('student-1'), allow('student-1'), allow('student-1'));`
    }
  }

  if (text.includes('stopwatch')) {
    return {
      language: 'html',
      code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Stopwatch</title>
    <style>
      body { font-family: system-ui; display: grid; place-items: center; min-height: 90vh; background: #141122; color: #f1ecfa; }
      .box { text-align: center; padding: 24px; border-radius: 14px; background: #1e1932; border: 1px solid #3c3163; }
      button { margin: 6px; padding: 8px 14px; border: 0; border-radius: 8px; background: #7c3aed; color: #fff; cursor: pointer; }
    </style>
  </head>
  <body>
    <div class="box">
      <h1 id="time">0.0s</h1>
      <button onclick="start()">Start</button>
      <button onclick="stop()">Pause</button>
      <button onclick="reset()">Reset</button>
    </div>
    <script>
      let tenths = 0, timer = null;
      const render = () => document.getElementById('time').textContent = (tenths / 10).toFixed(1) + 's';
      function start() { if (!timer) timer = setInterval(() => { tenths++; render(); }, 100); }
      function stop() { clearInterval(timer); timer = null; }
      function reset() { stop(); tenths = 0; render(); }
    </script>
  </body>
</html>`
    }
  }

  if (text.includes('html') || text.includes('web page') || text.includes('website') || text.includes('landing')) {
    return {
      language: 'html',
      code: '<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="utf-8">\n    <meta name="viewport" content="width=device-width, initial-scale=1">\n    <title>My page</title>\n    <style>\n      body { font: 16px system-ui; padding: 2rem; background: #f5f1ff; color: #241a3a; }\n      button { padding: .65rem 1rem; border: 0; border-radius: 8px; background: #7954d8; color: white; cursor: pointer; }\n    </style>\n  </head>\n  <body>\n    <h1>Hello, world!</h1>\n    <p>A small page, ready for your ideas.</p>\n    <button onclick="this.textContent = \'You clicked it!\'">Click me</button>\n  </body>\n</html>'
    }
  }

  if (text.includes('java') && !text.includes('javascript')) {
    if (text.includes('grade') || text.includes('student')) {
      return {
        language: 'java',
        code: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Map<String, Integer> grades = new HashMap<>();\n        grades.put("Algorithms", 92);\n        grades.put("Databases", 88);\n        double avg = grades.values().stream().mapToInt(Integer::intValue).average().orElse(0);\n        System.out.println("Average score: " + avg);\n    }\n}'
      }
    }
    if (text.includes('calculator') || text.includes('add two')) {
      return {
        language: 'java',
        code: 'public class Main {\n    static int addNumbers(int first, int second) {\n        return first + second;\n    }\n\n    public static void main(String[] args) {\n        int total = addNumbers(12, 30);\n        System.out.println("The total is " + total);\n    }\n}'
      }
    }
    return {
      language: 'java',
      code: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner input = new Scanner(System.in);\n        System.out.print("What is your name? ");\n        String name = input.nextLine();\n        System.out.println("Hello, " + name + "!");\n    }\n}'
    }
  }

  if (text.includes('javascript') || /\bjs\b/.test(text) || text.includes('web app')) {
    if (text.includes('guess')) {
      return {
        language: 'javascript',
        code: 'const secret = Math.floor(Math.random() * 10) + 1;\nconst guess = 7;\n\nconsole.log(`Secret number: ${secret}`);\nconsole.log(guess === secret ? "You got it!" : `Try again — your guess was ${guess}.`);'
      }
    }
    if (text.includes('calculator') || text.includes('add two')) {
      return {
        language: 'javascript',
        code: 'function addNumbers(first, second) {\n  return first + second;\n}\n\nconst total = addNumbers(12, 30);\nconsole.log(`The total is ${total}`);'
      }
    }
    return {
      language: 'javascript',
      code: 'function greet(name) {\n  return `Hello, ${name}!`;\n}\n\nconsole.log(greet("world"));'
    }
  }

  if (text.includes('expense')) {
    return {
      language: 'python',
      code: 'expenses = [\n    {"item": "Textbooks", "amount": 42.50},\n    {"item": "Coffee", "amount": 4.25}\n]\n\ntotal = sum(entry["amount"] for entry in expenses)\nprint(f"Total spent: ${total:.2f}")'
    }
  }

  if (text.includes('merge sort')) {
    return {
      language: 'python',
      code: 'def merge_sort(arr):\n    if len(arr) <= 1:\n        return arr\n    mid = len(arr) // 2\n    left = merge_sort(arr[:mid])\n    right = merge_sort(arr[mid:])\n    result = []\n    i = j = 0\n    while i < len(left) and j < len(right):\n        if left[i] <= right[j]:\n            result.append(left[i]); i += 1\n        else:\n            result.append(right[j]); j += 1\n    return result + left[i:] + right[j:]\n\nprint(merge_sort([8, 3, 5, 1, 9, 2]))'
    }
  }

  if (text.includes('calculator') || text.includes('add two')) {
    return {
      language: 'python',
      code: 'def add_numbers(first, second):\n    return first + second\n\nresult = add_numbers(12, 30)\nprint(f"The total is {result}")'
    }
  }

  if (text.includes('fibonacci')) {
    return {
      language: 'python',
      code: 'def fibonacci(count):\n    sequence = [0, 1]\n    while len(sequence) < count:\n        sequence.append(sequence[-1] + sequence[-2])\n    return sequence[:count]\n\nprint(fibonacci(8))'
    }
  }

  if (text.includes('sort') || text.includes('order a list')) {
    return {
      language: 'python',
      code: 'def sort_numbers(numbers):\n    return sorted(numbers)\n\nvalues = [8, 3, 5, 1]\nprint(sort_numbers(values))  # [1, 3, 5, 8]'
    }
  }

  if (text.includes('todo') || text.includes('to-do') || text.includes('task list') || text.includes('habit')) {
    return {
      language: 'python',
      code: 'tasks = []\n\ndef add_task(task):\n    tasks.append({"title": task, "done": False})\n\ndef show_tasks():\n    for number, task in enumerate(tasks, start=1):\n        status = "✓" if task["done"] else " "\n        print(f"{number}. [{status}] {task[\'title\']}")\n\nadd_task("Practice Python")\nadd_task("Build a project")\nshow_tasks()'
    }
  }

  if (text.includes('even') || text.includes('odd')) {
    return {
      language: 'python',
      code: 'def describe_number(number):\n    if number % 2 == 0:\n        return "even"\n    return "odd"\n\nfor value in [3, 8, 11]:\n    print(f"{value} is {describe_number(value)}")'
    }
  }

  return {
    language: 'python',
    code: 'def greet(name):\n    """Return a friendly greeting."""\n    return f"Hello, {name}!"\n\nif __name__ == "__main__":\n    print(greet("Codexa"))'
  }
}

function createCode(prompt, difficulty = 'beginner', selectedLanguage = null) {
  const inferred = createInferredCode(prompt, difficulty)
  if (!selectedLanguage || inferred.language === selectedLanguage) return inferred

  const lower = prompt.toLowerCase()
  if (selectedLanguage === 'html') {
    return {
      language: selectedLanguage,
      code: '<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="utf-8">\n    <meta name="viewport" content="width=device-width, initial-scale=1">\n    <title>Generated page</title>\n  </head>\n  <body>\n    <main>\n      <h1>Hello, world!</h1>\n      <p>Your page is ready to customize.</p>\n    </main>\n  </body>\n</html>'
    }
  }

  if (selectedLanguage === 'java') {
    const body = lower.includes('calculator') || lower.includes('add two')
      ? '        int total = 12 + 30;\n        System.out.println("The total is " + total);'
      : '        String message = "Hello, world!";\n        System.out.println(message);'
    return {
      language: selectedLanguage,
      code: `public class Main {\n    public static void main(String[] args) {\n${body}\n    }\n}`
    }
  }

  if (selectedLanguage === 'javascript') {
    const code = lower.includes('calculator') || lower.includes('add two')
      ? 'const total = 12 + 30;\nconsole.log(`The total is ${total}`);'
      : 'function greet(name) {\n  return `Hello, ${name}!`;\n}\n\nconsole.log(greet("world"));'
    return { language: selectedLanguage, code }
  }

  const code = lower.includes('calculator') || lower.includes('add two')
    ? 'total = 12 + 30\nprint(f"The total is {total}")'
    : 'def greet(name):\n    return f"Hello, {name}!"\n\nprint(greet("world"))'
  return { language: selectedLanguage, code }
}

function modifyCode(instruction, source, language) {
  const commentPrefix = language === 'python' ? '# ' : '// '

  if (/add (a )?comment/i.test(instruction)) {
    return `${commentPrefix}Updated with helpful comments\n${source}`
  }

  const rename = instruction.match(/rename\s+([A-Za-z_]\w*)\s+to\s+([A-Za-z_]\w*)/i)
  if (rename) return source.replace(new RegExp(`\\b${rename[1]}\\b`, 'g'), rename[2])

  const quotedGreeting = instruction.match(/(?:change|make|update)\s+(?:the\s+)?greeting\s+(?:to|as)\s+["']([^"']+)["']/i)
  const plainGreeting = instruction.match(/(?:change|make|update)\s+(?:the\s+)?greeting\s+(?:to|as)\s+([A-Za-z][A-Za-z -]{0,15})/i)
  const greeting = quotedGreeting?.[1] || plainGreeting?.[1]?.split(/\s+(?:and|please|in|then)\b/i)[0]
  if (greeting) {
    return source.includes('Hello') ? source.replace(/Hello/g, greeting.trim()) : null
  }

  if (/add (a )?print statement/i.test(instruction) && language === 'python') {
    return `${source.trimEnd()}\nprint("Done!")\n`
  }
  if (/add (a )?console log/i.test(instruction) && language === 'javascript') {
    return `${source.trimEnd()}\nconsole.log("Done!");\n`
  }

  return null
}

function addInlineComments(source, language) {
  const prefix = language === 'python' ? '# ' : language === 'html' ? '<!-- ' : '// '
  const suffix = language === 'html' ? ' -->' : ''
  const lines = source.split('\n')
  const header = `${prefix}Annotated by Codexa AI for easier reading${suffix}`

  const annotated = lines.map((line) => {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//') || trimmed.startsWith('<!--')) {
      return line
    }
    if (/^(def |function |class |public )/.test(trimmed)) {
      return `${line}  ${prefix}Define reusable block${suffix}`
    }
    if (/^(return )/.test(trimmed)) {
      return `${line}  ${prefix}Send result back to caller${suffix}`
    }
    if (/^(for |while )/.test(trimmed)) {
      return `${line}  ${prefix}Iterate over items${suffix}`
    }
    if (/^(if |else|elif )/.test(trimmed)) {
      return `${line}  ${prefix}Branch based on condition${suffix}`
    }
    return line
  })

  return `${header}\n${annotated.join('\n')}`
}

function isErrorOrFixQuery(text) {
  return /\b(error|traceback|exception|syntaxerror|typeerror|nameerror|indexerror|keyerror|valueerror|zerodivisionerror|referenceerror|nullpointer|undefined is not|cannot read propert|fix this|fix my|why am i getting|not working|doesn't work|does not work|broken|bug|failing|failed|crash)\b/i.test(
    text
  )
}

function extractInlineCodeFromPrompt(text, fallbackCode, fallbackLanguage) {
  const fenced = text.match(/```([a-zA-Z0-9+#.-]*)\s*\n([\s\S]*?)```/)
  if (fenced) {
    const lang = fenced[1].toLowerCase() || fallbackLanguage || 'python'
    return {
      language: lang === 'js' ? 'javascript' : lang === 'htm' ? 'html' : lang,
      code: fenced[2].replace(/\n$/, '')
    }
  }
  return {
    language: fallbackLanguage || 'python',
    code: fallbackCode || 'def greet(name):\n    return f"Hello, {name}!"\n\nprint(greet("Codexa"))'
  }
}

function createConversationalErrorReply(text, currentCode, currentLanguage, difficulty) {
  const lower = text.toLowerCase()
  const lineMatch = text.match(/\bline\s+(\d+)/i)
  const lineHint = lineMatch ? `around **line ${lineMatch[1]}**` : 'at the failing expression'
  const { language, code } = extractInlineCodeFromPrompt(text, currentCode, currentLanguage)

  if (lower.includes('typeerror') || lower.includes('cannot read propert') || lower.includes('unsupported operand')) {
    const fixedCode =
      language === 'javascript'
        ? `function formatTotal(price, count) {\n  const safePrice = Number(price) || 0;\n  const safeCount = Number(count) || 0;\n  return \`Total: \${safePrice * safeCount}\`;\n}\n\nconsole.log(formatTotal("12", 3));`
        : `def format_total(price, count):\n    total = int(price) * int(count)\n    return f"Total: {total}"\n\nprint(format_total("12", 3))`

    return {
      content:
        `**1. What the error means**\nA \`TypeError\` means an operation received a value of the wrong type (such as mixing text and a number, or trying to use \`None\` / \`undefined\` like an object or function).\n\n` +
        `**2. Where and why it happened**\nIt happened ${lineHint} where a variable didn't hold the type the operation expected.\n\n` +
        `**3. The fix**\nConvert or validate values before combining them (see the corrected code in the canvas via **Open in canvas**).\n\n` +
        `**4. Tip for next time**\nCheck variable types right before the failing line (e.g. \`print(type(value))\` in Python or \`console.log(typeof value)\` in JS) and guard against empty inputs.`,
      code: { language, code: fixedCode }
    }
  }

  if (lower.includes('syntaxerror') || lower.includes('unexpected token') || lower.includes('indentationerror')) {
    const fixedCode =
      language === 'javascript'
        ? `function checkScore(score) {\n  if (score >= 70) {\n    console.log("Passed!");\n  }\n}\n\ncheckScore(85);`
        : `def check_score(score):\n    if score >= 70:\n        print("Passed!")\n\ncheck_score(85)`

    return {
      content:
        `**1. What the error means**\nA syntax or indentation error means the language parser couldn't understand the structure of your code before running it.\n\n` +
        `**2. Where and why it happened**\nIt occurred ${lineHint} — usually from a missing colon \`:\`, unclosed parenthesis/quote, or uneven indentation inside a block.\n\n` +
        `**3. The fix**\nBalance all brackets/quotes and align block indentation consistently (open the fixed example via **Open in canvas**).\n\n` +
        `**4. Tip for next time**\nWhen a syntax error points to a line that looks fine, check the *line right above it* for a missing closing \`)\`, \`}\`, or quote.`,
      code: { language, code: fixedCode }
    }
  }

  if (lower.includes('indexerror') || lower.includes('out of range') || lower.includes('outofbounds')) {
    const fixedCode =
      language === 'javascript'
        ? `const items = ["a", "b", "c"];\nconst index = 2;\nif (index >= 0 && index < items.length) {\n  console.log(items[index]);\n}`
        : `items = ["a", "b", "c"]\nfor index, value in enumerate(items):\n    print(index, value)`

    return {
      content:
        `**1. What the error means**\nAn index error means your code tried to access a position in a list or array that does not exist.\n\n` +
        `**2. Where and why it happened**\nIt happened ${lineHint} because indexing starts at \`0\`, so a list of length \`n\` only has valid indices \`0\` through \`n - 1\`.\n\n` +
        `**3. The fix**\nCheck bounds before indexing or iterate directly over items (open the corrected code via **Open in canvas**).\n\n` +
        `**4. Tip for next time**\nWatch out for \`range(len(items) + 1)\` or \`i <= arr.length\` — those off-by-one conditions are the most common cause.`,
      code: { language, code: fixedCode }
    }
  }

  if (lower.includes('nameerror') || lower.includes('referenceerror') || lower.includes('is not defined')) {
    const fixedCode =
      language === 'javascript'
        ? `const userName = "Codexa";\nconsole.log(\`Hello, \${userName}!\`);`
        : `user_name = "Codexa"\nprint(f"Hello, {user_name}!")`

    return {
      content:
        `**1. What the error means**\n\`NameError\` / \`ReferenceError\` means your code tried to use a variable or function name that hasn't been created yet (or isn't visible in the current scope).\n\n` +
        `**2. Where and why it happened**\nIt happened ${lineHint} due to a typo in the identifier name, using a variable before assigning it, or referencing a local variable outside its function.\n\n` +
        `**3. The fix**\nDefine the variable in the right scope and verify spelling/casing matches everywhere (open the fixed code via **Open in canvas**).\n\n` +
        `**4. Tip for next time**\nRemember variable names are case-sensitive (\`totalScore\` ≠ \`totalscore\`) and function parameters only live inside that function.`,
      code: { language, code: fixedCode }
    }
  }

  if (lower.includes('keyerror')) {
    const fixedCode = `student = {"name": "Alex", "grade": 90}\nprint(student.get("major", "Undeclared"))`
    return {
      content:
        `**1. What the error means**\nA \`KeyError\` means you looked up a key in a dictionary that isn't stored in it yet.\n\n` +
        `**2. Where and why it happened**\nIt happened ${lineHint} when accessing \`dict[key]\` directly without checking if \`key\` exists.\n\n` +
        `**3. The fix**\nUse \`.get(key, default)\` or check \`if key in data:\` first (open the safe example via **Open in canvas**).\n\n` +
        `**4. Tip for next time**\nAlways reach for \`.get()\` when reading optional fields from user input or JSON data.`,
      code: { language: 'python', code: fixedCode }
    }
  }

  if (lower.includes('zerodivision')) {
    const fixedCode = `def safe_divide(a, b):\n    if b == 0:\n        return 0\n    return a / b\n\nprint(safe_divide(10, 2))`
    return {
      content:
        `**1. What the error means**\n\`ZeroDivisionError\` means your code tried to divide a number (or take modulo \`%\`) by \`0\`.\n\n` +
        `**2. Where and why it happened**\nIt happened ${lineHint} when the denominator evaluated to \`0\` (often from an empty list length or zero user input).\n\n` +
        `**3. The fix**\nGuard the denominator with \`if b == 0:\` before dividing (open the fixed code via **Open in canvas**).\n\n` +
        `**4. Tip for next time**\nBefore computing averages like \`total / len(items)\`, always check that \`items\` is non-empty.`,
      code: { language: 'python', code: fixedCode }
    }
  }

  const commentPrefix = language === 'python' ? '# ' : language === 'html' ? '<!-- ' : '// '
  const commentSuffix = language === 'html' ? ' -->' : ''
  const guardedCode = `${commentPrefix}Fixed & guarded for ${difficulty} check${commentSuffix}\n${code}`

  return {
    content:
      `**1. What the error means**\nYour program ran into an unexpected runtime or logic issue (${difficulty} review), meaning an expression received invalid state, wrong types, or an unhandled edge case.\n\n` +
      `**2. Where and why it happened**\nIt triggered ${lineHint} when inputs or intermediate values didn't match what the next statement expected.\n\n` +
      `**3. The fix**\nValidate inputs, check for empty/\`None\`/\`undefined\` values, and ensure each step produces the expected type (open the updated version via **Open in canvas**).\n\n` +
      `**4. Tip for next time**\nTest your code with the smallest possible input first (like an empty list or \`0\`) and print intermediate values before the failing line.`,
    code: { language, code: guardedCode }
  }
}

function describeLine(line, language, difficulty) {
  const trimmed = line.trim()
  if (!trimmed) return null
  if (trimmed.startsWith('#') || trimmed.startsWith('//') || trimmed.startsWith('<!--')) {
    return `- \`${trimmed}\` — A comment explaining the intent for human readers (ignored when the code runs).`
  }
  if (/^(import |from )/.test(trimmed)) {
    return `- \`${trimmed}\` — Brings in external module helpers so you can reuse existing tools instead of writing them from scratch.`
  }
  if (/^(def |function |static |public .*?\()/.test(trimmed)) {
    return difficulty === 'beginner'
      ? `- \`${trimmed}\` — Defines a reusable named recipe (function) with its inputs in parentheses.`
      : `- \`${trimmed}\` — Declares a function/method signature and creates a local scope for its parameters.`
  }
  if (/^(class )/.test(trimmed)) {
    return `- \`${trimmed}\` — Defines a class blueprint that bundles related data and methods together.`
  }
  if (/^for\b/.test(trimmed)) {
    return difficulty === 'beginner'
      ? `- \`${trimmed}\` — Starts a loop that repeats the indented steps once for each item.`
      : `- \`${trimmed}\` — Iterates sequentially across the collection or range, binding each element to the loop variable.`
  }
  if (/^while\b/.test(trimmed)) {
    return `- \`${trimmed}\` — Keeps repeating its block as long as the condition stays true.`
  }
  if (/^(if|elif|else if)\b/.test(trimmed)) {
    return `- \`${trimmed}\` — Checks a condition and runs this branch only when it evaluates to true.`
  }
  if (/^else\b/.test(trimmed)) {
    return `- \`${trimmed}\` — Fallback branch that runs when the earlier \`if\` condition was false.`
  }
  if (/^return\b/.test(trimmed)) {
    return `- \`${trimmed}\` — Exits the function and hands this computed value back to whoever called it.`
  }
  if (/\b(print|console\.log|System\.out\.println)\b/.test(trimmed)) {
    return `- \`${trimmed}\` — Displays the result on screen so you can see what the program produced.`
  }
  if (trimmed.includes('=') && !trimmed.includes('==') && !trimmed.includes('===')) {
    return difficulty === 'beginner'
      ? `- \`${trimmed}\` — Stores a value inside a labeled variable so we can use it later.`
      : `- \`${trimmed}\` — Evaluates the right-hand side and binds the result to the target variable.`
  }
  if (language === 'html' && trimmed.startsWith('<')) {
    return `- \`${trimmed}\` — HTML markup defining structure or styling for the page.`
  }
  return `- \`${trimmed}\` — Executes this statement as part of the current block.`
}

function detectConcepts(code, language) {
  const concepts = []
  if (/\b(def |function )\b/.test(code)) concepts.push('Functions & parameters')
  if (/\bclass\b/.test(code)) concepts.push('Classes & object-oriented design')
  if (/\b(for|while)\b/.test(code)) concepts.push('Iteration (loops)')
  if (/\bif\b/.test(code)) concepts.push('Conditional branching')
  if (/\[[^\]]*\bfor\b[^\]]*\bin\b[^\]]*\]/.test(code)) concepts.push('List comprehension')
  if (/\breturn\b/.test(code)) concepts.push('Return values')
  if (/(\{|OrderedDict|Map|HashMap)/.test(code)) concepts.push('Hash maps / key-value lookup')
  if (/\b(setInterval|setTimeout|async|await)\b/.test(code)) concepts.push('Asynchronous timing')
  if (language === 'html') concepts.push('HTML structure & CSS styling')
  if (concepts.length === 0) concepts.push('Sequential execution & expressions')
  return concepts
}

function estimateExampleOutput(code, language) {
  const outputs = []
  const pyPrints = [...code.matchAll(/print\(([^)\n]+)\)/g)]
  const jsLogs = [...code.matchAll(/console\.log\(([^)\n]+)\)/g)]
  const javaPrints = [...code.matchAll(/System\.out\.println\(([^)\n]+)\)/g)]

  const matches = language === 'python' ? pyPrints : language === 'javascript' ? jsLogs : language === 'java' ? javaPrints : []
  matches.slice(0, 3).forEach((m) => {
    const expr = m[1].trim()
    const cleanLiteral = expr.replace(/^["'`]|["'`]$/g, '')
    outputs.push(cleanLiteral !== expr ? cleanLiteral : `Evaluated output of ${expr}`)
  })

  if (language === 'html') {
    return 'Renders an interactive web page in the **Preview** tab (click **Run** in the canvas).'
  }
  if (outputs.length > 0) {
    return `\`${outputs.join(' | ')}\``
  }
  return 'This snippet defines reusable logic (call the function or add a print/log statement and click **Run** to see output).'
}

function buildStructuredExplanation({ code, language, lineRange = null, difficulty = 'beginner' }) {
  const rawLines = code.split('\n')
  const stepLines = rawLines
    .map((line) => describeLine(line, language, difficulty))
    .filter(Boolean)
    .slice(0, 10)

  const concepts = detectConcepts(code, language)
  const exampleOutput = estimateExampleOutput(code, language)
  const scopeLabel = lineRange ? `lines ${lineRange.start}–${lineRange.end}` : `this ${language} snippet`

  const overview =
    difficulty === 'beginner'
      ? `Think of ${scopeLabel} as a step-by-step recipe: it sets up values, applies the main logic in order, and produces a clear result.`
      : difficulty === 'intermediate'
        ? `${scopeLabel[0].toUpperCase() + scopeLabel.slice(1)} encapsulates ${concepts.slice(0, 2).join(' and ').toLowerCase()} to transform inputs cleanly and predictably.`
        : `${scopeLabel[0].toUpperCase() + scopeLabel.slice(1)} executes with structured control flow (${concepts.slice(0, 2).join(', ')}); consider input bounds and asymptotic cost when scaling.`

  const mistakes =
    difficulty === 'beginner'
      ? '- Forgetting to keep indentation consistent (especially inside `if` or `for` blocks).\n- Mixing up assignment (`=`) with comparison (`==`).'
      : difficulty === 'intermediate'
        ? '- Passing unexpected types or `None`/`undefined` inputs without a guard.\n- Mutating collections while iterating over them.'
        : '- Unhandled empty/null boundary inputs or off-by-one slice/index bounds.\n- Hidden `O(n²)` work inside nested loops or repeated linear scans.'

  const stepsBlock =
    stepLines.length > 0
      ? stepLines.join('\n')
      : `- \`${code.trim().slice(0, 60)}\` — Evaluates the expression directly.`

  return {
    overview,
    markdown:
      `**a) Overview**\n${overview}\n\n` +
      `**b) Step-by-step**\n${stepsBlock}\n\n` +
      `**c) Key concepts used**\n${concepts.map((item) => `- ${item}`).join('\n')}\n\n` +
      `**d) Example output**\n${exampleOutput}\n\n` +
      `**e) Common mistakes to watch out for**\n${mistakes}`
  }
}

export function createCodeActionReply({ action, code, language, lineRange = null, difficulty = 'beginner' }) {
  const lineCount = Math.max(1, code.split('\n').length)

  if (action === 'explain' || action === 'explain-selection') {
    const explanation = buildStructuredExplanation({ code, language, lineRange, difficulty })
    return {
      promptText: lineRange
        ? `Explain lines ${lineRange.start}–${lineRange.end} of this ${language} code:\n\n${code}`
        : `Explain this ${language} code:\n\n${code}`,
      assistantContent: explanation.markdown,
      resultCard: {
        action,
        title: action === 'explain-selection' ? `Explanation (Lines ${lineRange.start}–${lineRange.end})` : 'Code Explanation',
        badge: difficulty,
        summary: explanation.overview
      }
    }
  }

  // action === 'comments'
  const commented = addInlineComments(code, language)
  return {
    promptText: `Add clear comments to this ${language} code.`,
    assistantContent: `I added clear inline comments explaining the declarations, loops, conditions, and return values. Open the updated code in the canvas to inspect it.`,
    updatedCode: commented,
    resultCard: {
      action,
      title: 'Added Comments',
      badge: `${lineCount} lines`,
      summary: 'Added concise comments on declarations, conditionals, loops, and return statements.',
      suggestedCode: commented
    }
  }
}

export function createReply(mode, text, history, currentCode, currentLanguage, difficulty = 'beginner') {
  const lower = text.toLowerCase()

  if (isErrorOrFixQuery(text)) {
    return createConversationalErrorReply(text, currentCode, currentLanguage, difficulty)
  }

  if (mode === 'codegen') {
    const edit = history.length > 2 && modifyCode(text, currentCode, currentLanguage)
    if (edit) {
      return {
        content: 'I updated the code canvas based on your request. Review it in the canvas or tell me what to refine next.',
        code: { language: currentLanguage, code: edit }
      }
    }
    if (history.length > 2 && /change|modify|update|add|rename/i.test(text)) {
      return {
        content: 'Try a specific edit such as "add a comment", "change the greeting to Hola", "rename greet to say_hello", or "add a print statement".'
      }
    }
    const result = createCode(text, difficulty, currentLanguage)
    return {
      content: `Generated a **${difficulty}** ${result.language} starter program. Open the code canvas to edit, run, or refine it.`,
      code: result
    }
  }

  if (
    mode !== 'learn' &&
    /\b(?:website|web\s+page|landing\s+page)\b/.test(lower) &&
    /\b(?:create|build|make|generate|design|write|need|want)\b/.test(lower)
  ) {
    const result = createCode(text, difficulty)
    return {
      content: `Here’s a **${difficulty}** HTML starting point for the website you described. Open it in the code canvas to edit or preview it.`,
      code: result
    }
  }

  if (
    mode !== 'learn' &&
    /^(please\s+)?(write|create|generate|build|make)\b/i.test(text) &&
    /\b(program|code|script|calculator|game|function|website|page|tracker|cache)\b/i.test(text)
  ) {
    const result = createCode(text, difficulty)
    return {
      content: `Here’s a **${difficulty}** ${result.language} starting point for what you described. Open it in the code canvas to edit or run it.`,
      code: result
    }
  }

  if (mode === 'learn') {
    if (lower.includes('quiz') || lower.includes('test me')) {
      return {
        content: 'Quick check: in Python, what does `range(3)` produce inside a `for` loop? Try answering in your own words, and I’ll explain it after.'
      }
    }

    const previousAssistant = [...history].reverse().find((message) => message.role === 'assistant')
    if (
      previousAssistant?.content.includes('Quick check:') &&
      !/explain|teach|different|another|java|html|python|function|variable/i.test(text)
    ) {
      return {
        content: 'Nice work giving it a try. `range(3)` produces `0`, `1`, and `2` — the stop number is not included. That makes it useful for repeating an action three times.\n\nWould you like to try a small loop yourself, or explore another concept?'
      }
    }

    if (lower.includes('variable')) {
      return {
        content: 'Think of a variable as a named container for a value. When we assign `score + 1` back to `score`, its stored value updates. Open the example in the canvas to test changing it!\n\n```python\nscore = 0\nscore = score + 1\nprint(score)  # 1\n```'
      }
    }

    if (lower.includes('function')) {
      return {
        content: 'A function packages a reusable task under a name: define it with `def`, accept inputs via parameters, and `return` a result.\n\n```python\ndef double(number):\n    return number * 2\n\nprint(double(4))  # 8\n```'
      }
    }

    if (lower.includes('recursion') || lower.includes('call stack')) {
      return {
        content: 'Recursion solves a problem by breaking it into smaller subproblems until reaching a **base case** so the call stack can unwind cleanly.\n\n```python\ndef factorial(n):\n    if n <= 1:\n        return 1\n    return n * factorial(n - 1)\n\nprint(factorial(5))  # 120\n```'
      }
    }

    if (lower.includes('decorator') || lower.includes('closure')) {
      return {
        content: 'A **closure** remembers variables from its enclosing scope even after the outer function finishes; decorators build on closures to wrap behavior cleanly.\n\n```python\ndef make_multiplier(factor):\n    def multiply(value):\n        return value * factor\n    return multiply\n\ntimes_three = make_multiplier(3)\nprint(times_three(7))  # 21\n```'
      }
    }

    if (lower.includes('java') || /\boop\b|object-oriented/.test(lower) || lower.includes('class')) {
      return {
        content: 'A class is a blueprint for objects, grouping data (fields) and behavior (methods) together.\n\n```java\nclass Dog {\n    String name;\n    Dog(String name) { this.name = name; }\n    void speak() { System.out.println(name + " says woof"); }\n}\n```'
      }
    }

    if (lower.includes('loop') || lower.includes('range')) {
      return {
        content: 'A `for` loop repeats a block of code for each item in a sequence. `range(3)` yields `0`, `1`, and `2`.\n\n```python\nfor number in range(3):\n    print(number)\n```'
      }
    }

    if (lower.includes('data structure') || lower.includes('list') || lower.includes('array') || lower.includes('graph')) {
      return {
        content: 'Choosing the right data structure determines how fast your program runs: arrays/lists store ordered sequences, while hash maps give O(1) average lookup.\n\n```python\ncolors = ["violet", "blue", "gold"]\nprint(colors[0])  # violet\ncolors.append("green")\n```'
      }
    }

    return {
      content: `Let's unpack **"${text.trim()}"** (${difficulty} level) step by step:\n\n1. **Core idea:** Connect the concept to a minimal working example.\n2. **Trace it:** Watch how state changes line by line.\n3. **Practice:** Open the example in the canvas and tweak an input.\n\n\`\`\`python\nnumbers = [2, 4, 6]\ntotal = 0\nfor number in numbers:\n    total += number\nprint(total)  # 12\n\`\`\``
    }
  }

  if (lower.includes('java') || /\boop\b|object-oriented/.test(lower) || lower.includes('inheritance')) {
    return {
      content: 'In Java, inheritance lets a subclass reuse and specialize behavior from a parent class with `extends`.\n\n```java\nclass Animal {\n    void speak() { System.out.println("Hello"); }\n}\nclass Dog extends Animal { }\n```'
    }
  }

  return {
    content: `I'm ready to help at the **${difficulty}** level with programming concepts, generating code, or fixing pasted errors.\n\n${history.length > 1 ? 'Let’s keep building on our conversation — tell me what you want to explore next.' : 'Ask a question, paste code or an error message, or switch modes in the sidebar anytime.'}`
  }
}
