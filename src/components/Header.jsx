import React, { useState } from 'react';
import { Bell, Menu, Plus, RotateCw, Search, X } from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export default function Header({ currentTab, setCurrentTab, setIsMobileOpen, onOpenAddItemModal, onRefreshInventory, globalSearch, setGlobalSearch }) {
  const { notifications, removeNotification, items, supabaseStatus } = useInventory();
  const [showNotifications, setShowNotifications] = useState(false);
  const lowStockCount = items.filter(item => !item.is_archived && item.current_stock <= item.min_stock_level).length;
  const title = currentTab === 'inventory' ? 'Inventory' : 'Inventory Dashboard';

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-sm">
      <div className="flex items-center justify-between gap-3 px-4 lg:px-8 py-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={() => setIsMobileOpen(true)} className="p-2 -ml-1 text-slate-600 rounded-lg hover:bg-slate-100 lg:hidden" aria-label="Open sidebar">
            <Menu className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold text-slate-900 truncate">{title}</h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative hidden sm:block w-48 lg:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={globalSearch}
              onChange={event => {
                setGlobalSearch(event.target.value);
                if (event.target.value) setCurrentTab('inventory');
              }}
              placeholder="Search inventory"
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-100 rounded-lg focus:bg-white focus:ring-1 focus:ring-[#EE7B26] outline-none"
            />
          </div>
          <button
            onClick={onRefreshInventory}
            disabled={supabaseStatus === 'syncing'}
            className="p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-50 rounded-lg"
            title="Refresh shared inventory"
            aria-label="Refresh shared inventory"
          >
            <RotateCw className={`w-4 h-4 ${supabaseStatus === 'syncing' ? 'animate-spin' : ''}`} />
          </button>
          <button onClick={onOpenAddItemModal} className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#EE7B26] hover:bg-[#D96918] text-white rounded-lg text-xs font-semibold">
            <Plus className="w-4 h-4" /><span className="hidden xs:inline">Add Item</span>
          </button>
          <div className="relative">
            <button onClick={() => setShowNotifications(value => !value)} className="relative p-2 text-slate-600 hover:bg-slate-100 rounded-lg" aria-label="Notifications">
              <Bell className="w-4 h-4" />
              {(notifications.length > 0 || lowStockCount > 0) && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#EE7B26]" />}
            </button>
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 max-h-96 overflow-y-auto bg-white rounded-xl shadow-xl border border-slate-200 z-50">
                <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center">
                  <span className="text-sm font-semibold">Notifications</span>
                  <button onClick={() => setShowNotifications(false)} aria-label="Close notifications"><X className="w-4 h-4 text-slate-400" /></button>
                </div>
                {lowStockCount > 0 && (
                  <button onClick={() => { setCurrentTab('inventory'); setShowNotifications(false); }} className="block w-full text-left px-4 py-3 text-xs text-amber-800 bg-amber-50">
                    {lowStockCount} inventory item(s) are at or below their minimum stock level.
                  </button>
                )}
                {notifications.map(notification => (
                  <div key={notification.id} className="px-4 py-3 border-b border-slate-100 flex justify-between gap-2">
                    <div><p className="text-xs font-semibold text-slate-800">{notification.title}</p><p className="text-xs text-slate-500 mt-1">{notification.message}</p></div>
                    <button onClick={() => removeNotification(notification.id)} aria-label="Dismiss notification"><X className="w-3.5 h-3.5 text-slate-400" /></button>
                  </div>
                ))}
                {lowStockCount === 0 && notifications.length === 0 && <p className="p-5 text-center text-xs text-slate-500">No alerts.</p>}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
