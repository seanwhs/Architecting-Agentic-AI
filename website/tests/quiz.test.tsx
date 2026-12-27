import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import QuizzesPage from "../src/pages/QuizzesPage";
import { QUIZ_BANK, quizToCsv } from "../src/lib/quizBank";

describe("Quiz scoring & bank integrity", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("every bank item has an answer index and a non-trivial rationale", () => {
    for (const q of QUIZ_BANK) {
      expect(q.options).toHaveLength(4);
      expect([0, 1, 2, 3]).toContain(q.answerIndex);
      expect(q.rationale.length).toBeGreaterThan(40);
      expect(q.question.length).toBeGreaterThan(10);
    }
  });

  it("scores a correct answer and updates the mastery score badge", async () => {
    const user = userEvent.setup();
    render(<QuizzesPage />);
    const q = QUIZ_BANK[0];
    expect(screen.getByTestId("mastery-score").textContent).toContain("0/0");
    const buttons = screen.getAllByRole("button", { name: new RegExp(q.options[q.answerIndex]) });
    // The option text appears in the quiz card; click the first matching option button
    await user.click(buttons[0]);
    expect(screen.getByTestId("mastery-score").textContent).toContain("1/1 (100%)");
    expect(screen.getByTestId("rationale").textContent).toMatch(/Correct\./);
  });

  it("shows the rationale and a correction for wrong answers", async () => {
    const user = userEvent.setup();
    render(<QuizzesPage />);
    const q = QUIZ_BANK[0];
    const wrongIndex = (q.answerIndex + 1) % 4;
    await user.click(screen.getAllByRole("button", { name: new RegExp(q.options[wrongIndex]) })[0]);
    expect(screen.getByTestId("rationale").textContent).toMatch(/Not quite\./);
    expect(screen.getByTestId("mastery-score").textContent).toContain("0/1 (0%)");
  });

  it("exports the problem bank as CSV with escaped quotes", () => {
    const csv = quizToCsv(QUIZ_BANK.slice(0, 2));
    expect(csv.startsWith("id,chapter,question,optionA,optionB,optionC,optionD,answerIndex,rationale")).toBe(true);
    expect(csv.split("\n")).toHaveLength(3);
    expect(csv).toContain('"');
  });
});

describe("Tracker controls on the quizzes page", () => {
  it("reset clears the score", async () => {
    const user = userEvent.setup();
    render(<QuizzesPage />);
    const q = QUIZ_BANK[1];
    await user.click(screen.getAllByRole("button", { name: new RegExp(q.options[q.answerIndex]) })[0]);
    expect(screen.getByTestId("mastery-score").textContent).toContain("1/1");
    await user.click(screen.getByRole("button", { name: /Reset tracker/ }));
    expect(screen.getByTestId("mastery-score").textContent).toContain("0/0");
  });

  it("marks labs complete and reflects the badge", async () => {
    const user = userEvent.setup();
    render(<QuizzesPage />);
    expect(screen.getByText(/0 labs done/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "+ L4.1" }));
    expect(screen.getByText(/1 labs done/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /✓ L4.1/ })).toHaveAttribute("aria-pressed", "true");
  });
});
