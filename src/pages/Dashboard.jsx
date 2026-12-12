import React from 'react';
import { AlertTriangle, Boxes, IndianRupee, PackageCheck, Plus, XCircle } from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export default function Dashboard({ setCurrentTab, onOpenAddItemModal, onSelectItem }) {
  const { items, categories } = useInventory();
  const activeItems = items.filter(item => !item.is_archived);
  const totalUnits = activeItems.reduce((sum, item) => sum + (Number(item.current_stock) || 0), 0);
  const lowStockItems = activeItems.filter(item => item.current_stock > 0 && item.current_stock <= item.min_stock_level);
  const outOfStockItems = activeItems.filter(item => item.current_stock === 0);
  const inStockItems = activeItems.filter(item => item.current_stock > item.min_stock_level);
  const valuation = activeItems.reduce((sum, item) => sum + (Number(item.current_stock) || 0) * (Number(item.unit_price) || 0), 0);

  const metrics = [
    { label: 'Inventory items', value: activeItems.length, icon: Boxes, style: 'bg-emerald-50 text-emerald-700' },
    { label: 'Units in stock', value: totalUnits, icon: PackageCheck, style: 'bg-sky-50 text-sky-700' },
    { label: 'Low stock', value: lowStockItems.length, icon: AlertTriangle, style: 'bg-amber-50 text-amber-700' },
    { label: 'Out of stock', value: outOfStockItems.length, icon: XCircle, style: 'bg-rose-50 text-rose-700' }
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Inventory overview</h2>
          <p className="text-sm text-slate-500 mt-1">Track items, stock levels, and inventory value.</p>
        </div>
        <button onClick={onOpenAddItemModal} className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#EE7B26] hover:bg-[#D96918] text-white rounded-lg text-sm font-semibold">
          <Plus className="w-4 h-4" /> Add inventory item
        </button>
      </section>

      <section className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {metrics.map(({ label, value, icon: Icon, style }) => (
          <button key={label} onClick={() => setCurrentTab('inventory')} className="text-left p-4 bg-white rounded-xl border border-slate-200 hover:border-emerald-300 transition">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-600">{label}</span>
              <span className={`w-9 h-9 rounded-lg flex items-center justify-center ${style}`}><Icon className="w-4 h-4" /></span>
            </div>
            <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
          </button>
        ))}
      </section>

      <section className="grid lg:grid-cols-2 gap-4">
        <div className="p-5 bg-white rounded-xl border border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-slate-800">Inventory value</h3>
              <p className="text-xs text-slate-500 mt-1">Based on current quantity and unit price</p>
            </div>
            <IndianRupee className="w-5 h-5 text-emerald-700" />
          </div>
          <p className="mt-4 text-2xl font-bold text-slate-900">₹{valuation.toLocaleString('en-IN')}</p>
        </div>
        <div className="p-5 bg-white rounded-xl border border-slate-200">
          <h3 className="font-semibold text-slate-800">Categories</h3>
          <p className="text-xs text-slate-500 mt-1">{categories.length} categories available</p>
          {categories.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {categories.map(category => <span key={category.id} className="px-2.5 py-1 bg-slate-100 rounded-full text-xs text-slate-700">{category.name}</span>)}
            </div>
          )}
        </div>
      </section>

      <section className="p-5 bg-white rounded-xl border border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold text-slate-800">Items needing attention</h3>
            <p className="text-xs text-slate-500 mt-1">Low or empty stock levels</p>
          </div>
          <button onClick={() => setCurrentTab('inventory')} className="text-sm font-semibold text-emerald-800 hover:underline">View inventory</button>
        </div>
        {[...outOfStockItems, ...lowStockItems].length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No low-stock items to show.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {[...outOfStockItems, ...lowStockItems].slice(0, 8).map(item => (
              <button key={item.id} onClick={() => onSelectItem(item)} className="w-full flex items-center justify-between gap-3 py-3 text-left hover:bg-slate-50">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-slate-800">{item.name}</span>
                  <span className="text-xs text-slate-500">{item.sku}</span>
                </span>
                <span className={`shrink-0 text-xs font-semibold ${item.current_stock === 0 ? 'text-rose-700' : 'text-amber-700'}`}>
                  {item.current_stock} {item.unit} left
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
