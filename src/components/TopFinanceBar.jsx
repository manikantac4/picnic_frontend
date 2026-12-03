import { ArrowDownLeft, ArrowUpRight, Users, Wallet } from 'lucide-react';
import { formatMoney } from '../api/client';

export default function TopFinanceBar({ memberSummary, expenseSummary, currency }) {
  if (!memberSummary || !expenseSummary) return null;

  const amountLeft = expenseSummary.amountLeft ?? 0;
  const isNegative = amountLeft < 0;

  return (
    <div className="bg-white border border-emerald-100 rounded-2xl p-3.5 sm:p-5 mb-4 sm:mb-5 lg:mb-6 shadow-sm grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
      <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
        <div
          className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 ${
            isNegative ? 'text-red-700' : 'text-emerald-700'
          }`}
        >
          <Wallet className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 truncate">
            Left With Me
          </div>
          <div
            className={`text-base sm:text-xl font-extrabold font-mono truncate ${
              isNegative ? 'text-red-600' : 'text-emerald-700'
            }`}
          >
            {formatMoney(amountLeft, currency)}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
        <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-white border border-slate-200 text-emerald-600 flex items-center justify-center shrink-0">
          <ArrowDownLeft className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 truncate">
            Received
          </div>
          <div className="text-base sm:text-xl font-extrabold font-mono text-slate-900 truncate">
            {formatMoney(memberSummary.totalReceived, currency)}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
        <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-white border border-slate-200 text-orange-600 flex items-center justify-center shrink-0">
          <ArrowUpRight className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 truncate">
            Total Spent
          </div>
          <div className="text-base sm:text-xl font-extrabold font-mono text-orange-600 truncate">
            {formatMoney(expenseSummary.totalSpent, currency)}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
        <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-white border border-slate-200 text-blue-600 flex items-center justify-center shrink-0">
          <Users className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 truncate">
            Students Paid
          </div>
          <div className="text-base sm:text-xl font-extrabold font-mono text-slate-900 truncate">
            {memberSummary.paidCount}/{memberSummary.totalMembers} Paid
          </div>
        </div>
      </div>
    </div>
  );
}
