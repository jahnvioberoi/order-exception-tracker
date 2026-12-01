# Order Exception Tracker

**AngularJS + JavaScript operations dashboard** for a simulated hardware-order workflow. It flags late orders, prioritizes risk, records owner actions and recovery ETAs, and prepares a draft program-status report.

> **Scope:** An independent **prototype** using entirely **synthetic** order data. This is not a live supply-chain system. No company data is used or required. Built with AI assistance; all rules are deterministic. No AI model runs inside the app.

## Demo

- **Live demo:** https://jahnvioberoi.github.io/order-exception-tracker/ — published through GitHub Actions. Synthetic data only.
- **Run locally:** Open `index.html` in a browser. An internet connection is needed to load AngularJS 1.8.3 from cdnjs.
- **Automated tests:** Run `node --test logic.test.js storage.test.js` (Node.js 20+; no install step).

## Architecture

![Architecture diagram](assets/architecture.svg)

| File | Responsibility |
| --- | --- |
| `data.js` | Seed *relative-date*, synthetic sample orders. |
| `logic.js` | Pure validation, risk classification, escalation, 7-day metrics, and activity changes. |
| `storage.js` | Versioned browser `localStorage` persistence and corruption fallback. |
| `app.js` | AngularJS controller, filtering, human-in-the-loop updates, report copy, reset. |
| `index.html`, `styles.css` | Accessible, responsive dashboard and worklist. |
| `logic.test.js`, `storage.test.js` | Automated unit tests for business rules, transitions, and storage behavior. |

### Business rules

1. A non-resolved order due before today is **late**.
2. A late order with priority **P0** or **more than 7 days late** is **High** risk; other late orders are **Medium**.
3. Escalate a **High** risk order if the last recorded update is **more than 2 days old**. A stale timestamp is *not* a proxy for recovery actions.
4. Missing, malformed, or nonexistent due/update dates are **Data issue**, not silently "On track".
5. A user must record an **action note** when changing owner, status, reason, due date, or ETA. Changes are timestamped in an **activity log**, including previous and new due dates, delay reasons, and recovery ETAs. Date fields use text inputs and the business rules reject invalid values rather than silently clearing them.
6. **Resolved** exceptions no longer count as active; reopening them restores active monitoring. This is an exception-tracking status, not proof of physical delivery.
7. Weekly report shows **created**, **resolved**, and **recorded update** event counts for the latest seven days and the preceding seven days. These are genuine event counts from the demo's history, not inferred shipping-performance trends.

## Features

- Risk summary: open orders, overdue, high risk, blocked, escalation, and data-issue counts.
- Search, status/risk filters, recommended actions, and escalations needing human review.
- Edit owner, status, delay reason, planned due date, recovery ETA, and required action note. Review historical changes.
- Locally persisted updates with **Reset demo** to restore the starting sample.
- Ready-to-copy, explicitly **human-review** program-status report.
- Responsive mobile/desktop layout, semantic tables, keyboard-accessible native controls.

## Design decisions and trade-offs

- **AngularJS 1.8.3** was chosen to practise building a small application with a legacy framework. AngularJS is **end-of-life** and should not be used for new production systems.
- **Pure business rules** are independent of the AngularJS controller and can be tested with Node's built-in test runner.
- **No backend or login:** localStorage is intentionally simple and cannot safely handle sensitive information or coordinate concurrent users. Every browser/device has independent data.
- **No automatic escalation email:** recommendations are displayed to a human. This avoids implying an integration that does not exist.
- **No AI inference:** the rule-based summary is not a generated AI response. Integrating Gemini/Vertex AI would require a secured backend, server-side credentials, access controls, and output evaluation.
- **Date handling:** use local calendar dates for "today", UTC calendar-day arithmetic for overdue durations, relative synthetic fixtures for evergreen demos, and validation in the JavaScript rules to reject invalid date input.

## Limitations / next steps

Not production-ready: no authentication, centralized audit log, database, supplier API, or role-based access control. The browser's local storage is not tamper-proof. A production version would add a backend (e.g., Python/FastAPI), database, authorization, durable event stream, structured monitoring, and a secured optional AI-powered status-draft service with human approval. No measurable operational savings are claimed from the prototype.

## Publishing on GitHub Pages

1. Open repository **Settings → Pages**.
2. Set **Build and deployment → Source → GitHub Actions**.
3. Push or rerun the **Test and deploy demo** workflow on `main`.
4. Check the **Actions** tab for a green **tests** job and **deploy** job, then open the [live demo](https://jahnvioberoi.github.io/order-exception-tracker/).

The static site fetches AngularJS from a public CDN; browser access to that CDN is required. No API keys belong in the frontend or this repository.
