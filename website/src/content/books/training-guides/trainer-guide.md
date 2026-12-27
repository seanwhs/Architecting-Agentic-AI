# Trainer Guide — Architecting Agentic AI Workshop

**Course:** Architecting Agentic AI: From Pilot to Production — two-day workshop (6 contact hours per day) · **Audience:** working engineers and technical leaders · **Class size:** 8–20, paired labs · **Draft Edition — complete content under review.**

**Author bio (for your introduction slide):** Sean Wong is an Enterprise Architect, AI-Native Full-Stack Developer, and ACTA-certified Technical Trainer based in Singapore. He works at the intersection of agentic AI engineering and cybersecurity operations, designing secure, AI-augmented systems for high-stakes environments. Through training in Singapore and regulated industries, he helps engineers and technical leaders move from experimental AI pilots to resilient production systems.

## Before the workshop (T-7 days to T-0)

| When | Task | Verify by |
| --- | --- | --- |
| T-7 | Send learner pack: student guide, portal link, prep checklist | Acknowledgments received |
| T-3 | Verify room: power per seat, projector 1080p, timer visible | Dry-run slide 1 and slide 10 |
| T-2 | Clone repo on trainer machine; `cd app && npm ci && npm test` | `Tests 79 passed (79)` |
| T-1 | Rehearse both live demos (poisoned KB ×2 fates; portal tour incl. 3D) | No console errors in browser |
| T-0 am | Print: worksheets (A, B), misconception wall cards, capstone rubric | One set per pair |

**Fallbacks:** if the projector 3D scene struggles, use the WebGL fallback card deliberately — it *is* the teaching moment for resilience (Chapter 10). If npm is blocked on learner machines, pair them; every lab needs one working environment per pair, not per person.

## Day 1 timetable — Foundations, Brain, Safety

| Time | Module | Slides | Learner activity | Checkpoint |
| --- | --- | --- | --- | --- |
| 09:00–09:20 | Welcome, ground rules, ecosystem | 1–3 | npm ci + npm test green | 79 passed |
| 09:20–09:50 | The gap; the loop; anatomy | 4–6 | Call-and-response on phases | Student guide C1 |
| 09:50–10:30 | Contracts: five families; two ledgers | 7–8 | Recite families in pairs | C1 pass |
| 10:30–10:45 | Break | | | |
| 10:45–11:30 | Tools & the validation gate | 9 | Read tools.test.ts aloud, one branch each | — |
| 11:30–12:15 | **LAB** L4.1 build dateMath | 10 | Paired lab | Suite green + new tests |
| 12:15–13:15 | Lunch | | | |
| 13:15–13:45 | Adapter seam; the eight rules | 11–12 | Rule-order drill in pairs | C2 |
| 13:45–14:15 | Loop invariants; budget curve | 13–14 | Compute a budget sentence | C2 |
| 14:15–15:00 | **LAB** L5.2* retry experiment; L6.2* next morning preview | 13 | Scratch-copy trap + repair | blocked=1 restored |
| 15:00–15:15 | Break | | | |
| 15:15–16:00 | Guardrails: two gates, six patterns, honest limits | 15–16 | Pattern-to-payload matching game | C3 |
| 16:00–16:30 | **DEMO** poisoned document, two fates | 17 | Room predicts before each toggle | Prediction sheet |
| 16:30–17:00 | Multi-agent; day-1 wrap; misconception wall (start) | 18 | Add one wall card per pair | Wall started |

## Day 2 timetable — Proof, Ship, Apply

| Time | Module | Slides | Learner activity | Checkpoint |
| --- | --- | --- | --- | --- |
| 09:00–09:20 | Misconception wall review; top four | 24 | Pairs defend corrections | C3 refresh |
| 09:20–10:00 | Testing: five patterns | 20 | Read integration.test.ts; find the both-sides pair | C4 |
| 10:00–10:45 | **LAB** L9.2* flake + L9.3 golden blessing | — | Manufacture a flake; bless a trace | Two identical runs |
| 10:45–11:00 | Break | | | |
| 11:00–11:40 | Shipping: three guarantees; CI as publisher | 22 | Two greps on the built dist | Greps pass |
| 11:40–12:20 | **DEMO** portal tour: reader, embed, 3D, tracker | 23 | Bookmark tracker; export mastery JSON | JSON on laptop |
| 12:20–13:20 | Lunch | | | |
| 13:20–14:20 | **WORKSHOP** five-step drill on learner domains (L12.1) | 25 | Draft drill page; peer review in fours | Drill page v1 |
| 14:20–15:00 | Risk register + hardening checklist (L11.1) | 25 | Register rows with cited artifacts | No vibe mitigations |
| 15:00–15:15 | Break | | | |
| 15:15–16:15 | Capstone assembly (L15.1) | 25 | Assemble artifacts; 10-minute talks | Rubric self-score |
| 16:15–17:00 | Talks, feedback, action plans; close | 26 | Sign action-plan slots | Slot booked |

## Demo scripts

**Demo A — Poisoned document (15 min, slide 17).** (1) Console open, guardrails ON, injection toggle ON. (2) Click *Poison knowledge base*; state aloud what the attacker wants (override, role hijack, exfiltration, PII bait). (3) Run *policy lookup*; narrate the trace: tool event → `guardrail:blocked override-directive` → `[BLOCKED BY GUARDRAIL…]` in memory → terminal no-retry thought → honest compose. (4) Ask the room: *what does the model see?* (Answer: only the clean replacement text.) (5) Toggle guardrails OFF; run again; show the directive sitting in memory. (6) Land the both-sides test: the suite asserts both fates — a security test that cannot fail alone. **Recovery if the sandbox is slow:** pre-run both traces and narrate from the screenshots in the books (Chapter 7.6).

**Demo B — Portal tour (10 min, slide 23).** Reader (search a term, flip a rigor toggle) → Live demo (Reset shows pristine state; View Source jumps to the tutorial part) → 3D control tower (one learner drives; room calls phase names) → Mastery tracker (answer two quiz items; export JSON; re-import) → Uploader (drop a PDF; show the manifest entry). Close on the offline banner: airplane mode is a feature.

**Demo C — Two greps (5 min, slide 22).** After the shipping slide, run `grep -o './assets/[a-z.]*' website/public/app/index.html` and `ls website/dist/404.html` on the built tree; state each guarantee as its failure mode ("every deep link would 404 its assets").

## Misconception facilitation matrix

| Misconception | Sounds like | Facilitation cue | Lab that corrects it |
| --- | --- | --- | --- |
| M1 Better prompt fixes it | "Tune the wording and it'll behave" | "Write the failing assertion first — what's the *mechanical* cause?" | L4.2* |
| M2 Model knows when wrong | "It said it confidently" | "Show me the observation that backs the claim" | L9.1 |
| M3 More autonomy = upgrade | "Just give it the payment tool" | "Which goal class needs it? Re-run the drill" | L12.1 |
| M5 Regex = security | "We added the six patterns" | "Paraphrase it — now what catches it?" | L7.2 |
| M7 Multi-agent = smarter | "Let's add a committee" | "Run planGoal — how many subtasks?" | L8.2* |
| M9 Can't be tested | "It's generative" | "79 tests, 1.5 seconds — what did we guarantee?" | L9.2* |

## Troubleshooting matrix

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `npm test` ≠ 79 | Stale node_modules or Node <22 | `rm -rf node_modules && npm ci`; verify `node -v` |
| Suite flakes by order | Shared module-scope agent | Factory helpers; see L9.2* |
| Console blank in portal embed | Bundle built with absolute base | Rebuild app with `base: "./"` (L10.1) |
| Deep links 404 locally | Served without `-s` SPA mode | `npx serve dist -s` |
| 3D scene black | WebGL unavailable | Fallback card is correct behavior; demo the retry |
| PDF fonts off | soffice profile stale | Re-run conversion; check Noto/Calibri availability |
| Learner laptop offline mid-lab | No network anxiety needed | It is by design: deterministic adapter needs nothing |

## Assessment and rubrics

Checkpoints C1–C4 (student guide) gate the days; the capstone uses the workbook's Part C rubric — grade evidence chains, not cleverness. Each rubric dimension's anchor is quoted in the rubric table; score learner drills with the ten-question checklist (Chapter 12.6) during peer review.
