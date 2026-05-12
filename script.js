// 2FLY Expense Tracker V1
// STEP 1: Change this passcode.
const APP_PASSCODE = "0513198152";

// STEP 2: Paste your deployed Google Apps Script Web App URL here.
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyjXRhTqpcEOlOhoG6YeDaTwCPg8SJig1Nq3MVe88F4ZDqNgJ7mjj6zwdIZ7AZL--MU/exec";

const businessCategories = [
  "Stocks",
  "Inventory Re-up",
  "Packaging",
  "Courier",
  "Lalamove",
  "Salary",
  "Supplies",
  "Ads",
  "Refund",
  "Losses",
  "Bills",
  "Other"
];

const personalCategories = [
  "Food",
  "Coffee",
  "Gym",
  "Transpo",
  "Clothes",
  "Wants",
  "Family",
  "Savings",
  "Other"
];

const storageKey = "2fly_expenses_v1";
let expenses = JSON.parse(localStorage.getItem(storageKey) || "[]");
let currentFilter = "All";

const lockScreen = document.getElementById("lockScreen");
const app = document.getElementById("app");
const passcodeInput = document.getElementById("passcodeInput");
const unlockBtn = document.getElementById("unlockBtn");
const logoutBtn = document.getElementById("logoutBtn");
const lockError = document.getElementById("lockError");

const form = document.getElementById("expenseForm");
const dateInput = document.getElementById("date");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const amountInput = document.getElementById("amount");
const paymentMethodInput = document.getElementById("paymentMethod");
const spentByInput = document.getElementById("spentBy");
const noteInput = document.getElementById("note");
const submitBtn = document.getElementById("submitBtn");
const statusPill = document.getElementById("statusPill");
const expenseList = document.getElementById("expenseList");
const clearLocalBtn = document.getElementById("clearLocalBtn");

const todayTotal = document.getElementById("todayTotal");
const weekTotal = document.getElementById("weekTotal");
const monthTotal = document.getElementById("monthTotal");
const businessTotal = document.getElementById("businessTotal");
const personalTotal = document.getElementById("personalTotal");
const logCount = document.getElementById("logCount");

function peso(value) {
  return "₱" + Number(value || 0).toLocaleString("en-PH", {
    maximumFractionDigits: 2
  });
}

function todayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60 * 1000);
  return local.toISOString().split("T")[0];
}

function getWeekStart(date) {
  const d = new Date(date + "T00:00:00");
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function setStatus(text, mode = "") {
  statusPill.textContent = text;
  statusPill.className = "status-pill";
  if (mode) statusPill.classList.add(mode);
}

function saveLocal() {
  localStorage.setItem(storageKey, JSON.stringify(expenses));
}

function populateCategories() {
  const selectedType = typeInput.value;
  const options = selectedType === "Business" ? businessCategories : personalCategories;

  categoryInput.innerHTML = "";
  options.forEach(category => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categoryInput.appendChild(option);
  });
}

function calculateTotals() {
  const today = todayISO();
  const weekStart = getWeekStart(today);
  const currentMonth = today.slice(0, 7);

  let todaySum = 0;
  let weekSum = 0;
  let monthSum = 0;
  let businessSum = 0;
  let personalSum = 0;

  expenses.forEach(item => {
    const amount = Number(item.amount || 0);
    const itemDate = item.date || "";
    const itemDateObj = new Date(itemDate + "T00:00:00");

    if (itemDate === today) todaySum += amount;
    if (itemDateObj >= weekStart) weekSum += amount;
    if (itemDate.slice(0, 7) === currentMonth) monthSum += amount;

    if (item.type === "Business") businessSum += amount;
    if (item.type === "Personal") personalSum += amount;
  });

  todayTotal.textContent = peso(todaySum);
  weekTotal.textContent = peso(weekSum);
  monthTotal.textContent = peso(monthSum);
  businessTotal.textContent = peso(businessSum);
  personalTotal.textContent = peso(personalSum);
  logCount.textContent = expenses.length;
}

function renderExpenses() {
  const filtered = currentFilter === "All"
    ? expenses
    : expenses.filter(item => item.type === currentFilter);

  expenseList.innerHTML = "";

  if (!filtered.length) {
    expenseList.innerHTML = `<div class="empty">No expenses yet. Add your first log above.</div>`;
    return;
  }

  filtered
    .slice()
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 30)
    .forEach(item => {
      const div = document.createElement("div");
      div.className = "expense-item";

      div.innerHTML = `
        <div>
          <h3>${item.category}</h3>
          <p>
            <span class="badge">${item.type}</span>
            <span class="badge">${item.paymentMethod}</span>
            <span class="badge">${item.date}</span>
          </p>
          <p>${item.note ? item.note : "No note"} ${item.spentBy ? "• Spent by " + item.spentBy : ""}</p>
        </div>
        <div class="expense-amount">${peso(item.amount)}</div>
      `;

      expenseList.appendChild(div);
    });
}

function refreshUI() {
  calculateTotals();
  renderExpenses();
}

async function submitToGoogleSheet(payload) {
  if (!GOOGLE_SCRIPT_URL || GOOGLE_SCRIPT_URL.includes("PASTE_YOUR")) {
    throw new Error("Google Apps Script URL is not set yet.");
  }

  const response = await fetch(GOOGLE_SCRIPT_URL, {
    method: "POST",
    mode: "no-cors",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  return response;
}

function unlock() {
  if (passcodeInput.value === APP_PASSCODE) {
    sessionStorage.setItem("2fly_expense_unlocked", "yes");
    lockScreen.classList.add("hidden");
    app.classList.remove("hidden");
    lockError.textContent = "";
    passcodeInput.value = "";
    refreshUI();
  } else {
    lockError.textContent = "Wrong passcode.";
  }
}

unlockBtn.addEventListener("click", unlock);
passcodeInput.addEventListener("keydown", event => {
  if (event.key === "Enter") unlock();
});

logoutBtn.addEventListener("click", () => {
  sessionStorage.removeItem("2fly_expense_unlocked");
  lockScreen.classList.remove("hidden");
  app.classList.add("hidden");
});

typeInput.addEventListener("change", populateCategories);

form.addEventListener("submit", async event => {
  event.preventDefault();

  const payload = {
    timestamp: new Date().toISOString(),
    date: dateInput.value,
    type: typeInput.value,
    category: categoryInput.value,
    amount: Number(amountInput.value),
    paymentMethod: paymentMethodInput.value,
    note: noteInput.value.trim(),
    spentBy: spentByInput.value.trim()
  };

  submitBtn.disabled = true;
  setStatus("Saving...", "");

  try {
    await submitToGoogleSheet(payload);

    expenses.push(payload);
    saveLocal();
    refreshUI();

    form.reset();
    dateInput.value = todayISO();
    spentByInput.value = "Benz";
    typeInput.value = "Business";
    populateCategories();

    setStatus("Saved", "success");
  } catch (error) {
    console.error(error);

    // Still save locally so you do not lose your log.
    expenses.push({
      ...payload,
      syncStatus: "local_only"
    });
    saveLocal();
    refreshUI();

    setStatus("Saved locally only", "error");
    alert("Saved on this device only. Fix your Google Apps Script URL, then try again.");
  } finally {
    submitBtn.disabled = false;
    setTimeout(() => setStatus("Ready", ""), 2500);
  }
});

document.querySelectorAll(".filter-btn").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach(btn => btn.classList.remove("active"));
    button.classList.add("active");
    currentFilter = button.dataset.filter;
    renderExpenses();
  });
});

clearLocalBtn.addEventListener("click", () => {
  const confirmClear = confirm("Clear local expenses on this device? This will not delete rows from Google Sheets.");
  if (!confirmClear) return;

  expenses = [];
  saveLocal();
  refreshUI();
});

dateInput.value = todayISO();
populateCategories();

if (sessionStorage.getItem("2fly_expense_unlocked") === "yes") {
  lockScreen.classList.add("hidden");
  app.classList.remove("hidden");
  refreshUI();
}
