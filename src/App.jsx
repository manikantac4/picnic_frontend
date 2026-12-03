import { useCallback, useEffect, useState } from 'react';
import { api, ensureCsrfToken } from './api/client';
import AppLayout from './components/AppLayout';
import LoginScreen from './components/LoginScreen';
import TopFinanceBar from './components/TopFinanceBar';
import MembersPage from './pages/MembersPage';
import OverviewPage from './pages/OverviewPage';
import PlanningExpensesPage from './pages/PlanningExpensesPage';
import SecuritySettingsPage from './pages/SecuritySettingsPage';

export default function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [admin, setAdmin] = useState(null);
  const [activeTab, setActiveTab] = useState('members');

  const [settings, setSettings] = useState(null);
  const [members, setMembers] = useState([]);
  const [studentsCatalog, setStudentsCatalog] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [memberSummary, setMemberSummary] = useState(null);
  const [expenseSummary, setExpenseSummary] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);

  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let mounted = true;
    async function bootstrap() {
      try {
        await ensureCsrfToken();
        const me = await api.get('/auth/me');
        if (mounted) setAdmin(me.admin);
      } catch {
        if (mounted) setAdmin(null);
      } finally {
        if (mounted) setAuthChecked(true);
      }
    }
    bootstrap();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!admin) return undefined;
    let active = true;
    Promise.all([api.get('/members'), api.get('/expenses'), api.get('/dashboard/summary')])
      .then(([membersRes, expensesRes, summaryRes]) => {
        if (!active) return;
        setMembers(membersRes.members || []);
        setStudentsCatalog(membersRes.studentsCatalog || []);
        setExpenses(expensesRes.expenses || []);
        setSettings(summaryRes.settings || membersRes.settings);
        setMemberSummary(summaryRes.memberSummary);
        setExpenseSummary(summaryRes.expenseSummary);
        setRecentLogs(summaryRes.recentLogs || []);
      })
      .catch((err) => {
        if (active) notify(err.message || 'Failed to load dashboard data', 'error');
      });
    return () => {
      active = false;
    };
  }, [admin, notify]);

  async function handleLogout() {
    try {
      await api.post('/auth/logout', {});
    } catch {
      // ignore
    }
    setAdmin(null);
    setMembers([]);
    setExpenses([]);
  }

  function handleDataUpdated(patch) {
    if (patch.memberSummary) setMemberSummary(patch.memberSummary);
    if (patch.expenseSummary) setExpenseSummary(patch.expenseSummary);
    if (patch.settings) setSettings(patch.settings);

    if (patch.membersReplace) {
      setMembers(patch.membersReplace);
    }
    if (patch.memberAdd) {
      setMembers((prev) => [...prev, patch.memberAdd]);
    }
    if (patch.memberUpdate) {
      setMembers((prev) => prev.map((m) => (m._id === patch.memberUpdate._id ? patch.memberUpdate : m)));
    }
    if (patch.memberDeleteId) {
      setMembers((prev) => prev.filter((m) => m._id !== patch.memberDeleteId));
    }

    if (patch.expenseAdd) {
      setExpenses((prev) => [patch.expenseAdd, ...prev]);
    }
    if (patch.expenseUpdate) {
      setExpenses((prev) => prev.map((e) => (e._id === patch.expenseUpdate._id ? patch.expenseUpdate : e)));
    }
    if (patch.expenseDeleteId) {
      setExpenses((prev) => prev.filter((e) => e._id !== patch.expenseDeleteId));
    }
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f9f5]">
        <div className="font-bold text-emerald-700 text-sm">Initializing secure session...</div>
      </div>
    );
  }

  if (!admin) {
    return <LoginScreen onSuccess={(loggedAdmin) => setAdmin(loggedAdmin)} />;
  }

  return (
    <AppLayout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      admin={admin}
      settings={settings}
      memberSummary={memberSummary}
      onLogout={handleLogout}
    >
      <TopFinanceBar
        memberSummary={memberSummary}
        expenseSummary={expenseSummary}
        currency={settings?.currencySymbol || '₹'}
      />

      {!memberSummary ? (
        <div className="bg-white border border-emerald-100 rounded-2xl p-8 text-center text-slate-400">
          Loading picnic ledger...
        </div>
      ) : (
        <>
          {activeTab === 'overview' && expenseSummary && (
            <OverviewPage
              admin={admin}
              settings={settings}
              memberSummary={memberSummary}
              expenseSummary={expenseSummary}
              recentLogs={recentLogs}
              onNavigate={setActiveTab}
              notify={notify}
            />
          )}

          {activeTab === 'members' && (
            <MembersPage
              admin={admin}
              members={members}
              studentsCatalog={studentsCatalog}
              memberSummary={memberSummary}
              settings={settings}
              onDataUpdated={handleDataUpdated}
              notify={notify}
            />
          )}

          {activeTab === 'expenses' && expenseSummary && (
            <PlanningExpensesPage
              expenses={expenses}
              memberSummary={memberSummary}
              expenseSummary={expenseSummary}
              settings={settings}
              onDataUpdated={handleDataUpdated}
              notify={notify}
            />
          )}

          {activeTab === 'security' && admin?.role === 'superadmin' && (
            <SecuritySettingsPage
              admin={admin}
              settings={settings}
              onSettingsUpdated={handleDataUpdated}
              onAdminUpdated={setAdmin}
              notify={notify}
            />
          )}
        </>
      )}

      {toast && (
        <div
          role="status"
          className={`fixed right-5 bottom-20 lg:bottom-6 z-120 px-4 py-3 rounded-xl font-bold text-xs sm:text-sm text-white shadow-xl ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-emerald-700'
          }`}
        >
          {toast.message}
        </div>
      )}
    </AppLayout>
  );
}
