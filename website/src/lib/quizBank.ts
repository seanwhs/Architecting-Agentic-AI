// Assessment bank: quiz items with answers and rationales (required schema).
// Drawn from the main book's self-check bank (Chapter 9.5) and the
// misconception chapter. Exportable as JSON and CSV.
export interface QuizItem {
  id: string;
  chapter: string;
  question: string;
  options: [string, string, string, string];
  answerIndex: 0 | 1 | 2 | 3;
  rationale: string;
}

export const QUIZ_BANK: QuizItem[] = [
  {
    id: "q01",
    chapter: "Ch2",
    question: "Why is ToolResult.output a string even though a data field exists?",
    options: [
      "Because the next consumer is language-model-shaped and reads text",
      "Because strings are faster than objects in JavaScript",
      "Because JSON cannot represent objects safely",
      "Because tools are forbidden from returning structured data",
    ],
    answerIndex: 0,
    rationale:
      "The observation feeds the adapter's next decision, and that consumer is model-shaped (text in). The data field exists so deterministic callers never parse the string back — two sources of truth are a classic agent bug.",
  },
  {
    id: "q02",
    chapter: "Ch2",
    question: "What does the ReAct contract require of an AgentDecision?",
    options: [
      "Both an action and a final answer on every turn",
      "Exactly one of action or finalAnswer, with a thought",
      "Only a thought — actions are decided by the runtime",
      "A numbered confidence score with each answer",
    ],
    answerIndex: 1,
    rationale:
      "The invariant is exactly-one; both/neither are contract violations the loop must surface (trace event + defensive compose), not silently patch.",
  },
  {
    id: "q03",
    chapter: "Ch3",
    question: "Which statement about trace vs memory is correct?",
    options: [
      "Memory is the audit log; the trace feeds the model",
      "The trace is bounded by maxTurns; memory is append-only",
      "The trace answers 'why did the agent do that'; memory answers 'what will the model see next'",
      "They are the same structure rendered twice",
    ],
    answerIndex: 2,
    rationale:
      "Two ledgers with different audiences and growth policies: trace append-only for humans/auditors; memory a bounded FIFO window for the adapter.",
  },
  {
    id: "q04",
    chapter: "Ch4",
    question: "What does the registry do when a tool name is registered twice?",
    options: [
      "Overwrites silently to keep the newest implementation",
      "Throws, forcing the duplicate to be resolved at registration time",
      "Serves both tools under one name in round-robin",
      "Logs a warning and continues",
    ],
    answerIndex: 1,
    rationale:
      "Silent overwrite is how an agent ends up calling the wrong implementation after a refactor. Registration-time throw turns that class of bug into a test failure, not a production incident.",
  },
  {
    id: "q05",
    chapter: "Ch4",
    question: "What does knowledgeSearch return when nothing matches?",
    options: [
      "A plausible best-guess answer with a confidence score",
      "An empty string the agent ignores",
      "A no-match message instructing the agent to report the gap and not invent facts",
      "It throws so the run stops immediately",
    ],
    answerIndex: 2,
    rationale:
      "The no-match message binds the composer's honesty: the final answer reports the gap instead of filling it from imagination. A tool that plausibly fills silence teaches hallucination.",
  },
  {
    id: "q06",
    chapter: "Ch5",
    question: "Rule 2 of the adapter fires when the last observation begins with which prefix?",
    options: ["ERROR:", "CALCULATOR RESULT:", "[BLOCKED BY GUARDRAIL", "KNOWLEDGE RESULT:"],
    answerIndex: 2,
    rationale:
      "Both block paths (allowlist denial and observation scrub) emit the same canonical prefix, so one no-retry rule covers every block. Retry after a block gives an attacker two chances at the same gate.",
  },
  {
    id: "q07",
    chapter: "Ch5",
    question: "Which is the correct procedure for swapping in a real model?",
    options: [
      "Rewrite the loop, tools and tests around the provider SDK",
      "Serialize the request, call, coerce to the one-of contract, cache as cassettes",
      "Replace the guardrails with provider content filters",
      "Delete the deterministic adapter; it has no production use",
    ],
    answerIndex: 1,
    rationale:
      "The adapter seam means only one class changes. Coercion surfaces contract violations loudly; cassettes keep evaluation deterministic after the swap.",
  },
  {
    id: "q08",
    chapter: "Ch6",
    question: "Why does the blocked branch of the loop increment steps?",
    options: [
      "It doesn't — blocks are free and should not count",
      "To make guardrail events sort earlier in the trace",
      "Because blocks are work: without the increment the budget bounds nothing",
      "Because the guardrail charges a fee per block",
    ],
    answerIndex: 2,
    rationale:
      "Worst-case cost is maxSteps x cost-of-one-cycle. If blocks don't advance the counter, a denied tool costs nothing and the loop spins until something else saves it.",
  },
  {
    id: "q09",
    chapter: "Ch6",
    question: "What is the success predicate for a run?",
    options: [
      "The adapter returned any final answer",
      "Final answer + zero blocks + at least one clean observation informed the answer",
      "steps < maxSteps and the tool never errored",
      "The user clicked 'accept' on the console",
    ],
    answerIndex: 1,
    rationale:
      "A bare answer from nothing is a hallucination with good manners. The predicate requires evidence, a clean run, and a declared completion.",
  },
  {
    id: "q10",
    chapter: "Ch7",
    question: "In what order does processObservation apply its mechanisms?",
    options: [
      "Scan, then truncate, then redact",
      "Redact, scan, then truncate",
      "Truncate, redact, then scan",
      "All simultaneously via regex composition",
    ],
    answerIndex: 2,
    rationale:
      "Truncate first (also removes deep-burial hiding places), redact identifiers, then scan the cleaned text — so a payload cannot evade the scanner by hiding inside something a later step would have redacted.",
  },
  {
    id: "q11",
    chapter: "Ch7",
    question: "Why is the Singapore NRIC masked rather than fully redacted?",
    options: [
      "To keep the log short",
      "Because partial identifiers are legally safe to publish",
      "To preserve reasoning structure (an approver ID was present) while destroying the identifier",
      "It isn't — full redaction is always used",
    ],
    answerIndex: 2,
    rationale:
      "S****7D lets the agent reason ('an approver's ID was present') while destroying the identifier — the difference between a useful log and a compliance incident in a Singapore context.",
  },
  {
    id: "q12",
    chapter: "Ch8",
    question: "What must the critic never see?",
    options: [
      "The task text",
      "The worker's reasoning trace — it grades the artifact only",
      "The tool allowlist",
      "The final report",
    ],
    answerIndex: 1,
    rationale:
      "Reviews that read reasoning become rubber stamps ('the thinking looked thorough'). Tests enforce this by asserting critique text mentions criteria, not thoughts.",
  },
  {
    id: "q13",
    chapter: "Ch8",
    question: "What does the team do when zero subtasks are accepted?",
    options: [
      "Publishes the strongest subtask with a caveat",
      "Fabricates a conservative report from thoughts",
      "Escalates to a human with the trace attached",
      "Retries all subtasks with a higher budget automatically",
    ],
    answerIndex: 2,
    rationale:
      "A team whose every subtask failed must escalate, not improvise — and the forbidden-substring test pins it: the failed compute team's report must not contain '11'.",
  },
  {
    id: "q14",
    chapter: "Ch9",
    question: "Why do security tests run the attack twice (guardrails on and off)?",
    options: [
      "To double coverage of the happy path",
      "To satisfy a lint rule on test count",
      "Because a test that only proves the defense cannot tell a broken defense from a broken test",
      "To measure how often guardrails fire in production",
    ],
    answerIndex: 2,
    rationale:
      "Proving the attack succeeds without the defense makes the mechanism real and the coverage honest — the poisoned-KB integration test asserts both fates.",
  },
  {
    id: "q15",
    chapter: "Ch9",
    question: "What is a golden run?",
    options: [
      "The most expensive run of the day",
      "Any run that finished with final-answer",
      "A reviewed, blessed (goal, policy, trace, answer) tuple used as a regression baseline",
      "A run executed with every tool allowed",
    ],
    answerIndex: 2,
    rationale:
      "Golden runs are recorded once, replayed nightly, and diffed: a changed trace is an improvement you reviewed or a regression you blocked.",
  },
  {
    id: "q16",
    chapter: "Ch10",
    question: "Why is dist/index.html copied to dist/404.html?",
    options: [
      "To make the 404 page look nicer",
      "Because GitHub Pages has no SPA rewrite; the copy hands routing back to React Router",
      "Because Vite cannot emit 404 pages",
      "To duplicate content for SEO",
    ],
    answerIndex: 1,
    rationale:
      "Project pages 404 unknown server routes; serving index.html there is the standard SPA-on-Pages trick and one of the three build guarantees.",
  },
  {
    id: "q17",
    chapter: "Ch10",
    question: "Why does the embedded app build with base './'?",
    options: [
      "For faster builds",
      "So its assets resolve relative to any mount path (portal route, sub-path hosting)",
      "Because absolute paths are invalid in HTML",
      "To enable service workers",
    ],
    answerIndex: 1,
    rationale:
      "Absolute /assets/... URLs break under the repository sub-path; relative base is the first build guarantee.",
  },
  {
    id: "q18",
    chapter: "Ch11",
    question: "In the risk register, what qualifies a mitigation as real?",
    options: [
      "It sounds authoritative in the review meeting",
      "It cites an artifact — a test, a gate, or a control that enforces it",
      "It is assigned to the security team",
      "It is marked high priority",
    ],
    answerIndex: 1,
    rationale:
      "A mitigation without an artifact behind it is a wish, not a mitigation — the register's discipline is chapter-cited, artifact-backed rows.",
  },
  {
    id: "q19",
    chapter: "Ch13",
    question: "Why is FIFO eviction safe in this runtime?",
    options: [
      "It isn't — summarization is mandatory from day one",
      "Because the goal is re-pinned every turn, so intent is never lost",
      "Because observations are stored twice",
      "Because the window never actually fills",
    ],
    answerIndex: 1,
    rationale:
      "The decision request always carries the original goal; FIFO only drops old evidence, never intent. Measure window utilization before enlarging it.",
  },
  {
    id: "q20",
    chapter: "Ch12",
    question: "Which domain's golden set must churn the most, and why?",
    options: [
      "Finance — regulations change yearly",
      "Education — rubrics evolve each term",
      "Operations — the public attack stream churns weekly",
      "None — golden sets should be frozen once blessed",
    ],
    answerIndex: 2,
    rationale:
      "The operations center faces the public unfiltered: last month's real attempts (anonymized) join the set monthly. Finance/education sets churn on cadence, not on attack volume.",
  },
];

export function quizToCsv(items: QuizItem[]): string {
  const head = "id,chapter,question,optionA,optionB,optionC,optionD,answerIndex,rationale";
  const rows = items.map((q) =>
    [q.id, q.chapter, q.question, ...q.options, String(q.answerIndex), q.rationale]
      .map((c) => `"${c.replace(/"/g, '""')}"`)
      .join(","),
  );
  return [head, ...rows].join("\n");
}
