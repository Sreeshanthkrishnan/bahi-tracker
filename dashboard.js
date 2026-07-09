// Bahi Web App Dashboard State & Operations Logic

// --- IMMEDIATE AUTHENTICATION REDIRECT GUARD ---
(function checkAuth() {
  const ACTIVE_USER_KEY = 'bahi_active_username';
  const activeUser = sessionStorage.getItem(ACTIVE_USER_KEY);
  if (!activeUser) {
    window.location.href = 'login.html';
  }
})();

document.addEventListener('DOMContentLoaded', () => {

  // --- Initial State Store ---
  let state = {
    username: "",
    password: "",
    allowance: 5000,
    cycleLength: 30,
    cycleStartDate: null,
    avatarColor: "#188c83",
    location: "bengaluru",
    theme: "light", // 'light' or 'dark'
    bills: [
      { id: 'b1', name: "Mobile Recharge", cost: 299, active: true },
      { id: 'b2', name: "Gym Membership", cost: 999, active: false }
    ],
    logs: [],
    jars: [],
    roundUpActive: false,
    hasCompletedOnboarding: false
  };

  const USERS_DB_KEY = 'bahi_users_db';
  const ACTIVE_USER_KEY = 'bahi_active_username';
  const activeUser = sessionStorage.getItem(ACTIVE_USER_KEY);

  function loadState() {
    const dbRaw = localStorage.getItem(USERS_DB_KEY);
    if (dbRaw) {
      try {
        const db = JSON.parse(dbRaw);
        const usernameKey = activeUser.toLowerCase();
        if (db && db[usernameKey]) {
          state = db[usernameKey];
        }
      } catch (e) {
        console.error("Error loading Bahi database:", e);
      }
    }
  }

  function saveState() {
    let db = {};
    const dbRaw = localStorage.getItem(USERS_DB_KEY);
    if (dbRaw) {
      try {
        db = JSON.parse(dbRaw) || {};
      } catch (e) {
        console.error("Error loading Bahi database on save:", e);
      }
    }
    const usernameKey = activeUser.toLowerCase();
    db[usernameKey] = state;
    localStorage.setItem(USERS_DB_KEY, JSON.stringify(db));
  }

  // --- Theme Applier Routine ---
  function applyTheme() {
    if (state.theme === 'dark') {
      document.body.classList.add('dark-theme');
    } else {
      document.body.classList.remove('dark-theme');
    }
  }

  // --- DOM Elements Fetch ---
  const greetingDisplay = document.getElementById('header-greeting');
  const headerBalanceDisplay = document.getElementById('header-balance');
  const profileAvatar = document.getElementById('user-profile-avatar');
  const headerThemeToggle = document.getElementById('header-theme-toggle');

  // Tab View Panes
  const navLinks = document.querySelectorAll('[data-tab]');
  const tabPanes = document.querySelectorAll('.tab-pane');

  // Quick Logger inputs
  const quickLogForm = document.getElementById('quick-log-form');
  const logAmount = document.getElementById('log-amount');
  const logLabel = document.getElementById('log-label');
  const logDateInput = document.getElementById('log-date');
  const customCatGroup = document.getElementById('custom-category-group');
  const logCustomCat = document.getElementById('log-custom-cat');

  // Add Money Form inputs
  const addCashForm = document.getElementById('add-cash-form');
  const cashAmount = document.getElementById('cash-amount');
  const cashSource = document.getElementById('cash-source');
  const cashNotes = document.getElementById('cash-notes');
  const cashDateInput = document.getElementById('cash-date');

  // --- Date Picker Defaults Initialization ---
  function initializeDateInputs() {
    const todayStr = new Date().toISOString().split('T')[0];
    if (logDateInput) {
      logDateInput.value = todayStr;
      logDateInput.max = todayStr;
    }
    if (cashDateInput) {
      cashDateInput.value = todayStr;
      cashDateInput.max = todayStr;
    }
  }

  // --- CATEGORY SELECT CUSTOM TOGGLES ---
  let selectedCategory = "food"; 
  const catButtons = document.querySelectorAll('.category-select-btn');

  catButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      catButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedCategory = btn.getAttribute('data-cat');

      if (selectedCategory === "other") {
        customCatGroup.style.display = "block";
        logCustomCat.required = true;
      } else {
        customCatGroup.style.display = "none";
        logCustomCat.required = false;
      }
    });
  });

  // --- View Tab Switcher ---
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetTab = link.getAttribute('data-tab');
      
      navLinks.forEach(otherLink => {
        if (otherLink.getAttribute('data-tab') === targetTab) {
          otherLink.classList.add('active');
        } else {
          otherLink.classList.remove('active');
        }
      });

      tabPanes.forEach(pane => {
        if (pane.id === targetTab) {
          pane.classList.add('active');
        } else {
          pane.classList.remove('active');
        }
      });
    });
  });

  // Link inside dashboard to "View All Logs"
  const viewAllLogsBtn = document.getElementById('view-all-logs-btn');
  if (viewAllLogsBtn) {
    viewAllLogsBtn.addEventListener('click', () => {
      const ledgerLink = document.querySelector('[data-tab="tab-ledger"]');
      if (ledgerLink) ledgerLink.click();
    });
  }

  // --- Calculations Engine ---
  function getRemainingDays() {
    if (!state.cycleStartDate) {
      state.cycleStartDate = new Date().toISOString();
      saveState();
    }
    const start = new Date(state.cycleStartDate);
    const today = new Date();
    
    const diffTime = today - start;
    const elapsedDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    const dayOfCurrentCycle = elapsedDays % state.cycleLength;
    const remaining = state.cycleLength - dayOfCurrentCycle;
    
    return Math.max(1, remaining);
  }

  function calculatePacingData() {
    const initialAllowance = state.allowance;
    let totalIncomeAdded = 0;
    let totalSpentLogs = 0;

    state.logs.forEach(log => {
      if (log.type === 'income') {
        totalIncomeAdded += log.amount;
      } else {
        totalSpentLogs += log.amount;
      }
    });

    let totalBillsCost = 0;
    state.bills.forEach(bill => {
      if (bill.active) {
        totalBillsCost += bill.cost;
      }
    });

    let totalJarsSaved = 0;
    state.jars.forEach(jar => {
      totalJarsSaved += jar.saved;
    });

    const remainingBalance = initialAllowance + totalIncomeAdded - totalSpentLogs - totalBillsCost - totalJarsSaved;
    const remainingDays = getRemainingDays();
    const dailyLimit = Math.max(0, Math.round(remainingBalance / remainingDays));

    return {
      initialAllowance,
      totalIncomeAdded,
      totalSpentLogs,
      totalBillsCost,
      totalJarsSaved,
      remainingBalance,
      remainingDays,
      dailyLimit
    };
  }

  // --- CALENDAR GRID CONTROLLER ---
  let calCurrentMonth = new Date().getMonth();
  let calCurrentYear = new Date().getFullYear();
  let calSelectedDateFilter = null; 

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  function renderCalendar() {
    const monthTitle = document.getElementById('cal-month-year-title');
    const calDaysContainer = document.getElementById('calendar-days-container');
    const clearFilterWrapper = document.getElementById('cal-clear-filter-wrapper');

    if (!monthTitle || !calDaysContainer) return;

    monthTitle.textContent = `${monthNames[calCurrentMonth]} ${calCurrentYear}`;
    calDaysContainer.innerHTML = '';

    const headers = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    headers.forEach(h => {
      const headerDiv = document.createElement('div');
      headerDiv.className = 'calendar-header-day';
      headerDiv.textContent = h;
      calDaysContainer.appendChild(headerDiv);
    });

    const firstDayIndex = new Date(calCurrentYear, calCurrentMonth, 1).getDay();
    const totalDays = new Date(calCurrentYear, calCurrentMonth + 1, 0).getDate();

    for (let i = 0; i < firstDayIndex; i++) {
      const emptyDiv = document.createElement('div');
      emptyDiv.className = 'calendar-day-cell empty-cell';
      calDaysContainer.appendChild(emptyDiv);
    }

    const dailyLimitThreshold = Math.round(state.allowance / state.cycleLength) || 166;

    for (let day = 1; day <= totalDays; day++) {
      const cellDiv = document.createElement('div');
      cellDiv.className = 'calendar-day-cell';

      const mStr = String(calCurrentMonth + 1).padStart(2, '0');
      const dStr = String(day).padStart(2, '0');
      const cellDateKey = `${calCurrentYear}-${mStr}-${dStr}`;

      const dayLogs = state.logs.filter(log => {
        const logDateStr = new Date(log.date).toISOString().split('T')[0];
        return logDateStr === cellDateKey;
      });

      // Calculate any active fixed bills that fall on the cycle start date
      const cycleStartKey = state.cycleStartDate ? new Date(state.cycleStartDate).toISOString().split('T')[0] : null;
      let billOutflow = 0;
      if (cellDateKey === cycleStartKey) {
        state.bills.forEach(bill => {
          if (bill.active) {
            billOutflow += bill.cost;
          }
        });
      }

      const daySpends = dayLogs.filter(log => log.type === 'spend');
      const dayTotalSpent = daySpends.reduce((sum, log) => sum + log.amount, 0) + billOutflow;
      const hasIncome = dayLogs.some(log => log.type === 'income');

      const dayNumHTML = `<div>${day}</div>`;

      let spentAmtHTML = '';
      if (dayTotalSpent > 0) {
        const isOverspent = dayTotalSpent > dailyLimitThreshold;
        const colorStyle = isOverspent ? 'color: var(--accent-terracotta);' : 'color: #2b7a4c;';
        spentAmtHTML = `<div style="font-size: 0.72rem; font-weight: bold; margin-top: 2px; ${colorStyle}">₹${dayTotalSpent}</div>`;
      } else {
        spentAmtHTML = `<div style="font-size: 0.72rem; opacity: 0;">₹0</div>`;
      }

      let dotRowHTML = '';
      if (hasIncome) {
        dotRowHTML = `<div class="calendar-dot-row"><div class="calendar-dot income-dot"></div></div>`;
      } else {
        dotRowHTML = `<div class="calendar-dot-row" style="opacity: 0;"><div class="calendar-dot"></div></div>`;
      }

      cellDiv.innerHTML = `
        ${dayNumHTML}
        ${spentAmtHTML}
        ${dotRowHTML}
      `;

      const todayStr = new Date().toISOString().split('T')[0];
      if (cellDateKey === todayStr) {
        cellDiv.classList.add('today-highlight');
      }

      if (calSelectedDateFilter === cellDateKey) {
        cellDiv.classList.add('active-filter');
      }

      cellDiv.addEventListener('click', () => {
        if (calSelectedDateFilter === cellDateKey) {
          calSelectedDateFilter = null; 
        } else {
          calSelectedDateFilter = cellDateKey;
        }
        renderCalendar();
        renderLedgerUI();
      });

      calDaysContainer.appendChild(cellDiv);
    }

    if (calSelectedDateFilter) {
      clearFilterWrapper.style.display = "block";
    } else {
      clearFilterWrapper.style.display = "none";
    }
  }

  // --- VIEW RENDERING BINDINGS ---
  function renderLedgerUI() {
    const data = calculatePacingData();

    document.getElementById('stats-total-allowance').textContent = `₹${(state.allowance + data.totalIncomeAdded).toLocaleString('en-IN')}`;
    const totalSpentAndBills = data.totalSpentLogs + data.totalBillsCost;
    document.getElementById('stats-spent').textContent = `₹${totalSpentAndBills.toLocaleString('en-IN')}`;
    document.getElementById('stats-saved').textContent = `₹${data.totalJarsSaved.toLocaleString('en-IN')}`;
    document.getElementById('stats-remaining').textContent = `₹${data.remainingBalance.toLocaleString('en-IN')}`;

    const allLogsContainer = document.getElementById('ledger-all-logs-list');
    if (allLogsContainer) {
      let filteredLogs = [...state.logs];

      // Inject virtual active fixed bills mapped to cycleStartDate
      state.bills.forEach(bill => {
        if (bill.active) {
          filteredLogs.push({
            id: `bill_virtual_${bill.id}`,
            type: 'spend',
            date: state.cycleStartDate || new Date().toISOString(),
            amount: bill.cost,
            label: `Fixed Earmark: ${bill.name}`,
            category: 'subscriptions',
            isFixedBill: true
          });
        }
      });

      if (calSelectedDateFilter) {
        filteredLogs = filteredLogs.filter(log => {
          const logDateStr = new Date(log.date).toISOString().split('T')[0];
          return logDateStr === calSelectedDateFilter;
        });
      }

      if (filteredLogs.length === 0) {
        if (calSelectedDateFilter) {
          allLogsContainer.innerHTML = `<p style="color: var(--text-light); text-align: center; padding: 32px 0;">No transactions logged on ${calSelectedDateFilter}. Click "Show All Logs" to clear the filter.</p>`;
        } else {
          allLogsContainer.innerHTML = `<p style="color: var(--text-light); text-align: center; padding: 32px 0;">No logs recorded yet.</p>`;
        }
      } else {
        const sorted = [...filteredLogs].sort((a,b) => new Date(b.date) - new Date(a.date));
        
        let html = '';
        sorted.forEach(log => {
          let emoji = "🍛";
          if (log.type === 'income') {
            emoji = "💵";
          } else {
            if (log.category === 'rent') emoji = "🏠";
            if (log.category === 'subscriptions') emoji = "🍿";
            if (log.category === 'other' || (log.category !== 'food' && log.category !== 'rent' && log.category !== 'subscriptions')) emoji = "📦";
          }

          const sign = log.type === 'income' ? '+' : '-';
          const classType = log.type === 'income' ? 'credit' : 'debit';
          const catName = log.type === 'income' ? `Add: ${log.source}` : log.category;

          const logDate = new Date(log.date);
          const dateStr = logDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute:'2-digit' });

          const actionBtn = log.isFixedBill 
            ? `<span style="font-size: 0.95rem; margin-left: 8px;" title="Managed Earmark">🔌</span>` 
            : `<button class="log-item-delete" data-del-log="${log.id}">×</button>`;

          html += `
            <div class="log-item-row">
              <div class="log-item-meta">
                <div class="log-item-category-icon ${classType}">${emoji}</div>
                <div>
                  <div class="log-item-title">${escapeHTML(log.label)}</div>
                  <div class="log-item-date">${dateStr} &bull; Category: ${escapeHTML(catName)}</div>
                </div>
              </div>
              <div class="log-item-value-box">
                <span class="log-item-value ${classType}">${sign} ₹${log.amount}</span>
                ${actionBtn}
              </div>
            </div>
          `;
        });
        allLogsContainer.innerHTML = html;

        allLogsContainer.querySelectorAll('[data-del-log]').forEach(btn => {
          btn.addEventListener('click', () => {
            const logId = btn.getAttribute('data-del-log');
            deleteSpendLog(logId);
          });
        });
      }
    }
  }

  function renderJarsUI() {
    const labelRoundup = document.getElementById('label-roundup');
    const roundupToggle = document.getElementById('jar-roundup-toggle');
    if (roundupToggle && labelRoundup) {
      roundupToggle.checked = state.roundUpActive;
      if (state.roundUpActive) {
        labelRoundup.classList.add('checked');
      } else {
        labelRoundup.classList.remove('checked');
      }
    }

    const jarsContainer = document.getElementById('db-jars-list');
    if (jarsContainer) {
      if (state.jars.length === 0) {
        jarsContainer.innerHTML = `<p style="color: var(--text-light); text-align: center; padding: 20px 0; grid-column: span 2;">No savings jars created yet. Set up a savings target goal on the left form!</p>`;
      } else {
        let html = '';
        state.jars.forEach(jar => {
          const pct = Math.min(100, Math.round((jar.saved / jar.target) * 100));
          const fillY = 108 - Math.round((pct / 100) * 78);

          html += `
            <div class="clay-card jar-item-card">
              <div class="jar-liquid-wrapper">
                <svg viewBox="0 0 100 120" stroke="var(--border-color)" stroke-width="3" fill="none" style="width: 75px; height: 95px;">
                  <path d="M25,20 L75,20 C85,20 85,25 80,30 L75,45 C85,60 85,90 75,110 L25,110 C15,90 15,60 25,45 L20,30 C15,25 15,20 25,20 Z" fill="rgba(255,255,255,0.75)"/>
                  <rect x="35" y="10" width="30" height="10" rx="3" fill="var(--accent-gold)" stroke="var(--border-color)" stroke-width="3"/>
                  ${pct > 0 ? `<path d="M20,${fillY} Q50,${fillY - 4} 80,${fillY} L75,108 L25,108 Z" fill="var(--accent-gold)" stroke="var(--border-color)" stroke-width="2" style="opacity: 0.85;"/>` : ''}
                  <circle cx="50" cy="50" r="10" fill="var(--white)" stroke="var(--border-color)" stroke-width="2"/>
                  <text x="50" y="54" font-family="Fredoka" font-weight="bold" font-size="12" text-anchor="middle" fill="var(--border-color)">₹</text>
                </svg>
              </div>
              <div class="jar-info">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 6px;">
                  <h4 style="font-size: 1.15rem; color: var(--primary-teal);">${escapeHTML(jar.name)}</h4>
                  <button class="log-item-delete" data-del-jar="${jar.id}">×</button>
                </div>
                <div style="font-size: 0.85rem; color: var(--text-light); margin-bottom: 8px;">
                  Saved: <strong>₹${jar.saved}</strong> of <strong>₹${jar.target}</strong> (${pct}%)
                </div>
                
                <div class="db-dial-progress-bar" style="width: 100%; height: 6px; margin: 8px 0; background-color: var(--gray-light);">
                  <div class="db-dial-progress-fill" style="width: ${pct}%; background-color: var(--accent-gold);"></div>
                </div>

                <form class="jar-contribute-form" data-contrib-jar="${jar.id}" style="display: flex; gap: 6px; width: 100%;">
                  <input type="number" class="form-input jar-amount-input" placeholder="Amount (₹)" min="10" max="5000" required style="flex: 1; min-width: 60px;">
                  <button type="submit" class="clay-button btn-teal" style="padding: 6px 10px; font-size: 0.8rem; box-shadow: 2px 2px 0px var(--border-color); cursor: pointer;">Save</button>
                  <button type="button" class="clay-button btn-terracotta jar-withdraw-btn" data-withdraw-jar-id="${jar.id}" style="padding: 6px 10px; font-size: 0.8rem; box-shadow: 2px 2px 0px var(--border-color); cursor: pointer;">Withdraw</button>
                </form>
              </div>
            </div>
          `;
        });
        jarsContainer.innerHTML = html;

        jarsContainer.querySelectorAll('[data-contrib-jar]').forEach(form => {
          form.addEventListener('submit', (e) => {
            e.preventDefault();
            const jarId = form.getAttribute('data-contrib-jar');
            const amountInput = form.querySelector('.jar-amount-input');
            const amount = parseInt(amountInput.value, 10);
            contributeToJar(jarId, amount);
          });
        });

        jarsContainer.querySelectorAll('.jar-withdraw-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const jarId = btn.getAttribute('data-withdraw-jar-id');
            const form = btn.closest('form');
            const amountInput = form.querySelector('.jar-amount-input');
            const amount = parseInt(amountInput.value, 10);
            if (!amount || amount <= 0) {
              alert("Please enter a valid amount to withdraw.");
              return;
            }
            withdrawFromJar(jarId, amount);
          });
        });

        jarsContainer.querySelectorAll('[data-del-jar]').forEach(btn => {
          btn.addEventListener('click', () => {
            const jarId = btn.getAttribute('data-del-jar');
            deleteSavingsJar(jarId);
          });
        });
      }
    }
  }

  function renderBillsUI() {
    const billsContainer = document.getElementById('db-bills-list-items');
    if (billsContainer) {
      if (state.bills.length === 0) {
        billsContainer.innerHTML = `<p style="color: var(--text-light); text-align: center; padding: 20px 0;">No fixed monthly bills added yet.</p>`;
      } else {
        let html = '';
        state.bills.forEach(bill => {
          const checkedClass = bill.active ? 'checked' : '';
          const isChecked = bill.active ? 'checked' : '';

          html += `
            <div class="log-item-row" style="padding: 12px 20px; align-items: center; justify-content: space-between; gap: 8px;">
              <div style="display: flex; align-items: center; gap: 12px; flex: 1;">
                <label class="bill-checkbox-label ${checkedClass}" style="box-shadow: none; border: none; padding: 0; cursor: pointer;">
                  <input type="checkbox" class="bill-active-checkbox" data-bill-chk-id="${bill.id}" ${isChecked}>
                  <div class="check-indicator" style="margin-right: 4px;"></div>
                </label>
                
                <input type="text" class="bill-edit-input bill-name-field" value="${escapeHTML(bill.name)}" data-bill-field-id="${bill.id}" style="width: 60%; max-width: 180px;" placeholder="Bill name">
              </div>

              <div class="log-item-value-box" style="display: flex; align-items: center; gap: 12px;">
                <span style="font-weight: bold; color: var(--primary-teal); display: flex; align-items: center; gap: 2px;">
                  ₹ <input type="number" class="bill-edit-input bill-cost-field" value="${bill.cost}" data-bill-cost-id="${bill.id}" style="width: 70px; text-align: right;" min="1">
                </span>
                <button class="log-item-delete" data-del-bill="${bill.id}">×</button>
              </div>
            </div>
          `;
        });
        billsContainer.innerHTML = html;

        billsContainer.querySelectorAll('.bill-active-checkbox').forEach(chk => {
          chk.addEventListener('change', () => {
            const billId = chk.getAttribute('data-bill-chk-id');
            toggleBillActive(billId, chk.checked);
          });
        });

        billsContainer.querySelectorAll('.bill-name-field').forEach(input => {
          input.addEventListener('change', () => {
            const billId = input.getAttribute('data-bill-field-id');
            const nameVal = input.value.trim();
            if (nameVal) {
              const bill = state.bills.find(b => b.id === billId);
              if (bill) {
                bill.name = nameVal;
                saveState();
                renderAllViews();
              }
            }
          });
        });

        billsContainer.querySelectorAll('.bill-cost-field').forEach(input => {
          input.addEventListener('change', () => {
            const billId = input.getAttribute('data-bill-cost-id');
            const costVal = parseInt(input.value, 10);
            if (costVal > 0) {
              const bill = state.bills.find(b => b.id === billId);
              if (bill) {
                bill.cost = costVal;
                saveState();
                renderAllViews();
              }
            }
          });
        });

        billsContainer.querySelectorAll('[data-del-bill]').forEach(btn => {
          btn.addEventListener('click', () => {
            const billId = btn.getAttribute('data-del-bill');
            deleteFixedBill(billId);
          });
        });
      }
    }
  }

  function renderSettingsUI() {
    document.getElementById('settings-username').value = state.username;
    document.getElementById('settings-password').value = state.password || "";
    document.getElementById('settings-confirm-password').value = state.password || "";
    document.getElementById('settings-allowance').value = state.allowance;
    document.getElementById('settings-cyclelength').value = state.cycleLength;
    if (state.cycleStartDate) {
      document.getElementById('settings-cycle-start-date').value = new Date(state.cycleStartDate).toISOString().split('T')[0];
    }
    document.getElementById('settings-location').value = state.location || "bengaluru";
    document.getElementById('settings-theme').value = state.theme || "light";
  }

  function renderAllViews() {
    renderDashboardUI();
    renderLedgerUI();
    renderJarsUI();
    renderBillsUI();
    renderSettingsUI();
    renderCalendar();
  }

  // --- ACTIONS LOGIC CONTROLLERS ---

  // 1. Log Spend
  function logSpend(label, amount, category, dateVal) {
    const data = calculatePacingData();

    if (amount > data.remainingBalance) {
      alert("Uh oh! That spend amount exceeds your available pocket money allowance balance.");
      return;
    }

    const today = new Date();
    
    const newLog = {
      id: 'l_' + Date.now(),
      type: 'spend',
      date: dateVal || today.toISOString(),
      amount: amount,
      label: label,
      category: category
    };
    state.logs.push(newLog);

    if (state.roundUpActive && state.jars.length > 0) {
      const roundedVal = Math.ceil(amount / 10) * 10;
      const spareChange = roundedVal - amount;
      
      if (spareChange > 0) {
        const activeJar = state.jars.find(j => j.saved < j.target);
        if (activeJar) {
          const postLogBalance = data.remainingBalance - amount;
          if (postLogBalance >= spareChange) {
            activeJar.saved += spareChange;
            state.logs.push({
              id: 'l_roundup_' + Date.now(),
              type: 'spend',
              date: dateVal || today.toISOString(),
              amount: spareChange,
              label: `Spare Change Roundup [${activeJar.name}]`,
              category: "other"
            });
          }
        }
      }
    }

    saveState();
    renderAllViews();
  }

  // 2. Add Extra Cash
  function addExtraCash(amount, source, notes, dateVal) {
    const today = new Date();
    const newAddLog = {
      id: 'l_' + Date.now(),
      type: 'income',
      date: dateVal || today.toISOString(),
      amount: amount,
      label: notes || `Received cash from ${source}`,
      category: 'income',
      source: source
    };
    
    state.logs.push(newAddLog);
    saveState();
    renderAllViews();
  }

  // 3. Delete Spend log
  function deleteSpendLog(id) {
    state.logs = state.logs.filter(log => log.id !== id);
    saveState();
    renderAllViews();
  }

  // 4. Contribute to jar
  function contributeToJar(id, amount) {
    const data = calculatePacingData();

    if (amount > data.remainingBalance) {
      alert("Not enough available allowance balance to contribute that much to the Savings Jar.");
      return;
    }

    const jar = state.jars.find(j => j.id === id);
    if (jar) {
      if (jar.saved + amount > jar.target) {
        jar.saved = jar.target;
      } else {
        jar.saved += amount;
      }
      saveState();
      renderAllViews();
    }
  }

  // 4b. Withdraw from jar
  function withdrawFromJar(id, amount) {
    const jar = state.jars.find(j => j.id === id);
    if (jar) {
      if (amount > jar.saved) {
        alert(`You cannot withdraw more than you have saved in this jar (currently ₹${jar.saved}).`);
        return;
      }
      jar.saved -= amount;
      saveState();
      renderAllViews();
    }
  }

  // 5. Delete Jar
  function deleteSavingsJar(id) {
    state.jars = state.jars.filter(j => j.id !== id);
    saveState();
    renderAllViews();
  }

  // 6. Toggle Fixed Bill active
  function toggleBillActive(id, active) {
    const bill = state.bills.find(b => b.id === id);
    if (bill) {
      bill.active = active;
      saveState();
      renderAllViews();
    }
  }

  // 7. Delete Fixed Bill
  function deleteFixedBill(id) {
    state.bills = state.bills.filter(b => b.id !== id);
    saveState();
    renderAllViews();
  }

  // --- FORMS SUBMITS BINDINGS ---

  // Dashboard Tab: Quick Logger Form
  if (quickLogForm) {
    quickLogForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const amount = parseInt(logAmount.value, 10);
      const label = logLabel.value.trim();
      const dateVal = logDateInput && logDateInput.value ? new Date(logDateInput.value).toISOString() : new Date().toISOString();

      if (amount <= 0 || !label) return;

      let catName = selectedCategory;
      if (selectedCategory === "other") {
        catName = logCustomCat.value.trim() || "other";
      }

      logSpend(label, amount, catName, dateVal);
      
      quickLogForm.reset();
      initializeDateInputs();
      catButtons.forEach(b => b.classList.remove('active'));
      const defaultCatBtn = document.querySelector('[data-cat="food"]');
      if (defaultCatBtn) defaultCatBtn.classList.add('active');
      selectedCategory = "food";
      customCatGroup.style.display = "none";
      logCustomCat.required = false;
    });
  }

  // Dashboard Tab: Add Extra Cash Form
  if (addCashForm) {
    addCashForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const amount = parseInt(cashAmount.value, 10);
      const source = cashSource.value;
      const notes = cashNotes.value.trim();
      const dateVal = cashDateInput && cashDateInput.value ? new Date(cashDateInput.value).toISOString() : new Date().toISOString();

      if (amount <= 0 || !source || !notes) return;

      addExtraCash(amount, source, notes, dateVal);
      
      addCashForm.reset();
      initializeDateInputs();
      alert(`Successfully added ₹${amount} cash from ${source}!`);
    });
  }

  // Dashboard Tab: Quick Theme Toggle Shortcut
  if (headerThemeToggle) {
    headerThemeToggle.addEventListener('click', () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      saveState();
      applyTheme();
      renderAllViews();
    });
  }

  // Ledger Tab: Month navigation listeners
  const calPrevBtn = document.getElementById('cal-prev-month');
  const calNextBtn = document.getElementById('cal-next-month');
  const calClearFilterBtn = document.getElementById('cal-clear-filter');

  if (calPrevBtn) {
    calPrevBtn.addEventListener('click', () => {
      calCurrentMonth--;
      if (calCurrentMonth < 0) {
        calCurrentMonth = 11;
        calCurrentYear--;
      }
      renderCalendar();
    });
  }

  if (calNextBtn) {
    calNextBtn.addEventListener('click', () => {
      calCurrentMonth++;
      if (calCurrentMonth > 11) {
        calCurrentMonth = 0;
        calCurrentYear++;
      }
      renderCalendar();
    });
  }

  if (calClearFilterBtn) {
    calClearFilterBtn.addEventListener('click', () => {
      calSelectedDateFilter = null;
      renderCalendar();
      renderLedgerUI();
    });
  }

  // Jars Tab: Create Jar Form
  const createJarForm = document.getElementById('create-jar-form');
  if (createJarForm) {
    createJarForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('jar-name').value.trim();
      const target = parseInt(document.getElementById('jar-target').value, 10);

      if (!name || target <= 0) return;

      state.jars.push({
        id: 'j_' + Date.now(),
        name: name,
        target: target,
        saved: 0
      });

      saveState();
      renderAllViews();
      createJarForm.reset();
    });
  }

  // Jars Tab: Roundup Toggle
  const jarRoundupToggleBtn = document.getElementById('jar-roundup-toggle');
  if (jarRoundupToggleBtn) {
    jarRoundupToggleBtn.addEventListener('change', () => {
      state.roundUpActive = jarRoundupToggleBtn.checked;
      saveState();
      renderAllViews();
    });
  }

  // Bills Tab: Add Bill Form
  const createBillForm = document.getElementById('create-bill-form');
  if (createBillForm) {
    createBillForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('bill-name').value.trim();
      const cost = parseInt(document.getElementById('bill-cost').value, 10);

      if (!name || cost <= 0) return;

      state.bills.push({
        id: 'b_' + Date.now(),
        name: name,
        cost: cost,
        active: true
      });

      saveState();
      renderAllViews();
      createBillForm.reset();
    });
  }

  // Settings Tab: Update Form
  const settingsForm = document.getElementById('settings-update-form');
  if (settingsForm) {
    settingsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const username = document.getElementById('settings-username').value.trim();
      const passwordVal = document.getElementById('settings-password').value.trim();
      const confirmVal = document.getElementById('settings-confirm-password').value.trim();
      const allowance = parseInt(document.getElementById('settings-allowance').value, 10);
      const cycleLength = parseInt(document.getElementById('settings-cyclelength').value, 10);
      const cycleStartDateVal = document.getElementById('settings-cycle-start-date').value;
      const locationVal = document.getElementById('settings-location').value;
      const themeVal = document.getElementById('settings-theme').value;

      if (!username || !passwordVal || !confirmVal || allowance < 500 || cycleLength <= 0 || !cycleStartDateVal || !locationVal || !themeVal) {
        alert("Please enter valid parameters.");
        return;
      }

      if (passwordVal !== confirmVal) {
        alert("Passwords do not match. Please verify!");
        return;
      }

      state.username = username;
      state.password = passwordVal;
      state.allowance = allowance;
      state.cycleLength = cycleLength;
      state.cycleStartDate = new Date(cycleStartDateVal).toISOString();
      state.location = locationVal;
      state.theme = themeVal;

      saveState();
      applyTheme();
      renderAllViews();
      alert("Settings updated successfully!");
    });
  }

  // Bind settings password visibility toggles
  document.querySelectorAll('.toggle-settings-pass-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const input = document.getElementById(targetId);
      if (input) {
        if (input.type === 'password') {
          input.type = 'text';
          btn.textContent = '🔒';
        } else {
          input.type = 'password';
          btn.textContent = '👁️';
        }
      }
    });
  });

  // Settings Tab: Wipe database (wipes ONLY the current active user's stats, keeping user profile key and other users safe!)
  const dangerResetBtn = document.getElementById('danger-reset-btn');
  if (dangerResetBtn) {
    dangerResetBtn.addEventListener('click', () => {
      if (confirm("Are you absolutely sure you want to reset your Bahi database? This wipes all your transaction logs, jars, and allowances permanently.")) {
        state.logs = [];
        state.jars = [];
        state.bills = [
          { id: 'b1', name: "Mobile Recharge", cost: 299, active: true },
          { id: 'b2', name: "Gym Membership", cost: 999, active: false }
        ];
        state.allowance = 5000;
        state.cycleLength = 30;
        state.cycleStartDate = new Date().toISOString();
        saveState();
        window.location.reload();
      }
    });
  }

  // Settings Tab: Log Out Handler
  const logoutBtn = document.getElementById('settings-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      sessionStorage.removeItem(ACTIVE_USER_KEY);
      window.location.href = 'login.html';
    });
  }

  // Settings Tab: Backup Handler
  const backupBtn = document.getElementById('settings-backup-btn');
  if (backupBtn) {
    backupBtn.addEventListener('click', () => {
      try {
        const dbRaw = localStorage.getItem(USERS_DB_KEY) || '{}';
        // Parse to ensure it is valid JSON before exporting
        const parsed = JSON.parse(dbRaw);
        const dataStr = JSON.stringify(parsed, null, 2);
        
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const today = new Date().toISOString().split('T')[0];
        const link = document.createElement('a');
        link.href = url;
        link.download = `bahi_backup_${today}.json`;
        document.body.appendChild(link);
        link.click();
        
        // Clean up
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } catch (err) {
        alert("Failed to export backup: " + err.message);
      }
    });
  }

  // Settings Tab: Restore Trigger & File Input Handler
  const restoreTrigger = document.getElementById('settings-restore-trigger');
  const restoreInput = document.getElementById('settings-restore-input');

  if (restoreTrigger && restoreInput) {
    restoreTrigger.addEventListener('click', () => {
      restoreInput.click();
    });

    restoreInput.addEventListener('change', (event) => {
      const file = event.target.files[0];
      if (!file) return;

      if (!confirm("Are you absolutely sure you want to restore data from this backup? This will completely overwrite all local accounts, balances, logs, jars, and earmarks on this device. This action cannot be undone.")) {
        // Reset file input
        restoreInput.value = '';
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const contents = e.target.result;
          const parsed = JSON.parse(contents);

          // Validate backup structure
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            throw new Error("Invalid backup format. File must contain a database object.");
          }

          // Validate key fields for each user key inside the object
          for (const userKey in parsed) {
            const userObj = parsed[userKey];
            if (typeof userObj !== 'object' || userObj === null) {
              throw new Error(`Invalid data format for user profile: ${userKey}`);
            }
            if (typeof userObj.username !== 'string' || !Array.isArray(userObj.logs) || !Array.isArray(userObj.jars) || !Array.isArray(userObj.bills)) {
              throw new Error(`Data format validation failed: profile '${userKey}' is missing required fields (username, logs, jars, or bills).`);
            }
          }

          // Save to localStorage
          localStorage.setItem(USERS_DB_KEY, JSON.stringify(parsed));

          // Reset file input
          restoreInput.value = '';

          // Check if active user session is still valid in the new DB
          const usernameKey = activeUser.toLowerCase();
          if (parsed[usernameKey]) {
            alert("Database successfully restored! Reloading page...");
            window.location.reload();
          } else {
            alert("Database restored successfully, but your current active user profile is not found in the backup. Logging out...");
            sessionStorage.removeItem(ACTIVE_USER_KEY);
            window.location.href = 'login.html';
          }
        } catch (err) {
          alert("Error restoring database: " + err.message);
          restoreInput.value = '';
        }
      };

      reader.onerror = () => {
        alert("Failed to read the file.");
        restoreInput.value = '';
      };

      reader.readAsText(file);
    });
  }

  // --- INITIALIZE APPLICATION RUN ---
  function renderDashboardUI() {
    const data = calculatePacingData();

    greetingDisplay.textContent = `Hey, ${state.username}!`;
    headerBalanceDisplay.textContent = `₹${data.remainingBalance.toLocaleString('en-IN')}`;
    profileAvatar.style.backgroundColor = state.avatarColor;

    const dialSafeSpend = document.getElementById('dial-safe-spend');
    dialSafeSpend.textContent = `₹${data.dailyLimit}`;

    const today = new Date();
    const start = new Date(state.cycleStartDate);
    const diffTime = today - start;
    const elapsedDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const dayOfCurrentCycle = (elapsedDays % state.cycleLength) + 1;

    const progressPercent = Math.min(100, Math.round((dayOfCurrentCycle / state.cycleLength) * 100));

    const progressFill = document.getElementById('dial-progress-fill');
    if (progressFill) {
      progressFill.style.width = `${progressPercent}%`;
    }

    const cycleStatsText = document.getElementById('dial-cycle-stats');
    if (cycleStatsText) {
      cycleStatsText.textContent = `Day ${dayOfCurrentCycle} of ${state.cycleLength} cycle phase, ${data.remainingDays} days left`;
    }

    // Recent Logs (Today ONLY filter!)
    const recentLogsContainer = document.getElementById('db-recent-logs-list');
    if (recentLogsContainer) {
      const todayStr = new Date().toDateString();
      let todayLogs = [...state.logs.filter(log => new Date(log.date).toDateString() === todayStr)];

      // Inject active fixed bills if cycle start date matches today
      const cycleStartStr = state.cycleStartDate ? new Date(state.cycleStartDate).toDateString() : null;
      if (cycleStartStr === todayStr) {
        state.bills.forEach(bill => {
          if (bill.active) {
            todayLogs.push({
              id: `bill_virtual_${bill.id}`,
              type: 'spend',
              date: state.cycleStartDate,
              amount: bill.cost,
              label: `Fixed Earmark: ${bill.name}`,
              category: 'subscriptions',
              isFixedBill: true
            });
          }
        });
      }

      if (todayLogs.length === 0) {
        recentLogsContainer.innerHTML = `<p style="color: var(--text-light); text-align: center; padding: 24px 0; font-size: 0.9rem;">No transactions logged today yet.</p>`;
      } else {
        const sorted = [...todayLogs].sort((a,b) => new Date(b.date) - new Date(a.date));
        
        let html = '';
        sorted.forEach(log => {
          let emoji = "🍛"; 
          if (log.type === 'income') {
            emoji = "💵";
          } else {
            if (log.category === 'rent') emoji = "🏠";
            if (log.category === 'subscriptions') emoji = "🍿";
            if (log.category === 'other' || (log.category !== 'food' && log.category !== 'rent' && log.category !== 'subscriptions')) emoji = "📦";
          }

          const sign = log.type === 'income' ? '+' : '-';
          const classType = log.type === 'income' ? 'credit' : 'debit';
          const catName = log.type === 'income' ? `Add: ${log.source}` : log.category;

          const actionBtn = log.isFixedBill 
            ? `<span style="font-size: 0.95rem; margin-left: 8px;" title="Managed Earmark">🔌</span>` 
            : `<button class="log-item-delete" data-del-log="${log.id}">×</button>`;

          html += `
            <div class="log-item-row">
              <div class="log-item-meta">
                <div class="log-item-category-icon ${classType}">${emoji}</div>
                <div>
                  <div class="log-item-title">${escapeHTML(log.label)}</div>
                  <div class="log-item-date" style="text-transform: uppercase;">Category: ${escapeHTML(catName)}</div>
                </div>
              </div>
              <div class="log-item-value-box">
                <span class="log-item-value ${classType}">${sign} ₹${log.amount}</span>
                ${actionBtn}
              </div>
            </div>
          `;
        });
        recentLogsContainer.innerHTML = html;

        recentLogsContainer.querySelectorAll('[data-del-log]').forEach(btn => {
          btn.addEventListener('click', () => {
            const logId = btn.getAttribute('data-del-log');
            deleteSpendLog(logId);
          });
        });
      }
    }
  }

  function initializeDashboard() {
    initializeDateInputs();
    renderAllViews();
  }

  // Escape HTML helper
  function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
      tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
      }[tag] || tag)
    );
  }

  // Run load on start
  loadState();
  applyTheme();
  initializeDashboard();

});
