// GastoWise Static Edition (GitHub Pages / localStorage)
(function () {
    'use strict';

    var STORAGE_KEY = 'gastowise_static_v1';
    var DOUGHNUT_COLORS = ['#2563EB', '#F59E0B', '#0EA5E9', '#10B981', '#6366F1', '#F97316', '#EC4899', '#64748B'];

    var SYSTEM_CATEGORIES = [
        { id: 1, name: 'Food', type: 0, userId: null },
        { id: 2, name: 'Transport', type: 0, userId: null },
        { id: 3, name: 'Bills', type: 0, userId: null },
        { id: 4, name: 'Shopping', type: 0, userId: null },
        { id: 5, name: 'Health', type: 0, userId: null },
        { id: 6, name: 'Entertainment', type: 0, userId: null },
        { id: 7, name: 'Education', type: 0, userId: null },
        { id: 8, name: 'Other', type: 0, userId: null },
        { id: 9, name: 'Salary', type: 1, userId: null },
        { id: 10, name: 'Allowance', type: 1, userId: null },
        { id: 11, name: 'Business', type: 1, userId: null },
        { id: 12, name: 'Other', type: 1, userId: null }
    ];

    // ---------- Language State (2 states: Full English vs Mixed) ----------
    var visitIdx = 0;
    try {
        visitIdx = parseInt(sessionStorage.getItem('gw-lang-visit') || '0', 10) || 0;
        sessionStorage.setItem('gw-lang-visit', String(visitIdx + 1));
    } catch (e) { }

    var isMixed = (visitIdx % 2) === 1;
    document.documentElement.dataset.langMode = isMixed ? 'mixed' : 'en';

    function tr(enText, mixedText) {
        return isMixed ? mixedText : enText;
    }

    function greetingText(fullName) {
        var firstName = firstNameOf(fullName);
        var hour = new Date().getHours();
        var enTime =
            hour >= 5 && hour < 11 ? 'Good morning' :
            hour >= 11 && hour < 13 ? 'Good noon' :
            hour >= 13 && hour < 18 ? 'Good afternoon' :
            'Good evening';
        var tlTime =
            hour >= 5 && hour < 11 ? 'Magandang umaga' :
            hour >= 11 && hour < 13 ? 'Magandang tanghali' :
            hour >= 13 && hour < 18 ? 'Magandang hapon' :
            'Magandang gabi';
        var subStep = Math.floor(visitIdx / 2) % 4;
        var enList = ['Hello', enTime, 'Good day', enTime];
        var tlList = ['Kamusta', tlTime, 'Magandang araw', tlTime];
        return (isMixed ? tlList[subStep] : enList[subStep]) + ', ' + firstName + '!';
    }

    // ---------- Utilities ----------
    function esc(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function todayISO() {
        var d = new Date();
        return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    }

    function currentMonthStr() {
        var d = new Date();
        return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
    }

    function pad2(n) {
        return n < 10 ? '0' + n : String(n);
    }

    function normalizeMonth(m) {
        if (!m || !/^\d{4}-\d{2}$/.test(m)) return currentMonthStr();
        var parts = m.split('-');
        var y = parseInt(parts[0], 10);
        var mo = parseInt(parts[1], 10);
        var maxY = new Date().getFullYear() + 1;
        if (y < 2000 || y > maxY || mo < 1 || mo > 12) return currentMonthStr();
        return m;
    }

    function addMonths(monthStr, delta) {
        var parts = monthStr.split('-');
        var d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1 + delta, 1);
        return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
    }

    function formatMonthLong(monthStr) {
        var parts = monthStr.split('-');
        var d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, 1);
        return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }

    function formatMonthShort(monthStr) {
        var parts = monthStr.split('-');
        var d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, 1);
        return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    }

    function formatDateShort(isoDate) {
        var parts = isoDate.split('-');
        var d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    function formatPeso(amount) {
        var num = Number(amount) || 0;
        var sign = num < 0 ? '-' : '';
        var abs = Math.abs(num);
        return '₱' + sign + abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function renderPeso(amount) {
        var formatted = formatPeso(amount);
        var dot = formatted.lastIndexOf('.');
        if (dot < 0) return '<span class="peso"><span class="peso-whole">' + esc(formatted) + '</span></span>';
        return '<span class="peso"><span class="peso-whole">' + esc(formatted.slice(0, dot)) +
            '</span><span class="peso-cents">' + esc(formatted.slice(dot)) + '</span></span>';
    }

    function formatPesoDiff(amount) {
        var abs = Math.abs(Number(amount) || 0);
        var isWhole = Math.abs(abs - Math.round(abs)) < 0.0001;
        return '₱' + abs.toLocaleString('en-US', {
            minimumFractionDigits: isWhole ? 0 : 2,
            maximumFractionDigits: isWhole ? 0 : 2
        });
    }

    function formatPct(val) {
        var abs = Math.abs(Number(val) || 0);
        return Number(abs.toFixed(1)).toString();
    }

    function firstNameOf(fullName) {
        if (!fullName || !fullName.trim()) return 'there';
        return fullName.trim().split(/\s+/)[0];
    }

    function initialsOf(fullName) {
        if (!fullName || !fullName.trim()) return '?';
        var parts = fullName.trim().split(/\s+/);
        var text = parts.length === 1 ? parts[0].slice(0, 1) : parts[0].slice(0, 1) + parts[parts.length - 1].slice(0, 1);
        return text.toUpperCase();
    }

    function iconKeyFor(name) {
        var k = (name || '').trim().toLowerCase();
        if (k === 'food' || k === 'groceries' || k === 'dining') return 'food';
        if (k === 'transport' || k === 'commute' || k === 'travel') return 'transport';
        if (k === 'bills' || k === 'utilities') return 'bills';
        if (k === 'shopping') return 'shopping';
        if (k === 'health' || k === 'medical') return 'health';
        if (k === 'entertainment' || k === 'movies') return 'entertainment';
        if (k === 'education' || k === 'school') return 'education';
        if (k === 'salary') return 'salary';
        if (k === 'allowance') return 'allowance';
        if (k === 'business') return 'business';
        return 'other';
    }

    function categoryIconSvg(key) {
        switch (key) {
            case 'food':
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>';
            case 'transport':
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>';
            case 'bills':
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8"/><path d="M8 11h8"/><path d="M8 15h5"/></svg>';
            case 'shopping':
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>';
            case 'health':
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';
            case 'entertainment':
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="m10 8 6 4-6 4V8Z"/></svg>';
            case 'education':
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>';
            case 'salary':
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/><path d="M6 15h4"/></svg>';
            case 'allowance':
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>';
            case 'business':
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>';
            default:
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/></svg>';
        }
    }

    function renderCategoryIcon(name, type) {
        var key = iconKeyFor(name);
        var typeClass = Number(type) === 1 ? 'cat-type-income' : 'cat-type-expense';
        return '<span class="cat-icon ' + typeClass + ' cat-' + key + '" aria-hidden="true">' + categoryIconSvg(key) + '</span>';
    }

    function newId() {
        return Date.now() + Math.floor(Math.random() * 100000);
    }

    // ---------- Local Storage Store ----------
    function loadStore() {
        var raw = null;
        try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) { }
        var data = null;
        if (raw) {
            try { data = JSON.parse(raw); } catch (e) { data = null; }
        }
        if (!data || typeof data !== 'object') {
            data = {
                users: [],
                currentUserId: null,
                sessionToken: null,
                categories: SYSTEM_CATEGORIES.slice(),
                transactions: [],
                budgets: []
            };
        }
        if (!Array.isArray(data.users)) data.users = [];
        if (!Array.isArray(data.categories) || data.categories.length === 0) data.categories = SYSTEM_CATEGORIES.slice();
        if (!Array.isArray(data.transactions)) data.transactions = [];
        if (!Array.isArray(data.budgets)) data.budgets = [];
        return data;
    }

    function saveStore(data) {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) { }
    }

    var store = loadStore();

    function currentUser() {
        if (!store.currentUserId) return null;
        return store.users.find(function (u) { return u.id === store.currentUserId; }) || null;
    }

    function seedDemoDataForUser(userId) {
        var today = todayISO();
        var thisMonth = currentMonthStr();
        var lastMonth = addMonths(thisMonth, -1);
        var twoAgo = addMonths(thisMonth, -2);

        function catId(name, type) {
            var c = store.categories.find(function (x) { return x.userId === null && x.name === name && x.type === type; });
            return c ? c.id : 1;
        }

        function addTx(monthStr, day, type, catName, amount, description) {
            var parts = monthStr.split('-');
            var dateStr = parts[0] + '-' + parts[1] + '-' + pad2(day);
            if (dateStr > today) return;
            store.transactions.push({
                id: newId() + Math.floor(Math.random() * 1000),
                userId: userId,
                categoryId: catId(catName, type),
                type: type,
                amount: amount,
                date: dateStr,
                description: description
            });
        }

        addTx(twoAgo, 1, 1, 'Salary', 25000, 'Salary');
        addTx(twoAgo, 3, 0, 'Food', 3900, 'Grocery');
        addTx(twoAgo, 9, 0, 'Transport', 1700, 'Jeepney and MRT');
        addTx(twoAgo, 12, 0, 'Bills', 3400, 'Electricity and water');
        addTx(twoAgo, 18, 0, 'Shopping', 1200, 'Clothes');

        addTx(lastMonth, 1, 1, 'Salary', 25000, 'Salary');
        addTx(lastMonth, 3, 0, 'Food', 4200, 'Grocery');
        addTx(lastMonth, 8, 0, 'Transport', 1800, 'Jeepney and MRT');
        addTx(lastMonth, 12, 0, 'Bills', 3500, 'Electricity and water');
        addTx(lastMonth, 18, 0, 'Shopping', 1500, 'Clothes');

        addTx(thisMonth, 1, 1, 'Salary', 25000, 'Salary');
        addTx(thisMonth, 2, 0, 'Food', 5600, 'Grocery');
        addTx(thisMonth, 4, 0, 'Transport', 2300, 'Grab');
        addTx(thisMonth, 5, 0, 'Bills', 3500, 'Electricity and water');
        addTx(thisMonth, 6, 0, 'Shopping', 4800, 'Shoes');
        addTx(thisMonth, 7, 0, 'Entertainment', 900, 'Movies');

        function upsertBudget(monthStr, catName, limit) {
            var cid = catId(catName, 0);
            var existing = store.budgets.find(function (b) {
                return b.userId === userId && b.categoryId === cid && b.month === monthStr;
            });
            if (existing) {
                existing.limit = limit;
            } else {
                store.budgets.push({
                    id: newId() + Math.floor(Math.random() * 1000),
                    userId: userId,
                    categoryId: cid,
                    month: monthStr,
                    limit: limit
                });
            }
        }

        upsertBudget(lastMonth, 'Food', 4000);
        upsertBudget(thisMonth, 'Food', 5000);
        upsertBudget(thisMonth, 'Shopping', 4000);
        upsertBudget(thisMonth, 'Bills', 4000);
        saveStore(store);
    }

    // ---------- Analytics (matching AnalyticsService.cs) ----------
    function userCategories(userId) {
        return store.categories
            .filter(function (c) { return c.userId === null || c.userId === userId; })
            .slice()
            .sort(function (a, b) { return a.name.localeCompare(b.name); });
    }

    function categoryById(id) {
        return store.categories.find(function (c) { return c.id === id; }) || null;
    }

    function userTransactionsForMonth(userId, monthStr) {
        return store.transactions.filter(function (t) {
            return t.userId === userId && t.date.slice(0, 7) === monthStr;
        });
    }

    function getTotals(userId, monthStr) {
        var rows = userTransactionsForMonth(userId, monthStr);
        var income = 0;
        var expense = 0;
        rows.forEach(function (r) {
            if (r.type === 1) income += r.amount;
            else expense += r.amount;
        });
        return { income: income, expense: expense };
    }

    function getExpenseTotals(userId, monthStr) {
        var map = {};
        userTransactionsForMonth(userId, monthStr).forEach(function (t) {
            if (t.type !== 0) return;
            var cat = categoryById(t.categoryId);
            var name = cat ? cat.name : 'Other';
            if (!map[t.categoryId]) map[t.categoryId] = { categoryId: t.categoryId, name: name, total: 0 };
            map[t.categoryId].total += t.amount;
        });
        return Object.keys(map).map(function (k) { return map[k]; })
            .sort(function (a, b) { return b.total - a.total; });
    }

    function getBudgetOverview(userId, monthStr) {
        var budgets = store.budgets.filter(function (b) { return b.userId === userId && b.month === monthStr; });
        var totals = getExpenseTotals(userId, monthStr);
        var items = [];

        budgets.forEach(function (b) {
            var cat = categoryById(b.categoryId);
            var found = totals.find(function (t) { return t.categoryId === b.categoryId; });
            var spent = found ? found.total : 0;
            var pct = b.limit > 0 ? (spent / b.limit * 100) : 0;
            items.push({
                budgetId: b.id,
                categoryId: b.categoryId,
                name: cat ? cat.name : 'Category',
                spent: spent,
                limit: b.limit,
                percent: pct,
                level: pct >= 100 ? 'over' : pct >= 75 ? 'warn' : 'ok',
                barWidth: Math.min(pct, 100).toFixed(2)
            });
        });

        totals.forEach(function (t) {
            if (!budgets.some(function (b) { return b.categoryId === t.categoryId; })) {
                items.push({
                    budgetId: null,
                    categoryId: t.categoryId,
                    name: t.name,
                    spent: t.total,
                    limit: null,
                    percent: 0,
                    level: 'ok',
                    barWidth: '0'
                });
            }
        });

        items.sort(function (a, b) {
            var aOver = a.limit !== null && a.spent > a.limit ? 1 : 0;
            var bOver = b.limit !== null && b.spent > b.limit ? 1 : 0;
            if (bOver !== aOver) return bOver - aOver;

            var aHas = a.limit !== null ? 1 : 0;
            var bHas = b.limit !== null ? 1 : 0;
            if (bHas !== aHas) return bHas - aHas;

            if (aOver && bOver && b.percent !== a.percent) return b.percent - a.percent;
            return a.name.localeCompare(b.name);
        });

        var totalBudgeted = items.filter(function (i) { return i.limit !== null; }).reduce(function (s, i) { return s + i.limit; }, 0);
        var totalSpent = items.filter(function (i) { return i.limit !== null; }).reduce(function (s, i) { return s + i.spent; }, 0);
        var alerts = items.filter(function (i) { return i.limit !== null && i.spent > i.limit; });

        return {
            items: items,
            totalBudgeted: totalBudgeted,
            totalSpent: totalSpent,
            remaining: totalBudgeted - totalSpent,
            alerts: alerts
        };
    }

    function getInsights(userId, monthStr) {
        var current = getExpenseTotals(userId, monthStr);
        var total = current.reduce(function (s, c) { return s + c.total; }, 0);
        if (total <= 0) return [];

        var prevMonthStr = addMonths(monthStr, -1);
        var previous = getExpenseTotals(userId, prevMonthStr);
        var list = [];

        // 1. Largest category
        var top = current[0];
        var share = Math.round(top.total / total * 100);
        list.push({
            category: top.name,
            text: 'is your biggest expense: ' + formatPeso(top.total) + ', ' + share + '% of total.',
            score: top.total
        });

        // 2. Rose > 20% from last month
        current.forEach(function (c) {
            var p = previous.find(function (x) { return x.categoryId === c.categoryId; });
            if (!p || p.total <= 0) return;
            var pct = (c.total - p.total) / p.total * 100;
            if (pct > 20) {
                var inc = c.total - p.total;
                list.push({
                    category: c.name,
                    text: 'rose by ' + Math.round(pct) + '% (' + formatPeso(inc) + ' more than last month).',
                    score: inc
                });
            }
        });

        // 3. Single expense > 2x category average
        var stats = {};
        store.transactions.forEach(function (t) {
            if (t.userId !== userId || t.type !== 0) return;
            if (!stats[t.categoryId]) stats[t.categoryId] = { sum: 0, count: 0 };
            stats[t.categoryId].sum += t.amount;
            stats[t.categoryId].count += 1;
        });

        userTransactionsForMonth(userId, monthStr).forEach(function (t) {
            if (t.type !== 0) return;
            var s = stats[t.categoryId];
            if (!s || s.count < 2) return;
            var avg = (s.sum - t.amount) / (s.count - 1);
            if (avg > 0 && t.amount > 2 * avg) {
                var cat = categoryById(t.categoryId);
                var desc = t.description && t.description.trim() ? t.description.trim() : 'no description';
                list.push({
                    category: cat ? cat.name : 'Category',
                    text: 'unusual expense of ' + formatPeso(t.amount) + ' (' + desc + '). Category average: ' + formatPeso(avg) + '.',
                    score: t.amount - avg
                });
            }
        });

        // 4. Over budget 2 months in a row
        var thisBudgets = store.budgets.filter(function (b) { return b.userId === userId && b.month === monthStr; });
        var lastBudgets = store.budgets.filter(function (b) { return b.userId === userId && b.month === prevMonthStr; });
        thisBudgets.forEach(function (b) {
            var nowObj = current.find(function (c) { return c.categoryId === b.categoryId; });
            var spentNow = nowObj ? nowObj.total : 0;
            var lastB = lastBudgets.find(function (x) { return x.categoryId === b.categoryId; });
            var prevObj = previous.find(function (c) { return c.categoryId === b.categoryId; });
            var spentPrev = prevObj ? prevObj.total : 0;
            if (lastB && spentNow > b.limit && spentPrev > lastB.limit) {
                var cat = categoryById(b.categoryId);
                list.push({
                    category: cat ? cat.name : 'Category',
                    text: 'went over its limit two months in a row. Consider raising the limit or changing the habit.',
                    score: spentNow - b.limit
                });
            }
        });

        return list.sort(function (a, b) { return b.score - a.score; }).slice(0, 3);
    }

    // ---------- UI State ----------
    var state = {
        route: 'dashboard',
        month: currentMonthStr(),
        txFilterCategoryId: '',
        txFilterType: '',
        txVisibleCount: 5,
        statsExpanded: false,
        flashSuccess: '',
        flashError: ''
    };

    function syncShell() {
        var user = currentUser();
        var signedIn = !!user;
        document.documentElement.dataset.theme = (user && user.darkMode) ? 'dark' : 'light';
        document.body.className = signedIn ? 'is-authed' : 'is-guest';

        var desktopNav = document.getElementById('desktopNav');
        var topbarActions = document.getElementById('topbarActions');
        var mobileNav = document.getElementById('mobileNav');
        var headerAvatar = document.getElementById('headerAvatar');

        desktopNav.hidden = !signedIn;
        topbarActions.hidden = !signedIn;
        mobileNav.hidden = !signedIn;

        if (signedIn) {
            headerAvatar.textContent = initialsOf(user.fullName);
            headerAvatar.title = 'Account settings (' + user.fullName + ')';
            document.querySelectorAll('[data-route]').forEach(function (a) {
                var r = a.getAttribute('data-route');
                a.classList.toggle('on', r === state.route);
            });
        }
    }

    function renderMonthPicker() {
        return '<form class="month-picker" id="monthPickerForm">' +
            '<svg class="month-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                '<rect width="18" height="18" x="3" y="4" rx="2" ry="2" />' +
                '<line x1="16" x2="16" y1="2" y2="6" />' +
                '<line x1="8" x2="8" y1="2" y2="6" />' +
                '<line x1="3" x2="21" y1="10" y2="10" />' +
            '</svg>' +
            '<label class="sr-only" for="monthFilter">Month</label>' +
            '<input id="monthFilter" type="month" value="' + esc(state.month) + '" />' +
        '</form>';
    }

    function renderQuickActionBar() {
        return '<section class="quick-actions" aria-label="Quick actions">' +
            '<button type="button" class="quick-tile" data-open-quickadd="0">' +
                '<span class="quick-icon quick-expense" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg></span>' +
                '<span class="quick-label">' + esc(tr('Add Expense', 'Magdagdag Gastos')) + '</span>' +
            '</button>' +
            '<button type="button" class="quick-tile" data-open-quickadd="1">' +
                '<span class="quick-icon quick-income" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 7 7 17"/><path d="M17 17H7V7"/></svg></span>' +
                '<span class="quick-label">' + esc(tr('Add Income', 'Magdagdag Kita')) + '</span>' +
            '</button>' +
        '</section>';
    }

    function renderDoughnut(categories) {
        var total = categories.reduce(function (s, c) { return s + c.total; }, 0);
        if (total <= 0) {
            return '<div class="empty-state"><p>No expenses recorded for this month yet.</p></div>';
        }
        var radius = 82;
        var circ = 2 * Math.PI * radius;
        var offset = 0;

        var circlesHtml = categories.map(function (c, i) {
            var fraction = c.total / total;
            var targetOffset = (-offset * circ).toFixed(4);
            offset += fraction;
            return '<circle class="doughnut-slice" data-doughnut-slice="' + i + '" data-target-offset="' + targetOffset + '" ' +
                'data-name="' + esc(c.name) + '" data-amount="' + esc(formatPeso(c.total)) + '" ' +
                'cx="110" cy="110" r="82" fill="none" stroke="' + DOUGHNUT_COLORS[i % DOUGHNUT_COLORS.length] + '" ' +
                'stroke-width="26" stroke-dasharray="' + (fraction * circ).toFixed(4) + ' ' + circ.toFixed(4) + '" ' +
                'stroke-dashoffset="' + targetOffset + '" />';
        }).join('');

        var legendHtml = categories.map(function (c, i) {
            var pct = Math.round(c.total / total * 100);
            return '<div class="legend-row" data-doughnut-legend="' + i + '">' +
                '<span class="legend-left"><span class="legend-dot" style="background:' + DOUGHNUT_COLORS[i % DOUGHNUT_COLORS.length] + '"></span>' +
                '<span class="legend-name">' + esc(c.name) + '</span></span>' +
                '<span class="legend-right"><span class="legend-amount">' + renderPeso(c.total) + '</span>' +
                '<span class="legend-pct">' + pct + '%</span></span>' +
            '</div>';
        }).join('');

        return '<div class="chart-layout" data-doughnut data-circumference="' + circ.toFixed(4) + '">' +
            '<div class="doughnut-wrap">' +
                '<svg viewBox="0 0 220 220" width="200" height="200" role="img" aria-label="Expenses by category">' +
                    '<circle cx="110" cy="110" r="82" fill="none" class="doughnut-track" stroke-width="26" />' +
                    '<g transform="rotate(-90 110 110)">' + circlesHtml + '</g>' +
                '</svg>' +
                '<div class="doughnut-center">' +
                    '<span class="doughnut-label" data-doughnut-label data-default-label="Total">Total</span>' +
                    '<strong class="doughnut-total" data-doughnut-total>' + renderPeso(total) + '</strong>' +
                '</div>' +
            '</div>' +
            '<div class="legend-list">' + legendHtml + '</div>' +
        '</div>';
    }

    function renderFlash() {
        var html = '';
        if (state.flashSuccess) {
            html += '<div class="banner banner-success" role="status"><span>' + esc(state.flashSuccess) + '</span></div>';
            state.flashSuccess = '';
        }
        if (state.flashError) {
            html += '<div class="banner banner-danger" role="alert">' +
                '<svg class="banner-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/></svg>' +
                '<span>' + esc(state.flashError) + '</span></div>';
            state.flashError = '';
        }
        return html;
    }

    // ---------- Page Renderers ----------
    function renderLogin() {
        document.title = 'Sign in - GastoWise';
        return '<div class="auth-wrap"><div class="card auth-card">' +
            '<div class="auth-head">' +
                '<span class="brand-mark brand-mark-lg" aria-hidden="true"><svg viewBox="0 0 28 28" fill="none"><rect width="28" height="28" rx="8" fill="#1D4ED8"/><path d="M7.5 14.5C7.5 10.91 10.41 8 14 8h5.5v3.5H14a3 3 0 0 0 0 6h2.5v-2.25H14V12.5h6v5.25A2.75 2.75 0 0 1 17.25 20.5H14c-3.59 0-6.5-2.91-6.5-6Z" fill="#FFFFFF"/><circle cx="20" cy="8.5" r="2.75" fill="#FACC15"/></svg></span>' +
                '<h2>Welcome back</h2>' +
                '<p class="page-subtitle">Sign in to manage your peso record and budgets</p>' +
            '</div>' +
            renderFlash() +
            '<form id="loginForm" class="stack-form">' +
                '<div id="loginError" class="form-errors" hidden></div>' +
                '<div class="field"><label for="loginEmail">Email</label><input id="loginEmail" type="email" required autocomplete="email" placeholder="you@example.com" /></div>' +
                '<div class="field"><label for="loginPassword">Password</label><input id="loginPassword" type="password" required autocomplete="current-password" placeholder="Enter your password" /></div>' +
                '<button class="btn btn-primary btn-block" type="submit">Sign in</button>' +
            '</form>' +
            '<div class="auth-divider">or</div>' +
            '<button type="button" class="btn btn-soft btn-block" id="tryDemoBtn">Try Demo Account (with sample data)</button>' +
            '<p class="auth-foot">New here? <a href="#register">Create an account</a></p>' +
            '<p class="auth-local-note">GitHub Pages edition: accounts and records are saved locally in this browser.</p>' +
        '</div></div>';
    }

    function renderRegister() {
        document.title = 'Create account - GastoWise';
        return '<div class="auth-wrap"><div class="card auth-card">' +
            '<div class="auth-head">' +
                '<span class="brand-mark brand-mark-lg" aria-hidden="true"><svg viewBox="0 0 28 28" fill="none"><rect width="28" height="28" rx="8" fill="#1D4ED8"/><path d="M7.5 14.5C7.5 10.91 10.41 8 14 8h5.5v3.5H14a3 3 0 0 0 0 6h2.5v-2.25H14V12.5h6v5.25A2.75 2.75 0 0 1 17.25 20.5H14c-3.59 0-6.5-2.91-6.5-6Z" fill="#FFFFFF"/><circle cx="20" cy="8.5" r="2.75" fill="#FACC15"/></svg></span>' +
                '<h2>Create your account</h2>' +
                '<p class="page-subtitle">Start tracking income, expenses, and budgets in PHP</p>' +
            '</div>' +
            '<form id="registerForm" class="stack-form">' +
                '<div id="registerError" class="form-errors" hidden></div>' +
                '<div class="field"><label for="regName">Full name</label><input id="regName" required maxlength="100" autocomplete="name" placeholder="Juan Dela Cruz" /></div>' +
                '<div class="field"><label for="regEmail">Email</label><input id="regEmail" type="email" required maxlength="256" autocomplete="email" placeholder="you@example.com" /></div>' +
                '<div class="field"><label for="regPass">Password</label><input id="regPass" type="password" required minlength="8" autocomplete="new-password" placeholder="At least 8 characters" /></div>' +
                '<div class="field"><label for="regConfirm">Confirm password</label><input id="regConfirm" type="password" required minlength="8" autocomplete="new-password" placeholder="Re-enter your password" /></div>' +
                '<label class="switch-row">' +
                    '<span class="switch-copy"><strong>Start with sample data</strong><span>Pre-fill 3 months of demo transactions and budgets</span></span>' +
                    '<span class="switch-control"><input id="regSeed" type="checkbox" class="switch-input" checked /><span class="switch-slider" aria-hidden="true"></span></span>' +
                '</label>' +
                '<button class="btn btn-primary btn-block" type="submit">Create account</button>' +
            '</form>' +
            '<p class="auth-foot">Already registered? <a href="#login">Sign in</a></p>' +
            '<p class="auth-local-note">GitHub Pages edition: accounts and records are saved locally in this browser.</p>' +
        '</div></div>';
    }

    function renderDashboard(user) {
        document.title = 'Dashboard - GastoWise';
        var m = state.month;
        var totals = getTotals(user.id, m);
        var prevTotals = getTotals(user.id, addMonths(m, -1));
        var remaining = totals.income - totals.expense;
        var activity = totals.income + totals.expense;
        var incomeShare = activity > 0 ? Math.round(totals.income / activity * 100) : 0;
        var expenseShare = activity > 0 ? Math.round(totals.expense / activity * 100) : 0;
        var savingsPct = totals.income > 0 ? Math.round(remaining / totals.income * 100) : null;

        var incDiff = totals.income - prevTotals.income;
        var expDiff = totals.expense - prevTotals.expense;
        var incPct = prevTotals.income > 0 ? Math.round(incDiff / prevTotals.income * 1000) / 10 : null;
        var expPct = prevTotals.expense > 0 ? Math.round(expDiff / prevTotals.expense * 1000) / 10 : null;

        var categories = getExpenseTotals(user.id, m);
        var overview = getBudgetOverview(user.id, m);
        var insights = getInsights(user.id, m);
        var recent = userTransactionsForMonth(user.id, m)
            .sort(function (a, b) { return b.date !== a.date ? b.date.localeCompare(a.date) : b.id - a.id; })
            .slice(0, 5);

        // Per-login dismissable alerts
        var alertsHtml = '';
        var dismissed = false;
        try { dismissed = localStorage.getItem('gw-dismissed-alerts') === store.sessionToken; } catch (e) { }
        if (overview.alerts.length > 0 && !dismissed) {
            alertsHtml = '<div class="alert-group" id="dashAlertGroup">' +
                '<div class="alert-group-head">' +
                    '<span class="alert-group-label">Over-budget warnings</span>' +
                    '<button type="button" class="chip-btn chip-btn-danger" id="dismissAlertsBtn">Clear all</button>' +
                '</div>' +
                '<div class="banner-stack">' +
                    overview.alerts.map(function (a) {
                        return '<div class="banner banner-danger" role="alert">' +
                            '<svg class="banner-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/></svg>' +
                            '<span>You are over budget on <strong>' + esc(a.name) + '</strong>: ' + esc(formatPeso(a.spent)) + ' against a limit of ' + esc(formatPeso(a.limit)) + '.</span>' +
                        '</div>';
                    }).join('') +
                '</div>' +
            '</div>';
        }

        var badgeText = savingsPct !== null
            ? (savingsPct >= 0 ? savingsPct + '% saved this month' : 'Spending exceeds income')
            : formatMonthShort(m);

        function deltaHtml(pct, diff, favorableUp) {
            if (pct === null) return '<div class="stat-delta delta-neutral">No data last month</div>';
            if (pct === 0) return '<div class="stat-delta delta-neutral">0% (₱0) from last month</div>';
            var isUp = pct > 0;
            var good = favorableUp ? isUp : !isUp;
            var arrow = isUp ? '&#8599;' : '&#8600;';
            return '<div class="stat-delta ' + (good ? 'delta-good' : 'delta-bad') + '">' + arrow + ' ' + formatPct(pct) + '% (' + esc(formatPesoDiff(diff)) + ') from last month</div>';
        }

        var overBudgetWidget = '';
        if (overview.alerts.length > 0) {
            overBudgetWidget = '<section class="card overbudget-card" aria-label="Over budget categories">' +
                '<div class="card-head">' +
                    '<div class="overbudget-title-wrap">' +
                        '<h3 class="card-title">' + esc(tr('Over Budget', 'Lampas na Budget')) + '</h3>' +
                        '<span class="status-pill status-over">' + overview.alerts.length + ' ' + (overview.alerts.length === 1 ? 'category' : 'categories') + '</span>' +
                    '</div>' +
                    '<a href="#budgets" class="link-muted">Manage budgets</a>' +
                '</div>' +
                '<div class="overbudget-list">' +
                    overview.alerts.map(function (item) {
                        var pct = Math.round(item.percent);
                        var excess = item.spent - item.limit;
                        return '<div class="overbudget-item"><div class="budget-top">' +
                            '<div class="budget-title-group">' + renderCategoryIcon(item.name, 0) +
                            '<div><div class="tx-title">' + esc(item.name) + '</div>' +
                            '<div class="tx-meta">' + esc(formatPeso(item.spent)) + ' of ' + esc(formatPeso(item.limit)) + ' &middot; Over by ' + esc(formatPeso(excess)) + '</div></div></div>' +
                            '<span class="status-pill status-over">' + pct + '%</span></div>' +
                            '<div class="bar"><i class="bar-over" style="width:' + item.barWidth + '%"></i></div></div>';
                    }).join('') +
                '</div>' +
            '</section>';
        }

        var insightsHtml = insights.length === 0
            ? '<div class="empty-state"><p>Not enough history to generate insights yet.</p></div>'
            : '<div class="insight-list">' + insights.map(function (ins) {
                return '<div class="insight-item"><span class="insight-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg></span>' +
                    '<div class="insight-body"><strong>' + esc(ins.category) + '</strong> ' + esc(ins.text) + '</div></div>';
            }).join('') + '</div>';

        var recentHtml = recent.length === 0
            ? '<div class="empty-state"><p>No transactions yet for this month.</p></div>'
            : '<div class="tx-list">' + recent.map(function (t) {
                var cat = categoryById(t.categoryId);
                var catName = cat ? cat.name : 'Other';
                var title = (t.description && t.description.trim()) ? t.description.trim() : catName;
                var sign = t.type === 1 ? '+' : '−';
                return '<div class="tx-row">' +
                    renderCategoryIcon(catName, t.type) +
                    '<div class="tx-info"><div class="tx-title">' + esc(title) + '</div><div class="tx-meta">' + esc(catName) + ' &middot; ' + esc(formatDateShort(t.date)) + '</div></div>' +
                    '<div class="tx-right"><span class="tx-amount tx-amount-lg">' + sign + renderPeso(t.amount) + '</span></div>' +
                '</div>';
            }).join('') + '</div>';

        var isOpen = state.statsExpanded;

        return '<div class="page-head"><div>' +
                '<h2 class="page-title">' + esc(greetingText(user.fullName)) + '</h2>' +
                '<p class="page-subtitle">Overview for ' + esc(formatMonthLong(m)) + '</p>' +
            '</div>' + renderMonthPicker() + '</div>' +
            alertsHtml +
            '<section class="hero-card" aria-label="Monthly balance">' +
                '<div class="hero-top">' +
                    '<div><span class="hero-label">' + esc(tr('Remaining Balance', 'Natitirang Halaga')) + '</span><div class="hero-amount">' + renderPeso(remaining) + '</div></div>' +
                    '<div class="hero-badge"><span>' + esc(badgeText) + '</span></div>' +
                '</div>' +
            '</section>' +
            renderQuickActionBar() +
            '<div class="stats-disclosure" data-stats-toggle>' +
                '<button type="button" class="stats-toggle-btn ' + (isOpen ? 'is-open' : '') + '" id="statsToggleBtn" aria-expanded="' + (isOpen ? 'true' : 'false') + '" aria-controls="dashboardStatsPanel">' +
                    '<span class="stats-toggle-left">' +
                        '<svg class="stats-toggle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" x2="18" y1="20" y2="10"/><line x1="12" x2="12" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="14"/></svg>' +
                        '<span class="stats-toggle-label">' + (isOpen ? 'Hide Statistics' : 'Show Statistics') + '</span>' +
                    '</span>' +
                    '<svg class="stats-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>' +
                '</button>' +
                '<div id="dashboardStatsPanel" class="stats-panel ' + (isOpen ? 'is-open' : '') + '"' + (isOpen ? '' : ' hidden') + '>' +
                    '<section class="stat-pair" aria-label="Income and expenses">' +
                        '<div class="card stat-card stat-card-income">' +
                            '<div class="stat-head"><span class="stat-icon stat-icon-income" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 7 7 17"/><path d="M17 17H7V7"/></svg></span><span class="stat-label">' + esc(tr('Income', 'Kita')) + '</span></div>' +
                            '<div class="stat-value">' + renderPeso(totals.income) + '</div>' +
                            '<div class="stat-ratio">' + incomeShare + '% out of 100%</div>' +
                            deltaHtml(incPct, incDiff, true) +
                        '</div>' +
                        '<div class="card stat-card stat-card-expense">' +
                            '<div class="stat-head"><span class="stat-icon stat-icon-expense" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg></span><span class="stat-label">' + esc(tr('Expenses', 'Gastos')) + '</span></div>' +
                            '<div class="stat-value">' + renderPeso(totals.expense) + '</div>' +
                            '<div class="stat-ratio">' + expenseShare + '% out of 100%</div>' +
                            deltaHtml(expPct, expDiff, false) +
                        '</div>' +
                    '</section>' +
                    overBudgetWidget +
                    '<div class="dash-split">' +
                        '<section class="card"><div class="card-head"><h3 class="card-title">Expenses by category</h3><span class="card-pill">' + categories.length + ' ' + (categories.length === 1 ? 'category' : 'categories') + '</span></div>' + renderDoughnut(categories) + '</section>' +
                        '<section class="card"><div class="card-head"><h3 class="card-title">Insights</h3><span class="card-pill card-pill-accent">Smart summary</span></div>' + insightsHtml + '</section>' +
                    '</div>' +
                '</div>' +
            '</div>' +
            '<section class="card">' +
                '<div class="card-head"><h3 class="card-title">Recent Transactions</h3>' + (recent.length > 0 ? '<a href="#transactions" class="link-muted">View all</a>' : '') + '</div>' +
                recentHtml +
            '</section>';
    }

    function renderTransactions(user) {
        document.title = 'Transactions - GastoWise';
        var m = state.month;
        var cats = userCategories(user.id);
        var expCats = cats.filter(function (c) { return c.type === 0; });
        var incCats = cats.filter(function (c) { return c.type === 1; });
        var hasAny = store.transactions.some(function (t) { return t.userId === user.id; });

        var items = userTransactionsForMonth(user.id, m).filter(function (t) {
            if (state.txFilterCategoryId && String(t.categoryId) !== state.txFilterCategoryId) return false;
            if (state.txFilterType !== '' && String(t.type) !== state.txFilterType) return false;
            return true;
        }).sort(function (a, b) {
            return b.date !== a.date ? b.date.localeCompare(a.date) : b.id - a.id;
        });

        var hasFilters = !!(state.txFilterCategoryId || state.txFilterType !== '');
        var visible = Math.min(state.txVisibleCount, items.length);

        var listHtml = '';
        if (items.length === 0) {
            listHtml = '<div class="empty-state"><p>' + (hasFilters ? 'No records match the filters.' : 'No transactions this month.') + '</p></div>';
        } else {
            listHtml = '<div class="tx-list">' + items.map(function (t, i) {
                var cat = categoryById(t.categoryId);
                var catName = cat ? cat.name : 'Other';
                var title = (t.description && t.description.trim()) ? t.description.trim() : catName;
                var sign = t.type === 1 ? '+' : '−';
                var isHidden = i >= visible;
                return '<div class="tx-row tx-row-manage"' + (isHidden ? ' hidden' : '') + '>' +
                    renderCategoryIcon(catName, t.type) +
                    '<div class="tx-info"><div class="tx-title">' + esc(title) + '</div><div class="tx-meta">' + esc(catName) + ' &middot; ' + esc(formatDateShort(t.date)) + '</div></div>' +
                    '<div class="tx-right">' +
                        '<span class="tx-amount tx-amount-lg">' + sign + renderPeso(t.amount) + '</span>' +
                        '<div class="kebab-wrap" data-kebab>' +
                            '<button type="button" class="kebab-btn" data-kebab-toggle aria-haspopup="true" aria-expanded="false" aria-label="Transaction actions"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg></button>' +
                            '<div class="kebab-menu" data-kebab-menu hidden role="menu">' +
                                '<button type="button" class="kebab-item" data-edit-tx="' + t.id + '" role="menuitem">Edit</button>' +
                                '<button type="button" class="kebab-item kebab-item-danger" data-delete-tx="' + t.id + '" role="menuitem">Delete</button>' +
                            '</div>' +
                        '</div>' +
                    '</div>' +
                '</div>';
            }).join('') + '</div>';

            if (items.length > 5) {
                listHtml += '<div class="pager pager-center"><div class="show-more-wrap">' +
                    (visible < items.length ? '<button type="button" class="btn btn-soft" id="txMoreBtn">Show more</button>' : '') +
                    (visible > 5 ? '<button type="button" class="btn btn-soft" id="txLessBtn">Show less</button>' : '') +
                '</div></div>';
            }
        }

        function catOptions(list) {
            return list.map(function (c) {
                return '<option value="' + c.id + '"' + (String(c.id) === state.txFilterCategoryId ? ' selected' : '') + '>' + esc(c.name) + '</option>';
            }).join('');
        }

        return '<div class="page-head"><div>' +
                '<h2 class="page-title">Transactions</h2>' +
                '<p class="page-subtitle">' + esc(formatMonthLong(m)) + ' &middot; ' + items.length + ' ' + (items.length === 1 ? 'transaction' : 'transactions') + '</p>' +
            '</div>' + renderMonthPicker() + '</div>' +
            renderFlash() +
            renderQuickActionBar() +
            '<section class="card" id="txHistoryCard">' +
                '<div class="filter-bar">' +
                    '<h3 class="card-title">History</h3>' +
                    '<div class="filter-controls">' +
                        '<select id="txFilterCat" aria-label="Filter by category">' +
                            '<option value="">All categories</option>' +
                            '<optgroup label="Expense">' + catOptions(expCats) + '</optgroup>' +
                            '<optgroup label="Income">' + catOptions(incCats) + '</optgroup>' +
                        '</select>' +
                        '<select id="txFilterType" aria-label="Filter by type">' +
                            '<option value="">All types</option>' +
                            '<option value="0"' + (state.txFilterType === '0' ? ' selected' : '') + '>Expense</option>' +
                            '<option value="1"' + (state.txFilterType === '1' ? ' selected' : '') + '>Income</option>' +
                        '</select>' +
                        (hasFilters ? '<button type="button" class="btn btn-soft" id="txClearFiltersBtn">Clear filters</button>' : '') +
                        (hasAny ? '<button type="button" class="chip-btn chip-btn-danger" id="txDeleteAllBtn">Delete all</button>' : '') +
                    '</div>' +
                '</div>' +
                listHtml +
            '</section>';
    }

    function renderBudgets(user) {
        document.title = 'Budget - GastoWise';
        var m = state.month;
        var overview = getBudgetOverview(user.id, m);
        var expCats = userCategories(user.id).filter(function (c) { return c.type === 0; });

        var cardsHtml = overview.items.length === 0
            ? '<div class="card empty-state"><p>No budgets or spending recorded for this month yet.</p></div>'
            : '<div class="budget-grid">' + overview.items.map(function (item) {
                if (item.limit !== null) {
                    var pct = Math.round(item.percent);
                    return '<div class="card budget-card ' + (item.level === 'over' ? 'budget-card-over' : '') + '">' +
                        '<div class="budget-top">' +
                            '<div class="budget-title-group">' + renderCategoryIcon(item.name, 0) +
                            '<div><div class="tx-title">' + esc(item.name) + '</div><div class="tx-meta">' + esc(formatPeso(item.spent)) + ' of ' + esc(formatPeso(item.limit)) + '</div></div></div>' +
                            '<div class="budget-right"><span class="status-pill status-' + item.level + '">' + pct + '%</span>' +
                            '<button type="button" class="chip-btn chip-btn-danger" data-remove-budget="' + item.budgetId + '">Remove</button></div>' +
                        '</div>' +
                        '<div class="bar"><i class="bar-' + item.level + '" style="width:' + item.barWidth + '%"></i></div>' +
                    '</div>';
                }
                return '<div class="card budget-card budget-card-unbounded"><div class="budget-top">' +
                    '<div class="budget-title-group">' + renderCategoryIcon(item.name, 0) +
                    '<div><div class="tx-title">' + esc(item.name) + '</div><div class="tx-meta">Spent ' + esc(formatPeso(item.spent)) + ' &middot; No limit set</div></div></div>' +
                    '<span class="card-pill">Unbudgeted</span></div></div>';
            }).join('') + '</div>';

        return '<div class="page-head"><div>' +
                '<h2 class="page-title">Budgets</h2>' +
                '<p class="page-subtitle">Monthly limits for ' + esc(formatMonthLong(m)) + '</p>' +
            '</div>' + renderMonthPicker() + '</div>' +
            renderFlash() +
            '<section class="summary-grid" aria-label="Budget summary">' +
                '<div class="card summary-tile summary-blue"><span class="stat-label">Total budgeted</span><div class="summary-value">' + esc(formatPeso(overview.totalBudgeted)) + '</div></div>' +
                '<div class="card summary-tile summary-gold"><span class="stat-label">Spent</span><div class="summary-value">' + esc(formatPeso(overview.totalSpent)) + '</div></div>' +
                '<div class="card summary-tile ' + (overview.remaining < 0 ? 'summary-red' : 'summary-teal') + '"><span class="stat-label">Remaining</span><div class="summary-value">' + esc(formatPeso(overview.remaining)) + '</div></div>' +
            '</section>' +
            '<section class="card">' +
                '<div class="card-head"><h3 class="card-title">Set a monthly limit</h3></div>' +
                '<form id="budgetForm"><div class="form-inline-row">' +
                    '<div class="field"><label for="budgetCat">Expense category</label><select id="budgetCat">' +
                        expCats.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('') +
                    '</select></div>' +
                    '<div class="field"><label for="budgetLimit">Limit (₱)</label><input id="budgetLimit" type="number" step="0.01" min="0.01" max="999999.99" required placeholder="0.00" /></div>' +
                    '<div class="field field-submit"><button class="btn btn-primary" type="submit">Save limit</button></div>' +
                '</div><div id="budgetError" class="form-errors" hidden></div></form>' +
            '</section>' +
            cardsHtml;
    }

    function renderCategories(user) {
        document.title = 'Categories - GastoWise';
        var cats = userCategories(user.id);
        var expCats = cats.filter(function (c) { return c.type === 0; });
        var incCats = cats.filter(function (c) { return c.type === 1; });

        function renderList(list, type, emptyText) {
            if (list.length === 0) return '<div class="empty-state"><p>' + emptyText + '</p></div>';
            return '<div class="tx-list">' + list.map(function (c) {
                var actions = c.userId === null ? '' :
                    '<div class="tx-actions">' +
                        '<button type="button" class="chip-btn" data-rename-cat="' + c.id + '">Rename</button>' +
                        '<button type="button" class="chip-btn chip-btn-danger" data-delete-cat="' + c.id + '">Delete</button>' +
                    '</div>';
                return '<div class="tx-row tx-row-manage">' +
                    renderCategoryIcon(c.name, type) +
                    '<div class="tx-info"><div class="tx-title">' + esc(c.name) + '</div></div>' +
                    '<div class="tx-right">' + actions + '</div>' +
                '</div>';
            }).join('') + '</div>';
        }

        return '<div class="page-head"><div>' +
                '<h2 class="page-title">Categories</h2>' +
                '<p class="page-subtitle">Organize your income and expense buckets</p>' +
            '</div>' +
            '<button type="button" class="btn btn-primary" id="newCategoryBtn">' +
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>' +
                '<span>New category</span>' +
            '</button></div>' +
            renderFlash() +
            '<div class="categories-split">' +
                '<section class="card cat-card-expense"><div class="card-head"><h3 class="card-title">' + esc(tr('Expenses', 'Gastos')) + '</h3><span class="card-pill">' + expCats.length + '</span></div>' + renderList(expCats, 0, 'No expense categories yet.') + '</section>' +
                '<section class="card cat-card-income"><div class="card-head"><h3 class="card-title">' + esc(tr('Income', 'Kita')) + '</h3><span class="card-pill">' + incCats.length + '</span></div>' + renderList(incCats, 1, 'No income categories yet.') + '</section>' +
            '</div>';
    }

    function renderProfile(user) {
        document.title = 'Account settings - GastoWise';
        var txCount = store.transactions.filter(function (t) { return t.userId === user.id; }).length;
        var bCount = store.budgets.filter(function (b) { return b.userId === user.id; }).length;
        var cCount = store.categories.filter(function (c) { return c.userId === user.id; }).length;

        return '<div class="page-head"><div>' +
                '<h2 class="page-title">Account settings</h2>' +
                '<p class="page-subtitle">Manage your profile, password, and record data</p>' +
            '</div><a href="#dashboard" class="btn btn-soft">Back to dashboard</a></div>' +
            renderFlash() +
            '<div class="profile-grid">' +
                '<section class="card"><div class="card-head"><h3 class="card-title">Profile details</h3></div>' +
                    '<form id="profileForm" class="stack-form">' +
                        '<div id="profileErr" class="form-errors" hidden></div>' +
                        '<div class="field"><label for="profName">Full name</label><input id="profName" required maxlength="100" value="' + esc(user.fullName) + '" /></div>' +
                        '<div class="field"><label for="profEmail">Email</label><input id="profEmail" type="email" required maxlength="256" value="' + esc(user.email) + '" /></div>' +
                        '<div class="form-actions"><button type="submit" class="btn btn-primary">Save profile</button></div>' +
                    '</form>' +
                '</section>' +
                '<section class="card"><div class="card-head"><h3 class="card-title">Change password</h3></div>' +
                    '<form id="passwordForm" class="stack-form">' +
                        '<div id="passErr" class="form-errors" hidden></div>' +
                        '<div class="field"><label for="curPass">Current password</label><input id="curPass" type="password" required autocomplete="current-password" /></div>' +
                        '<div class="field"><label for="newPass">New password</label><input id="newPass" type="password" required minlength="8" autocomplete="new-password" /></div>' +
                        '<div class="field"><label for="confPass">Confirm new password</label><input id="confPass" type="password" required minlength="8" autocomplete="new-password" /></div>' +
                        '<div class="form-actions"><button type="submit" class="btn btn-primary">Update password</button></div>' +
                    '</form>' +
                '</section>' +
            '</div>' +
            '<section class="card">' +
                '<div class="card-head"><h3 class="card-title">Appearance</h3><span class="card-pill">' + (user.darkMode ? 'Dark mode' : 'Light mode') + '</span></div>' +
                '<label class="switch-row">' +
                    '<span class="switch-copy"><strong>Dark mode</strong><span>Save Deep Midnight Navy theme to your account in this browser</span></span>' +
                    '<span class="switch-control"><input id="darkModeToggle" type="checkbox" class="switch-input"' + (user.darkMode ? ' checked' : '') + ' /><span class="switch-slider" aria-hidden="true"></span></span>' +
                '</label>' +
            '</section>' +
            '<section class="card">' +
                '<div class="card-head"><h3 class="card-title">Data management</h3><span class="card-pill">' + txCount + ' transactions &middot; ' + bCount + ' budgets &middot; ' + cCount + ' custom categories</span></div>' +
                '<p class="page-subtitle data-note">Populate your record with 3 months of sample Philippine Peso history, or wipe all transactions to start fresh.</p>' +
                '<div class="data-actions">' +
                    '<button type="button" class="btn btn-primary" id="seedDataBtn">Seed sample data</button>' +
                    '<button type="button" class="btn btn-danger-outline" id="clearDataBtn">Clear all data</button>' +
                '</div>' +
            '</section>';
    }

    // ---------- Routing & Event Wiring ----------
    function resolveRoute() {
        var raw = (location.hash || '').replace(/^#/, '').toLowerCase();
        var user = currentUser();
        if (!user) {
            return raw === 'register' ? 'register' : 'login';
        }
        if (['dashboard', 'transactions', 'budgets', 'categories', 'profile'].indexOf(raw) >= 0) return raw;
        return 'dashboard';
    }

    function navigate(route) {
        location.hash = '#' + route;
    }

    function render() {
        state.route = resolveRoute();
        syncShell();
        var user = currentUser();
        var main = document.getElementById('appMain');

        if (!user) {
            main.innerHTML = state.route === 'register' ? renderRegister() : renderLogin();
            wireGuestHandlers();
            return;
        }

        if (state.route === 'transactions') main.innerHTML = renderTransactions(user);
        else if (state.route === 'budgets') main.innerHTML = renderBudgets(user);
        else if (state.route === 'categories') main.innerHTML = renderCategories(user);
        else if (state.route === 'profile') main.innerHTML = renderProfile(user);
        else main.innerHTML = renderDashboard(user);

        wireAuthedHandlers(user);
        initDoughnutAnimations();
    }

    function wireGuestHandlers() {
        var loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', function (e) {
                e.preventDefault();
                var email = document.getElementById('loginEmail').value.trim().toLowerCase();
                var pass = document.getElementById('loginPassword').value;
                var user = store.users.find(function (u) { return u.email.toLowerCase() === email && u.password === pass; });
                var err = document.getElementById('loginError');
                if (!user) {
                    err.textContent = 'Incorrect email or password.';
                    err.hidden = false;
                    return;
                }
                store.currentUserId = user.id;
                store.sessionToken = String(newId());
                saveStore(store);
                navigate('dashboard');
            });
        }

        var demoBtn = document.getElementById('tryDemoBtn');
        if (demoBtn) {
            demoBtn.addEventListener('click', function () {
                var demoEmail = 'demo@gastowise.app';
                var demo = store.users.find(function (u) { return u.email === demoEmail; });
                if (!demo) {
                    demo = { id: newId(), fullName: 'Meeco', email: demoEmail, password: 'demo1234', darkMode: false };
                    store.users.push(demo);
                    seedDemoDataForUser(demo.id);
                }
                store.currentUserId = demo.id;
                store.sessionToken = String(newId());
                saveStore(store);
                navigate('dashboard');
            });
        }

        var regForm = document.getElementById('registerForm');
        if (regForm) {
            regForm.addEventListener('submit', function (e) {
                e.preventDefault();
                var name = document.getElementById('regName').value.trim();
                var email = document.getElementById('regEmail').value.trim();
                var pass = document.getElementById('regPass').value;
                var conf = document.getElementById('regConfirm').value;
                var seed = document.getElementById('regSeed').checked;
                var err = document.getElementById('registerError');

                if (!name || !email) {
                    err.textContent = 'Enter your name and email.';
                    err.hidden = false;
                    return;
                }
                if (pass.length < 8) {
                    err.textContent = 'Password must be at least 8 characters.';
                    err.hidden = false;
                    return;
                }
                if (pass !== conf) {
                    err.textContent = 'Passwords do not match.';
                    err.hidden = false;
                    return;
                }
                if (store.users.some(function (u) { return u.email.toLowerCase() === email.toLowerCase(); })) {
                    err.textContent = 'An account with this email already exists.';
                    err.hidden = false;
                    return;
                }

                var user = { id: newId(), fullName: name, email: email, password: pass, darkMode: false };
                store.users.push(user);
                store.currentUserId = user.id;
                store.sessionToken = String(newId());
                if (seed) seedDemoDataForUser(user.id);
                else saveStore(store);
                navigate('dashboard');
            });
        }
    }

    function wireAuthedHandlers(user) {
        var monthInput = document.getElementById('monthFilter');
        if (monthInput) {
            monthInput.addEventListener('change', function () {
                state.month = normalizeMonth(monthInput.value);
                state.txVisibleCount = 5;
                render();
            });
        }

        // Quick Add open buttons
        document.querySelectorAll('[data-open-quickadd]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                openTxModal(btn.getAttribute('data-open-quickadd'), null);
            });
        });

        // Dashboard alerts dismiss
        var dismissBtn = document.getElementById('dismissAlertsBtn');
        if (dismissBtn) {
            dismissBtn.addEventListener('click', function () {
                try { localStorage.setItem('gw-dismissed-alerts', store.sessionToken || 'default'); } catch (e) { }
                var grp = document.getElementById('dashAlertGroup');
                if (grp) grp.hidden = true;
            });
        }

        // Show Statistics toggle
        var statsBtn = document.getElementById('statsToggleBtn');
        if (statsBtn) {
            statsBtn.addEventListener('click', function () {
                state.statsExpanded = !state.statsExpanded;
                var panel = document.getElementById('dashboardStatsPanel');
                var lbl = statsBtn.querySelector('.stats-toggle-label');
                panel.hidden = !state.statsExpanded;
                statsBtn.classList.toggle('is-open', state.statsExpanded);
                panel.classList.toggle('is-open', state.statsExpanded);
                statsBtn.setAttribute('aria-expanded', state.statsExpanded ? 'true' : 'false');
                if (lbl) lbl.textContent = state.statsExpanded ? 'Hide Statistics' : 'Show Statistics';
                if (state.statsExpanded) initDoughnutAnimations();
            });
        }

        // Transactions filters, delete all, edit/delete kebab, show more/less
        var txFilterCat = document.getElementById('txFilterCat');
        if (txFilterCat) {
            txFilterCat.addEventListener('change', function () {
                state.txFilterCategoryId = txFilterCat.value;
                state.txVisibleCount = 5;
                render();
            });
        }
        var txFilterType = document.getElementById('txFilterType');
        if (txFilterType) {
            txFilterType.addEventListener('change', function () {
                state.txFilterType = txFilterType.value;
                state.txVisibleCount = 5;
                render();
            });
        }
        var clearFiltersBtn = document.getElementById('txClearFiltersBtn');
        if (clearFiltersBtn) {
            clearFiltersBtn.addEventListener('click', function () {
                state.txFilterCategoryId = '';
                state.txFilterType = '';
                state.txVisibleCount = 5;
                render();
            });
        }
        var deleteAllBtn = document.getElementById('txDeleteAllBtn');
        if (deleteAllBtn) {
            deleteAllBtn.addEventListener('click', function () {
                if (!window.confirm('Delete ALL transactions across all months? This cannot be undone.')) return;
                store.transactions = store.transactions.filter(function (t) { return t.userId !== user.id; });
                saveStore(store);
                state.txVisibleCount = 5;
                state.flashSuccess = 'All transactions have been cleared.';
                render();
            });
        }
        var txMoreBtn = document.getElementById('txMoreBtn');
        if (txMoreBtn) {
            txMoreBtn.addEventListener('click', function () {
                state.txVisibleCount += 5;
                render();
            });
        }
        var txLessBtn = document.getElementById('txLessBtn');
        if (txLessBtn) {
            txLessBtn.addEventListener('click', function () {
                state.txVisibleCount = 5;
                render();
            });
        }
        document.querySelectorAll('[data-edit-tx]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var id = Number(btn.getAttribute('data-edit-tx'));
                var tx = store.transactions.find(function (t) { return t.id === id && t.userId === user.id; });
                if (tx) openTxModal(String(tx.type), tx);
            });
        });
        document.querySelectorAll('[data-delete-tx]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var id = Number(btn.getAttribute('data-delete-tx'));
                var tx = store.transactions.find(function (t) { return t.id === id && t.userId === user.id; });
                if (!tx) return;
                if (!window.confirm('Delete ' + formatPeso(tx.amount) + ' on ' + tx.date + '?')) return;
                store.transactions = store.transactions.filter(function (t) { return t.id !== id; });
                saveStore(store);
                render();
            });
        });

        // Budgets
        var budgetForm = document.getElementById('budgetForm');
        if (budgetForm) {
            budgetForm.addEventListener('submit', function (e) {
                e.preventDefault();
                var catId = Number(document.getElementById('budgetCat').value);
                var limit = Math.round(Number(document.getElementById('budgetLimit').value) * 100) / 100;
                var err = document.getElementById('budgetError');
                if (!limit || limit <= 0 || limit >= 1000000) {
                    err.textContent = 'Limit must be above ₱0 and below ₱1,000,000.';
                    err.hidden = false;
                    return;
                }
                var existing = store.budgets.find(function (b) {
                    return b.userId === user.id && b.categoryId === catId && b.month === state.month;
                });
                if (existing) existing.limit = limit;
                else store.budgets.push({ id: newId(), userId: user.id, categoryId: catId, month: state.month, limit: limit });
                saveStore(store);
                render();
            });
        }
        document.querySelectorAll('[data-remove-budget]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                if (!window.confirm('Remove this limit? Transactions are not deleted.')) return;
                var id = Number(btn.getAttribute('data-remove-budget'));
                store.budgets = store.budgets.filter(function (b) { return !(b.id === id && b.userId === user.id); });
                saveStore(store);
                render();
            });
        });

        // Categories
        var newCatBtn = document.getElementById('newCategoryBtn');
        if (newCatBtn) {
            newCatBtn.addEventListener('click', function () { openCatModal(null); });
        }
        document.querySelectorAll('[data-rename-cat]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var id = Number(btn.getAttribute('data-rename-cat'));
                var cat = store.categories.find(function (c) { return c.id === id && c.userId === user.id; });
                if (cat) openCatModal(cat);
            });
        });
        document.querySelectorAll('[data-delete-cat]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var id = Number(btn.getAttribute('data-delete-cat'));
                var cat = store.categories.find(function (c) { return c.id === id && c.userId === user.id; });
                if (!cat) return;
                if (!window.confirm('Delete the category ' + cat.name + '?')) return;
                var inUse = store.transactions.some(function (t) { return t.categoryId === id; }) ||
                            store.budgets.some(function (b) { return b.categoryId === id; });
                if (inUse) {
                    state.flashError = '"' + cat.name + '" has transactions or budgets, so it cannot be deleted.';
                    render();
                    return;
                }
                store.categories = store.categories.filter(function (c) { return c.id !== id; });
                saveStore(store);
                render();
            });
        });

        // Profile
        var profileForm = document.getElementById('profileForm');
        if (profileForm) {
            profileForm.addEventListener('submit', function (e) {
                e.preventDefault();
                var name = document.getElementById('profName').value.trim();
                var email = document.getElementById('profEmail').value.trim();
                var err = document.getElementById('profileErr');
                if (!name || !email) {
                    err.textContent = 'Full name and email are required.';
                    err.hidden = false;
                    return;
                }
                if (store.users.some(function (u) { return u.id !== user.id && u.email.toLowerCase() === email.toLowerCase(); })) {
                    err.textContent = 'Another account already uses this email.';
                    err.hidden = false;
                    return;
                }
                user.fullName = name;
                user.email = email;
                saveStore(store);
                state.flashSuccess = 'Account details updated.';
                render();
            });
        }
        var passwordForm = document.getElementById('passwordForm');
        if (passwordForm) {
            passwordForm.addEventListener('submit', function (e) {
                e.preventDefault();
                var cur = document.getElementById('curPass').value;
                var nw = document.getElementById('newPass').value;
                var cf = document.getElementById('confPass').value;
                var err = document.getElementById('passErr');
                if (cur !== user.password) {
                    err.textContent = 'Current password is incorrect.';
                    err.hidden = false;
                    return;
                }
                if (nw.length < 8) {
                    err.textContent = 'New password must be at least 8 characters.';
                    err.hidden = false;
                    return;
                }
                if (nw !== cf) {
                    err.textContent = 'Passwords do not match.';
                    err.hidden = false;
                    return;
                }
                user.password = nw;
                saveStore(store);
                state.flashSuccess = 'Password updated.';
                render();
            });
        }
        var darkToggle = document.getElementById('darkModeToggle');
        if (darkToggle) {
            darkToggle.addEventListener('change', function () {
                user.darkMode = darkToggle.checked;
                saveStore(store);
                state.flashSuccess = user.darkMode ? 'Dark mode enabled for your account.' : 'Light mode enabled for your account.';
                render();
            });
        }
        var seedBtn = document.getElementById('seedDataBtn');
        if (seedBtn) {
            seedBtn.addEventListener('click', function () {
                if (!window.confirm('Add 3 months of sample transactions and budgets to your account?')) return;
                seedDemoDataForUser(user.id);
                state.flashSuccess = 'Three months of sample data have been added.';
                render();
            });
        }
        var clearBtn = document.getElementById('clearDataBtn');
        if (clearBtn) {
            clearBtn.addEventListener('click', function () {
                if (!window.confirm('Delete ALL your transactions, budgets, and custom categories? Your account will remain, and this cannot be undone.')) return;
                store.transactions = store.transactions.filter(function (t) { return t.userId !== user.id; });
                store.budgets = store.budgets.filter(function (b) { return b.userId !== user.id; });
                store.categories = store.categories.filter(function (c) { return c.userId !== user.id; });
                saveStore(store);
                state.flashSuccess = 'All your transactions, budgets, and custom categories have been cleared.';
                render();
            });
        }
    }

    // ---------- Doughnut Hover & Draw-In ----------
    function initDoughnutAnimations() {
        document.querySelectorAll('[data-doughnut]').forEach(function (chart) {
            if (chart.offsetParent === null) return;
            var circ = parseFloat(chart.getAttribute('data-circumference') || '0');
            var slices = chart.querySelectorAll('[data-doughnut-slice]');
            var legends = chart.querySelectorAll('[data-doughnut-legend]');
            var centerLabel = chart.querySelector('[data-doughnut-label]');
            var centerTotal = chart.querySelector('[data-doughnut-total]');
            var defaultTotalHTML = centerTotal ? centerTotal.innerHTML : '';

            if (circ > 0 && slices.length) {
                slices.forEach(function (s) { s.style.strokeDashoffset = String(circ); });
                requestAnimationFrame(function () {
                    requestAnimationFrame(function () {
                        slices.forEach(function (s) {
                            var target = s.getAttribute('data-target-offset');
                            if (target !== null) s.style.strokeDashoffset = target;
                        });
                    });
                });
            }

            function setActive(index) {
                var active = index !== null;
                chart.classList.toggle('is-hovering', active);
                slices.forEach(function (s) { s.classList.toggle('is-active', s.getAttribute('data-doughnut-slice') === index); });
                legends.forEach(function (l) { l.classList.toggle('is-active', l.getAttribute('data-doughnut-legend') === index); });
                if (!centerLabel || !centerTotal) return;
                if (active) {
                    var target = chart.querySelector('[data-doughnut-slice="' + index + '"]');
                    if (target) {
                        centerLabel.textContent = target.getAttribute('data-name') || 'Total';
                        centerTotal.textContent = target.getAttribute('data-amount') || '';
                    }
                } else {
                    centerLabel.textContent = 'Total';
                    centerTotal.innerHTML = defaultTotalHTML;
                }
            }

            slices.forEach(function (s) {
                var idx = s.getAttribute('data-doughnut-slice');
                s.addEventListener('mouseenter', function () { setActive(idx); });
                s.addEventListener('mouseleave', function () { setActive(null); });
            });
            legends.forEach(function (l) {
                var idx = l.getAttribute('data-doughnut-legend');
                l.addEventListener('mouseenter', function () { setActive(idx); });
                l.addEventListener('mouseleave', function () { setActive(null); });
            });
        });
    }

    // ---------- Modals (Transaction & Category) ----------
    var txModal = document.getElementById('quickAddModal');
    var txForm = document.getElementById('txModalForm');
    var txTypeSelect = document.getElementById('txType');
    var txCategorySelect = document.getElementById('qaCategory');
    var txTabs = txModal.querySelectorAll('[data-type-tab]');
    var txTitle = txModal.querySelector('[data-modal-title]');

    function populateTxCategories(typeVal, selectedId) {
        var user = currentUser();
        if (!user) return;
        var list = userCategories(user.id).filter(function (c) { return String(c.type) === String(typeVal); });
        txCategorySelect.innerHTML = list.map(function (c) {
            return '<option value="' + c.id + '"' + (selectedId && Number(selectedId) === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>';
        }).join('');
    }

    function setTxModalType(val, selectedCatId) {
        txTypeSelect.value = val;
        populateTxCategories(val, selectedCatId);
        var isEdit = !!document.getElementById('txEditId').value;
        if (isEdit) {
            txTitle.textContent = 'Edit Transaction';
        } else {
            txTitle.textContent = val === '1' ? tr('Add Income', 'Magdagdag Kita') : tr('Add Expense', 'Magdagdag Gastos');
        }
        txTabs.forEach(function (btn) {
            var bVal = btn.getAttribute('data-type-tab');
            btn.classList.toggle('on', bVal === val);
            btn.textContent = bVal === '1' ? tr('Income', 'Kita') : tr('Expense', 'Gastos');
        });
    }

    function openTxModal(typeVal, existingTx) {
        var editEl = document.getElementById('txEditId');
        var amountEl = document.getElementById('qaAmount');
        var dateEl = document.getElementById('qaDate');
        var descEl = document.getElementById('qaDesc');
        var errEl = document.getElementById('txFormErrors');
        errEl.hidden = true;
        dateEl.max = todayISO();

        if (existingTx) {
            editEl.value = String(existingTx.id);
            amountEl.value = String(existingTx.amount);
            dateEl.value = existingTx.date;
            descEl.value = existingTx.description || '';
            setTxModalType(String(existingTx.type), existingTx.categoryId);
        } else {
            editEl.value = '';
            amountEl.value = '';
            dateEl.value = todayISO();
            descEl.value = '';
            setTxModalType(typeVal || '0', null);
        }
        txModal.hidden = false;
        setTimeout(function () { amountEl.focus(); }, 30);
    }

    txTabs.forEach(function (btn) {
        btn.addEventListener('click', function () {
            setTxModalType(btn.getAttribute('data-type-tab'), null);
        });
    });

    txModal.querySelectorAll('[data-close-quickadd]').forEach(function (btn) {
        btn.addEventListener('click', function () { txModal.hidden = true; });
    });
    txModal.addEventListener('click', function (e) {
        if (e.target === txModal) txModal.hidden = true;
    });

    txForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var user = currentUser();
        if (!user) return;
        var editId = document.getElementById('txEditId').value;
        var type = Number(txTypeSelect.value);
        var amount = Math.round(Number(document.getElementById('qaAmount').value) * 100) / 100;
        var date = document.getElementById('qaDate').value;
        var catId = Number(txCategorySelect.value);
        var desc = document.getElementById('qaDesc').value.trim();
        var errEl = document.getElementById('txFormErrors');

        if (!amount || amount <= 0) {
            errEl.textContent = 'Amount must be greater than zero.';
            errEl.hidden = false;
            return;
        }
        if (!date || date > todayISO() || date.slice(0, 4) < '2000') {
            errEl.textContent = 'Enter a valid date that is not in the future.';
            errEl.hidden = false;
            return;
        }

        if (editId) {
            var tx = store.transactions.find(function (t) { return t.id === Number(editId) && t.userId === user.id; });
            if (tx) {
                tx.type = type;
                tx.amount = amount;
                tx.categoryId = catId;
                tx.date = date;
                tx.description = desc;
            }
        } else {
            store.transactions.push({
                id: newId(),
                userId: user.id,
                categoryId: catId,
                type: type,
                amount: amount,
                date: date,
                description: desc
            });
        }
        saveStore(store);
        state.month = date.slice(0, 7);
        txModal.hidden = true;
        render();
    });

    // Category modal
    var catModal = document.getElementById('categoryModal');
    var catForm = document.getElementById('catModalForm');
    var catTypeSelect = document.getElementById('catTypeSelect');
    var catTabs = catModal.querySelectorAll('[data-cat-type-tab]');
    var catSegmented = document.getElementById('catTypeSegmented');
    var catLockedNote = document.getElementById('catTypeLockedNote');

    function setCatModalType(val) {
        catTypeSelect.value = val;
        catTabs.forEach(function (btn) {
            var bVal = btn.getAttribute('data-cat-type-tab');
            btn.classList.toggle('on', bVal === val);
            btn.textContent = bVal === '1' ? tr('Income', 'Kita') : tr('Expense', 'Gastos');
        });
    }

    function openCatModal(existingCat) {
        var editEl = document.getElementById('catEditId');
        var nameEl = document.getElementById('catNameInput');
        var errEl = document.getElementById('catFormErrors');
        var titleEl = document.getElementById('catModalTitle');
        errEl.hidden = true;

        if (existingCat) {
            editEl.value = String(existingCat.id);
            nameEl.value = existingCat.name;
            titleEl.textContent = 'Rename Category';
            catSegmented.hidden = true;
            catLockedNote.textContent = 'Type: ' + (existingCat.type === 1 ? 'Income' : 'Expense') + ' (cannot be changed)';
            catLockedNote.hidden = false;
            setCatModalType(String(existingCat.type));
        } else {
            editEl.value = '';
            nameEl.value = '';
            titleEl.textContent = 'Add Category';
            catSegmented.hidden = false;
            catLockedNote.hidden = true;
            setCatModalType('0');
        }
        catModal.hidden = false;
        setTimeout(function () { nameEl.focus(); }, 30);
    }

    catTabs.forEach(function (btn) {
        btn.addEventListener('click', function () { setCatModalType(btn.getAttribute('data-cat-type-tab')); });
    });
    catModal.querySelectorAll('[data-close-catmodal]').forEach(function (btn) {
        btn.addEventListener('click', function () { catModal.hidden = true; });
    });
    catModal.addEventListener('click', function (e) {
        if (e.target === catModal) catModal.hidden = true;
    });

    catForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var user = currentUser();
        if (!user) return;
        var editId = document.getElementById('catEditId').value;
        var name = document.getElementById('catNameInput').value.trim();
        var type = Number(catTypeSelect.value);
        var errEl = document.getElementById('catFormErrors');

        if (!name) {
            errEl.textContent = 'Enter a name.';
            errEl.hidden = false;
            return;
        }
        var targetType = type;
        if (editId) {
            var existingCat = store.categories.find(function (c) { return c.id === Number(editId) && c.userId === user.id; });
            if (!existingCat) return;
            targetType = existingCat.type;
        }
        var duplicate = userCategories(user.id).some(function (c) {
            return c.type === targetType &&
                c.name.toLowerCase() === name.toLowerCase() &&
                (!editId || c.id !== Number(editId));
        });
        if (duplicate) {
            errEl.textContent = 'A category with this name already exists for this type.';
            errEl.hidden = false;
            return;
        }

        if (editId) {
            var c = store.categories.find(function (x) { return x.id === Number(editId) && x.userId === user.id; });
            if (c) c.name = name;
        } else {
            store.categories.push({ id: newId(), name: name, type: type, userId: user.id });
        }
        saveStore(store);
        catModal.hidden = true;
        render();
    });

    // Global Sign out, Kebab Menus, Escape Key, and Auto-Hide Mobile Nav
    document.getElementById('signoutBtn').addEventListener('click', function () {
        store.currentUserId = null;
        store.sessionToken = null;
        saveStore(store);
        navigate('login');
    });

    function closeAllKebabs(except) {
        document.querySelectorAll('[data-kebab]').forEach(function (wrap) {
            if (wrap === except) return;
            var btn = wrap.querySelector('[data-kebab-toggle]');
            var menu = wrap.querySelector('[data-kebab-menu]');
            if (menu) menu.hidden = true;
            if (btn) btn.setAttribute('aria-expanded', 'false');
        });
    }

    document.addEventListener('click', function (e) {
        var toggle = e.target.closest && e.target.closest('[data-kebab-toggle]');
        if (toggle) {
            e.preventDefault();
            var wrap = toggle.closest('[data-kebab]');
            var menu = wrap && wrap.querySelector('[data-kebab-menu]');
            if (!menu) return;
            var willOpen = menu.hidden;
            closeAllKebabs(wrap);
            menu.hidden = !willOpen;
            toggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
            return;
        }
        if (!e.target.closest || !e.target.closest('[data-kebab-menu]')) {
            closeAllKebabs(null);
        }
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            closeAllKebabs(null);
            if (!txModal.hidden) txModal.hidden = true;
            if (!catModal.hidden) catModal.hidden = true;
        }
    });

    var mobileNav = document.querySelector('[data-mobile-nav]');
    if (mobileNav) {
        var lastScrollY = window.scrollY || 0;
        var lastTouchY = null;
        window.addEventListener('scroll', function () {
            var y = window.scrollY || 0;
            if (y < 24) { mobileNav.classList.remove('is-hidden'); lastScrollY = y; return; }
            var delta = y - lastScrollY;
            if (delta > 8) { mobileNav.classList.add('is-hidden'); lastScrollY = y; }
            else if (delta < -8) { mobileNav.classList.remove('is-hidden'); lastScrollY = y; }
        }, { passive: true });
        window.addEventListener('touchstart', function (e) {
            if (e.touches && e.touches.length) lastTouchY = e.touches[0].clientY;
        }, { passive: true });
        window.addEventListener('touchmove', function (e) {
            if (lastTouchY === null || !e.touches || !e.touches.length) return;
            var cy = e.touches[0].clientY;
            var diff = cy - lastTouchY;
            if (diff > 18) { mobileNav.classList.remove('is-hidden'); lastTouchY = cy; }
            else if (diff < -18 && (window.scrollY || 0) > 24) { mobileNav.classList.add('is-hidden'); lastTouchY = cy; }
        }, { passive: true });
    }

    window.addEventListener('hashchange', render);
    render();
})();
