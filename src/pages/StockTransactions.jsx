import React, { useState, useMemo } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  RefreshCw,
  AlertOctagon,
  HelpCircle,
  Download,
  Filter,
  Search,
  Plus,
  Calendar,
  Building,
  User
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';
import { exportToExcel, exportToCSV } from '../lib/exportUtils';

export default function StockTransactions({ onOpenStockModal }) {
  const { transactions, items, locations } = useInventory();

  const [typeFilter, setTypeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTransactions = useMemo(() => {
    return transactions.filter(txn => {
      if (typeFilter !== 'all' && txn.transaction_type !== typeFilter) {
        return false;
      }

      if (searchQuery) {
        const item = items.find(i => i.id === txn.item_id);
        const q = searchQuery.toLowerCase();
        const matchItem = item?.name.toLowerCase().includes(q) || item?.sku.toLowerCase().includes(q);
        const matchPerson = txn.person_responsible.toLowerCase().includes(q);
        const matchRef = (txn.reference_no || '').toLowerCase().includes(q);
        const matchReason = (txn.reason || '').toLowerCase().includes(q);
        if (!matchItem && !matchPerson && !matchRef && !matchReason) return false;
      }

      return true;
    });
  }, [transactions, items, typeFilter, searchQuery]);

  const handleExport = (format) => {
    const exportData = filteredTransactions.map(t => {
      const item = items.find(i => i.id === t.item_id);
      const fromLoc = locations.find(l => l.id === t.from_location_id);
      const toLoc = locations.find(l => l.id === t.to_location_id);

      return {
        'Date': new Date(t.date).toLocaleString(),
        'Transaction Type': t.transaction_type.toUpperCase(),
        'SKU': item?.sku || 'N/A',
        'Item Name': item?.name || 'N/A',
        'Quantity': t.quantity,
        'Unit': item?.unit || 'pcs',
        'Previous Stock': t.previous_stock,
        'New Stock': t.new_stock,
        'From Location': fromLoc?.name || 'N/A',
        'To Location': toLoc?.name || 'N/A',
        'Responsible Person': t.person_responsible,
        'Reference No': t.reference_no || 'N/A',
        'Reason': t.reason || '',
        'Remarks': t.remarks || ''
      };
    });

    if (format === 'excel') {
      exportToExcel(exportData, 'Krishi_Abhi_Stock_Transactions', 'Transactions');
    } else {
      exportToCSV(exportData, 'Krishi_Abhi_Stock_Transactions');
    }
  };

  const getBadgeStyle = (type) => {
    switch (type) {
      case 'stock_in':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'stock_out':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'transfer':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'adjustment':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'damaged':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'lost':
        return 'bg-slate-200 text-slate-800 border-slate-300';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Top Controls Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by item name, SKU, staff, reference #..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
            />
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={() => handleExport('excel')}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Excel</span>
            </button>
            <button
              onClick={() => handleExport('csv')}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition"
            >
              <span>CSV</span>
            </button>

            <button
              onClick={() => onOpenStockModal('stock_in')}
              className="px-4 py-2 bg-[#EE7B26] hover:bg-[#D96918] text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Record Movement</span>
            </button>
          </div>
        </div>

        {/* Transaction Type Filters */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
          {[
            { id: 'all', label: 'All Transactions' },
            { id: 'stock_in', label: 'Stock In' },
            { id: 'stock_out', label: 'Stock Out' },
            { id: 'transfer', label: 'Location Transfers' },
            { id: 'adjustment', label: 'Stock Adjustments' },
            { id: 'damaged', label: 'Damaged Reports' },
            { id: 'lost', label: 'Lost / Missing' }
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTypeFilter(t.id)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                typeFilter === t.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Transactions Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100/80 text-slate-700 font-heading border-b border-slate-200">
              <tr>
                <th className="p-3">Type</th>
                <th className="p-3 min-w-44">Item & SKU</th>
                <th className="p-3 text-right">Quantity</th>
                <th className="p-3 text-center">Stock Change</th>
                <th className="p-3">Locations</th>
                <th className="p-3">Responsible Staff</th>
                <th className="p-3">Reference / PO #</th>
                <th className="p-3">Date</th>
                <th className="p-3">Reason / Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan="9" className="p-12 text-center text-slate-400 text-xs">
                    No stock transactions found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((txn) => {
                  const item = items.find(i => i.id === txn.item_id);
                  const fromLoc = locations.find(l => l.id === txn.from_location_id);
                  const toLoc = locations.find(l => l.id === txn.to_location_id);

                  return (
                    <tr key={txn.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${getBadgeStyle(txn.transaction_type)}`}>
                          {txn.transaction_type.replace('_', ' ')}
                        </span>
                      </td>

                      <td className="p-3">
                        <span className="font-semibold text-slate-900 block leading-tight">
                          {item?.name || 'Deleted / Unknown Item'}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400 block mt-0.5">
                          {item?.sku || 'N/A'}
                        </span>
                      </td>

                      <td className="p-3 text-right">
                        <span className="font-bold text-slate-900 text-xs">
                          {txn.quantity}
                        </span>
                        <span className="text-[11px] text-slate-400 ml-1">
                          {item?.unit || 'pcs'}
                        </span>
                      </td>

                      <td className="p-3 text-center font-mono text-slate-600 text-[11px]">
                        <span className="text-slate-400">{txn.previous_stock}</span>
                        <span className="mx-1 text-[#EE7B26]">&rarr;</span>
                        <span className="font-bold text-slate-900">{txn.new_stock}</span>
                      </td>

                      <td className="p-3 text-slate-600">
                        {txn.transaction_type === 'transfer' ? (
                          <div className="text-[11px]">
                            <span className="text-slate-500 block truncate max-w-32">From: {fromLoc?.name || 'Store'}</span>
                            <span className="text-emerald-700 font-medium block truncate max-w-32">To: {toLoc?.name || 'Hangar'}</span>
                          </div>
                        ) : (
                          <span className="text-slate-500 text-[11px]">
                            {toLoc?.name || fromLoc?.name || 'HQ Tech Bay'}
                          </span>
                        )}
                      </td>

                      <td className="p-3 text-slate-800 font-medium">
                        {txn.person_responsible}
                      </td>

                      <td className="p-3 font-mono text-slate-600 text-[11px]">
                        {txn.reference_no || '—'}
                      </td>

                      <td className="p-3 text-slate-500 whitespace-nowrap text-[11px]">
                        {new Date(txn.date).toLocaleDateString()}
                      </td>

                      <td className="p-3 text-slate-600 max-w-xs truncate text-[11px]">
                        {txn.reason || txn.remarks || 'Standard ledger movement'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="p-3.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-500">
          Total Recorded Transactions: <strong>{filteredTransactions.length}</strong>
        </div>
      </div>
    </div>
  );
}
