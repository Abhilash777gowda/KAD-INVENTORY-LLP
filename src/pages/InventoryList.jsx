import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  Plus,
  Download,
  ArrowUpDown,
  MoreVertical,
  Edit,
  Trash2,
  Archive,
  Eye,
  AlertTriangle,
  FileSpreadsheet,
  CheckCircle2,
  Tag
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';
import { exportToExcel, exportToCSV } from '../lib/exportUtils';

export default function InventoryList({
  onOpenAddItemModal,
  onOpenImportModal,
  onEditItem,
  onSelectItem,
  globalSearch,
  setGlobalSearch
}) {
  const { items, categories, deleteItem, archiveItem } = useInventory();

  // Filters state
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [stockStatusFilter, setStockStatusFilter] = useState('all'); // 'all' | 'adequate' | 'low' | 'out' | 'archived'
  const [sortField, setSortField] = useState('name'); // 'name' | 'current_stock' | 'sku' | 'unit_price' | 'created_at'
  const [sortDirection, setSortDirection] = useState('asc'); // 'asc' | 'desc'
  const [selectedItems, setSelectedItems] = useState([]);

  // Filter & Sort Logic
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      // Archive filter
      if (stockStatusFilter === 'archived') {
        if (!item.is_archived) return false;
      } else {
        if (item.is_archived) return false;
      }

      // Category filter
      if (selectedCategory !== 'all' && item.category_id !== selectedCategory) {
        return false;
      }

      // Stock status filter
      if (stockStatusFilter === 'low') {
        if (!(item.current_stock > 0 && item.current_stock <= item.min_stock_level)) return false;
      } else if (stockStatusFilter === 'out') {
        if (item.current_stock !== 0) return false;
      } else if (stockStatusFilter === 'adequate') {
        if (item.current_stock <= item.min_stock_level) return false;
      }

      // Global & Local Search
      if (globalSearch) {
        const query = globalSearch.toLowerCase();
        const matchName = item.name.toLowerCase().includes(query);
        const matchSku = item.sku.toLowerCase().includes(query);
        const matchSerial = (item.serial_number || '').toLowerCase().includes(query);
        const matchSupplier = (item.supplier || '').toLowerCase().includes(query);
        if (!matchName && !matchSku && !matchSerial && !matchSupplier) return false;
      }

      return true;
    }).sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];

      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = (valB || '').toLowerCase();
        return sortDirection === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      } else {
        valA = Number(valA) || 0;
        valB = Number(valB) || 0;
        return sortDirection === 'asc' ? valA - valB : valB - valA;
      }
    });
  }, [items, selectedCategory, stockStatusFilter, globalSearch, sortField, sortDirection]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedItems(filteredItems.map(i => i.id));
    } else {
      setSelectedItems([]);
    }
  };

  const handleToggleSelect = (id) => {
    setSelectedItems(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  // Export handlers
  const handleExport = (format) => {
    const exportData = filteredItems.map(item => {
      const cat = categories.find(c => c.id === item.category_id);
      return {
        'SKU': item.sku,
        'Item Name': item.name,
        'Category': cat?.name || 'General',
        'Current Stock': item.current_stock,
        'Unit': item.unit,
        'Min Alert Level': item.min_stock_level,
        'Unit Price (INR)': item.unit_price,
        'Total Valuation (INR)': item.current_stock * item.unit_price,
        'Condition': item.condition,
        'Serial No': item.serial_number || 'N/A',
        'Supplier': item.supplier || 'N/A',
        'Purchase Date': item.purchase_date || 'N/A',
        'Notes': item.notes || ''
      };
    });

    if (format === 'excel') {
      exportToExcel(exportData, 'Krishi_Abhi_Inventory_List', 'Inventory');
    } else {
      exportToCSV(exportData, 'Krishi_Abhi_Inventory_List');
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Top Filter and Controls Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search items by name, SKU, serial number, supplier..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden transition"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-2 shrink-0">
            <div className="flex items-center space-x-1">
              <button
                onClick={onOpenImportModal}
                className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold rounded-xl transition flex items-center gap-1.5"
                title="Import inventory from Excel or CSV"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Import Excel</span>
              </button>
              <button
                onClick={() => handleExport('excel')}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition flex items-center gap-1.5"
                title="Export filtered table to Excel (.xlsx)"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Export Excel</span>
              </button>
              <button
                onClick={() => handleExport('csv')}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition flex items-center gap-1.5"
                title="Export filtered table to CSV"
              >
                <span>CSV</span>
              </button>
            </div>

            <button
              onClick={onOpenAddItemModal}
              className="px-4 py-2 bg-[#EE7B26] hover:bg-[#D96918] text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Item</span>
            </button>
          </div>
        </div>

        {/* Filter Dropdowns */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
          {/* Category Filter */}
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Category
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
            >
              <option value="all">All Categories ({items.length})</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Stock Status Filter */}
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Stock Status
            </label>
            <select
              value={stockStatusFilter}
              onChange={(e) => setStockStatusFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
            >
              <option value="all">All Active Items</option>
              <option value="adequate">In Stock / Adequate</option>
              <option value="low">Low Stock Warning</option>
              <option value="out">Out of Stock (Zero Qty)</option>
              <option value="archived">Archived Records</option>
            </select>
          </div>

          {/* Sort By */}
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Sort By
            </label>
            <select
              value={`${sortField}-${sortDirection}`}
              onChange={(e) => {
                const [f, d] = e.target.value.split('-');
                setSortField(f);
                setSortDirection(d);
              }}
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
            >
              <option value="name-asc">Item Name (A-Z)</option>
              <option value="name-desc">Item Name (Z-A)</option>
              <option value="current_stock-desc">Quantity (High to Low)</option>
              <option value="current_stock-asc">Quantity (Low to High)</option>
              <option value="unit_price-desc">Price (Highest First)</option>
              <option value="sku-asc">SKU Code</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100/80 text-slate-700 font-heading border-b border-slate-200">
              <tr>
                <th className="p-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={filteredItems.length > 0 && selectedItems.length === filteredItems.length}
                    onChange={handleSelectAll}
                    className="rounded text-[#EE7B26] focus:ring-[#EE7B26]"
                  />
                </th>
                <th
                  onClick={() => handleSort('sku')}
                  className="p-3 cursor-pointer hover:text-slate-900 select-none"
                >
                  <div className="flex items-center space-x-1">
                    <span>SKU</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('name')}
                  className="p-3 cursor-pointer hover:text-slate-900 select-none min-w-48"
                >
                  <div className="flex items-center space-x-1">
                    <span>Item Name & Specs</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th className="p-3">Category</th>
                <th
                  onClick={() => handleSort('current_stock')}
                  className="p-3 text-right cursor-pointer hover:text-slate-900 select-none"
                >
                  <div className="flex items-center justify-end space-x-1">
                    <span>Stock Qty</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th className="p-3 text-right">Unit Price</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan="8" className="p-12 text-center text-slate-400 text-xs">
                    No items match the selected search or filter criteria.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const cat = categories.find(c => c.id === item.category_id);
                  const isLow = item.current_stock > 0 && item.current_stock <= item.min_stock_level;
                  const isOut = item.current_stock === 0;

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 transition group"
                    >
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={selectedItems.includes(item.id)}
                          onChange={() => handleToggleSelect(item.id)}
                          className="rounded text-[#EE7B26] focus:ring-[#EE7B26]"
                        />
                      </td>

                      <td className="p-3 font-mono text-slate-600 font-semibold">
                        {item.sku}
                      </td>

                      <td className="p-3">
                        <button
                          onClick={() => onSelectItem(item)}
                          className="font-semibold text-slate-900 hover:text-[#EE7B26] text-left leading-tight group-hover:underline block"
                        >
                          {item.name}
                        </button>
                        <span className="text-[11px] text-slate-400 block truncate max-w-xs mt-0.5">
                          {item.description || 'No description provided'}
                        </span>
                      </td>

                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                          {cat?.name || 'General'}
                        </span>
                      </td>

                      <td className="p-3 text-right">
                        <span className={`font-bold text-xs ${
                          isOut ? 'text-rose-600' : isLow ? 'text-amber-600' : 'text-slate-900'
                        }`}>
                          {item.current_stock}
                        </span>
                        <span className="text-[11px] text-slate-400 ml-1">
                          {item.unit}
                        </span>
                        <div className="text-[10px] text-slate-400">
                          min: {item.min_stock_level}
                        </div>
                      </td>

                      <td className="p-3 text-right font-medium text-slate-800">
                        ₹{(item.unit_price || 0).toLocaleString('en-IN')}
                      </td>

                      <td className="p-3">
                        {isOut ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 flex items-center gap-1 w-fit">
                            <AlertTriangle className="w-3 h-3" /> Out of Stock
                          </span>
                        ) : isLow ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 flex items-center gap-1 w-fit">
                            <AlertTriangle className="w-3 h-3" /> Low Stock
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1 w-fit">
                            <CheckCircle2 className="w-3 h-3" /> In Stock
                          </span>
                        )}
                      </td>

                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end space-x-1">
                          <button
                            onClick={() => onSelectItem(item)}
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition"
                            title="View Item Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onEditItem(item)}
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition"
                            title="Edit Item"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info */}
        <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing <strong className="text-slate-800">{filteredItems.length}</strong> of <strong className="text-slate-800">{items.length}</strong> items
          </span>
          {selectedItems.length > 0 && (
            <span className="font-semibold text-[#EE7B26]">
              {selectedItems.length} item(s) selected
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
