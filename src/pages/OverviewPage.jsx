import {
  ArrowRight,
  Banknote,
  Bus,
  Calendar,
  CreditCard,
  Download,
  MapPin,
  Package,
  Printer,
  ShieldCheck,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { api, formatMoney } from '../api/client';

export default function OverviewPage({
  admin,
  settings,
  memberSummary,
  expenseSummary,
  recentLogs,
  onNavigate,
  notify,
}) {
  const isSuperadmin = admin?.role === 'superadmin';
  const currency = settings?.currencySymbol || '₹';
  const amountLeft = expenseSummary.amountLeft ?? 0;
  const isOver = amountLeft < 0;

  const food = expenseSummary.byCategory?.food || { spentTotal: 0, plannedTotal: 0, budgetCap: 0 };
  const transport = expenseSummary.byCategory?.transport || { spentTotal: 0, plannedTotal: 0, budgetCap: 0 };
  const things = expenseSummary.byCategory?.things || { spentTotal: 0, plannedTotal: 0, budgetCap: 0 };

  async function handleExportCsv() {
    try {
      const csv = await api.get('/dashboard/export/csv');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'picnic-ledger-report.csv';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      notify('Exported CSV report', 'success');
    } catch (err) {
      notify(err.message || 'Export failed', 'error');
    }
  }

  const cashShare =
    memberSummary.totalReceived > 0
      ? Math.round((memberSummary.cashReceived / memberSummary.totalReceived) * 100)
      : 0;
  const cardShare = memberSummary.totalReceived > 0 ? Math.max(0, 100 - cashShare) : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            {settings?.eventName || 'Picnic Party Dashboard'}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500 mt-1.5">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-emerald-600" /> {settings?.eventDate || 'Upcoming'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-orange-500" /> {settings?.location || 'Picnic Venue'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 no-print">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm px-4 py-2.5 shadow-xs transition"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm px-4 py-2.5 shadow-xs transition"
          >
            <Printer className="w-4 h-4" /> Print Summary
          </button>
        </div>
      </div>

      {/* Hero Balance + Collection Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <div
          className={`rounded-2xl border p-5 sm:p-6 shadow-sm ${
            isOver
              ? 'bg-gradient-to-br from-red-50 to-white border-red-200'
              : 'bg-gradient-to-br from-emerald-50 via-white to-orange-50 border-emerald-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
              <Wallet className="w-3.5 h-3.5" /> Final Net Balance Left With Me
            </span>
            <span className="text-xs font-semibold text-slate-400">Received − Spent</span>
          </div>

          <div
            className={`text-3xl sm:text-4xl font-black font-mono tracking-tight mb-3 ${
              isOver ? 'text-red-600' : 'text-emerald-800'
            }`}
          >
            {formatMoney(amountLeft, currency)}
          </div>

          <div className="flex flex-wrap gap-2 mb-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
              <Banknote className="w-3.5 h-3.5" /> Cash Left: {formatMoney(expenseSummary.cashLeft, currency)}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">
              <CreditCard className="w-3.5 h-3.5" /> Card Left: {formatMoney(expenseSummary.cardLeft, currency)}
            </span>
          </div>

          <div className="flex flex-wrap gap-2.5 no-print">
            <button
              type="button"
              onClick={() => onNavigate('members')}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-4 py-2.5 transition"
            >
              Manage 60 Students <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm px-4 py-2.5 transition"
            >
              Add Food / Transport / Things <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Collection Breakdown Card */}
        <div className="bg-white border border-emerald-100 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <h2 className="text-base font-extrabold text-slate-900">Student Collection Progress</h2>
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                {memberSummary.paidCount} / {memberSummary.totalMembers} Paid ({memberSummary.collectionPercent}%)
              </span>
            </div>

            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden mb-4">
              <div
                className="h-full bg-gradient-to-r from-emerald-600 to-orange-500 rounded-full transition-all duration-300"
                style={{ width: `${memberSummary.collectionPercent}%` }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-100">
                <div className="text-xs font-bold text-emerald-800">Cash ({cashShare}%)</div>
                <div className="font-mono text-lg font-extrabold text-slate-900 mt-0.5">
                  {formatMoney(memberSummary.cashReceived, currency)}
                </div>
                <div className="text-xs text-slate-500">{memberSummary.cashCount} students</div>
              </div>

              <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-100">
                <div className="text-xs font-bold text-blue-700">Card ({cardShare}%)</div>
                <div className="font-mono text-lg font-extrabold text-slate-900 mt-0.5">
                  {formatMoney(memberSummary.cardReceived, currency)}
                </div>
                <div className="text-xs text-slate-500">{memberSummary.cardCount} students</div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-sm text-slate-600">
            <span>Still To Collect ({memberSummary.unpaidCount} unpaid):</span>
            <strong className="font-mono text-orange-600">
              {formatMoney(memberSummary.pendingAmount, currency)}
            </strong>
          </div>
        </div>
      </div>

      {/* 3 Categories Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            id: 'food',
            title: 'Food Expenses',
            icon: UtensilsCrossed,
            barColor: 'bg-emerald-600',
            textColor: 'text-emerald-700',
            iconBg: 'bg-white border border-slate-200 text-emerald-600',
            data: food,
          },
          {
            id: 'transport',
            title: 'Transport Expenses',
            icon: Bus,
            barColor: 'bg-orange-500',
            textColor: 'text-orange-600',
            iconBg: 'bg-white border border-slate-200 text-orange-600',
            data: transport,
          },
          {
            id: 'things',
            title: 'Things & Supplies',
            icon: Package,
            barColor: 'bg-blue-600',
            textColor: 'text-blue-700',
            iconBg: 'bg-white border border-slate-200 text-blue-600',
            data: things,
          },
        ].map((cat) => {
          const Icon = cat.icon;
          const cap = cat.data.budgetCap > 0 ? cat.data.budgetCap : cat.data.plannedTotal;
          const pct = cap > 0 ? Math.min(100, Math.round((cat.data.spentTotal / cap) * 100)) : 0;
          return (
            <div key={cat.id} className="bg-white border border-emerald-100 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${cat.iconBg}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-extrabold text-sm text-slate-900">{cat.title}</div>
                    <div className="text-xs text-slate-400">{cat.data.itemCount || 0} item(s)</div>
                  </div>
                </div>
                <span className={`font-mono font-extrabold text-base ${cat.textColor}`}>
                  {formatMoney(cat.data.spentTotal, currency)}
                </span>
              </div>

              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mb-2.5">
                <div className={`h-full rounded-full ${cat.barColor}`} style={{ width: `${pct}%` }} />
              </div>

              <div className="flex justify-between text-xs text-slate-500">
                <span>Planned: {formatMoney(cat.data.plannedTotal, currency)}</span>
                <span>Cap: {formatMoney(cap, currency)}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Audit Activity (Superadmin Only) */}
      {isSuperadmin && (
        <div className="bg-white border border-emerald-100 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <h2 className="text-base font-extrabold text-slate-900">Recent Secured Activity Log</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('security')}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 no-print"
            >
              Full Security Log
            </button>
          </div>

          {!recentLogs || recentLogs.length === 0 ? (
            <div className="text-sm text-slate-400">No activity logged yet.</div>
          ) : (
            <div className="space-y-2">
              {recentLogs.slice(0, 6).map((log) => (
                <div
                  key={log._id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs sm:text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-bold text-slate-700">
                      {log.action}
                    </span>
                    <span className="text-slate-700">{log.summary}</span>
                  </div>
                  <div className="text-xs text-slate-400 font-mono shrink-0">
                    @{log.adminUsername} · {new Date(log.createdAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
