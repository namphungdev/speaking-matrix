#!/usr/bin/env node
/**
 * Single vendor-agnostic background LLM entrypoint (AGENT_HARNESS_STANDARD.md §1.1).
 * Disabled by default to enforce 0-token deterministic operation unless explicitly configured.
 */

console.error(
  '[harness/bin/llm] Background LLM invocation is disabled by default. ' +
    'Use deterministic 0-token checks in harness/checks.tsv or configure a mediated provider adapter.',
);
process.exit(2);
