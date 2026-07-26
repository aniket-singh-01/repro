import { Evidence } from '../reports/evidence';

export interface PromptInput {
  complaint: string;
  pageUrl: string;
  evidence: Evidence;
  reportId: string;
}

function formatEvidence(evidence: Evidence): string {
  const lines: string[] = [];

  if (evidence.consoleErrors.length > 0) {
    lines.push('Console errors (most recent first):');
    for (const error of evidence.consoleErrors.slice(0, 5)) {
      lines.push(`  - ${error.message}`);
      if (error.stack) {
        lines.push(`    ${error.stack.split('\n').slice(0, 4).join('\n    ')}`);
      }
    }
  }

  if (evidence.failedRequests.length > 0) {
    lines.push('Failed network requests:');
    for (const request of evidence.failedRequests.slice(0, 5)) {
      lines.push(`  - ${request.method} ${request.url} -> ${request.status}`);
    }
  }

  if (evidence.clickPath.length > 0) {
    lines.push('What the user did, in order:');
    evidence.clickPath.slice(-8).forEach((step, index) => {
      const label = step.text ? ` ("${step.text}")` : '';
      lines.push(`  ${index + 1}. clicked ${step.selector}${label}`);
    });
  }

  lines.push(`Viewport: ${evidence.viewport.width}x${evidence.viewport.height}`);
  lines.push(`User agent: ${evidence.userAgent}`);
  if (evidence.appVersion) {
    lines.push(`App version: ${evidence.appVersion}`);
  }

  return lines.join('\n');
}

/**
 * The contract that makes the resulting PR trustworthy: the agent must land a
 * test that fails against unmodified code before it is allowed to change any
 * behaviour. A PR that cannot prove the bug existed is not worth reviewing.
 */
export function buildInvestigationPrompt(input: PromptInput): string {
  return `A real end user of this application reported a problem. You are going to
turn that report into a pull request.

THE REPORT, IN THE USER'S OWN WORDS:
"${input.complaint}"

Page: ${input.pageUrl}

EVIDENCE CAPTURED IN THEIR BROWSER AT THE TIME:
${formatEvidence(input.evidence)}

HOW TO WORK THIS:

1. Locate the code responsible. The click path and the failing request tell you
   which handler ran; start there rather than searching the whole repo.

2. Write a test that reproduces the reported behaviour and RUN IT. It must fail
   against the current, unmodified source. If it passes, you have not reproduced
   the report - go back to step 1. Commit this test on its own, with a message
   describing the observed wrong behaviour.

3. Only now fix the source. Re-run the test; it must pass. Run the surrounding
   suite to confirm you broke nothing. Commit the fix separately.

4. Open a pull request:
   - Title: the user's complaint, cleaned up to one line. Keep their framing.
   - Body: what was actually wrong (root cause, not a restatement of symptoms),
     why the fix addresses it, and anything a reviewer should check by hand.
   - End the body with: "Reported via Repro - report ${input.reportId}"

IF YOU CANNOT FIX IT: do not guess and do not open a speculative fix. Commit the
failing test alone, open the PR with the test plus your diagnosis of what is
wrong and where, and say explicitly that the fix is unresolved. A precise
diagnosis is a good outcome; a plausible-looking wrong patch is not.

Never weaken, skip, or delete an existing test to make the suite pass.`;
}
