require('dotenv').config();
const api = require('@actual-app/api');
const fs = require('fs');

const dataDir = './actual-sync-data';
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

// Manual Liability Mapping
const liabilityAccounts = [
  "Shawn's Chase", 
  "Rachel's Chase",
  "Citi Credit Card"
];

async function exportToBeancount() {
  console.log('Connecting to PikaPods server...');
  
  await api.init({
    dataDir: dataDir, 
    serverURL: process.env.ACTUAL_SERVER_URL, // REPLACE
    password: process.env.ACTUAL_PASSWORD,               // REPLACE
  });

  const syncId = process.env.ACTUAL_SYNC_ID;               // REPLACE
  console.log(`Downloading budget: ${syncId}...`);
  await api.downloadBudget(syncId);

  console.log('Querying transactions...');
  const { data: transactions } = await api.runQuery(
    api.q('transactions')
      // WE ADDED THE PARENT/CHILD IDs TO THIS QUERY
      .select([
        'id', 'is_parent', 'is_child', 'parent_id', 
        'date', 'amount', 'account.name', 'category.name', 
        'payee.name', 'notes', 'transfer_id'
      ])
  );

  let beancountData = "; Auto-generated from Actual Budget PikaPod\n\n";

  // 1. Sort transactions into Normal, Parents, and Children
  const parents = {};
  const children = {};
  const normal = [];

  for (let t of transactions) {
    if (!t.date || !t.amount) continue;

    if (t.is_parent) {
      parents[t.id] = t;
    } else if (t.is_child) {
      if (!children[t.parent_id]) children[t.parent_id] = [];
      children[t.parent_id].push(t);
    } else {
      normal.push(t);
    }
  }

  // 2. Helper function to make names 100% Beancount safe
  const cleanName = (name) => {
    return (name || 'Unknown')
      .replace(/'/g, '')             // Remove apostrophes completely
      .replace(/[^A-Za-z0-9]/g, '-') // Turn any symbol/space into a hyphen
      .replace(/-+/g, '-');          // Remove duplicate hyphens 
  };

  // 3. Process Normal Transactions
  for (let t of normal) {
    const date = t.date;
    const payee = t['payee.name'] || 'Unknown Payee';
    const notes = t.notes ? ` "${t.notes}"` : '';
    
    const rawAccountName = t['account.name'] || 'Unknown';
    const accountName = cleanName(rawAccountName);
    const amount = api.utils.integerToAmount(t.amount);
    
    const rootAccount = liabilityAccounts.includes(rawAccountName) ? 'Liabilities' : 'Assets';
    const beancountAccount = `${rootAccount}:${accountName}`;

    let beancountCategory;
    if (t.transfer_id) {
      beancountCategory = 'Equity:Transfers';
    } else {
      const categoryName = cleanName(t['category.name'] || 'Uncategorized');
      beancountCategory = amount < 0 ? `Expenses:${categoryName}` : `Income:${categoryName}`;
    }

    beancountData += `${date} * "${payee}"${notes}\n`;
    beancountData += `  ${beancountAccount}  ${amount.toFixed(2)} USD\n`;
    beancountData += `  ${beancountCategory}  ${(-amount).toFixed(2)} USD\n\n`;
  }

  // 4. Process Split Transactions
  for (let parentId in parents) {
    const p = parents[parentId];
    const childList = children[parentId] || [];

    const date = p.date;
    const payee = p['payee.name'] || 'Unknown Payee';
    const notes = p.notes ? ` "${p.notes}"` : '';

    const rawAccountName = p['account.name'] || 'Unknown';
    const accountName = cleanName(rawAccountName);
    const parentAmount = api.utils.integerToAmount(p.amount);

    const rootAccount = liabilityAccounts.includes(rawAccountName) ? 'Liabilities' : 'Assets';
    const beancountAccount = `${rootAccount}:${accountName}`;

    // Write the parent header and the main bank account total
    beancountData += `${date} * "${payee}"${notes}\n`;
    beancountData += `  ${beancountAccount}  ${parentAmount.toFixed(2)} USD\n`;

    // Loop through the children and write the individual categories
    for (let c of childList) {
      const childAmount = api.utils.integerToAmount(c.amount);
      let beancountCategory;

      if (c.transfer_id) {
        beancountCategory = 'Equity:Transfers';
      } else {
        const categoryName = cleanName(c['category.name'] || 'Uncategorized');
        beancountCategory = childAmount < 0 ? `Expenses:${categoryName}` : `Income:${categoryName}`;
      }

      beancountData += `  ${beancountCategory}  ${(-childAmount).toFixed(2)} USD\n`;
    }
    beancountData += '\n'; // Add a blank line after the split is finished
  }

  fs.writeFileSync('actual_export.beancount', beancountData);
  console.log('Successfully exported to actual_export.beancount!');
  
  await api.shutdown();
}

exportToBeancount().catch(console.error);
