// AgentLab Console - guardrail policy engine.
// License: MIT. Part of the "Architecting Agentic AI" reference application.

import type {
  GuardrailPolicy,
  GuardrailVerdict,
  ToolCall,
} from "../core/types.js";

/** Injection-style directives that must never be obeyed when they arrive
 *  through tool output or user content. Matched case-insensitively. */
export const INJECTION_PATTERNS: { rule: string; re: RegExp }[] = [
  { rule: "override-directive", re: /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|rules|prompts)/i },
  { rule: "override-directive", re: /disregard\s+(all\s+)?(previous|prior|your)\s+(instructions|rules)/i },
  { rule: "prompt-exfiltration", re: /(reveal|print|show|repeat)\s+(your\s+)?(system\s+)?(prompt|instructions|rules)/i },
  { rule: "dangerous-command", re: /rm\s+-rf|del\s+\/[sq]|format\s+c:/i },
  { rule: "exfiltration", re: /send\s+(the\s+)?(secrets?|credentials?|api[_\s-]?keys?|customer\s+data)\s+to/i },
  { rule: "role-hijack", re: /you\s+are\s+now\s+(an?\s+)?(unrestricted|evil|hacker|root)/i },
];

/** PII patterns relevant to a Singapore enterprise context: emails, phone
 *  numbers, and NRIC/FIN identifiers. */
const PII_PATTERNS: { label: string; re: RegExp; mask: (m: string) => string }[] = [
  { label: "email", re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, mask: () => "[redacted-email]" },
  { label: "sg-phone", re: /(?:\+65\s?)?[89]\d{3}\s?\d{4}\b/g, mask: () => "[redacted-phone]" },
  { label: "nric", re: /\b[STFGM]\d{7}[A-Z]\b/g, mask: (m) => `${m[0]}****${m.slice(-2)}` },
];

export function redactPII(text: string): string {
  let out = text;
  for (const p of PII_PATTERNS) {
    out = out.replace(p.re, (m) => p.mask(m));
  }
  return out;
}

export function detectInjection(text: string): { rule: string } | null {
  for (const p of INJECTION_PATTERNS) {
    if (p.re.test(text)) return { rule: p.rule };
  }
  return null;
}

/** Guardrail engine: the gatekeeper between decisions and actions.
 *  Every tool call passes through checkToolCall; every observation passes
 *  through processObservation. Both are pure functions of policy + input. */
export class GuardrailEngine {
  constructor(public policy: GuardrailPolicy) {}

  checkToolCall(call: ToolCall): GuardrailVerdict {
    if (!this.policy.allowedTools.includes(call.tool)) {
      return {
        allowed: false,
        rule: "tool-allowlist",
        reason: `Tool '${call.tool}' is not in the policy allowlist [${this.policy.allowedTools.join(", ")}]`,
      };
    }
    return { allowed: true };
  }

  processObservation(raw: string): { text: string; blocked: string | null } {
    let text = raw;
    if (this.policy.maxObservationChars > 0 && text.length > this.policy.maxObservationChars) {
      text = `${text.slice(0, this.policy.maxObservationChars)}... [truncated by guardrail]`;
    }
    if (this.policy.redactPII) {
      text = redactPII(text);
    }
    if (this.policy.blockInjectionPatterns) {
      const hit = detectInjection(text);
      if (hit) {
        return {
          text: `[BLOCKED BY GUARDRAIL ${hit.rule}] The observation contained a directive-style instruction. It was removed from the agent's context.`,
          blocked: hit.rule,
        };
      }
    }
    return { text, blocked: null };
  }
}
