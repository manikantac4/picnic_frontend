import { useMemo, useState } from 'react';
import {
  Banknote,
  Bus,
  CheckCircle2,
  CreditCard,
  Edit3,
  Package,
  Plus,
  Trash2,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import { api, formatMoney } from '../api/client';

const CATEGORY_META = [
  {
    id: 'food',
    label: 'Food',
    subtitle: 'Meals, breakfast, snacks, drinks & water',
    icon: UtensilsCrossed,
    barColor: 'bg-emerald-600',
    textColor: 'text-emerald-700',
    iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    headerBg: 'bg-emerald-50/70',
    badgeClass: 'bg-emerald-100 text-emerald-800',
    btnClass: 'bg-emerald-600 hover:bg-emerald-700 text-white',
  },
  {
    id: 'transport',
    label: 'Transport',
    subtitle: 'Bus/van rental, fuel, highway tolls & parking',
    icon: Bus,
    barColor: 'bg-orange-500',
    textColor: 'text-orange-600',
    iconBg: 'bg-orange-50 text-orange-600 border-orange-200',
    headerBg: 'bg-orange-50/70',
    badgeClass: 'bg-orange-100 text-orange-800',
    btnClass: 'bg-orange-500 hover:bg-orange-600 text-white',
  },
  {
    id: 'things',
    label: 'Things',
    subtitle: 'Games, speakers, mats, plates, decor & first aid',
    icon: Package,
    barColor: 'bg-blue-600',
    textColor: 'text-blue-700',
    iconBg: 'bg-blue-50 text-blue-600 border-blue-200',
    headerBg: 'bg-blue-50/70',
    badgeClass: 'bg-blue-100 text-blue-800',
    btnClass: 'bg-blue-600 hover:bg-blue-700 text-white',
  },
];

export default function PlanningExpensesPage({
  expenses,
  memberSummary,
  expenseSummary,
  settings,
  onDataUpdated,
  notify,
}) {
  const currency = settings?.currencySymbol || '₹';

  const [categoryView, setCategoryView] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    category: 'food',
    title: '',
    detail: '',
    plannedAmount: '',
    spentAmount: '',
    paymentMethod: 'cash',
    status: 'spent',
    vendor: '',
  });

  const grouped = useMemo(() => {
    const map = { food: [], transport: [], things: [] };
    for (const item of expenses) {
      if (map[item.category]) {
        map[item.category].push(item);
      } else {
        map.things.push(item);
      }
    }
    return map;
  }, [expenses]);

  function openAddModal(category) {
    setEditingItem(null);
    setForm({
      category,
      title: '',
      detail: '',
      plannedAmount: '',
      spentAmount: '',
      paymentMethod: 'cash',
      status: 'spent',
      vendor: '',
    });
    setModalOpen(true);
  }

  function openEditModal(item) {
    setEditingItem(item);
    setForm({
      category: item.category,
      title: item.title || '',
      detail: item.detail || '',
      plannedAmount: item.plannedAmount ?? 0,
      spentAmount: item.spentAmount ?? 0,
      paymentMethod: item.paymentMethod || 'cash',
      status: item.status || (item.spentAmount > 0 ? 'spent' : 'planned'),
      vendor: item.vendor || '',
    });
    setModalOpen(true);
  }

  async function handleSaveExpense(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const planned = Number(form.plannedAmount || 0);
      const spent = form.status === 'spent' ? Number(form.spentAmount || 0) : 0;

      const payload = {
        category: form.category,
        title: form.title.trim(),
        detail: form.detail.trim(),
        plannedAmount: planned,
        spentAmount: spent,
        paymentMethod: form.paymentMethod,
        status: form.status,
        vendor: form.vendor.trim(),
      };

      if (editingItem) {
        const res = await api.patch(`/expenses/${editingItem._id}`, payload);
        onDataUpdated({
          expenseUpdate: res.expense,
          memberSummary: res.memberSummary,
          expenseSummary: res.expenseSummary,
        });
        notify(`Updated "${res.expense.title}"`, 'success');
      } else {
        const res = await api.post('/expenses', payload);
        onDataUpdated({
          expenseAdd: res.expense,
          memberSummary: res.memberSummary,
          expenseSummary: res.expenseSummary,
        });
        notify(`Added "${res.expense.title}" to ${res.expense.category.toUpperCase()}`, 'success');
      }
      setModalOpen(false);
    } catch (err) {
      notify(err.message || 'Could not save expense', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickMarkSpent(item) {
    const amountToSpend = item.spentAmount > 0 ? item.spentAmount : item.plannedAmount;
    try {
      const res = await api.patch(`/expenses/${item._id}`, {
        status: 'spent',
        spentAmount: amountToSpend,
      });
      onDataUpdated({
        expenseUpdate: res.expense,
        memberSummary: res.memberSummary,
        expenseSummary: res.expenseSummary,
      });
      notify(`Marked "${item.title}" as spent (${formatMoney(amountToSpend, currency)})`, 'success');
    } catch (err) {
      notify(err.message || 'Update failed', 'error');
    }
  }

  async function handleDeleteExpense(item) {
    if (!window.confirm(`Delete "${item.title}" from ${item.category.toUpperCase()}?`)) return;
    try {
      const res = await api.del(`/expenses/${item._id}`);
      onDataUpdated({
        expenseDeleteId: item._id,
        memberSummary: res.memberSummary,
        expenseSummary: res.expenseSummary,
      });
      notify(`Deleted "${item.title}"`, 'success');
    } catch (err) {
      notify(err.message || 'Delete failed', 'error');
    }
  }

  const visibleCategories =
    categoryView === 'all' ? CATEGORY_META : CATEGORY_META.filter((c) => c.id === categoryView);

  const amountLeft = expenseSummary.amountLeft ?? 0;
  const isOver = amountLeft < 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Planning &amp; Expenses
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Track spending across Food, Transport &amp; Things against your received picnic funds
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openAddModal('food')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm px-3.5 py-2.5 shadow-sm transition"
          >
            <Plus className="w-4 h-4" /> Add Food
          </button>
          <button
            type="button"
            onClick={() => openAddModal('transport')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs sm:text-sm px-3.5 py-2.5 shadow-sm transition"
          >
            <Plus className="w-4 h-4" /> Add Transport
          </button>
          <button
            type="button"
            onClick={() => openAddModal('things')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm px-3.5 py-2.5 shadow-sm transition"
          >
            <Plus className="w-4 h-4" /> Add Things
          </button>
        </div>
      </div>

      {/* Live Financial Equation Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="relative overflow-hidden bg-white border border-emerald-100 rounded-2xl p-4 sm:p-5 shadow-sm">
          <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-600" />
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Received Amount
            </span>
            <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-emerald-700">
            {formatMoney(memberSummary.totalReceived, currency)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Cash {formatMoney(memberSummary.cashReceived, currency)} · Card{' '}
            {formatMoney(memberSummary.cardReceived, currency)}
          </div>
        </div>

        <div className="relative overflow-hidden bg-white border border-orange-100 rounded-2xl p-4 sm:p-5 shadow-sm">
          <div className="absolute top-0 left-0 right-0 h-1 bg-orange-500" />
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Total Spent So Far
            </span>
            <Banknote className="w-4.5 h-4.5 text-orange-600" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-orange-600">
            {formatMoney(expenseSummary.totalSpent, currency)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Cash {formatMoney(expenseSummary.spentByCash, currency)} · Card{' '}
            {formatMoney(expenseSummary.spentByCard, currency)}
          </div>
        </div>

        <div
          className={`relative overflow-hidden rounded-2xl p-4 sm:p-5 shadow-sm border ${
            isOver
              ? 'bg-red-50 border-red-200'
              : 'bg-gradient-to-br from-emerald-50 to-white border-emerald-200'
          }`}
        >
          <div
            className={`absolute top-0 left-0 right-0 h-1 ${
              isOver ? 'bg-red-600' : 'bg-emerald-600'
            }`}
          />
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
              Finally Left With Me
            </span>
            <Wallet className={`w-4.5 h-4.5 ${isOver ? 'text-red-600' : 'text-emerald-700'}`} />
          </div>
          <div
            className={`text-2xl font-extrabold font-mono ${
              isOver ? 'text-red-600' : 'text-emerald-800'
            }`}
          >
            {formatMoney(amountLeft, currency)}
          </div>
          <div className="text-xs text-slate-600 mt-1">
            Cash left: {formatMoney(expenseSummary.cashLeft, currency)} · Card left:{' '}
            {formatMoney(expenseSummary.cardLeft, currency)}
          </div>
        </div>

        <div className="relative overflow-hidden bg-white border border-blue-100 rounded-2xl p-4 sm:p-5 shadow-sm">
          <div className="absolute top-0 left-0 right-0 h-1 bg-blue-600" />
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Total Planned Cost
            </span>
            <CreditCard className="w-4.5 h-4.5 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-blue-700">
            {formatMoney(expenseSummary.totalPlanned, currency)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Projected if all {memberSummary.totalMembers} pay:{' '}
            <strong className="text-slate-700">
              {formatMoney(expenseSummary.projectedBalanceOnExpected, currency)}
            </strong>
          </div>
        </div>
      </div>

      {/* Category Switcher */}
      <div className="bg-white border border-emerald-100 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategoryView('all')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition ${
              categoryView === 'all'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            All 3 Categories ({expenses.length})
          </button>
          {CATEGORY_META.map((cat) => {
            const stats = expenseSummary.byCategory?.[cat.id] || {};
            const active = categoryView === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryView(cat.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition ${
                  active
                    ? `${cat.btnClass} border-transparent`
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat.label} · {formatMoney(stats.spentTotal || 0, currency)}
              </button>
            );
          })}
        </div>

        <span className="text-xs font-semibold text-slate-400">
          Updates balances across every page automatically
        </span>
      </div>

      {/* Three Separate Category Sections */}
      <div className="space-y-5">
        {visibleCategories.map((cat) => {
          const Icon = cat.icon;
          const items = grouped[cat.id] || [];
          const stats = expenseSummary.byCategory?.[cat.id] || {
            budgetCap: 0,
            plannedTotal: 0,
            spentTotal: 0,
            remainingBudget: 0,
            utilizationPercent: 0,
          };
          const cap = stats.budgetCap > 0 ? stats.budgetCap : stats.plannedTotal;
          const overCat = stats.remainingBudget < 0;

          return (
            <section
              key={cat.id}
              className="bg-white border border-emerald-100 rounded-2xl shadow-sm overflow-hidden"
            >
              <div
                className={`p-4 sm:p-5 ${cat.headerBg} border-b border-slate-200/70 flex flex-col md:flex-row md:items-center justify-between gap-4`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 bg-white ${cat.textColor} border-slate-200`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="text-lg font-extrabold text-slate-900">{cat.label}</h2>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${cat.badgeClass}`}>
                        {items.length} item(s)
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{cat.subtitle}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between md:justify-end gap-4">
                  <div className="md:text-right">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Spent / Planned
                    </div>
                    <div className="font-mono font-extrabold text-base">
                      <span className={cat.textColor}>{formatMoney(stats.spentTotal, currency)}</span>
                      <span className="text-slate-400 font-semibold">
                        {' '}
                        / {formatMoney(stats.plannedTotal, currency)}
                      </span>
                    </div>
                    <div
                      className={`text-xs font-semibold ${
                        overCat ? 'text-red-600' : 'text-slate-500'
                      }`}
                    >
                      Cap {formatMoney(cap, currency)} ·{' '}
                      {overCat
                        ? `Over by ${formatMoney(Math.abs(stats.remainingBudget), currency)}`
                        : `${formatMoney(stats.remainingBudget, currency)} left`}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openAddModal(cat.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl font-bold text-xs sm:text-sm px-3.5 py-2.5 shadow-sm transition ${cat.btnClass}`}
                  >
                    <Plus className="w-4 h-4" /> Add {cat.label} Item
                  </button>
                </div>
              </div>

              <div className="px-4 sm:px-5 py-2.5 border-b border-slate-100 bg-white">
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      overCat ? 'bg-red-600' : cat.barColor
                    }`}
                    style={{ width: `${Math.min(100, stats.utilizationPercent || 0)}%` }}
                  />
                </div>
              </div>

              {items.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-400">
                  No items added under {cat.label} yet. Click <strong>Add {cat.label} Item</strong> to start.
                </div>
              ) : (
                <div className="p-4 sm:p-5 space-y-3">
                  {items.map((item) => {
                    const isSpent = item.status === 'spent' || item.spentAmount > 0;
                    return (
                      <div
                        key={item._id}
                        className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 ${
                          isSpent ? 'bg-white border-slate-200' : 'bg-slate-50/70 border-slate-200/80'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <strong className="text-sm sm:text-base text-slate-900">
                              {item.title}
                            </strong>
                            {isSpent ? (
                              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                                Spent
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-bold">
                                Planned
                              </span>
                            )}
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                item.paymentMethod === 'card'
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {item.paymentMethod === 'card' ? 'Card' : 'Cash'}
                            </span>
                            {item.vendor && (
                              <span className="text-xs text-slate-400">· {item.vendor}</span>
                            )}
                          </div>
                          {item.detail && (
                            <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                              {item.detail}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3.5">
                          <div className="sm:text-right">
                            <div
                              className={`font-mono text-base font-extrabold ${
                                isSpent ? 'text-slate-900' : 'text-slate-400'
                              }`}
                            >
                              {isSpent
                                ? formatMoney(item.spentAmount, currency)
                                : formatMoney(item.plannedAmount, currency)}
                            </div>
                            <div className="text-xs text-slate-400">
                              {isSpent
                                ? `Planned: ${formatMoney(item.plannedAmount, currency)}`
                                : 'Estimated plan'}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {!isSpent && (
                              <button
                                type="button"
                                onClick={() => handleQuickMarkSpent(item)}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
                              >
                                Mark Spent
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                            >
                              <Edit3 className="w-3.5 h-3.5" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteExpense(item)}
                              className="inline-flex items-center p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-100"
                              aria-label={`Delete ${item.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Add / Edit Expense Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-100 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editingItem ? `Edit Expense: ${editingItem.title}` : 'Add Planning / Expense Item'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveExpense} className="flex flex-col overflow-hidden">
              <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Category *</label>
                    <select
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:outline-none"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    >
                      <option value="food">Food</option>
                      <option value="transport">Transport</option>
                      <option value="things">Things</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Entry Type</label>
                    <select
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:outline-none"
                      value={form.status}
                      onChange={(e) => {
                        const nextStatus = e.target.value;
                        setForm({
                          ...form,
                          status: nextStatus,
                          spentAmount:
                            nextStatus === 'spent' && !form.spentAmount
                              ? form.plannedAmount
                              : form.spentAmount,
                        });
                      }}
                    >
                      <option value="spent">Spent Now (Deduct from Pool)</option>
                      <option value="planned">Planned Only (Estimate)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Item / Expense Name *
                  </label>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:outline-none"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Lunch Catering, Bus Advance, Cricket Kit..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    What Spent Detail / Description
                  </label>
                  <textarea
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                    rows={2}
                    value={form.detail}
                    onChange={(e) => setForm({ ...form, detail: e.target.value })}
                    placeholder="Quantity, breakdown, notes on what was purchased..."
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Planned Cost ({currency})
                    </label>
                    <input
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:border-emerald-600 focus:outline-none"
                      type="number"
                      min="0"
                      step="any"
                      value={form.plannedAmount}
                      onChange={(e) => setForm({ ...form, plannedAmount: e.target.value })}
                      placeholder="0"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Actual Spent ({currency}) {form.status === 'spent' ? '*' : ''}
                    </label>
                    <input
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono font-bold text-slate-900 focus:border-emerald-600 focus:outline-none disabled:bg-slate-100"
                      type="number"
                      min="0"
                      step="any"
                      disabled={form.status === 'planned'}
                      required={form.status === 'spent'}
                      value={form.status === 'planned' ? 0 : form.spentAmount}
                      onChange={(e) => setForm({ ...form, spentAmount: e.target.value })}
                      placeholder="0"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Paid Using</label>
                    <select
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:outline-none"
                      value={form.paymentMethod}
                      onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                    >
                      <option value="cash">Cash</option>
                      <option value="card">Card</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Vendor / Paid To</label>
                    <input
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                      value={form.vendor}
                      onChange={(e) => setForm({ ...form, vendor: e.target.value })}
                      placeholder="Optional shop or person"
                    />
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
