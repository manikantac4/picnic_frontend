import {
  ClipboardList,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Trees,
  Users,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'members', label: 'Members & Pay', icon: Users },
  { id: 'expenses', label: 'Plan & Expenses', icon: ClipboardList },
  { id: 'security', label: 'Settings & Sec', icon: ShieldCheck, superadminOnly: true },
];

export default function AppLayout({
  activeTab,
  onTabChange,
  admin,
  settings,
  memberSummary,
  onLogout,
  children,
}) {
  const unpaidCount = memberSummary?.unpaidCount ?? 0;
  const isSuperadmin = admin?.role === 'superadmin';
  const visibleNavItems = NAV_ITEMS.filter((item) => !item.superadminOnly || isSuperadmin);

  return (
    <div className="min-h-screen flex bg-[#f4f9f5] text-slate-900">
      {/* Laptop & Desktop Sidebar */}
      <aside className="hidden lg:flex w-68 shrink-0 bg-white border-r border-emerald-100 flex-col justify-between px-4 py-6 sticky top-0 h-screen no-print">
        <div>
          <div className="flex items-center gap-3 px-2 pb-5 border-b border-slate-100">
            <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 text-emerald-700 flex items-center justify-center shadow-xs shrink-0">
              <Trees className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <p className="text-base font-extrabold text-slate-900 truncate tracking-tight">
                {settings?.eventName || 'Picnic Party'}
              </p>
              <p className="text-xs text-slate-500 font-medium truncate">
                {memberSummary?.totalMembers || 60} Students · {settings?.currencySymbol || '₹'}
                {settings?.perPersonFee || 500}/head
              </p>
            </div>
          </div>

          <nav className="flex flex-col gap-1.5 mt-5" aria-label="Main navigation">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold transition w-full text-left ${
                    isActive
                      ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 text-white shadow-md shadow-emerald-600/20'
                      : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                  }`}
                >
                  <Icon className="w-4.5 h-4.5 shrink-0" />
                  <span>{item.label}</span>
                  {item.id === 'members' && unpaidCount > 0 && (
                    <span
                      className={`ml-auto text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        isActive ? 'bg-white/20 text-white' : 'bg-orange-100 text-orange-700'
                      }`}
                    >
                      {unpaidCount} due
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-100 pt-4 space-y-3">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 text-slate-700 font-extrabold flex items-center justify-center text-sm shrink-0">
              {(admin?.displayName || admin?.username || 'A').slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-slate-900 truncate">
                {admin?.displayName || admin?.username}
              </div>
              <div className="text-xs text-slate-500 truncate">
                @{admin?.username} · {admin?.role}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm py-2.5 px-4 transition"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile & Tablet Top Bar */}
        <header className="lg:hidden sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-emerald-100 px-4 py-3 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-emerald-700 flex items-center justify-center shadow-xs shrink-0">
              <Trees className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-slate-900 truncate">
                {settings?.eventName || 'Picnic Party'}
              </div>
              <div className="text-xs text-slate-500 font-medium">
                {memberSummary?.paidCount || 0}/{memberSummary?.totalMembers || 60} Paid
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs px-3 py-2 transition shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </header>

        {/* Generous Responsive Padding for Mobile & Laptop */}
        <main className="w-full max-w-7xl mx-auto px-3.5 py-4 pb-24 sm:px-6 sm:py-6 lg:px-8 lg:py-8 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile & Tablet Bottom Tab Bar */}
      <nav
        className={`lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur border-t border-emerald-100 px-2 py-1.5 grid ${
          isSuperadmin ? 'grid-cols-4' : 'grid-cols-3'
        } gap-1 shadow-[0_-4px_18px_rgba(15,23,42,0.06)] no-print`}
        aria-label="Mobile navigation"
      >
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] transition ${
                isActive
                  ? 'bg-emerald-50 text-emerald-700 font-bold'
                  : 'text-slate-500 font-semibold hover:text-slate-800'
              }`}
            >
              <Icon className="w-4.5 h-4.5" />
              <span className="truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
