<!--
OWNER: all agents (append-only)
PURPOSE: Audit trail of bounces, deviations from original spec/design, and
         judgment calls. Prevents context loss across bounces between agents.
DOD:
  - Every deviation or bounce gets one line here, appended, never edited/removed
  - Format: - {YYYY-MM-DD} | {agent} | {what happened} | {reason}
  - Agents append with the append_decision tool, which adds the date and agent
  - Bug fix and improvement tickets update this feature's docs in place and
    log each change here: CHANGE #{ticket} ({bug|improvement}) {doc}: {before} → {after} | {why}
-->

# Decisions Log

<!-- Append new entries below this line. Do not edit or remove prior entries. -->

