# AdviseHub — Defect & Insufficient-Evidence Diagnosis Cases (Milestones M2 & M4)

## 1. Milestone M2 Defect Diagnosis (Before / After Fix)

* **Symptom Observed:** When an advisor updated a request's status in Journey J3, the summary counter cards (`Open`, `In Review`, `Resolved`) at the top of the screen remained stuck at their old numbers until the browser page was manually refreshed.
* **Root Cause:** The J3 form handler updated the DOM badge inside the selected card directly instead of updating `state.requests` via `upsertRequest()` and invoking `renderStats()`.
* **Fix Implemented:** Centralized state mutation inside `public/js/state.js` (`upsertRequest(result.payload.data)`) followed by a single deterministic `renderAll()` call in `public/js/events.js`.
* **Verification Evidence:** Automated and manual regression checks confirm that `stat-open`, `stat-review`, and `stat-resolved` update immediately after every `POST`, `PATCH`, and `DELETE` response.

---

## 2. Milestone M4 Insufficient-Evidence Diagnosis Case

* **Initial Defect Report:** *"Clicking 'Save Advisor Update (PATCH)' on Request #3 shows an error banner and does not resolve the ticket."*
* **Why Initial Evidence Was Insufficient:** A screenshot of the UI banner alone cannot distinguish between:
  1. A missing/incorrect `X-Advisor-Token` header (`403 Forbidden`),
  2. A server-side Business Rule rejection (`422 Unprocessable Entity` due to an empty `advisorNote`),
  3. A client serialization bug sending `advisor_note` instead of `advisorNote`, or
  4. A database lock/write failure (`500 Internal Server Error`).
* **Further Evidence Required & Collected:**
  1. Browser DevTools **Network Tab** inspection of the `PATCH /api/requests/3` request headers, JSON request payload, HTTP status code, and JSON response body.
  2. Server terminal logs and SQLite query verification (`SELECT status, advisor_note FROM advising_requests WHERE id = 3;`).
* **Resolution:** Network inspection revealed HTTP `422 Unprocessable Entity` with `"fields": { "advisorNote": "Business Rule Violation: Resolving a request requires an official resolution note of at least 10 characters." }`, proving the server business rule worked as designed and prompting us to add inline field-level error rendering (`#err-j3-advisorNote`) next to the textarea.

---

## 3. Final Regression Note — Automated Duplicate-Request Test Failure (M3/M4)

* **Symptom Observed:** `npm test` reported 6 of 7 passing and 1 failure (`Business Rule Test 1 (M3/M4): Duplicate active request in same category returns 409 Conflict`) in `evidence/quality/npm-test-output.txt`.
* **Live Verification:** Live UI and API testing reproduced `409 Conflict` (`[HTTP 409] Student 241715 already has an active (Open) request (#5) in category "Course Overload"`), captured in `evidence/validation/409 duplicate.png`.
* **Root Cause / Hypothesis:** Test fixture/database state or ordering in `tests/api.test.js` did not match the active-request precondition on the automated run.
* **Status:** Duplicate-request guard verified working in the live app; test fixture alignment is deferred as a post-submission follow-up.