# Actual Budget to Beancount Bridge

A seamless, automated bridge that extracts financial data from an [Actual Budget](https://actualbudget.com/) instance and cleanly formats it into a double-entry, Plain Text Accounting (PTA) ledger for use with Beancount or [rustledger](https://github.com/vadorovsky/rustledger).

## Features
* **Automated Extraction:** Uses the official `@actual-app/api` to securely download your budget database.
* **Split Transaction Support:** Intelligently parses Actual's parent/child transactions into mathematically balanced Beancount postings.
* **Smart Account Routing:** Uses a manual liability map to correctly route credit cards and loans to `Liabilities` while defaulting standard bank accounts to `Assets`.
* **Transfer Handling:** Uses an `Equity:Transfers` clearing account to automatically balance internal account transfers without duplicating transactions.
* **Dynamic Account Generation:** Includes a shell script to automatically extract and declare new accounts/categories in an `accounts.beancount` file.

## Prerequisites
* **Node.js** (v18 or higher recommended)
* An active Actual Budget instance (e.g., hosted on PikaPods, local network, etc.)
* Your Actual Budget **Sync ID** (Found in Actual Budget: Settings -> Show advanced settings -> Sync ID)
* *Optional but recommended:* A Beancount engine like `rustledger` and the `fava` web dashboard.

## Installation

1. Clone the repository and navigate into the project folder:
   ```bash
   git clone [https://github.com/yourusername/actual-to-pta.git](https://github.com/yourusername/actual-to-pta.git)
   cd actual-to-pta
