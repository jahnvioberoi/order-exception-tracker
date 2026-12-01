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

## Study plan
1. Run it and the tests. Click "Mark updated" and explain why the row changes.
2. Read `logic.js`. Predict each test result before running it.
3. Change the silent-day limit from 2 to 3. See which test fails and fix it.
4. Add a filter by owner yourself, without help.
5. Read `app.js` and `index.html`: module, controller, ng-repeat, ng-model, filter.

## Questions to answer aloud
- What problem does this solve, and for whom?
- Why are the rules separate from the UI?
- Why these thresholds? (They are assumptions, not industry standards.)
- AngularJS reached end of life in January 2022. Why use it, and what would you use today?
- What would need to change for real data?

## Limitations
No backend, saved data, login, real integrations or AI model.
