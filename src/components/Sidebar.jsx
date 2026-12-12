import React from 'react';
import { Boxes, LayoutDashboard, LogOut } from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export default function Sidebar({ currentTab, setCurrentTab, isMobileOpen, setIsMobileOpen, onSignOut }) {
  const { currentUser, addNotification } = useInventory();
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'inventory', label: 'Inventory', icon: Boxes }
  ];

  const signOut = async () => {
    try {
      await onSignOut();
    } catch (error) {
      addNotification('Sign out failed', error.message || 'Unable to sign out.', 'error');
    }
  };

  return (
    <>
      {isMobileOpen && <div className="fixed inset-0 bg-slate-900/60 z-40 lg:hidden" onClick={() => setIsMobileOpen(false)} />}
      <aside className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-[#143817] text-white flex flex-col transition-transform duration-300 lg:translate-x-0 ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'} shadow-xl`}>
        <div className="px-6 py-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center">
              <img src="/logo.png" alt="" className="w-8 h-8 object-contain" />
            </div>
            <div>
              <p className="font-bold text-sm">Inventory System</p>
              <p className="text-xs text-emerald-200">Manage your stock</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 px-3 py-5 space-y-1">
          <p className="px-3 pb-2 text-[10px] uppercase tracking-wider text-emerald-200/70">Inventory</p>
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => {
                setCurrentTab(id);
                setIsMobileOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${currentTab === id ? 'bg-[#EE7B26] text-white' : 'text-emerald-50 hover:bg-white/10'}`}
            >
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
        </nav>
        <div className="border-t border-white/10 p-4">
          <p className="text-sm font-semibold truncate">{currentUser?.name || 'Employee'}</p>
          <p className="text-xs text-emerald-200 truncate">{currentUser?.role || 'Employee'}</p>
          <button onClick={signOut} className="mt-4 inline-flex items-center gap-2 text-xs text-emerald-100 hover:text-white">
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
