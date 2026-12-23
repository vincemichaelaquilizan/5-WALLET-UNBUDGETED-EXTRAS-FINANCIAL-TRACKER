const STORAGE_KEY = 'wallet_tracker_feb_may_2027_v1';

const WALLETS = [
  'Personal Allowance',
  'Mortgages & Fixed Obligations',
  'Baby Project Fund',
  'MLC Wallet',
  'Baguio Wallet',
  'Others (Unbudgeted / Extra)'
];

const CATEGORIES = [
  'Food & Dining',
  'Groceries & Palengke',
  'Transportation & Gas',
  'Mortgages (House & Car)',
  'House Bills & Utilities',
  'Financial Help to Parents',
  'All Insurance',
  'Load / Internet / Subscriptions',
  'Shopping & Personal',
  'Health & Medicine',
  'Entertainment & Leisure',
  'Baby Project (Gear, Checkups & Supplies)',
  'MLC Training & Documents',
  'Baguio Travel (Hotel, Food & Pasabuy)',
  'Appliances & Home Upgrades',
  'Tattoo & Body Art',
  'Others / Unplanned Splurge'
];

const MODES = [
  'Cash',
  'GCash',
  'Maya',
  'Online Banking',
  'Auto-Debit',
  'Debit Card',
  'Credit Card',
  'MarCoPay / Remittance'
];

const MONTHS_META = [
  { key: '2027-02', name: 'February 2027', year: 2027, month: 2, days: 28 },
  { key: '2027-03', name: 'March 2027', year: 2027, month: 3, days: 31 },
  { key: '2027-04', name: 'April 2027', year: 2027, month: 4, days: 30 },
  { key: '2027-05', name: 'May 2027', year: 2027, month: 5, days: 31 }
];

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_NAMES = ['', 'January', 'February', 'March', 'April', 'May'];

function getWeekNum(day) {
  if (day <= 7) return 1;
  if (day <= 14) return 2;
  if (day <= 21) return 3;
  if (day <= 28) return 4;
  return 5;
}

// Default State
let appState = {
  budgets: {
    personal: 50000,
    mortgages: 79500,
    baby: 150000,
    mlc: 60000,
    baguio: 25000
  },
  logs: {} // key: "YYYY-MM-DD_itemIdx" -> { desc, wallet, amount, category, mode }
};

function fmt(num) {
  return Number(num || 0).toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.budgets) appState.budgets = { ...appState.budgets, ...parsed.budgets };
      if (parsed.logs) appState.logs = parsed.logs;
      document.getElementById('saveStatus').textContent = 'Loaded saved data';
    }
  } catch (e) {
    console.error(e);
  }
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    document.getElementById('saveStatus').textContent = `Saved at ${now}`;
    showToast('✅ Progress saved to browser storage!');
  } catch (e) {
    alert('Failed to save progress in browser storage. Please use Download Backup (.json).');
  }
}

function exportBackup() {
  const blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `5-Wallet-Tracker-Backup-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('⬇️ Backup file downloaded!');
}

function importBackup(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const parsed = JSON.parse(e.target.result);
      if (parsed.budgets && parsed.logs) {
        appState = parsed;
        syncBudgetInputs();
        populateAllLogInputs();
        recalculateAll();
        saveProgress();
        showToast('⬆️ Backup restored successfully!');
      } else {
        alert('Invalid backup file format.');
      }
    } catch (err) {
      alert('Error reading JSON backup file.');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

function exportCSV() {
  let rows = [['Date', 'Date & Day', 'Week', 'Item #', 'Saan Ginastos', 'Wallet Source', 'Amount', 'Category', 'Notes / Mode']];
  MONTHS_META.forEach(m => {
    for (let d = 1; d <= m.days; d++) {
      const dateStr = `${m.key}-${String(d).padStart(2, '0')}`;
      const dt = new Date(m.year, m.month - 1, d);
      const dayLabel = `${MONTH_NAMES[m.month]} ${d} - ${DAY_NAMES[dt.getDay()]}`;
      const wk = `Week ${getWeekNum(d)}`;
      for (let i = 1; i <= 10; i++) {
        const entry = appState.logs[`${dateStr}_${i}`] || {};
        if (entry.desc || entry.amount || entry.wallet || entry.category) {
          rows.push([
            dateStr,
            `"${dayLabel}"`,
            wk,
            `Item ${i}`,
            `"${(entry.desc || '').replace(/"/g, '""')}"`,
            `"${entry.wallet || ''}"`,
            entry.amount || 0,
            `"${entry.category || ''}"`,
            `"${entry.mode || ''}"`
          ]);
        }
      }
    }
  });
  const csvContent = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Gastos-Log-Feb-May-2027.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('📊 CSV exported!');
}

function resetAllData() {
  if (!confirm('Are you sure you want to clear all entered expenses and reset budgets to default?')) return;
  appState = {
    budgets: { personal: 50000, mortgages: 79500, baby: 150000, mlc: 60000, baguio: 25000 },
    logs: {}
  };
  localStorage.removeItem(STORAGE_KEY);
  syncBudgetInputs();
  populateAllLogInputs();
  recalculateAll();
  document.getElementById('saveStatus').textContent = 'Reset complete';
  showToast('🗑️ Tracker reset to default');
}

function switchTab(tabId, btn) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
  document.getElementById(`tab-${tabId}`).classList.add('active');
}

function syncBudgetInputs() {
  document.getElementById('cap_personal').value = appState.budgets.personal;
  document.getElementById('cap_mortgages').value = appState.budgets.mortgages;
  document.getElementById('cap_baby').value = appState.budgets.baby;
  document.getElementById('cap_mlc').value = appState.budgets.mlc;
  document.getElementById('cap_baguio').value = appState.budgets.baguio;
}

function onBudgetChange() {
  appState.budgets.personal = parseFloat(document.getElementById('cap_personal').value) || 0;
  appState.budgets.mortgages = parseFloat(document.getElementById('cap_mortgages').value) || 0;
  appState.budgets.baby = parseFloat(document.getElementById('cap_baby').value) || 0;
  appState.budgets.mlc = parseFloat(document.getElementById('cap_mlc').value) || 0;
  appState.budgets.baguio = parseFloat(document.getElementById('cap_baguio').value) || 0;
  recalculateAll();
}

function buildMonthTabs() {
  const container = document.getElementById('monthTabsContainer');
  let html = '';

  const walletOpts = `<option value="">-- Select Wallet --</option>` + WALLETS.map(w => `<option value="${w}">${w}</option>`).join('');
  const catOpts = `<option value="">-- Category --</option>` + CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('');
  const modeOpts = `<option value="">-- Mode --</option>` + MODES.map(m => `<option value="${m}">${m}</option>`).join('');

  MONTHS_META.forEach(m => {
    html += `
    <div id="tab-${m.key}" class="tab-pane">
      <div class="month-layout">
        <!-- Left: Daily Gastos Log -->
        <div class="card">
          <div class="card-title">
            <span>DAILY GASTOS LOG – ${m.name.toUpperCase()}</span>
            <span id="monthHeaderTotal_${m.key}" style="color:var(--accent);">Total: ₱0</span>
          </div>
          <div class="filter-bar">
            <label><strong>Filter Day:</strong>
              <select id="filterDay_${m.key}" onchange="filterMonthRows('${m.key}')">
                <option value="ALL">All Days (1 - ${m.days})</option>
                ${Array.from({length: m.days}, (_, idx) => `<option value="${idx+1}">Day ${idx+1}</option>`).join('')}
              </select>
            </label>
            <label><strong>Filter Wallet:</strong>
              <select id="filterWallet_${m.key}" onchange="filterMonthRows('${m.key}')">
                <option value="ALL">All Wallets</option>
                ${WALLETS.map(w => `<option value="${w}">${w}</option>`).join('')}
              </select>
            </label>
            <label>
              <input type="checkbox" id="filterFilled_${m.key}" onchange="filterMonthRows('${m.key}')"> Show filled rows only
            </label>
          </div>
          <div class="table-wrap" style="max-height: 76vh; overflow-y: auto;">
            <table class="log-table" id="logTable_${m.key}">
              <thead style="position: sticky; top: 0; z-index: 10;">
                <tr>
                  <th style="width:145px;">Date & Day</th>
                  <th style="width:58px;">Week</th>
                  <th style="width:55px;">Item</th>
                  <th style="min-width:160px;">Saan Ginastos (Free-Form)</th>
                  <th style="min-width:165px;">Wallet Source</th>
                  <th style="width:105px;" class="num">Amount</th>
                  <th style="min-width:165px;">Category</th>
                  <th style="width:95px;" class="num">Daily Total</th>
                  <th style="min-width:125px;">Notes / Mode</th>
                </tr>
              </thead>
              <tbody>`;

    for (let d = 1; d <= m.days; d++) {
      const dateStr = `${m.key}-${String(d).padStart(2, '0')}`;
      const dt = new Date(m.year, m.month - 1, d);
      const dayLabel = `${MONTH_NAMES[m.month]} ${d} - ${DAY_NAMES[dt.getDay()]}`;
      const wk = getWeekNum(d);

      for (let i = 1; i <= 10; i++) {
        const key = `${dateStr}_${i}`;
        const defaultMode = (m.key === '2027-02' && d === 1 && i <= 4) ? 'Cash' : ((m.key === '2027-02' && d === 1 && i === 5) ? 'GCash' : '');
        html += `
        <tr data-month="${m.key}" data-day="${d}" data-item="${i}" id="row_${key}" class="${i === 1 ? 'day-start' : ''}">
          ${i === 1 ? `<td rowspan="10" class="day-cell" id="daycell_${dateStr}"><div>${dateStr}</div><div style="font-size:11px;color:#475569;">${dayLabel}</div></td>` : ''}
          <td class="center" style="color:#64748b;font-size:11px;">Wk ${wk}</td>
          <td class="center" style="color:#64748b;font-size:11px;">#${i}</td>
          <td><input type="text" id="desc_${key}" placeholder="Item details..." oninput="onEntryChange('${key}', '${dateStr}')"></td>
          <td><select id="wallet_${key}" onchange="onEntryChange('${key}', '${dateStr}')">${walletOpts}</select></td>
          <td><input type="number" step="0.01" min="0" id="amt_${key}" placeholder="0" oninput="onEntryChange('${key}', '${dateStr}')"></td>
          <td><select id="cat_${key}" onchange="onEntryChange('${key}', '${dateStr}')">${catOpts}</select></td>
          ${i === 1 ? `<td rowspan="10" class="daily-total-cell" id="daytot_${dateStr}">0</td>` : ''}
          <td><select id="mode_${key}" onchange="onEntryChange('${key}', '${dateStr}')">${modeOpts}</select></td>
        </tr>`;
      }
    }

    html += `
              </tbody>
            </table>
          </div>
        </div>

        <!-- Right: Sticky Summaries -->
        <div class="sticky-sidebar">
          <div class="card">
            <div class="card-title">${m.name.toUpperCase()} – WALLET SUMMARY</div>
            <table>
              <thead>
                <tr><th>Wallet Fund</th><th class="num">Pool</th><th class="num">Spent</th><th class="num">Remaining</th><th class="num">%</th></tr>
              </thead>
              <tbody id="mWalletSum_${m.key}"></tbody>
            </table>
          </div>

          <div class="card">
            <div class="card-title">${m.name.toUpperCase()} – WEEKLY BY WALLET</div>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr><th>Week</th><th class="num">Pers.</th><th class="num">Mort.</th><th class="num">Baby</th><th class="num">MLC</th><th class="num">Bag.</th><th class="num">Oth.</th><th class="num">Total</th></tr>
                </thead>
                <tbody id="mWeeklySum_${m.key}"></tbody>
              </table>
            </div>
          </div>

          <div class="card" style="max-height: 320px; overflow-y: auto;">
            <div class="card-title">${m.name.toUpperCase()} – CATEGORY BREAKDOWN</div>
            <table>
              <thead>
                <tr><th>Category</th><th class="num">Amount</th><th class="num">%</th></tr>
              </thead>
              <tbody id="mCatSum_${m.key}"></tbody>
            </table>
          </div>
        </div>
      </div>
    </div>`;
  });

  container.innerHTML = html;
}

function populateAllLogInputs() {
  MONTHS_META.forEach(m => {
    for (let d = 1; d <= m.days; d++) {
      const dateStr = `${m.key}-${String(d).padStart(2, '0')}`;
      for (let i = 1; i <= 10; i++) {
        const key = `${dateStr}_${i}`;
        const defaultMode = (m.key === '2027-02' && d === 1 && i <= 4) ? 'Cash' : ((m.key === '2027-02' && d === 1 && i === 5) ? 'GCash' : '');
        const entry = appState.logs[key] || { desc: '', wallet: '', amount: '', category: '', mode: defaultMode };
        document.getElementById(`desc_${key}`).value = entry.desc || '';
        document.getElementById(`wallet_${key}`).value = entry.wallet || '';
        document.getElementById(`amt_${key}`).value = entry.amount || '';
        document.getElementById(`cat_${key}`).value = entry.category || '';
        document.getElementById(`mode_${key}`).value = entry.mode !== undefined ? entry.mode : defaultMode;
        updateRowHighlight(key);
      }
    }
  });
}

function updateRowHighlight(key) {
  const row = document.getElementById(`row_${key}`);
  const desc = document.getElementById(`desc_${key}`).value.trim();
  const amt = parseFloat(document.getElementById(`amt_${key}`).value) || 0;
  if (desc || amt > 0) {
    row.classList.add('row-filled');
  } else {
    row.classList.remove('row-filled');
  }
}

function onEntryChange(key, dateStr) {
  const desc = document.getElementById(`desc_${key}`).value;
  const wallet = document.getElementById(`wallet_${key}`).value;
  const amtRaw = document.getElementById(`amt_${key}`).value;
  const amount = amtRaw === '' ? '' : parseFloat(amtRaw);
  const category = document.getElementById(`cat_${key}`).value;
  const mode = document.getElementById(`mode_${key}`).value;

  if (!desc && !wallet && !amount && !category && !mode) {
    delete appState.logs[key];
  } else {
    appState.logs[key] = { desc, wallet, amount, category, mode };
  }

  updateRowHighlight(key);
  recalculateAll();
}

function filterMonthRows(monthKey) {
  const dayVal = document.getElementById(`filterDay_${monthKey}`).value;
  const walletVal = document.getElementById(`filterWallet_${monthKey}`).value;
  const filledOnly = document.getElementById(`filterFilled_${monthKey}`).checked;
  const mMeta = MONTHS_META.find(m => m.key === monthKey);

  for (let d = 1; d <= mMeta.days; d++) {
    const dateStr = `${monthKey}-${String(d).padStart(2, '0')}`;
    const dayMatches = (dayVal === 'ALL' || Number(dayVal) === d);
    let visibleItems = [];

    for (let i = 1; i <= 10; i++) {
      const key = `${dateStr}_${i}`;
      const row = document.getElementById(`row_${key}`);
      const w = document.getElementById(`wallet_${key}`).value;
      const desc = document.getElementById(`desc_${key}`).value.trim();
      const amt = parseFloat(document.getElementById(`amt_${key}`).value) || 0;

      const walletMatches = (walletVal === 'ALL' || w === walletVal);
      const filledMatches = (!filledOnly || desc !== '' || amt > 0);

      if (dayMatches && walletMatches && filledMatches) {
        row.style.display = '';
        visibleItems.push(i);
      } else {
        row.style.display = 'none';
      }
    }

    // Adjust rowspan cells cleanly when filtering
    const dayCell = document.getElementById(`daycell_${dateStr}`);
    const totCell = document.getElementById(`daytot_${dateStr}`);
    if (visibleItems.length > 0) {
      const firstIdx = visibleItems[0];
      const firstRow = document.getElementById(`row_${dateStr}_${firstIdx}`);
      firstRow.insertBefore(dayCell, firstRow.firstChild);
      const modeCell = firstRow.lastElementChild;
      firstRow.insertBefore(totCell, modeCell);
      dayCell.rowSpan = visibleItems.length;
      totCell.rowSpan = visibleItems.length;
      dayCell.style.display = '';
      totCell.style.display = '';
    } else {
      dayCell.style.display = 'none';
      totCell.style.display = 'none';
    }
  }
}

function recalculateAll() {
  const b = appState.budgets;
  const total4MoBudget = (b.personal * 4) + (b.mortgages * 4) + b.baby + b.mlc + b.baguio;

  // Aggregators
  const totalByWallet = {
    'Personal Allowance': 0,
    'Mortgages & Fixed Obligations': 0,
    'Baby Project Fund': 0,
    'MLC Wallet': 0,
    'Baguio Wallet': 0,
    'Others (Unbudgeted / Extra)': 0
  };

  const weeklyMaster = [1, 2, 3, 4, 5].map(() => ({
    'Personal Allowance': 0,
    'Mortgages & Fixed Obligations': 0,
    'Baby Project Fund': 0,
    'MLC Wallet': 0,
    'Baguio Wallet': 0,
    'Others (Unbudgeted / Extra)': 0
  }));

  const catMaster = {};
  CATEGORIES.forEach(c => {
    catMaster[c] = {
      'Personal Allowance': 0,
      'Mortgages & Fixed Obligations': 0,
      'Baby Project Fund': 0,
      'MLC Wallet': 0,
      'Baguio Wallet': 0,
      'Others (Unbudgeted / Extra)': 0
    };
  });

  let babyRunning = b.baby;
  let mlcRunning = b.mlc;
  let baguioRunning = b.baguio;

  let monthlyMasterHtml = '';

  MONTHS_META.forEach(m => {
    const mWallet = {
      'Personal Allowance': 0,
      'Mortgages & Fixed Obligations': 0,
      'Baby Project Fund': 0,
      'MLC Wallet': 0,
      'Baguio Wallet': 0,
      'Others (Unbudgeted / Extra)': 0
    };
    const mWeekly = [1, 2, 3, 4, 5].map(() => ({
      'Personal Allowance': 0,
      'Mortgages & Fixed Obligations': 0,
      'Baby Project Fund': 0,
      'MLC Wallet': 0,
      'Baguio Wallet': 0,
      'Others (Unbudgeted / Extra)': 0
    }));
    const mCat = {};
    CATEGORIES.forEach(c => mCat[c] = 0);

    let monthTotalAll = 0;

    for (let d = 1; d <= m.days; d++) {
      const dateStr = `${m.key}-${String(d).padStart(2, '0')}`;
      const wkIdx = getWeekNum(d) - 1;
      let daySum = 0;

      for (let i = 1; i <= 10; i++) {
        const entry = appState.logs[`${dateStr}_${i}`];
        if (entry && entry.amount) {
          const amt = parseFloat(entry.amount) || 0;
          if (amt > 0) {
            daySum += amt;
            monthTotalAll += amt;
            const w = WALLETS.includes(entry.wallet) ? entry.wallet : 'Others (Unbudgeted / Extra)';
            mWallet[w] += amt;
            totalByWallet[w] += amt;
            mWeekly[wkIdx][w] += amt;
            weeklyMaster[wkIdx][w] += amt;

            if (entry.category && mCat[entry.category] !== undefined) {
              mCat[entry.category] += amt;
              catMaster[entry.category][w] += amt;
            }
          }
        }
      }
      const dayTotEl = document.getElementById(`daytot_${dateStr}`);
      if (dayTotEl) dayTotEl.textContent = fmt(daySum);
    }

    document.getElementById(`monthHeaderTotal_${m.key}`).textContent = `Month Total: ₱${fmt(monthTotalAll)}`;

    // Update running pools for vacation wallets
    babyRunning -= mWallet['Baby Project Fund'];
    mlcRunning -= mWallet['MLC Wallet'];
    baguioRunning -= mWallet['Baguio Wallet'];

    const mBudgetedSpent = mWallet['Personal Allowance'] + mWallet['Mortgages & Fixed Obligations'] + mWallet['Baby Project Fund'] + mWallet['MLC Wallet'] + mWallet['Baguio Wallet'];
    const mGrandTotal = mBudgetedSpent + mWallet['Others (Unbudgeted / Extra)'];

    monthlyMasterHtml += `
      <tr>
        <td><strong>${m.name}</strong></td>
        <td class="num">${fmt(b.personal)}</td>
        <td class="num">${fmt(mWallet['Personal Allowance'])}</td>
        <td class="num">${fmt(b.mortgages)}</td>
        <td class="num">${fmt(mWallet['Mortgages & Fixed Obligations'])}</td>
        <td class="num">${fmt(mWallet['Baby Project Fund'])}</td>
        <td class="num">${fmt(babyRunning)}</td>
        <td class="num">${fmt(mWallet['MLC Wallet'])}</td>
        <td class="num">${fmt(mlcRunning)}</td>
        <td class="num">${fmt(mWallet['Baguio Wallet'])}</td>
        <td class="num">${fmt(baguioRunning)}</td>
        <td class="num">${fmt(mWallet['Others (Unbudgeted / Extra)'])}</td>
        <td class="num"><strong>${fmt(mBudgetedSpent)}</strong></td>
        <td class="num"><strong>${fmt(mGrandTotal)}</strong></td>
      </tr>`;

    // Render Month Sidebar: Wallet Summary
    const mWalletRows = [
      { label: 'Personal Allowance', pool: b.personal, spent: mWallet['Personal Allowance'] },
      { label: 'Mortgages & Obligations', pool: b.mortgages, spent: mWallet['Mortgages & Fixed Obligations'] },
      { label: 'Baby Project Fund', pool: b.baby, spent: mWallet['Baby Project Fund'] },
      { label: 'MLC Wallet', pool: b.mlc, spent: mWallet['MLC Wallet'] },
      { label: 'Baguio Wallet', pool: b.baguio, spent: mWallet['Baguio Wallet'] }
    ];
    let mwHtml = mWalletRows.map(r => {
      const rem = r.pool - r.spent;
      const pct = r.pool > 0 ? ((r.spent / r.pool) * 100).toFixed(1) : '0.0';
      const cls = rem < 0 ? 'badge-over' : (pct > 85 ? 'badge-warn' : 'badge-ok');
      return `<tr>
        <td>${r.label}</td>
        <td class="num">${fmt(r.pool)}</td>
        <td class="num">${fmt(r.spent)}</td>
        <td class="num"><span class="badge ${cls}">${fmt(rem)}</span></td>
        <td class="num">${pct}%</td>
      </tr>`;
    }).join('');
    mwHtml += `
      <tr>
        <td>Others (Unbudgeted)</td>
        <td class="num">No Cap</td>
        <td class="num">${fmt(mWallet['Others (Unbudgeted / Extra)'])}</td>
        <td class="num"><span class="badge badge-extra">Extra</span></td>
        <td class="num">N/A</td>
      </tr>
      <tr class="total-row">
        <td>COMBINED MONTH</td>
        <td class="num">-</td>
        <td class="num">${fmt(monthTotalAll)}</td>
        <td class="num">-</td>
        <td class="num">-</td>
      </tr>`;
    document.getElementById(`mWalletSum_${m.key}`).innerHTML = mwHtml;

    // Render Month Sidebar: Weekly Summary
    let mWkHtml = '';
    const wkLabels = ['Wk 1 (1-7)', 'Wk 2 (8-14)', 'Wk 3 (15-21)', 'Wk 4 (22-28)', 'Wk 5 (29-31)'];
    for (let wIdx = 0; wIdx < 5; wIdx++) {
      const rowObj = mWeekly[wIdx];
      const rowTot = Object.values(rowObj).reduce((a, c) => a + c, 0);
      mWkHtml += `<tr>
        <td>${wkLabels[wIdx]}</td>
        <td class="num">${fmt(rowObj['Personal Allowance'])}</td>
        <td class="num">${fmt(rowObj['Mortgages & Fixed Obligations'])}</td>
        <td class="num">${fmt(rowObj['Baby Project Fund'])}</td>
        <td class="num">${fmt(rowObj['MLC Wallet'])}</td>
        <td class="num">${fmt(rowObj['Baguio Wallet'])}</td>
        <td class="num">${fmt(rowObj['Others (Unbudgeted / Extra)'])}</td>
        <td class="num"><strong>${fmt(rowTot)}</strong></td>
      </tr>`;
    }
    mWkHtml += `<tr class="total-row">
      <td>TOTAL</td>
      <td class="num">${fmt(mWallet['Personal Allowance'])}</td>
      <td class="num">${fmt(mWallet['Mortgages & Fixed Obligations'])}</td>
      <td class="num">${fmt(mWallet['Baby Project Fund'])}</td>
      <td class="num">${fmt(mWallet['MLC Wallet'])}</td>
      <td class="num">${fmt(mWallet['Baguio Wallet'])}</td>
      <td class="num">${fmt(mWallet['Others (Unbudgeted / Extra)'])}</td>
      <td class="num">${fmt(monthTotalAll)}</td>
    </tr>`;
    document.getElementById(`mWeeklySum_${m.key}`).innerHTML = mWkHtml;

    // Render Month Sidebar: Category Breakdown
    let mCatHtml = CATEGORIES.map(c => {
      const val = mCat[c];
      const pct = monthTotalAll > 0 ? ((val / monthTotalAll) * 100).toFixed(1) : '0.0';
      return `<tr>
        <td>${c}</td>
        <td class="num">${fmt(val)}</td>
        <td class="num">${pct}%</td>
      </tr>`;
    }).join('');
    mCatHtml += `<tr class="total-row"><td>TOTAL</td><td class="num">${fmt(monthTotalAll)}</td><td class="num">${monthTotalAll > 0 ? '100.0%' : '0.0%'}</td></tr>`;
    document.getElementById(`mCatSum_${m.key}`).innerHTML = mCatHtml;
  });

  // Render Master Overview Cards & Tables
  const totalBudgetedSpent = totalByWallet['Personal Allowance'] + totalByWallet['Mortgages & Fixed Obligations'] + totalByWallet['Baby Project Fund'] + totalByWallet['MLC Wallet'] + totalByWallet['Baguio Wallet'];
  const totalOthersSpent = totalByWallet['Others (Unbudgeted / Extra)'];
  const grandTotalAllGastos = totalBudgetedSpent + totalOthersSpent;
  const remainingBudgeted = total4MoBudget - totalBudgetedSpent;
  const netCashAfterOthers = remainingBudgeted - totalOthersSpent;
  const extraPct = total4MoBudget > 0 ? ((totalOthersSpent / total4MoBudget) * 100).toFixed(2) : '0.00';

  document.getElementById('masterCheckBody').innerHTML = `
    <tr><td>Total Planned Budget (5 Wallets)</td><td class="num"><strong>₱${fmt(total4MoBudget)}</strong></td></tr>
    <tr><td>Total Budgeted Gastos (5 Wallets)</td><td class="num">₱${fmt(totalBudgetedSpent)}</td></tr>
    <tr><td>Remaining Budgeted Funds (5 Wallets)</td><td class="num"><strong>₱${fmt(remainingBudgeted)}</strong></td></tr>
    <tr><td>Total Unbudgeted 'Others' Gastos</td><td class="num" style="color:#7e22ce;">₱${fmt(totalOthersSpent)} (${extraPct}%)</td></tr>
    <tr><td>GRAND TOTAL ALL GASTOS (Budgeted + Others)</td><td class="num"><strong>₱${fmt(grandTotalAllGastos)}</strong></td></tr>
    <tr class="grand-row"><td>NET CASH LEFT AFTER COVERING 'OTHERS'</td><td class="num">₱${fmt(netCashAfterOthers)}</td></tr>
    <tr><td>Monthly Recurring Budget (Personal + Mortgages)</td><td class="num">₱${fmt(b.personal + b.mortgages)} / mo</td></tr>
    <tr><td>Vacation One-Time Pools (Baby + MLC + Baguio)</td><td class="num">₱${fmt(b.baby + b.mlc + b.baguio)}</td></tr>
  `;

  // 4-Mo Wallet Bucket Summary
  const bucketRows = [
    { name: 'Personal Allowance', bud: b.personal * 4, spent: totalByWallet['Personal Allowance'] },
    { name: 'Mortgages & Obligations', bud: b.mortgages * 4, spent: totalByWallet['Mortgages & Fixed Obligations'] },
    { name: 'Baby Project Fund', bud: b.baby, spent: totalByWallet['Baby Project Fund'] },
    { name: 'MLC Wallet', bud: b.mlc, spent: totalByWallet['MLC Wallet'] },
    { name: 'Baguio Wallet', bud: b.baguio, spent: totalByWallet['Baguio Wallet'] }
  ];
  let bHtml = bucketRows.map(r => {
    const rem = r.bud - r.spent;
    const cls = rem < 0 ? 'badge-over' : 'badge-ok';
    return `<tr>
      <td>${r.name}</td>
      <td class="num">${fmt(r.bud)}</td>
      <td class="num">${fmt(r.spent)}</td>
      <td class="num"><span class="badge ${cls}">${fmt(rem)}</span></td>
    </tr>`;
  }).join('');
  bHtml += `
    <tr>
      <td>Others (Unbudgeted)</td>
      <td class="num">No Cap</td>
      <td class="num">${fmt(totalOthersSpent)}</td>
      <td class="num"><span class="badge badge-extra">Extra</span></td>
    </tr>
    <tr class="grand-row">
      <td>GRAND TOTAL</td>
      <td class="num">${fmt(total4MoBudget)}</td>
      <td class="num">${fmt(grandTotalAllGastos)}</td>
      <td class="num">${fmt(netCashAfterOthers)}</td>
    </tr>`;
  document.getElementById('wallet4MoSummaryBody').innerHTML = bHtml;

  // Monthly Master Total Row
  monthlyMasterHtml += `
    <tr class="grand-row">
      <td>TOTAL (FEB - MAY 2027)</td>
      <td class="num">${fmt(b.personal * 4)}</td>
      <td class="num">${fmt(totalByWallet['Personal Allowance'])}</td>
      <td class="num">${fmt(b.mortgages * 4)}</td>
      <td class="num">${fmt(totalByWallet['Mortgages & Fixed Obligations'])}</td>
      <td class="num">${fmt(totalByWallet['Baby Project Fund'])}</td>
      <td class="num">${fmt(babyRunning)}</td>
      <td class="num">${fmt(totalByWallet['MLC Wallet'])}</td>
      <td class="num">${fmt(mlcRunning)}</td>
      <td class="num">${fmt(totalByWallet['Baguio Wallet'])}</td>
      <td class="num">${fmt(baguioRunning)}</td>
      <td class="num">${fmt(totalOthersSpent)}</td>
      <td class="num">${fmt(totalBudgetedSpent)}</td>
      <td class="num">${fmt(grandTotalAllGastos)}</td>
    </tr>`;
  document.getElementById('monthlyMasterBody').innerHTML = monthlyMasterHtml;

  // Weekly Expense Master Table
  const dayRanges = ['Days 1 - 7', 'Days 8 - 14', 'Days 15 - 21', 'Days 22 - 28', 'Days 29 - 31'];
  let wMasterHtml = '';
  for (let i = 0; i < 5; i++) {
    const rw = weeklyMaster[i];
    const comb = Object.values(rw).reduce((a, c) => a + c, 0);
    const pct = grandTotalAllGastos > 0 ? ((comb / grandTotalAllGastos) * 100).toFixed(1) : '0.0';
    wMasterHtml += `<tr>
      <td><strong>Week ${i + 1}</strong></td>
      <td>${dayRanges[i]}</td>
      <td class="num">${fmt(rw['Personal Allowance'])}</td>
      <td class="num">${fmt(rw['Mortgages & Fixed Obligations'])}</td>
      <td class="num">${fmt(rw['Baby Project Fund'])}</td>
      <td class="num">${fmt(rw['MLC Wallet'])}</td>
      <td class="num">${fmt(rw['Baguio Wallet'])}</td>
      <td class="num">${fmt(rw['Others (Unbudgeted / Extra)'])}</td>
      <td class="num"><strong>${fmt(comb)}</strong></td>
      <td class="num">${pct}%</td>
    </tr>`;
  }
  wMasterHtml += `<tr class="total-row">
    <td>TOTAL</td>
    <td>Full Period (4 Mos)</td>
    <td class="num">${fmt(totalByWallet['Personal Allowance'])}</td>
    <td class="num">${fmt(totalByWallet['Mortgages & Fixed Obligations'])}</td>
    <td class="num">${fmt(totalByWallet['Baby Project Fund'])}</td>
    <td class="num">${fmt(totalByWallet['MLC Wallet'])}</td>
    <td class="num">${fmt(totalByWallet['Baguio Wallet'])}</td>
    <td class="num">${fmt(totalOthersSpent)}</td>
    <td class="num">${fmt(grandTotalAllGastos)}</td>
    <td class="num">${grandTotalAllGastos > 0 ? '100.0%' : '0.0%'}</td>
  </tr>`;
  document.getElementById('weeklyMasterBody').innerHTML = wMasterHtml;

  // Overall Category Breakdown Table
  let cMasterHtml = CATEGORIES.map(c => {
    const cw = catMaster[c];
    const comb = Object.values(cw).reduce((a, v) => a + v, 0);
    const pctGastos = grandTotalAllGastos > 0 ? ((comb / grandTotalAllGastos) * 100).toFixed(1) : '0.0';
    const pctBud = total4MoBudget > 0 ? ((comb / total4MoBudget) * 100).toFixed(1) : '0.0';
    return `<tr>
      <td>${c}</td>
      <td class="num">${fmt(cw['Personal Allowance'])}</td>
      <td class="num">${fmt(cw['Mortgages & Fixed Obligations'])}</td>
      <td class="num">${fmt(cw['Baby Project Fund'])}</td>
      <td class="num">${fmt(cw['MLC Wallet'])}</td>
      <td class="num">${fmt(cw['Baguio Wallet'])}</td>
      <td class="num">${fmt(cw['Others (Unbudgeted / Extra)'])}</td>
      <td class="num"><strong>${fmt(comb)}</strong></td>
      <td class="num">${pctGastos}%</td>
      <td class="num">${pctBud}%</td>
    </tr>`;
  }).join('');
  cMasterHtml += `<tr class="total-row">
    <td>TOTAL</td>
    <td class="num">${fmt(totalByWallet['Personal Allowance'])}</td>
    <td class="num">${fmt(totalByWallet['Mortgages & Fixed Obligations'])}</td>
    <td class="num">${fmt(totalByWallet['Baby Project Fund'])}</td>
    <td class="num">${fmt(totalByWallet['MLC Wallet'])}</td>
    <td class="num">${fmt(totalByWallet['Baguio Wallet'])}</td>
    <td class="num">${fmt(totalOthersSpent)}</td>
    <td class="num">${fmt(grandTotalAllGastos)}</td>
    <td class="num">${grandTotalAllGastos > 0 ? '100.0%' : '0.0%'}</td>
    <td class="num">${total4MoBudget > 0 ? ((grandTotalAllGastos / total4MoBudget) * 100).toFixed(1) + '%' : '0.0%'}</td>
  </tr>`;
  document.getElementById('categoryMasterBody').innerHTML = cMasterHtml;
}

// Initialize App
loadFromStorage();
buildMonthTabs();
syncBudgetInputs();
populateAllLogInputs();
recalculateAll();
