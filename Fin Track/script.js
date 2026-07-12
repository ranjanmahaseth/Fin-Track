// ===== SELECTORS =====
const loginContainer = document.querySelector('#login-container');
const registerContainer = document.querySelector('#register-container');
const appContainer = document.querySelector('.app-container');

// ===== AUTH =====
document.querySelector('#show-register').addEventListener('click', (e) => {
    e.preventDefault();
    loginContainer.style.display = 'none';
    registerContainer.style.display = 'block';
});

document.querySelector('#show-login').addEventListener('click', (e) => {
    e.preventDefault();
    registerContainer.style.display = 'none';
    loginContainer.style.display = 'block';
});

document.querySelector('#register-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.querySelector('#reg-username').value.trim();
    const password = document.querySelector('#reg-password').value.trim();

    if (username === '' || password === '') {
        alert('Please fill in all fields.');
        return;
    }
    if (localStorage.getItem('user_' + username)) {
        alert('Username already exists!');
        return;
    }

    localStorage.setItem('user_' + username, password);
    alert('Account created successfully! Please login.');
    e.target.reset();
    registerContainer.style.display = 'none';
    loginContainer.style.display = 'block';
});

document.querySelector('#login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.querySelector('#login-username').value.trim();
    const password = document.querySelector('#login-password').value.trim();

    const savedPassword = localStorage.getItem('user_' + username);
    if (!savedPassword || savedPassword !== password) {
        alert('Invalid username or password!');
        return;
    }

    sessionStorage.setItem('loggedInUser', username);
    loginContainer.style.display = 'none';
    appContainer.style.display = 'flex';
    initApp(username);
});

// ===== LOGOUT =====
document.querySelector('#logoutBtn').addEventListener('click', () => {
    sessionStorage.removeItem('loggedInUser');
    appContainer.style.display = 'none';
    loginContainer.style.display = 'block';
    document.querySelector('#login-form').reset();
});

// ===== NAV =====
document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));
        item.classList.add('active');
        document.querySelector('#' + item.dataset.target).classList.add('active');
    });
});

// ===== MODAL =====
const modal = document.querySelector('#transactionModal');

document.querySelector('#openAddModalBtn').addEventListener('click', () => {
    document.querySelector('#modalTitle').textContent = 'Add Transaction';
    document.querySelector('#transactionForm').reset();
    document.querySelector('#txId').value = '';
    modal.classList.add('active');
});

document.querySelector('.close-modal').addEventListener('click', () => {
    modal.classList.remove('active');
});

modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.remove('active');
});

// ===== TRANSACTIONS =====
let transactions = [];
let currency = '₹';
let editingId = null;

function getStorageKey(username) {
    return 'transactions_' + username;
}

function loadTransactions(username) {
    const data = localStorage.getItem(getStorageKey(username));
    transactions = data ? JSON.parse(data) : [];
}

function saveTransactions(username) {
    localStorage.setItem(getStorageKey(username), JSON.stringify(transactions));
}

document.querySelector('#transactionForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const username = sessionStorage.getItem('loggedInUser');

    const tx = {
        id: editingId || Date.now().toString(),
        type: document.querySelector('#txType').value,
        description: document.querySelector('#txDescription').value.trim(),
        amount: parseFloat(document.querySelector('#txAmount').value),
        date: document.querySelector('#txDate').value,
        category: document.querySelector('#txCategory').value,
    };

    if (editingId) {
        transactions = transactions.map(t => t.id === editingId ? tx : t);
        editingId = null;
    } else {
        transactions.push(tx);
    }

    saveTransactions(username);
    modal.classList.remove('active');
    renderAll();
});

function deleteTransaction(id) {
    if (!confirm('Delete this transaction?')) return;
    const username = sessionStorage.getItem('loggedInUser');
    transactions = transactions.filter(t => t.id !== id);
    saveTransactions(username);
    renderAll();
}

function editTransaction(id) {
    const tx = transactions.find(t => t.id === id);
    if (!tx) return;
    editingId = id;
    document.querySelector('#modalTitle').textContent = 'Edit Transaction';
    document.querySelector('#txId').value = tx.id;
    document.querySelector('#txType').value = tx.type;
    document.querySelector('#txDescription').value = tx.description;
    document.querySelector('#txAmount').value = tx.amount;
    document.querySelector('#txDate').value = tx.date;
    document.querySelector('#txCategory').value = tx.category;
    modal.classList.add('active');
}

// ===== CHART =====
let cashFlowChart = null;

function renderChart() {
    const months = [];
    const incomeData = [];
    const expenseData = [];

    for (let i = 5; i >= 0; i--) {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleString('default', { month: 'short', year: '2-digit' });
        months.push({ key, label });
    }

    months.forEach(({ key, label }) => {
        const monthTx = transactions.filter(t => t.date.startsWith(key));
        incomeData.push(monthTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0));
        expenseData.push(monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0));
    });

    const ctx = document.querySelector('#cashFlowChart').getContext('2d');
    if (cashFlowChart) cashFlowChart.destroy();

    cashFlowChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: months.map(m => m.label),
            datasets: [
                { label: 'Income', data: incomeData, backgroundColor: '#28a745', borderRadius: 6 },
                { label: 'Expense', data: expenseData, backgroundColor: '#dc3545', borderRadius: 6 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'top' } },
            scales: { y: { beginAtZero: true } }
        }
    });
}

// ===== RENDER =====
function renderAll() {
    const search = document.querySelector('#searchInput').value.toLowerCase();
    const filter = document.querySelector('#typeFilter').value;

    const filtered = transactions.filter(t => {
        const matchSearch = t.description.toLowerCase().includes(search) || t.category.toLowerCase().includes(search);
        const matchFilter = filter === 'all' || t.type === filter;
        return matchSearch && matchFilter;
    });

    // Table
    const tbody = document.querySelector('#transactionTableBody');
    tbody.innerHTML = filtered.length === 0
        ? `<tr><td colspan="5" style="text-align:center; color:#999;">No transactions found.</td></tr>`
        : filtered.map(t => `
            <tr>
                <td>${t.date}</td>
                <td>${t.description}</td>
                <td>${t.category}</td>
                <td class="${t.type === 'income' ? 'text-green' : 'text-red'}">
                    ${t.type === 'income' ? '+' : '-'}${currency}${t.amount.toFixed(2)}
                </td>
                <td>
                    <button onclick="editTransaction('${t.id}')" style="margin-right:6px; cursor:pointer; background:none; border:none; color:#0056b3;">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button onclick="deleteTransaction('${t.id}')" style="cursor:pointer; background:none; border:none; color:#dc3545;">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>
            </tr>`).join('');

    // Overview cards
    const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    document.querySelector('#displayIncome').textContent = `${currency}${income.toFixed(2)}`;
    document.querySelector('#displayExpense').textContent = `${currency}${expense.toFixed(2)}`;
    document.querySelector('#displayBalance').textContent = `${currency}${(income - expense).toFixed(2)}`;
    document.querySelector('#displayCount').textContent = transactions.length;
    renderChart();
}

// ===== SEARCH & FILTER =====
document.querySelector('#searchInput').addEventListener('input', renderAll);
document.querySelector('#typeFilter').addEventListener('change', renderAll);

// ===== DARK MODE =====
document.querySelector('#darkModeToggle').addEventListener('change', (e) => {
    document.body.classList.toggle('dark-mode', e.target.checked);
    localStorage.setItem('darkMode', e.target.checked);
});

// ===== RESET DATA =====
document.querySelector('#resetDataBtn').addEventListener('click', () => {
    if (!confirm('Reset all transactions? This cannot be undone.')) return;
    const username = sessionStorage.getItem('loggedInUser');
    transactions = [];
    saveTransactions(username);
    renderAll();
});

// ===== SETTINGS =====
document.querySelector('#settingsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const username = sessionStorage.getItem('loggedInUser');
    const name = document.querySelector('#settingName').value.trim();
    currency = document.querySelector('#settingCurrency').value;

    localStorage.setItem('settings_' + username, JSON.stringify({ name, currency }));
    document.querySelector('#topbarName').textContent = name || username;
    alert('Settings saved!');
    renderAll();
});

function loadSettings(username) {
    const data = localStorage.getItem('settings_' + username);
    if (!data) return;
    const { name, currency: cur } = JSON.parse(data);
    currency = cur || '$';
    document.querySelector('#settingName').value = name || '';
    document.querySelector('#settingCurrency').value = currency;
    document.querySelector('#topbarName').textContent = name || username;
}

// ===== INIT APP =====
function initApp(username) {
    document.querySelector('#topbarName').textContent = username;
    loadSettings(username);
    loadTransactions(username);

    // Dark mode
    const darkMode = localStorage.getItem('darkMode') === 'true';
    document.querySelector('#darkModeToggle').checked = darkMode;
    document.body.classList.toggle('dark-mode', darkMode);

    renderAll();
}

// ===== AUTO LOGIN =====
const loggedInUser = sessionStorage.getItem('loggedInUser');
if (loggedInUser) {
    loginContainer.style.display = 'none';
    appContainer.style.display = 'flex';
    initApp(loggedInUser);
}
