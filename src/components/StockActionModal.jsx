import React, { useState, useEffect } from 'react';
import {
  X,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  ArrowLeftRight,
  AlertOctagon,
  HelpCircle,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export default function StockActionModal({ isOpen, onClose, initialType = 'stock_in', selectedItemId = null }) {
  const { items, locations, currentUser, employees, recordTransaction } = useInventory();

  const [type, setType] = useState(initialType);
  const [itemId, setItemId] = useState(selectedItemId || '');
  const [quantity, setQuantity] = useState(1);
  const [fromLocationId, setFromLocationId] = useState('');
  const [toLocationId, setToLocationId] = useState('');
  const [personResponsible, setPersonResponsible] = useState(currentUser?.name || '');
  const [referenceNo, setReferenceNo] = useState('');
  const [reason, setReason] = useState('');
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setType(initialType || 'stock_in');
      setItemId(selectedItemId || (items[0]?.id || ''));
      setQuantity(1);
      setPersonResponsible(currentUser?.name || employees[0]?.full_name || '');
      setReferenceNo('');
      setReason('');
      setRemarks('');
      setError('');
    }
  }, [isOpen, initialType, selectedItemId, items, currentUser, employees]);

  // Sync locations when item is selected
  useEffect(() => {
    if (itemId) {
      const selectedItem = items.find(i => i.id === itemId);
      if (selectedItem) {
        setFromLocationId(selectedItem.location_id || locations[0]?.id || '');
        const otherLoc = locations.find(l => l.id !== selectedItem.location_id);
        setToLocationId(otherLoc?.id || locations[1]?.id || locations[0]?.id || '');
      }
    }
  }, [itemId, items, locations]);

  if (!isOpen) return null;

  const selectedItem = items.find(i => i.id === itemId);
  const currentStock = selectedItem ? selectedItem.current_stock : 0;
  const numQty = parseInt(quantity, 10) || 0;

  // Calculate projected stock
  let projectedStock = currentStock;
  if (type === 'stock_in') {
    projectedStock = currentStock + numQty;
  } else if (['stock_out', 'damaged', 'lost'].includes(type)) {
    projectedStock = Math.max(0, currentStock - numQty);
  } else if (type === 'adjustment') {
    projectedStock = numQty;
  } else if (type === 'transfer') {
    projectedStock = currentStock;
  }

  const isInsufficient = ['stock_out', 'damaged', 'lost', 'transfer'].includes(type) && currentStock < numQty;

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!itemId) {
      setError('Please select an inventory item.');
      return;
    }
    if (numQty <= 0) {
      setError('Quantity must be greater than zero.');
      return;
    }
    if (isInsufficient) {
      setError(`Cannot issue ${numQty} ${selectedItem?.unit || 'units'}. Only ${currentStock} available in stock!`);
      return;
    }
    if (type === 'transfer' && fromLocationId === toLocationId) {
      setError('Source and Destination locations must be different for stock transfer.');
      return;
    }

    setIsSubmitting(true);
    try {
      recordTransaction({
        itemId,
        type,
        quantity: numQty,
        fromLocationId: type === 'transfer' ? fromLocationId : null,
        toLocationId: type === 'transfer' ? toLocationId : (type === 'stock_in' ? toLocationId || selectedItem?.location_id : null),
        personResponsible,
        referenceNo: referenceNo.trim() || undefined,
        reason: reason.trim() || undefined,
        remarks: remarks.trim() || undefined
      });
      setIsSubmitting(false);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to record transaction');
      setIsSubmitting(false);
    }
  };

  const actionTypes = [
    { id: 'stock_in', label: 'Stock In / Restock', icon: ArrowDownLeft, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    { id: 'stock_out', label: 'Stock Out / Issue', icon: ArrowUpRight, color: 'text-amber-700 bg-amber-50 border-amber-200' },
    { id: 'transfer', label: 'Transfer Location', icon: ArrowLeftRight, color: 'text-blue-700 bg-blue-50 border-blue-200' },
    { id: 'adjustment', label: 'Count Adjustment', icon: RefreshCw, color: 'text-purple-700 bg-purple-50 border-purple-200' },
    { id: 'damaged', label: 'Report Damaged', icon: AlertOctagon, color: 'text-rose-700 bg-rose-50 border-rose-200' },
    { id: 'lost', label: 'Report Lost/Missing', icon: HelpCircle, color: 'text-slate-700 bg-slate-100 border-slate-300' }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden my-8 animate-fade-in">
        {/* Header */}
        <div className="px-6 py-4 bg-linear-to-r from-[#143817] to-[#1d4e21] text-white flex items-center justify-between">
          <div>
            <h2 className="font-heading font-bold text-base text-white">
              Record Stock Movement
            </h2>
            <p className="text-xs text-emerald-200/80">
              Krishi Abhi Drones LLP • Stock Audit & Ledger
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start space-x-2 text-rose-800 text-xs">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Transaction Type Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Transaction Type
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {actionTypes.map(t => {
                const Icon = t.icon;
                const isSelected = type === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setType(t.id)}
                    className={`flex items-center space-x-2 px-2.5 py-2 rounded-xl text-xs font-medium border text-left transition ${
                      isSelected
                        ? `${t.color} font-bold ring-2 ring-[#EE7B26] shadow-xs`
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Select Item */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Inventory Item <span className="text-rose-500">*</span>
            </label>
            <select
              value={itemId}
              onChange={(e) => setItemId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
              required
            >
              <option value="" disabled>-- Choose Item --</option>
              {items.filter(i => !i.is_archived).map(i => (
                <option key={i.id} value={i.id}>
                  [{i.sku}] {i.name} (Stock: {i.current_stock} {i.unit})
                </option>
              ))}
            </select>
          </div>

          {/* Stock Info & Calculation Pill */}
          {selectedItem && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex items-center justify-between">
              <div>
                <span className="text-slate-500">Current Stock: </span>
                <span className="font-bold text-slate-800">{currentStock} {selectedItem.unit}</span>
              </div>
              <div className="flex items-center space-x-1.5 font-semibold">
                <span className="text-slate-400">&rarr;</span>
                <span className="text-slate-600">Projected: </span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                  isInsufficient
                    ? 'bg-rose-100 text-rose-700'
                    : projectedStock <= selectedItem.min_stock_level
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-emerald-100 text-emerald-800'
                }`}>
                  {projectedStock} {selectedItem.unit}
                </span>
              </div>
            </div>
          )}

          {/* Quantity & Reference */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {type === 'adjustment' ? 'Target Stock Count' : 'Quantity'} <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reference / PO / Challan #
              </label>
              <input
                type="text"
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                placeholder="e.g. PO-2025-081, CHN-921"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
              />
            </div>
          </div>

          {/* Transfer Locations (if transfer) */}
          {type === 'transfer' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-blue-50/50 rounded-xl border border-blue-200">
              <div>
                <label className="block text-xs font-semibold text-blue-900 mb-1">
                  From Location
                </label>
                <select
                  value={fromLocationId}
                  onChange={(e) => setFromLocationId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-blue-200 rounded-xl focus:outline-hidden"
                >
                  {locations.map(l => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-blue-900 mb-1">
                  To Location <span className="text-rose-500">*</span>
                </label>
                <select
                  value={toLocationId}
                  onChange={(e) => setToLocationId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-blue-200 rounded-xl focus:outline-hidden"
                >
                  {locations.map(l => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Destination for Stock In (Optional) */}
          {type === 'stock_in' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Receiving Location
              </label>
              <select
                value={toLocationId || selectedItem?.location_id || ''}
                onChange={(e) => setToLocationId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
              >
                {locations.map(l => (
                  <option key={l.id} value={l.id}>{l.name} ({l.code})</option>
                ))}
              </select>
            </div>
          )}

          {/* Person Responsible & Reason */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Person Responsible <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={personResponsible}
                onChange={(e) => setPersonResponsible(e.target.value)}
                placeholder="Staff name"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reason / Purpose
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Field Training Flight Batch #4"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
              />
            </div>
          </div>

          {/* Remarks */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Remarks & Inspection Notes
            </label>
            <textarea
              rows="2"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Passed physical visual check, packaged in flight transport case..."
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
            />
          </div>

          {/* Action buttons */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end space-x-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isInsufficient}
              className="px-5 py-2 bg-[#EE7B26] hover:bg-[#D96918] disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-md transition"
            >
              {isSubmitting ? 'Recording...' : 'Confirm Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
