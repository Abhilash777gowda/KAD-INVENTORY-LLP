import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { InventoryProvider, useInventory } from './context/InventoryContext';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import ItemFormModal from './components/ItemFormModal';
import ItemDetailDrawer from './components/ItemDetailDrawer';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import InventoryList from './pages/InventoryList';
const ExcelImporterModal = lazy(() => import('./components/ExcelImporterModal'));
import { getActiveSupabaseClient } from './lib/supabase';

function MainApp() {
  const { setCurrentUser, deleteItem, loadInventoryFromSupabase } = useInventory();
  const [session, setSession] = useState(null);
  const [accountRole, setAccountRole] = useState('employee');
  const [isLoading, setIsLoading] = useState(true);
  const [isInventoryLoading, setIsInventoryLoading] = useState(false);
  const [inventoryLoadError, setInventoryLoadError] = useState('');
  const [authMode, setAuthMode] = useState(
    window.location.pathname === '/admin-login'
      ? 'admin'
      : window.location.pathname === '/register'
        ? 'register'
        : 'login'
  );
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [itemFormState, setItemFormState] = useState({ isOpen: false, item: null });
  const [itemDetailState, setItemDetailState] = useState({ isOpen: false, item: null });
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  useEffect(() => {
    const client = getActiveSupabaseClient();
    if (!client) {
      setIsLoading(false);
      return undefined;
    }

    const restoreSession = async () => {
      try {
        const { data, error } = await client.auth.getSession();
        if (error) throw error;
        setSession(data.session);
        if (data.session?.user) {
          const { data: profile, error: profileError } = await client
            .from('profiles')
            .select('role')
            .eq('id', data.session.user.id)
            .maybeSingle();
          if (profileError) {
            console.error('Unable to load the account role:', profileError);
          } else {
            setAccountRole(profile?.role || data.session.user.user_metadata?.role || 'employee');
          }
        }
      } catch (error) {
        console.error('Unable to restore the Supabase session:', error);
      } finally {
        setIsLoading(false);
      }
    };
    restoreSession();

    const { data: authListener } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) setAccountRole('employee');
    });

    return () => authListener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      setAuthMode(path === '/admin-login' ? 'admin' : path === '/register' ? 'register' : 'login');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const user = session?.user;
    setCurrentUser(user ? {
      id: user.id,
      name: user.user_metadata?.full_name || user.email || 'Employee',
      email: user.email || '',
      role: accountRole === 'super_admin' ? 'Administrator' : 'Employee'
    } : null);
  }, [session, accountRole, setCurrentUser]);

  const refreshInventory = useCallback(async () => {
    if (!session) return;
    setIsInventoryLoading(true);
    setInventoryLoadError('');
    try {
      await loadInventoryFromSupabase();
    } catch (error) {
      console.error('Unable to load shared inventory:', error);
      setInventoryLoadError(error.message || 'Unable to load shared inventory.');
    } finally {
      setIsInventoryLoading(false);
    }
  }, [session, loadInventoryFromSupabase]);

  useEffect(() => {
    if (session) {
      refreshInventory();
    } else {
      setIsInventoryLoading(false);
      setInventoryLoadError('');
    }
  }, [session, refreshInventory]);

  const updateAuthMode = (mode) => {
    const paths = { login: '/login', register: '/register', admin: '/admin-login' };
    window.history.pushState({}, '', paths[mode]);
    setAuthMode(mode);
  };

  const handleSignOut = async () => {
    const client = getActiveSupabaseClient();
    if (!client) throw new Error('Supabase is not configured. Sign out could not be completed.');
    const { error } = await client.auth.signOut();
    if (error) throw error;
    setSession(null);
    setAccountRole('employee');
    updateAuthMode('login');
  };

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Checking your session…</div>;
  }

  if (!session) {
    return (
      <AuthPage
        mode={authMode}
        onModeChange={updateAuthMode}
        onAuthenticated={(nextSession, role) => {
          setSession(nextSession);
          setAccountRole(role);
        }}
      />
    );
  }

  if (isInventoryLoading) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Loading shared inventory…</div>;
  }
  if (inventoryLoadError) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 text-center">
        <p role="alert" className="text-sm text-rose-700">{inventoryLoadError}</p>
        <button onClick={refreshInventory} className="px-4 py-2 rounded-lg bg-[#143817] text-white text-sm font-semibold">Retry loading inventory</button>
      </div>
    );
  }

  const handleOpenAddItem = () => setItemFormState({ isOpen: true, item: null });
  const handleOpenEditItem = (item) => setItemFormState({ isOpen: true, item });
  const handleOpenItemDetail = (item) => setItemDetailState({ isOpen: true, item });

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row antialiased">
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
        onSignOut={handleSignOut}
      />

      <div className="flex-1 lg:pl-72 flex flex-col min-w-0">
        <Header
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          setIsMobileOpen={setIsMobileOpen}
          onOpenAddItemModal={handleOpenAddItem}
          onRefreshInventory={refreshInventory}
          globalSearch={globalSearch}
          setGlobalSearch={setGlobalSearch}
        />
        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">
          {currentTab === 'dashboard' && (
            <Dashboard
              setCurrentTab={setCurrentTab}
              onOpenAddItemModal={handleOpenAddItem}
              onSelectItem={handleOpenItemDetail}
            />
          )}
          {currentTab === 'inventory' && (
            <InventoryList
              onOpenAddItemModal={handleOpenAddItem}
              onOpenImportModal={() => setIsImportModalOpen(true)}
              onEditItem={handleOpenEditItem}
              onSelectItem={handleOpenItemDetail}
              globalSearch={globalSearch}
              setGlobalSearch={setGlobalSearch}
            />
          )}
        </main>
        <footer className="py-4 px-6 border-t border-slate-200/80 bg-white text-center text-xs text-slate-500">
          Inventory Management System
        </footer>
      </div>

      <ItemFormModal
        isOpen={itemFormState.isOpen}
        editingItem={itemFormState.item}
        onClose={() => setItemFormState({ isOpen: false, item: null })}
      />
      <ItemDetailDrawer
        isOpen={itemDetailState.isOpen}
        item={itemDetailState.item}
        onClose={() => setItemDetailState({ isOpen: false, item: null })}
        onEdit={handleOpenEditItem}
        onDelete={deleteItem}
      />
      {isImportModalOpen && (
        <Suspense fallback={<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 text-sm text-white">Loading spreadsheet importer…</div>}>
          <ExcelImporterModal
            isOpen
            onClose={() => setIsImportModalOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}

export default function App() {
  return (
    <InventoryProvider>
      <MainApp />
    </InventoryProvider>
  );
}
