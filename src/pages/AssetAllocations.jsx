import React, { useState } from 'react';
import {
  Users,
  Plus,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Download,
  Search,
  Calendar,
  Laptop,
  Check,
  Building
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';
import { exportToExcel, exportToCSV } from '../lib/exportUtils';

export default function AssetAllocations({ onOpenAllocationModal }) {
  const { allocations, items, employees } = useInventory();

  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'returned'
  const [searchQuery, setSearchQuery] = useState('');

  const filteredAllocations = allocations.filter(alloc => {
    if (statusFilter !== 'all' && alloc.status !== statusFilter) return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const emp = employees.find(e => e.id === alloc.employee_id);
      const item = items.find(i => i.id === alloc.item_id);
      const matchEmp = emp?.full_name.toLowerCase().includes(q) || emp?.role.toLowerCase().includes(q);
      const matchItem = item?.name.toLowerCase().includes(q) || item?.sku.toLowerCase().includes(q);
      const matchPurpose = alloc.purpose.toLowerCase().includes(q);
      if (!matchEmp && !matchItem && !matchPurpose) return false;
    }

    return true;
  });

  const handleExport = (format) => {
    const exportData = filteredAllocations.map(a => {
      const emp = employees.find(e => e.id === a.employee_id);
      const item = items.find(i => i.id === a.item_id);

      return {
        'Allocation ID': a.id,
        'Employee Code': emp?.emp_code || 'N/A',
        'Staff Member': emp?.full_name || 'N/A',
        'Department': emp?.department || 'N/A',
        'Role': emp?.role || 'N/A',
        'Item SKU': item?.sku || 'N/A',
        'Item Name': item?.name || 'N/A',
        'Quantity': a.quantity,
        'Allocation Date': a.allocation_date,
        'Return Date': a.return_date || 'In Use',
        'Condition at Issue': a.condition_at_issue,
        'Condition at Return': a.condition_at_return || 'Pending Return',
        'Status': a.status.toUpperCase(),
        'Purpose': a.purpose,
        'Remarks': a.remarks || ''
      };
    });

    if (format === 'excel') {
      exportToExcel(exportData, 'Krishi_Abhi_Asset_Allocations', 'Allocations');
    } else {
      exportToCSV(exportData, 'Krishi_Abhi_Asset_Allocations');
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
              placeholder="Search by staff name, department, asset name, SKU..."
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
              onClick={() => onOpenAllocationModal()}
              className="px-4 py-2 bg-[#EE7B26] hover:bg-[#D96918] text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Assign Asset</span>
            </button>
          </div>
        </div>

        {/* Status filters */}
        <div className="flex items-center space-x-2 text-xs">
          {[
            { id: 'all', label: 'All Allocations' },
            { id: 'active', label: 'Currently Active' },
            { id: 'returned', label: 'Returned to Inventory' }
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setStatusFilter(t.id)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                statusFilter === t.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Allocation Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100/80 text-slate-700 font-heading border-b border-slate-200">
              <tr>
                <th className="p-3">Staff Member</th>
                <th className="p-3">Department & Role</th>
                <th className="p-3">Assigned Asset</th>
                <th className="p-3 text-center">Qty</th>
                <th className="p-3">Issued Date</th>
                <th className="p-3">Return Date</th>
                <th className="p-3">Condition</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAllocations.length === 0 ? (
                <tr>
                  <td colSpan="9" className="p-12 text-center text-slate-400 text-xs">
                    No asset allocations found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredAllocations.map((alloc) => {
                  const emp = employees.find(e => e.id === alloc.employee_id);
                  const item = items.find(i => i.id === alloc.item_id);
                  const isActive = alloc.status === 'active';

                  return (
                    <tr key={alloc.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-3 font-semibold text-slate-900">
                        {emp?.full_name || 'Staff Member'}
                        <span className="block font-mono text-[10px] text-slate-400 font-normal">
                          {emp?.emp_code}
                        </span>
                      </td>

                      <td className="p-3 text-slate-600">
                        <span className="block text-slate-800 font-medium">
                          {emp?.role}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {emp?.department}
                        </span>
                      </td>

                      <td className="p-3">
                        <span className="font-semibold text-slate-900 block leading-tight">
                          {item?.name || 'Deleted / Unknown Asset'}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400 block mt-0.5">
                          {item?.sku}
                        </span>
                      </td>

                      <td className="p-3 text-center font-bold text-slate-800">
                        {alloc.quantity}
                      </td>

                      <td className="p-3 text-slate-600 whitespace-nowrap">
                        {alloc.allocation_date}
                      </td>

                      <td className="p-3 text-slate-600 whitespace-nowrap">
                        {alloc.return_date ? (
                          <span className="text-emerald-700 font-medium">{alloc.return_date}</span>
                        ) : (
                          <span className="text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded text-[10px]">
                            In Field Use
                          </span>
                        )}
                      </td>

                      <td className="p-3 text-slate-600 text-[11px]">
                        <div>
                          <span className="text-slate-400">Issue: </span>
                          <span className="font-medium text-slate-700">{alloc.condition_at_issue}</span>
                        </div>
                        {alloc.condition_at_return && (
                          <div>
                            <span className="text-slate-400">Return: </span>
                            <span className="font-medium text-emerald-700">{alloc.condition_at_return}</span>
                          </div>
                        )}
                      </td>

                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          isActive
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {alloc.status.toUpperCase()}
                        </span>
                      </td>

                      <td className="p-3 text-right">
                        {isActive && (
                          <button
                            onClick={() => onOpenAllocationModal(alloc)}
                            className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold transition flex items-center gap-1 ml-auto"
                            title="Record return of equipment"
                          >
                            <RotateCcw className="w-3 h-3 text-emerald-600" />
                            <span>Return</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="p-3.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-500">
          Showing {filteredAllocations.length} equipment assignment record(s)
        </div>
      </div>
    </div>
  );
}
