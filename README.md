# Order Exception Tracker

An interactive **AngularJS and JavaScript operations dashboard** for identifying delayed orders, prioritizing exceptions, assigning owners, and tracking recovery actions in a simulated hardware supply-chain workflow.

**[Try the live demo](https://jahnvioberoi.github.io/order-exception-tracker/)** · **Tech stack:** AngularJS 1.8.3, JavaScript, HTML/CSS, browser localStorage, Node.js tests

> **Demo scope:** Uses synthetic order data and deterministic business rules. Built with AI assistance; the application itself does **not** run an AI/ML model or connect to real supplier systems.

## What the dashboard does

- **Prioritizes exceptions:** Identifies overdue orders, classifies risk, flags stale high-risk items for escalation, and surfaces missing or invalid data.
- **Tracks ownership and recovery:** Lets users update owners, statuses, delay reasons, due dates, and recovery ETAs. Every update requires an action note and is recorded in an activity history.
- **Supports operational decisions:** Provides searchable, filterable worklists, suggested next steps, and a summary of open, late, blocked, and high-risk orders.
- **Generates status reports:** Produces a copyable, human-reviewable summary with escalation details and activity counts for the latest and previous seven-day periods.
- **Preserves demo changes:** Saves updates in browser localStorage and offers a reset to restore the original sample data.

## Explore the demo

1. Open the **[live dashboard](https://jahnvioberoi.github.io/order-exception-tracker/)** and review the risk summary and prioritized order list.
2. Select an exception, update its owner or recovery plan, and enter an action note. Check the activity history.
3. Open the status report to see current risks, escalation candidates, and recent operational activity.

Sample orders use dates relative to the current day, so the dashboard remains meaningful over time.

## How it works

![Application architecture](assets/architecture.svg)

The application separates **business logic** from its AngularJS interface:

| Component | Responsibility |
| --- | --- |
| [`logic.js`](logic.js) | Date validation, risk classification, escalation rules, activity metrics, and report generation |
| [`app.js`](app.js) | Dashboard state, filtering, editing, and report interactions |
| [`data.js`](data.js) | Reproducible synthetic order scenarios |
| [`storage.js`](storage.js) | Versioned localStorage persistence with fallback behavior |
| [`logic.test.js`](logic.test.js) and [`storage.test.js`](storage.test.js) | Automated tests for business rules and persistence |

**Example rule:** An unresolved order is marked high risk when it is overdue and either has priority `P0` or is more than seven days late. High-risk orders with no recorded update for more than two days are flagged for human escalation. Invalid dates are marked as data issues rather than treated as on-track orders.

## Run and test

Open `index.html` in a browser, or use the [hosted demo](https://jahnvioberoi.github.io/order-exception-tracker/). An internet connection is required to load AngularJS from its CDN.

To run the tests, use Node.js 20+:

```bash
npm test
```

The repository's [GitHub Actions workflow](.github/workflows/ci-pages.yml) runs automated tests before deploying the demo to GitHub Pages.

## Scope and technical considerations

This is a **frontend prototype**, not a production order-management platform. It has no backend, supplier APIs, authentication, shared database, or automatic notifications. Browser storage is local to each device and is not suitable for sensitive information or multi-user coordination.

AngularJS is an end-of-life framework used here to demonstrate work with legacy frontend technology. Escalations and recommended actions are **rule-based suggestions for human review**, not autonomous decisions; the status report is generated from stored events rather than by an AI model.
