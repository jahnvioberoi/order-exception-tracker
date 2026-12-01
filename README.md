# Order Exception Tracker

A small AngularJS dashboard that flags late orders, suggests a next step and drafts a weekly summary.
All data is synthetic. Built with AI assistance. No AI model runs inside the app.

## Run
- App: open `index.html` in a browser (needs internet to load AngularJS).
- Tests: `node --test logic.test.js`

## Workflow
`data.js` (orders) -> `logic.js` (rules) -> `app.js` (controller) -> `index.html` (view)

## Rules
- Late and either P0 or more than 7 days late: High. Other late orders: Medium.
- High risk with no update for more than 2 days: escalate.

## Limitations
No backend, saved data, login, real integrations or AI model.
