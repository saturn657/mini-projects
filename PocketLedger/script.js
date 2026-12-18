const STORAGE_KEY = "pocketledger-transactions-v1";
const categories = {
  Food: "🥑", Transport: "🚲", Shopping: "🛍️", Bills: "🧾",
  Health: "🌿", Education: "📚", Entertainment: "🎧", Salary: "💼", Other: "✦"
};
const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const form = document.getElementById("transactionForm");
const titleInput = document.getElementById("titleInput");
const amountInput = document.getElementById("amountInput");
const dateInput = document.getElementById("dateInput");
const categoryInput = document.getElementById("categoryInput");
const list = document.getElementById("transactionList");
const searchInput = document.getElementById("searchInput");
const typeFilter = document.getElementById("typeFilter");
const categoryFilter = document.getElementById("categoryFilter");
const formMessage = document.getElementById("formMessage");
let transactions = loadTransactions();
const BUDGET_KEY = "pocketledger-monthly-budget-v1";
let monthlyBudget = loadBudget();
let editingId = null;
const RECURRING_KEY = "pocketledger-recurring-v1";
let recurringItems = loadRecurring();
let editingRecurringId = null;

function loadTransactions() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter(item =>
      item && typeof item.id === "string" &&
      typeof item.title === "string" && item.title.trim() &&
      Number.isFinite(item.amount) && item.amount > 0 &&
      ["income", "expense"].includes(item.type) &&
      Object.hasOwn(categories, item.category) &&
      typeof item.date === "string" && !Number.isNaN(Date.parse(item.date))
    );
  } catch {
    return [];
  }
}

function saveTransactions() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    return true;
  } catch {
    formMessage.textContent = "Could not save. Your browser storage may be full.";
    return false;
  }
}


function loadRecurring() {
  try {
    const saved = JSON.parse(localStorage.getItem(RECURRING_KEY) || "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter(item => item && typeof item.id === "string" && typeof item.title === "string" && item.title.trim() && Number.isFinite(item.amount) && item.amount > 0 && ["income", "expense"].includes(item.type) && Object.hasOwn(categories, item.category) && (item.lastRecordedMonth === null || typeof item.lastRecordedMonth === "string"));
  } catch { return []; }
}

function saveRecurring() {
  try {
    localStorage.setItem(RECURRING_KEY, JSON.stringify(recurringItems));
    return true;
  } catch {
    document.getElementById("recurringMessage").textContent = "Could not save recurring items. Check browser storage.";
    return false;
  }
}

function currentMonth() {
  const now = new Date();
  return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
}

function localToday() {
  const now = new Date();
  return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
}

function renderRecurring() {
  const container = document.getElementById("recurringList");
  container.replaceChildren();
  if (!recurringItems.length) {
    container.append(makeElement("p", "recurring-empty", "Save regular bills or income here for quick monthly entry."));
    return;
  }
  recurringItems.forEach(item => {
    const row = makeElement("div", "recurring-row");
    const details = makeElement("div", "recurring-details");
    details.append(makeElement("strong", "recurring-title", item.title));
    details.append(makeElement("span", "recurring-meta", item.category + " · " + (item.type === "income" ? "Income" : "Expense")));
    const amount = makeElement("strong", "recurring-amount", money.format(item.amount));
    const recorded = item.lastRecordedMonth === currentMonth();
    const add = makeElement("button", "recurring-add", recorded ? "Added" : "Record this month");
    add.type = "button";
    add.disabled = recorded;
    add.addEventListener("click", () => recordRecurring(item.id));
    const edit = makeElement("button", "recurring-edit", "Edit");
    edit.type = "button";
    edit.setAttribute("aria-label", "Edit recurring item " + item.title);
    edit.addEventListener("click", () => editRecurring(item.id));
    const remove = makeElement("button", "recurring-remove", "×");
    remove.type = "button";
    remove.setAttribute("aria-label", "Delete recurring item " + item.title);
    remove.addEventListener("click", () => deleteRecurring(item.id));
    row.append(details, amount, add, edit, remove);
    container.append(row);
  });
}

function recordRecurring(id) {
  const item = recurringItems.find(entry => entry.id === id);
  if (!item || item.lastRecordedMonth === currentMonth()) return;
  const transaction = {
    id: globalThis.crypto?.randomUUID?.() || "entry-" + Date.now(),
    title: item.title, amount: item.amount, type: item.type,
    category: item.category, date: localToday(), createdAt: Date.now()
  };
  transactions.push(transaction);
  if (!saveTransactions()) {
    transactions.pop();
    return;
  }
  item.lastRecordedMonth = currentMonth();
  if (!saveRecurring()) {
    item.lastRecordedMonth = null;
    transactions.pop();
    saveTransactions();
    return;
  }
  document.getElementById("recurringMessage").textContent = item.title + " added to this month's transactions.";
  renderRecurring();
  refresh();
}

function editRecurring(id) {
  const item = recurringItems.find(entry => entry.id === id);
  if (!item) return;
  editingRecurringId = id;
  document.getElementById("recurringTitle").value = item.title;
  document.getElementById("recurringAmount").value = item.amount;
  document.getElementById("recurringType").value = item.type;
  document.getElementById("recurringCategory").value = item.category;
  document.getElementById("recurringSubmit").textContent = "Save changes";
  document.getElementById("cancelRecurringEdit").hidden = false;
  document.getElementById("recurringMessage").textContent = "Update this monthly template. Its recording status will be kept.";
  document.getElementById("recurringTitle").focus();
}

function cancelRecurringEdit() {
  editingRecurringId = null;
  document.getElementById("recurringForm").reset();
  document.getElementById("recurringSubmit").textContent = "Save monthly item";
  document.getElementById("cancelRecurringEdit").hidden = true;
  document.getElementById("recurringMessage").textContent = "";
}

function deleteRecurring(id) {
  const previous = recurringItems;
  recurringItems = recurringItems.filter(item => item.id !== id);
  if (!saveRecurring()) recurringItems = previous;
  if (editingRecurringId === id) cancelRecurringEdit();
  renderRecurring();
}

document.getElementById("cancelRecurringEdit").addEventListener("click", cancelRecurringEdit);

document.getElementById("recurringForm").addEventListener("submit", event => {
  event.preventDefault();
  const title = document.getElementById("recurringTitle").value.trim();
  const amount = Number(document.getElementById("recurringAmount").value);
  const type = document.getElementById("recurringType").value;
  const category = document.getElementById("recurringCategory").value;
  const message = document.getElementById("recurringMessage");
  if (!title || !Number.isFinite(amount) || amount <= 0 || amount > 100000000) {
    message.textContent = "Enter a description and a valid amount.";
    return;
  }
  if (editingRecurringId) {
    const index = recurringItems.findIndex(item => item.id === editingRecurringId);
    if (index === -1) {
      cancelRecurringEdit();
      return;
    }
    const previous = recurringItems[index];
    recurringItems[index] = {
      ...previous, title, amount: Math.round(amount * 100) / 100, type, category
    };
    if (!saveRecurring()) {
      recurringItems[index] = previous;
      return;
    }
    cancelRecurringEdit();
    message.textContent = "Monthly item updated. Its recording status was preserved.";
  } else {
    const item = {
      id: globalThis.crypto?.randomUUID?.() || "repeat-" + Date.now(),
      title, amount: Math.round(amount * 100) / 100, type, category,
      lastRecordedMonth: null
    };
    recurringItems.push(item);
    if (!saveRecurring()) {
      recurringItems.pop();
      return;
    }
    event.target.reset();
    message.textContent = "Monthly item saved. Record it when it is due.";
  }
  renderRecurring();
});

function selectedType() {
  return form.querySelector('input[name="type"]:checked').value;
}

function updateTypeStyle() {
  const type = selectedType();
  document.getElementById("expenseOption").classList.toggle("selected", type === "expense");
  document.getElementById("incomeOption").classList.toggle("selected", type === "income");
  categoryInput.value = type === "income" ? "Salary" : "Food";
}

form.querySelectorAll('input[name="type"]').forEach(input => {
  input.addEventListener("change", updateTypeStyle);
});


function loadBudget() {
  try {
    const value = Number(localStorage.getItem(BUDGET_KEY));
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch { return 0; }
}

function renderBudget() {
  const month = new Date().toISOString().slice(0, 7);
  const spent = transactions.filter(item => item.type === "expense" && item.date.slice(0, 7) === month).reduce((sum, item) => sum + item.amount, 0);
  const used = monthlyBudget ? Math.min((spent / monthlyBudget) * 100, 100) : 0;
  const remaining = monthlyBudget - spent;
  document.getElementById("budgetInput").value = monthlyBudget || "";
  document.getElementById("budgetSpent").textContent = money.format(spent) + " spent this month";
  document.getElementById("budgetRemaining").textContent = monthlyBudget ? (remaining >= 0 ? money.format(remaining) + " left" : money.format(Math.abs(remaining)) + " over budget") : "Set a budget to get started";
  document.getElementById("budgetCaption").textContent = monthlyBudget ? money.format(monthlyBudget) + " monthly limit" : "Set a monthly limit and keep spending in view.";
  document.getElementById("budgetProgressFill").style.width = used + "%";
  document.getElementById("budgetProgress").setAttribute("aria-valuenow", String(Math.round(used)));
  document.getElementById("budgetProgress").classList.toggle("over-budget", monthlyBudget > 0 && spent > monthlyBudget);
}

document.getElementById("saveBudgetButton").addEventListener("click", () => {
  const value = Number(document.getElementById("budgetInput").value);
  const message = document.getElementById("budgetMessage");
  if (!Number.isFinite(value) || value <= 0 || value > 100000000) {
    message.textContent = "Enter a monthly budget between ₹1 and ₹10 crore.";
    return;
  }
  try {
    monthlyBudget = Math.round(value * 100) / 100;
    localStorage.setItem(BUDGET_KEY, String(monthlyBudget));
    message.textContent = "Monthly budget saved.";
    renderBudget();
  } catch { message.textContent = "Could not save your budget. Check browser storage."; }
});

function renderSummary() {
  const income = transactions.filter(item => item.type === "income").reduce((sum, item) => sum + item.amount, 0);
  const expenses = transactions.filter(item => item.type === "expense").reduce((sum, item) => sum + item.amount, 0);
  document.getElementById("balanceValue").textContent = money.format(income - expenses);
  document.getElementById("incomeValue").textContent = money.format(income);
  document.getElementById("expenseValue").textContent = money.format(expenses);
  document.getElementById("transactionCount").textContent = `${transactions.length} ${transactions.length === 1 ? "entry" : "entries"}`;
}

function renderCategoryBreakdown() {
  const month = new Date().toISOString().slice(0, 7);
  const monthLabel = new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  const totals = transactions
    .filter(item => item.type === "expense" && item.date.slice(0, 7) === month)
    .reduce((groups, item) => {
      groups[item.category] = (groups[item.category] || 0) + item.amount;
      return groups;
    }, {});
  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, entry) => sum + entry[1], 0);
  const container = document.getElementById("categoryBreakdown");
  document.getElementById("categoryMonth").textContent = monthLabel;
  container.replaceChildren();
  if (!entries.length) {
    container.append(makeElement("p", "category-empty", "Add an expense this month to see your spending breakdown."));
    return;
  }
  entries.forEach(([category, amount]) => {
    const row = makeElement("div", "category-row");
    const top = makeElement("div", "category-row-top");
    top.append(makeElement("span", "category-name", categories[category] + "  " + category));
    top.append(makeElement("strong", "category-total", money.format(amount)));
    const track = makeElement("div", "category-track");
    const fill = makeElement("span", "category-fill");
    fill.style.width = (amount / total * 100) + "%";
    track.append(fill);
    row.append(top, track);
    container.append(row);
  });
  const footer = makeElement("p", "category-total-footer", "Total this month: " + money.format(total));
  container.append(footer);
}

function monthKeyFromOffset(offset) {
  const now = new Date();
  const date = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
}

function renderMonthlyReport() {
  const monthInput = document.getElementById("reportMonth");
  const month = monthInput.value || monthKeyFromOffset(0);
  const [year, monthNumber] = month.split("-").map(Number);
  const previousDate = new Date(year, monthNumber - 2, 1);
  const previousMonth = previousDate.getFullYear() + "-" + String(previousDate.getMonth() + 1).padStart(2, "0");
  const selected = transactions.filter(item => item.date.slice(0, 7) === month);
  const previous = transactions.filter(item => item.date.slice(0, 7) === previousMonth);
  const total = (items, type) => items.filter(item => item.type === type).reduce((sum, item) => sum + item.amount, 0);
  const income = total(selected, "income");
  const expenses = total(selected, "expense");
  const previousExpenses = total(previous, "expense");
  const net = income - expenses;
  const savingsRate = income > 0 ? (net / income) * 100 : null;
  const label = new Date(year, monthNumber - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  document.getElementById("reportHeadingMonth").textContent = label;
  document.getElementById("reportIncome").textContent = money.format(income);
  document.getElementById("reportExpenses").textContent = money.format(expenses);
  document.getElementById("reportNet").textContent = money.format(net);
  document.getElementById("reportCount").textContent = String(selected.length);
  document.getElementById("reportSavingsRate").textContent = savingsRate === null ? "—" : savingsRate.toFixed(1) + "%";
  const comparison = document.getElementById("reportComparison");
  if (!previous.length) {
    comparison.textContent = "No entries recorded in the previous month to compare.";
  } else if (previousExpenses === 0 && expenses === 0) {
    comparison.textContent = "No expenses in either month.";
  } else if (previousExpenses === 0) {
    comparison.textContent = money.format(expenses) + " spent; previous month had no expenses.";
  } else {
    const change = ((expenses - previousExpenses) / previousExpenses) * 100;
    const direction = change > 0 ? "higher" : change < 0 ? "lower" : "unchanged";
    comparison.textContent = Math.abs(change).toFixed(1) + "% " + direction + " than " + previousDate.toLocaleDateString("en-IN", { month: "long" }) + " (" + money.format(previousExpenses) + ").";
  }
  const categoriesForMonth = selected.filter(item => item.type === "expense").reduce((groups, item) => {
    groups[item.category] = (groups[item.category] || 0) + item.amount;
    return groups;
  }, {});
  const top = Object.entries(categoriesForMonth).sort((a, b) => b[1] - a[1])[0];
  document.getElementById("reportTopCategory").textContent = top ? categories[top[0]] + " " + top[0] + " · " + money.format(top[1]) : "No expenses recorded";
  renderMonthlyTrend(month);
}

function renderMonthlyTrend(selectedMonth) {
  const report = document.querySelector(".report-panel");
  let panel = document.getElementById("reportTrend");
  if (!panel) {
    panel = makeElement("section", "report-trend");
    panel.id = "reportTrend";
    panel.style.marginTop = "20px";
    panel.style.paddingTop = "17px";
    panel.style.borderTop = "1px solid #f0f0ea";
    const heading = makeElement("strong", "", "Six-month cash flow");
    heading.style.display = "block";
    heading.style.marginBottom = "5px";
    heading.style.color = "#596354";
    heading.style.fontSize = "11px";
    const note = makeElement("p", "", "Income and expenses across the selected month and the five months before it.");
    note.style.margin = "0 0 14px";
    note.style.color = "#92988d";
    note.style.fontSize = "10px";
    const legend = makeElement("div", "");
    legend.style.display = "flex";
    legend.style.gap = "14px";
    legend.style.marginBottom = "12px";
    [["Income", "#8fae78"], ["Expenses", "#c77a60"]].forEach(([label, color]) => {
      const item = makeElement("span", "", "● " + label);
      item.style.color = color;
      item.style.fontSize = "10px";
      legend.append(item);
    });
    const chart = makeElement("div", "");
    chart.id = "reportTrendChart";
    chart.style.display = "grid";
    chart.style.gridTemplateColumns = "repeat(6, minmax(0, 1fr))";
    chart.style.gap = "8px";
    chart.style.alignItems = "end";
    chart.style.minHeight = "145px";
    panel.append(heading, note, legend, chart);
    report.append(panel);
  }
  const [year, monthNumber] = selectedMonth.split("-").map(Number);
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(year, monthNumber - 6 + index, 1);
    const key = date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
    const items = transactions.filter(item => item.date.slice(0, 7) === key);
    return {
      label: date.toLocaleDateString("en-IN", { month: "short" }),
      income: items.filter(item => item.type === "income").reduce((sum, item) => sum + item.amount, 0),
      expenses: items.filter(item => item.type === "expense").reduce((sum, item) => sum + item.amount, 0)
    };
  });
  const max = Math.max(1, ...months.flatMap(item => [item.income, item.expenses]));
  const chart = document.getElementById("reportTrendChart");
  chart.replaceChildren();
  months.forEach(item => {
    const column = makeElement("div", "");
    column.style.display = "grid";
    column.style.gridTemplateRows = "1fr auto";
    column.style.gap = "7px";
    column.style.minWidth = "0";
    const bars = makeElement("div", "");
    bars.style.height = "112px";
    bars.style.display = "flex";
    bars.style.alignItems = "end";
    bars.style.justifyContent = "center";
    bars.style.gap = "5px";
    bars.style.borderBottom = "1px solid #e9e9e1";
    [["income", "#8fae78"], ["expenses", "#c77a60"]].forEach(([type, color]) => {
      const bar = makeElement("span", "");
      const amount = item[type];
      bar.style.display = "block";
      bar.style.width = "min(30%, 18px)";
      bar.style.height = amount ? Math.max(3, amount / max * 105) + "px" : "2px";
      bar.style.borderRadius = "4px 4px 0 0";
      bar.style.background = color;
      bar.title = (type === "income" ? "Income: " : "Expenses: ") + money.format(amount);
      bars.append(bar);
    });
    const label = makeElement("span", "", item.label);
    label.style.display = "block";
    label.style.color = "#858d80";
    label.style.fontSize = "9px";
    label.style.textAlign = "center";
    column.setAttribute("aria-label", item.label + ": income " + money.format(item.income) + ", expenses " + money.format(item.expenses));
    column.append(bars, label);
    chart.append(column);
  });
}

document.getElementById("reportMonth").addEventListener("change", renderMonthlyReport);

document.getElementById("exportMonthButton").addEventListener("click", () => {
  const month = document.getElementById("reportMonth").value || monthKeyFromOffset(0);
  const items = transactions.filter(item => item.date.slice(0, 7) === month);
  const message = document.getElementById("reportExportMessage");
  if (!items.length) {
    message.textContent = "No transactions recorded for this month yet.";
    return;
  }
  downloadCsv(items, "pocketledger-" + month + "-transactions.csv");
  message.textContent = items.length + " transaction(s) from " +
    new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, 1)
      .toLocaleDateString("en-IN", { month: "long", year: "numeric" }) + " exported.";
});

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function getFilteredTransactions() {
  const query = searchInput.value.trim().toLowerCase();
  const type = typeFilter.value;
  const category = categoryFilter.value;
  const sortOrder = document.getElementById("sortOrder").value;
  const dateFrom = document.getElementById("dateFromFilter").value;
  const dateTo = document.getElementById("dateToFilter").value;
  const invalidRange = dateFrom && dateTo && dateFrom > dateTo;
  const visible = transactions
    .filter(item => (type === "all" || item.type === type))
    .filter(item => (category === "all" || item.category === category))
    .filter(item => !query || item.title.toLowerCase().includes(query) || item.category.toLowerCase().includes(query))
    .filter(item => (!dateFrom || item.date >= dateFrom) && (!dateTo || item.date <= dateTo))
    .filter(() => !invalidRange)
    .sort((a, b) => {
      if (sortOrder === "oldest") return a.date.localeCompare(b.date) || a.createdAt - b.createdAt;
      if (sortOrder === "highest") return b.amount - a.amount || b.date.localeCompare(a.date);
      if (sortOrder === "lowest") return a.amount - b.amount || b.date.localeCompare(a.date);
      return b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
    });
  return { visible, invalidRange };
}

function renderTransactions() {
  const { visible, invalidRange } = getFilteredTransactions();
  const income = visible.filter(item => item.type === "income").reduce((sum, item) => sum + item.amount, 0);
  const expenses = visible.filter(item => item.type === "expense").reduce((sum, item) => sum + item.amount, 0);
  document.getElementById("filteredIncome").textContent = money.format(income);
  document.getElementById("filteredExpenses").textContent = money.format(expenses);
  document.getElementById("filteredNet").textContent = money.format(income - expenses);
  document.getElementById("filteredCount").textContent = String(visible.length);

  list.replaceChildren();
  if (visible.length === 0) {
    const empty = makeElement("div", "empty-state");
    empty.append(
      makeElement("span", "", transactions.length ? "⌕" : "✦"),
      makeElement("strong", "", transactions.length ? "No matching transactions" : "Your ledger is looking fresh"),
      makeElement("p", "", invalidRange ? "The start date must be on or before the end date." : transactions.length ? "Try changing your search or filters." : "Add your first entry to see it appear here.")
    );
    list.append(empty);
  } else {
    visible.forEach(item => {
      const row = makeElement("article", "transaction-row");
      const main = makeElement("div", "transaction-main");
      main.append(makeElement("span", "category-icon", categories[item.category]));
      const details = makeElement("div");
      details.append(
        makeElement("p", "transaction-title", item.title),
        makeElement("p", "transaction-meta", `${item.category} · ${new Date(item.date + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}`)
      );
      main.append(details);
      const amount = makeElement("span", `transaction-amount ${item.type}`, `${item.type === "income" ? "+" : "−"}${money.format(item.amount)}`);
      const edit = makeElement("button", "edit-button", "Edit");
      edit.type = "button";
      edit.setAttribute("aria-label", `Edit ${item.title}`);
      edit.addEventListener("click", () => editTransaction(item.id));
      const remove = makeElement("button", "delete-button", "×");
      remove.type = "button";
      remove.setAttribute("aria-label", `Delete ${item.title}`);
      remove.title = "Delete transaction";
      remove.addEventListener("click", () => deleteTransaction(item.id));
      row.append(main, amount, edit, remove);
      list.append(row);
    });
  }
  document.getElementById("listFooter").textContent = invalidRange ? "Choose a valid date range to view transactions." : visible.length ? `Showing ${visible.length} of ${transactions.length} transactions` : "";
}

function refresh() {
  renderSummary();
  renderBudget();
  renderCategoryBreakdown();
  renderMonthlyReport();
  renderTransactions();
}

function editTransaction(id) {
  const item = transactions.find(entry => entry.id === id);
  if (!item) return;
  editingId = id;
  titleInput.value = item.title;
  amountInput.value = item.amount;
  dateInput.value = item.date;
  form.querySelector(`input[name="type"][value="${item.type}"]`).checked = true;
  updateTypeStyle();
  categoryInput.value = item.category;
  document.getElementById("formHeading").textContent = "Edit transaction";
  document.getElementById("submitButton").innerHTML = 'Save changes <span>↗</span>';
  document.getElementById("cancelEditButton").hidden = false;
  formMessage.style.color = "#4d8b5c";
  formMessage.textContent = "Update the details and save your changes.";
  form.scrollIntoView({ behavior: "smooth", block: "center" });
  titleInput.focus();
}

function cancelEdit() {
  editingId = null;
  form.reset();
  dateInput.value = new Date().toISOString().slice(0, 10);
  updateTypeStyle();
  document.getElementById("formHeading").textContent = "Add transaction";
  document.getElementById("submitButton").innerHTML = 'Add transaction <span>↗</span>';
  document.getElementById("cancelEditButton").hidden = true;
  formMessage.textContent = "";
}

document.getElementById("cancelEditButton").addEventListener("click", cancelEdit);

function deleteTransaction(id) {
  const existing = transactions.find(item => item.id === id);
  if (!existing || !window.confirm(`Delete "${existing.title}" from your ledger?`)) return;
  const previousTransactions = transactions;
  transactions = transactions.filter(item => item.id !== id);
  if (!saveTransactions()) {
    transactions = previousTransactions;
    return;
  }
  refresh();
}

form.addEventListener("submit", event => {
  event.preventDefault();
  formMessage.textContent = "";
  if (!form.reportValidity()) return;
  const amount = Number(amountInput.value);
  if (!Number.isFinite(amount) || amount <= 0) {
    formMessage.textContent = "Enter an amount greater than zero.";
    amountInput.focus();
    return;
  }
  const transaction = {
    id: globalThis.crypto?.randomUUID?.() || `entry-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    title: titleInput.value.trim(),
    amount: Math.round(amount * 100) / 100,
    type: selectedType(),
    category: categoryInput.value,
    date: dateInput.value,
    createdAt: Date.now()
  };
  if (!transaction.title) {
    formMessage.textContent = "Add a short description first.";
    titleInput.focus();
    return;
  }
  if (editingId) {
    const index = transactions.findIndex(item => item.id === editingId);
    if (index === -1) return;
    const previous = transactions[index];
    transactions[index] = { ...previous, ...transaction, id: previous.id, createdAt: previous.createdAt };
    if (!saveTransactions()) {
      transactions[index] = previous;
      return;
    }
    formMessage.style.color = "#4d8b5c";
    formMessage.textContent = "Transaction updated successfully.";
    editingId = null;
    document.getElementById("formHeading").textContent = "Add transaction";
    document.getElementById("submitButton").innerHTML = 'Add transaction <span>↗</span>';
    document.getElementById("cancelEditButton").hidden = true;
  } else {
    transactions.push(transaction);
    if (!saveTransactions()) {
      transactions.pop();
      return;
    }
    formMessage.style.color = "#4d8b5c";
    formMessage.textContent = "Transaction added successfully.";
  }
  form.reset();
  dateInput.value = new Date().toISOString().slice(0, 10);
  updateTypeStyle();
  refresh();
  titleInput.focus();
});

[searchInput, typeFilter, categoryFilter, document.getElementById("sortOrder"), document.getElementById("dateFromFilter"), document.getElementById("dateToFilter")].forEach(control => {
  control.addEventListener("input", renderTransactions);
  control.addEventListener("change", renderTransactions);
});

document.getElementById("clearDateFilter").addEventListener("click", () => {
  searchInput.value = "";
  typeFilter.value = "all";
  categoryFilter.value = "all";
  document.getElementById("sortOrder").value = "newest";
  document.getElementById("dateFromFilter").value = "";
  document.getElementById("dateToFilter").value = "";
  renderTransactions();
});

function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        value += '"';
        index++;
      } else if (char === '"') {
        quoted = false;
      } else {
        value += char;
      }
    } else if (char === '"' && value.length === 0) {
      quoted = true;
    } else if (char === ",") {
      row.push(value);
      value = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") index++;
      row.push(value);
      if (row.some(cell => cell.trim())) rows.push(row);
      row = [];
      value = "";
    } else {
      value += char;
    }
  }
  if (quoted) throw new Error("The CSV file has an unfinished quoted field.");
  row.push(value);
  if (row.some(cell => cell.trim())) rows.push(row);
  return rows;
}

document.getElementById("importButton").addEventListener("click", () => {
  document.getElementById("importFile").click();
});

document.getElementById("importFile").addEventListener("change", async event => {
  const file = event.target.files[0];
  const message = document.getElementById("importMessage");
  message.textContent = "";
  if (!file) return;
  try {
    const rows = parseCsvRows((await file.text()).replace(/^\uFEFF/, ""));
    if (rows.length < 2) throw new Error("The CSV file has no transaction rows.");
    const headers = rows[0].map(value => value.trim().toLowerCase());
    const required = ["description", "type", "category", "date", "amount (inr)"];
    const columns = required.map(name => headers.indexOf(name));
    if (columns.some(index => index === -1)) {
      throw new Error("Use a PocketLedger CSV with Description, Type, Category, Date and Amount (INR) columns.");
    }
    const imported = [];
    let skipped = 0;
    rows.slice(1).forEach(cells => {
      const [title, type, category, date, rawAmount] = columns.map(index => (cells[index] || "").trim());
      const amount = Number(rawAmount);
      const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date + "T00:00:00"));
      if (!title || title.length > 60 || !["income", "expense"].includes(type) ||
          !Object.hasOwn(categories, category) || !validDate ||
          !Number.isFinite(amount) || amount <= 0 || amount > 100000000) {
        skipped++;
        return;
      }
      imported.push({
        id: globalThis.crypto?.randomUUID?.() || "entry-" + Date.now() + "-" + Math.random().toString(16).slice(2),
        title, type, category, date,
        amount: Math.round(amount * 100) / 100,
        createdAt: Date.now() + imported.length
      });
    });
    const existing = new Set(transactions.map(item =>
      [item.title, item.type, item.category, item.date, item.amount].join("|")
    ));
    const fresh = imported.filter(item => {
      const key = [item.title, item.type, item.category, item.date, item.amount].join("|");
      if (existing.has(key)) return false;
      existing.add(key);
      return true;
    });
    if (!fresh.length) {
      message.textContent = "No new valid transactions found. Existing entries were left unchanged.";
      return;
    }
    if (!window.confirm("Import " + fresh.length + " transaction(s)? Your existing entries will be kept.")) return;
    const previous = transactions;
    transactions = [...transactions, ...fresh];
    if (!saveTransactions()) {
      transactions = previous;
      return;
    }
    refresh();
    message.textContent = fresh.length + " transaction(s) imported." +
      (skipped ? " " + skipped + " invalid row(s) skipped." : "");
  } catch (error) {
    message.textContent = error.message || "Could not read this CSV file.";
  } finally {
    event.target.value = "";
  }
});

document.getElementById("exportButton").addEventListener("click", () => {
  if (!transactions.length) {
    formMessage.style.color = "#b45f4e";
    formMessage.textContent = "Add a transaction before exporting your ledger.";
    return;
  }
  downloadCsv(transactions, "pocketledger-transactions.csv");
});

document.getElementById("exportFilteredButton").addEventListener("click", () => {
  const { visible, invalidRange } = getFilteredTransactions();
  const message = document.getElementById("importMessage");
  if (invalidRange) {
    message.textContent = "Fix the date range before exporting filtered transactions.";
    return;
  }
  if (!visible.length) {
    message.textContent = "There are no matching transactions to export.";
    return;
  }
  downloadCsv(visible, "pocketledger-filtered-transactions.csv");
  message.textContent = visible.length + " filtered transactions exported.";
});

function downloadCsv(items, filename) {
  const rows = [
    ["Description", "Type", "Category", "Date", "Amount (INR)"],
    ...items.map(item => [item.title, item.type, item.category, item.date, item.amount.toFixed(2)])
  ];
  const csv = rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

document.getElementById("todayLabel").textContent = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }).toUpperCase();
dateInput.value = new Date().toISOString().slice(0, 10);
updateTypeStyle();
renderRecurring();
document.getElementById("reportMonth").value = monthKeyFromOffset(0);
refresh();