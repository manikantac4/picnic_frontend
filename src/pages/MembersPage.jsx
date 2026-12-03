import { useMemo, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  Hash,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { api, formatMoney } from '../api/client';

const EMPTY_FORM = {
  rollNumber: '',
  name: '',
  phone: '',
  group: 'Regular',
  amountDue: 500,
  paid: true,
  paymentMethod: 'cash',
  amountPaid: 500,
  notes: '',
};

export default function MembersPage({
  admin,
  members,
  studentsCatalog,
  memberSummary,
  settings,
  onDataUpdated,
  notify,
}) {
  const isSuperadmin = admin?.role === 'superadmin';
  const currency = settings?.currencySymbol || '₹';
  const defaultFee = Number(settings?.perPersonFee ?? 500);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [groupFilter, setGroupFilter] = useState('all');
  const [busyId, setBusyId] = useState(null);

  // Quick "Who Gave" Roll Number bar state (above the list)
  const [quickRoll, setQuickRoll] = useState('');
  const [quickStatus, setQuickStatus] = useState('cash'); // cash | card | unpaid
  const [quickSaving, setQuickSaving] = useState(false);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [selectedRollOption, setSelectedRollOption] = useState('');
  const [form, setForm] = useState({ ...EMPTY_FORM, amountDue: defaultFee, amountPaid: defaultFee });
  const [saving, setSaving] = useState(false);

  const rollOptions = useMemo(() => {
    if (studentsCatalog && studentsCatalog.length > 0) return studentsCatalog;
    return members
      .filter((m) => m.rollNumber)
      .map((m) => ({
        memberNumber: m.memberNumber,
        rollNumber: m.rollNumber,
        name: m.name,
      }));
  }, [studentsCatalog, members]);

  const quickMatchedStudent = useMemo(() => {
    if (!quickRoll) return null;
    const member = members.find((m) => m.rollNumber === quickRoll);
    if (member) return member;
    const cat = rollOptions.find((s) => s.rollNumber === quickRoll);
    return cat ? { ...cat, paid: false, amountDue: defaultFee } : null;
  }, [quickRoll, members, rollOptions, defaultFee]);

  const groups = useMemo(() => {
    const set = new Set(members.map((m) => m.group || 'Regular'));
    return ['all', ...Array.from(set).sort()];
  }, [members]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (statusFilter === 'paid' && !m.paid) return false;
      if (statusFilter === 'unpaid' && m.paid) return false;
      if (statusFilter === 'cash' && !(m.paid && m.paymentMethod === 'cash')) return false;
      if (statusFilter === 'card' && !(m.paid && m.paymentMethod === 'card')) return false;
      if (groupFilter !== 'all' && (m.group || 'Regular') !== groupFilter) return false;

      if (!q) return true;
      return (
        String(m.memberNumber || '').includes(q) ||
        (m.rollNumber || '').toLowerCase().includes(q) ||
        (m.name || '').toLowerCase().includes(q) ||
        (m.phone || '').toLowerCase().includes(q) ||
        (m.group || '').toLowerCase().includes(q) ||
        (m.notes || '').toLowerCase().includes(q)
      );
    });
  }, [members, search, statusFilter, groupFilter]);

  async function handleQuickRecordPayment(e) {
    e.preventDefault();
    if (!quickRoll) return;
    setQuickSaving(true);
    const isPaid = quickStatus !== 'unpaid';
    const method = isPaid ? quickStatus : null;

    try {
      const existing = members.find((m) => m.rollNumber === quickRoll);
      if (existing) {
        const res = await api.patch(`/members/${existing._id}`, {
          paid: isPaid,
          paymentMethod: method,
          amountPaid: isPaid ? existing.amountDue ?? defaultFee : 0,
        });
        onDataUpdated({
          memberUpdate: res.member,
          memberSummary: res.memberSummary,
          expenseSummary: res.expenseSummary,
        });
        notify(
          isPaid
            ? `${existing.rollNumber} (${existing.name}) marked Paid via ${method.toUpperCase()}`
            : `${existing.rollNumber} (${existing.name}) marked Not Paid`,
          'success'
        );
      } else {
        const cat = rollOptions.find((s) => s.rollNumber === quickRoll);
        if (!cat) return;
        const res = await api.post('/members', {
          rollNumber: cat.rollNumber,
          name: cat.name,
          group: cat.rollNumber.startsWith('LE') ? 'Lateral Entry' : 'Regular',
          amountDue: cat.amountDue ?? defaultFee,
          paid: isPaid,
          paymentMethod: method,
          amountPaid: isPaid ? cat.amountDue ?? defaultFee : 0,
        });
        onDataUpdated({
          memberAdd: res.member,
          memberSummary: res.memberSummary,
          expenseSummary: res.expenseSummary,
        });
        notify(
          isPaid
            ? `${cat.rollNumber} added & marked Paid via ${method.toUpperCase()}`
            : `${cat.rollNumber} added as Not Paid`,
          'success'
        );
      }
      setQuickRoll('');
    } catch (err) {
      notify(err.message || 'Could not update payment', 'error');
    } finally {
      setQuickSaving(false);
    }
  }

  function openAddModal() {
    setEditingMember(null);
    const firstUnpaid = members.find((m) => !m.paid && m.rollNumber);
    if (firstUnpaid) {
      setSelectedRollOption(firstUnpaid.rollNumber);
      setForm({
        rollNumber: firstUnpaid.rollNumber,
        name: firstUnpaid.name,
        phone: firstUnpaid.phone || '',
        group: firstUnpaid.group || 'Regular',
        amountDue: firstUnpaid.amountDue ?? defaultFee,
        paid: true,
        paymentMethod: 'cash',
        amountPaid: firstUnpaid.amountDue ?? defaultFee,
        notes: firstUnpaid.notes || '',
      });
    } else {
      setSelectedRollOption('__custom__');
      setForm({
        ...EMPTY_FORM,
        amountDue: defaultFee,
        amountPaid: defaultFee,
      });
    }
    setModalOpen(true);
  }

  function handleModalRollSelect(value) {
    setSelectedRollOption(value);
    if (value === '__custom__') {
      setForm((prev) => ({
        ...prev,
        rollNumber: '',
        name: '',
        group: 'Regular',
      }));
      return;
    }

    const existing = members.find((m) => m.rollNumber === value);
    if (existing) {
      setForm({
        rollNumber: existing.rollNumber,
        name: existing.name,
        phone: existing.phone || '',
        group: existing.group || 'Regular',
        amountDue: existing.amountDue ?? defaultFee,
        paid: true,
        paymentMethod: existing.paymentMethod || 'cash',
        amountPaid: existing.amountDue ?? defaultFee,
        notes: existing.notes || '',
      });
      return;
    }

    const cat = rollOptions.find((s) => s.rollNumber === value);
    if (cat) {
      const fee = cat.amountDue ?? defaultFee;
      setForm((prev) => ({
        ...prev,
        rollNumber: cat.rollNumber,
        name: cat.name,
        group: cat.rollNumber.startsWith('LE') ? 'Lateral Entry' : 'Regular',
        amountDue: fee,
        amountPaid: fee,
      }));
    }
  }

  function openEditModal(member) {
    setEditingMember(member);
    setSelectedRollOption(member.rollNumber || '__custom__');
    setForm({
      rollNumber: member.rollNumber || '',
      name: member.name || '',
      phone: member.phone || '',
      group: member.group || 'Regular',
      amountDue: member.amountDue ?? defaultFee,
      paid: Boolean(member.paid),
      paymentMethod: member.paymentMethod || 'cash',
      amountPaid: member.paid ? member.amountPaid : member.amountDue ?? defaultFee,
      notes: member.notes || '',
    });
    setModalOpen(true);
  }

  async function handleSaveMember(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        rollNumber: form.rollNumber.trim(),
        name: form.name.trim(),
        phone: form.phone.trim(),
        group: form.group.trim() || 'Regular',
        amountDue: Number(form.amountDue),
        paid: Boolean(form.paid),
        paymentMethod: form.paid ? form.paymentMethod : null,
        amountPaid: form.paid ? Number(form.amountPaid || form.amountDue) : 0,
        notes: form.notes.trim(),
      };

      const matchedExisting =
        editingMember ||
        (selectedRollOption !== '__custom__' && payload.rollNumber
          ? members.find((m) => m.rollNumber === payload.rollNumber)
          : null);

      if (matchedExisting) {
        const res = await api.patch(`/members/${matchedExisting._id}`, payload);
        onDataUpdated({
          memberUpdate: res.member,
          memberSummary: res.memberSummary,
          expenseSummary: res.expenseSummary,
        });
        notify(`Updated ${res.member.rollNumber || ''} ${res.member.name}`, 'success');
      } else {
        const res = await api.post('/members', payload);
        onDataUpdated({
          memberAdd: res.member,
          memberSummary: res.memberSummary,
          expenseSummary: res.expenseSummary,
        });
        notify(`Added ${res.member.rollNumber || ''} ${res.member.name}`, 'success');
      }
      setModalOpen(false);
    } catch (err) {
      notify(err.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteMember(member) {
    if (!window.confirm(`Remove "${member.rollNumber ? `${member.rollNumber} - ` : ''}${member.name}"?`)) {
      return;
    }
    setBusyId(member._id);
    try {
      const res = await api.del(`/members/${member._id}`);
      onDataUpdated({
        memberDeleteId: member._id,
        memberSummary: res.memberSummary,
        expenseSummary: res.expenseSummary,
      });
      notify(`Removed ${member.name}`, 'success');
    } catch (err) {
      notify(err.message || 'Delete failed', 'error');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Students &amp; Payment Tracker
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            All {memberSummary.totalMembers} students · {formatMoney(defaultFee, currency)} per person via Cash or Card
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-4 py-3 shadow-sm transition shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add / Record Who Gave
        </button>
      </div>

      {/* Top 5 Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="relative overflow-hidden bg-white border border-emerald-100 rounded-2xl p-3.5 sm:p-5 shadow-sm">
          <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-600" />
          <div className="flex items-center justify-between mb-1.5 sm:mb-2">
            <span className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wide">
              Total Received
            </span>
            <CheckCircle2 className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-emerald-600 shrink-0" />
          </div>
          <div className="text-lg sm:text-2xl font-extrabold font-mono text-emerald-700">
            {formatMoney(memberSummary.totalReceived, currency)}
          </div>
          <div className="text-[11px] sm:text-xs text-slate-500 mt-1">
            Target: {formatMoney(memberSummary.totalExpected, currency)} ({memberSummary.collectionPercent}%)
          </div>
        </div>

        <div className="relative overflow-hidden bg-white border border-emerald-100 rounded-2xl p-3.5 sm:p-5 shadow-sm">
          <div className="absolute top-0 left-0 right-0 h-1 bg-teal-600" />
          <div className="flex items-center justify-between mb-1.5 sm:mb-2">
            <span className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wide">
              In Cash
            </span>
            <Banknote className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-teal-600 shrink-0" />
          </div>
          <div className="text-lg sm:text-2xl font-extrabold font-mono text-teal-700">
            {formatMoney(memberSummary.cashReceived, currency)}
          </div>
          <div className="text-[11px] sm:text-xs text-slate-500 mt-1">{memberSummary.cashCount} student(s)</div>
        </div>

        <div className="relative overflow-hidden bg-white border border-emerald-100 rounded-2xl p-3.5 sm:p-5 shadow-sm">
          <div className="absolute top-0 left-0 right-0 h-1 bg-blue-600" />
          <div className="flex items-center justify-between mb-1.5 sm:mb-2">
            <span className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wide">
              In Card
            </span>
            <CreditCard className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-blue-600 shrink-0" />
          </div>
          <div className="text-lg sm:text-2xl font-extrabold font-mono text-blue-700">
            {formatMoney(memberSummary.cardReceived, currency)}
          </div>
          <div className="text-[11px] sm:text-xs text-slate-500 mt-1">{memberSummary.cardCount} student(s)</div>
        </div>

        <div className="relative overflow-hidden bg-white border border-orange-100 rounded-2xl p-3.5 sm:p-5 shadow-sm">
          <div className="absolute top-0 left-0 right-0 h-1 bg-orange-500" />
          <div className="flex items-center justify-between mb-1.5 sm:mb-2">
            <span className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wide">
              Still To Pay
            </span>
            <Clock className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-orange-600 shrink-0" />
          </div>
          <div className="text-lg sm:text-2xl font-extrabold font-mono text-orange-600">
            {formatMoney(memberSummary.pendingAmount, currency)}
          </div>
          <div className="text-[11px] sm:text-xs text-slate-500 mt-1">{memberSummary.unpaidCount} unpaid</div>
        </div>

        <div className="relative overflow-hidden bg-white border border-emerald-100 rounded-2xl p-3.5 sm:p-5 shadow-sm col-span-2 lg:col-span-1">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-600 to-orange-500" />
          <div className="flex items-center justify-between mb-1.5 sm:mb-2">
            <span className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wide">
              How Many Paid
            </span>
            <UserCheck className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-emerald-600 shrink-0" />
          </div>
          <div className="text-lg sm:text-2xl font-extrabold font-mono text-slate-900">
            {memberSummary.paidCount}{' '}
            <span className="text-sm font-semibold text-slate-400">/ {memberSummary.totalMembers}</span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-2.5">
            <div
              className="h-full bg-gradient-to-r from-emerald-600 to-orange-500 rounded-full transition-all duration-300"
              style={{ width: `${memberSummary.collectionPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Quick "Who Gave" Roll-Number-Only Dropdown Card (Only Place to Change Payment Status) */}
      <form
        onSubmit={handleQuickRecordPayment}
        className="bg-gradient-to-r from-emerald-50/90 via-white to-orange-50/80 border border-emerald-200 rounded-2xl p-4 sm:p-5 shadow-sm"
      >
        <div className="flex flex-col lg:flex-row lg:items-end gap-3.5">
          <div className="flex-1 min-w-0">
            <label
              htmlFor="quick-roll-select"
              className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-800 mb-1.5"
            >
              <Hash className="w-3.5 h-3.5" />
              Record / Update Who Gave (Roll No. Dropdown Only)
            </label>
            <select
              id="quick-roll-select"
              value={quickRoll}
              onChange={(e) => setQuickRoll(e.target.value)}
              className="w-full rounded-xl border border-emerald-300 bg-white px-3.5 py-2.5 text-sm font-mono font-bold text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
            >
              <option value="">-- Select Roll Number --</option>
              {rollOptions.map((s) => (
                <option key={s.rollNumber} value={s.rollNumber}>
                  {s.rollNumber}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:w-64">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
              Payment Status &amp; Method
            </label>
            <div className="grid grid-cols-3 bg-white border border-slate-200 rounded-xl p-1 gap-1">
              <button
                type="button"
                onClick={() => setQuickStatus('cash')}
                className={`py-2 px-2.5 rounded-lg text-xs font-bold transition ${
                  quickStatus === 'cash'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                Cash
              </button>
              <button
                type="button"
                onClick={() => setQuickStatus('card')}
                className={`py-2 px-2.5 rounded-lg text-xs font-bold transition ${
                  quickStatus === 'card'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                Card
              </button>
              <button
                type="button"
                onClick={() => setQuickStatus('unpaid')}
                className={`py-2 px-2.5 rounded-lg text-xs font-bold transition ${
                  quickStatus === 'unpaid'
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                Not Paid
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={!quickRoll || quickSaving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm px-5 py-2.5 shadow-sm transition shrink-0"
          >
            <CheckCircle2 className="w-4 h-4" />
            {quickSaving ? 'Saving...' : 'Update Payment'}
          </button>
        </div>

        {quickMatchedStudent && (
          <div className="mt-3 pt-3 border-t border-emerald-200/70 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="font-semibold text-slate-700">
              Selected Student:{' '}
              <span className="font-extrabold text-slate-900">{quickMatchedStudent.name}</span>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                quickMatchedStudent.paid
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-orange-100 text-orange-700'
              }`}
            >
              {quickMatchedStudent.paid
                ? `Currently Paid (${quickMatchedStudent.paymentMethod?.toUpperCase()})`
                : `Not Paid Yet · Due ${formatMoney(quickMatchedStudent.amountDue ?? defaultFee, currency)}`}
            </span>
          </div>
        )}
      </form>

      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-emerald-100 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: `All (${members.length})` },
            { id: 'paid', label: `Paid (${memberSummary.paidCount})` },
            { id: 'unpaid', label: `Not Paid (${memberSummary.unpaidCount})` },
            { id: 'cash', label: `Cash (${memberSummary.cashCount})` },
            { id: 'card', label: `Card (${memberSummary.cardCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                statusFilter === tab.id
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
          <select
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 focus:border-emerald-600 focus:outline-none"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            aria-label="Filter by group"
          >
            {groups.map((g) => (
              <option key={g} value={g}>
                {g === 'all' ? 'All Groups' : g}
              </option>
            ))}
          </select>

          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
              placeholder="Search roll no, name, notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Desktop & Laptop Table (Read-Only Status Display; Changes Happen Above) */}
      <div className="hidden md:block bg-white border border-emerald-100 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4">S.No</th>
                <th className="py-3.5 px-3">Roll No.</th>
                <th className="py-3.5 px-3">Student Name</th>
                <th className="py-3.5 px-3">Fee</th>
                <th className="py-3.5 px-3">Status &amp; Method</th>
                <th className="py-3.5 px-3">Paid Amount</th>
                {isSuperadmin && <th className="py-3.5 px-4 text-right">Admin Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan={isSuperadmin ? 7 : 6} className="py-10 text-center text-slate-400">
                    <Users className="w-6 h-6 mx-auto mb-2 opacity-60" />
                    No students match your search or filter.
                  </td>
                </tr>
              ) : (
                filteredMembers.map((member) => {
                  const isBusy = busyId === member._id;
                  return (
                    <tr key={member._id} className="hover:bg-emerald-50/30 transition">
                      <td className="py-3 px-4 font-mono text-xs font-bold text-slate-400">
                        {String(member.memberNumber || '').padStart(2, '0')}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-mono text-xs font-bold">
                          {member.rollNumber || '—'}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">{member.name}</div>
                        <div className="text-xs text-slate-400">
                          {member.group || 'Regular'}
                          {member.phone ? ` · ${member.phone}` : ''}
                          {member.notes ? ` · ${member.notes}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono font-semibold text-slate-700 whitespace-nowrap">
                        {formatMoney(member.amountDue, currency)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {member.paid ? (
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                              member.paymentMethod === 'card'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {member.paymentMethod === 'card' ? 'Paid · Card' : 'Paid · Cash'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-3 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-bold">
                            Not Paid
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {member.paid ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-xs font-bold">
                            {formatMoney(member.amountPaid, currency)}
                          </span>
                        ) : (
                          <span className="font-mono text-xs text-slate-400 font-semibold">
                            {formatMoney(0, currency)}
                          </span>
                        )}
                      </td>
                      {isSuperadmin && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEditModal(member)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 mr-1.5 transition"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Edit
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteMember(member)}
                            className="inline-flex items-center p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-100 transition"
                            aria-label={`Delete ${member.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Touch Card View (Read-Only Status Display; Changes Happen Above) */}
      <div className="md:hidden flex flex-col gap-3">
        {filteredMembers.map((member) => (
          <div
            key={member._id}
            className="bg-white border border-emerald-100 rounded-2xl p-4 shadow-sm space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-800">
                    {member.rollNumber || `#${member.memberNumber}`}
                  </span>
                  <span className="text-xs text-slate-400 font-semibold">
                    #{String(member.memberNumber || '').padStart(2, '0')}
                  </span>
                </div>
                <div className="font-extrabold text-sm text-slate-900 mt-1 leading-snug">
                  {member.name}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {member.group || 'Regular'} · Fee {formatMoney(member.amountDue, currency)}
                  {member.phone ? ` · ${member.phone}` : ''}
                </div>
              </div>

              {member.paid ? (
                <span
                  className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-bold font-mono ${
                    member.paymentMethod === 'card'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {member.paymentMethod === 'card' ? 'Card' : 'Cash'} ·{' '}
                  {formatMoney(member.amountPaid, currency)}
                </span>
              ) : (
                <span className="shrink-0 px-2.5 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-bold">
                  Not Paid
                </span>
              )}
            </div>

            {member.notes && <p className="text-xs text-slate-600">{member.notes}</p>}

            {isSuperadmin && (
              <div className="flex justify-end gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => openEditModal(member)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteMember(member)}
                  className="inline-flex items-center p-1.5 rounded-lg bg-red-50 text-red-600 border border-red-100"
                  aria-label={`Delete ${member.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Add / Edit Modal with Roll-No-Only Dropdown */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-100 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editingMember
                  ? `Edit ${editingMember.rollNumber || editingMember.name}`
                  : 'Record / Add Student Payment'}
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

            <form onSubmit={handleSaveMember} className="flex flex-col overflow-hidden">
              <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
                {!editingMember && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-emerald-700 mb-1.5">
                      Select Who Gave (Roll No. Only)
                    </label>
                    <select
                      className="w-full rounded-xl border border-emerald-300 bg-emerald-50/40 px-3.5 py-2.5 text-sm font-mono font-bold text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
                      value={selectedRollOption}
                      onChange={(e) => handleModalRollSelect(e.target.value)}
                    >
                      {rollOptions.map((s) => (
                        <option key={s.rollNumber} value={s.rollNumber}>
                          {s.rollNumber}
                        </option>
                      ))}
                      <option value="__custom__">+ Other / Custom Student</option>
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Roll Number</label>
                    <input
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono font-semibold text-slate-900 focus:border-emerald-600 focus:outline-none"
                      value={form.rollNumber}
                      onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
                      placeholder="e.g. 238W1A1266"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Group</label>
                    <input
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                      value={form.group}
                      onChange={(e) => setForm({ ...form, group: e.target.value })}
                      placeholder="Regular / Lateral Entry"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Student Name *</label>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:outline-none"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Student full name"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Phone / Contact</label>
                    <input
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="Optional mobile"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Amount Due ({currency})
                    </label>
                    <input
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:border-emerald-600 focus:outline-none"
                      type="number"
                      min="0"
                      step="any"
                      required
                      value={form.amountDue}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          amountDue: e.target.value,
                          amountPaid: form.paid ? e.target.value : form.amountPaid,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Payment Status</label>
                    <select
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:outline-none"
                      value={form.paid ? 'paid' : 'unpaid'}
                      onChange={(e) => {
                        const isPaid = e.target.value === 'paid';
                        setForm({
                          ...form,
                          paid: isPaid,
                          amountPaid: isPaid ? form.amountPaid || form.amountDue : 0,
                        });
                      }}
                    >
                      <option value="paid">Paid</option>
                      <option value="unpaid">Not Paid</option>
                    </select>
                  </div>

                  {form.paid && (
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">Method (Cash / Card)</label>
                      <select
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:outline-none"
                        value={form.paymentMethod}
                        onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                      >
                        <option value="cash">Cash</option>
                        <option value="card">Card</option>
                      </select>
                    </div>
                  )}
                </div>

                {form.paid && (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Amount Paid ({currency})
                    </label>
                    <input
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono font-bold text-emerald-700 focus:border-emerald-600 focus:outline-none"
                      type="number"
                      min="0"
                      step="any"
                      value={form.amountPaid}
                      onChange={(e) => setForm({ ...form, amountPaid: e.target.value })}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Notes</label>
                  <textarea
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Optional receipt ref or note..."
                  />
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
                  {saving ? 'Saving...' : 'Save Student Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
