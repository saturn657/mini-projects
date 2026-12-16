# PocketLedger

A responsive, browser-based personal finance tracker built with vanilla HTML, CSS and JavaScript.

## Features

- Record income and expenses with a description, amount, category and date.
- View your total balance, income and expenses at a glance.
- Review any month’s income, expenses, net savings, transaction count and savings rate, with an expense comparison against the previous month.
- Export the selected month’s transactions as a separate CSV backup directly from the monthly report.
- Set a monthly expense budget and track spending against the limit.
- Save, edit and delete recurring income or expense templates, then record each once per month when due.
- Search transactions, filter by type, category or date range, and sort by date or amount. Reset every filter and return to the default newest-first view with one click.
- View live income, expense, net and matching-entry totals for the current filtered transaction list.
- Edit existing entries without losing their original creation order.
- Delete an entry with a confirmation step.
- Export your full transaction history or only the currently filtered transactions as separate CSV files.
- Import a backup later without replacing existing entries.
- Skip invalid CSV rows and avoid importing duplicate transactions when restoring a backup.
- Keep transactions, budget settings and recurring templates between visits with browser local storage.
- Responsive layout for desktop and mobile screens.

## Run locally

No build tools or dependencies are required. Open `index.html` in a modern browser, or serve this folder with a local static server.

## Privacy

Transaction data, budget settings and recurring templates are stored in the current browser using local storage. Recurring entries are added only when you press “Record this month”; the app does not create payments automatically. Nothing is sent to a server. Clearing this site's browser data will remove the saved ledger, so export a CSV backup if you need one.

## Built with

HTML · CSS · JavaScript · Browser Local Storage