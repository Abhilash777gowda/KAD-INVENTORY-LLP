import React from 'react';
import { Archive, Edit, Tag, Trash2, X } from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export default function ItemDetailDrawer({ isOpen, onClose, item, onEdit, onDelete }) {
  const { categories, archiveItem } = useInventory();
  if (!isOpen || !item) return null;
  const category = categories.find(entry => entry.id === item.category_id);

  const handleDelete = () => {
    if (window.confirm(`Delete ${item.name}? This cannot be undone.`)) {
      onDelete(item.id);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50">
      <button className="absolute inset-0 cursor-default" onClick={onClose} aria-label="Close item details" />
      <section className="relative w-full max-w-xl h-full bg-white shadow-2xl flex flex-col">
        <header className="p-5 bg-[#143817] text-white flex justify-between gap-4">
          <div className="min-w-0">
            <span className="font-mono text-xs bg-white/15 px-2 py-1 rounded">{item.sku}</span>
            <h2 className="mt-2 text-lg font-bold truncate">{item.name}</h2>
            <p className="text-xs text-emerald-100 mt-1">{category?.name || 'Uncategorized'}</p>
          </div>
          <button onClick={onClose} aria-label="Close details" className="h-fit p-1.5 rounded hover:bg-white/10"><X className="w-5 h-5" /></button>
        </header>
        <div className="p-4 border-b border-slate-200 flex items-center gap-2">
          <button onClick={() => { onEdit(item); onClose(); }} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"><Edit className="w-3.5 h-3.5" /> Edit</button>
          <button onClick={() => archiveItem(item.id)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"><Archive className="w-3.5 h-3.5" /> {item.is_archived ? 'Unarchive' : 'Archive'}</button>
          <button onClick={handleDelete} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700"><Trash2 className="w-3.5 h-3.5" /> Delete</button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className={`p-4 rounded-xl border ${item.current_stock === 0 ? 'bg-rose-50 border-rose-200' : item.current_stock <= item.min_stock_level ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'}`}>
            <p className="text-xs font-semibold text-slate-500 uppercase">Current stock</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{item.current_stock} <span className="text-sm font-medium">{item.unit}</span></p>
            <p className="mt-1 text-xs text-slate-600">Minimum level: {item.min_stock_level} {item.unit}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <Detail label="Unit price" value={`₹${Number(item.unit_price || 0).toLocaleString('en-IN')}`} />
            <Detail label="Total value" value={`₹${(Number(item.current_stock || 0) * Number(item.unit_price || 0)).toLocaleString('en-IN')}`} />
            <Detail label="Condition" value={item.condition || '—'} />
            <Detail label="Supplier" value={item.supplier || '—'} />
            <Detail label="Serial / batch" value={item.serial_number || '—'} />
            <Detail label="Barcode" value={item.barcode || '—'} />
            <Detail label="Purchase date" value={item.purchase_date || '—'} />
            <Detail label="Status" value={item.is_archived ? 'Archived' : 'Active'} />
          </div>
          {item.description && <Detail label="Description" value={item.description} />}
          {item.notes && <Detail label="Notes" value={item.notes} />}
          <div className="flex items-center gap-2 text-xs text-slate-500"><Tag className="w-3.5 h-3.5" /> Inventory item details</div>
        </div>
      </section>
    </div>
  );
}

function Detail({ label, value }) {
  return <div className="p-3 bg-slate-50 rounded-lg border border-slate-100"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-sm font-medium text-slate-800 break-words">{value}</p></div>;
}
