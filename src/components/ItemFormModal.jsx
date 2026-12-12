import React, { useState, useEffect } from 'react';
import { X, Sparkles, AlertTriangle, Check } from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export default function ItemFormModal({ isOpen, onClose, editingItem = null }) {
  const { categories, addItem, updateItem, addCategory } = useInventory();

  const [formData, setFormData] = useState({
    sku: '',
    name: '',
    description: '',
    category_id: '',
    unit: 'pcs',
    min_stock_level: 3,
    current_stock: 0,
    unit_price: 0,
    cost_price: 0,
    condition: 'New',
    serial_number: '',
    barcode: '',
    supplier: '',
    purchase_date: new Date().toISOString().split('T')[0],
    notes: ''
  });

  const [error, setError] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');

  useEffect(() => {
    if (editingItem) {
      setFormData({
        sku: editingItem.sku || '',
        name: editingItem.name || '',
        description: editingItem.description || '',
        category_id: editingItem.category_id || categories[0]?.id || '',
        unit: editingItem.unit || 'pcs',
        min_stock_level: editingItem.min_stock_level ?? 3,
        current_stock: editingItem.current_stock ?? 0,
        unit_price: editingItem.unit_price ?? 0,
        cost_price: editingItem.cost_price ?? 0,
        condition: editingItem.condition || 'New',
        serial_number: editingItem.serial_number || '',
        barcode: editingItem.barcode || '',
        supplier: editingItem.supplier || '',
        purchase_date: editingItem.purchase_date || new Date().toISOString().split('T')[0],
        notes: editingItem.notes || ''
      });
    } else {
      setFormData({
        sku: `KAD-${Date.now().toString().slice(-5)}`,
        name: '',
        description: '',
        category_id: categories[0]?.id || '',
        unit: 'pcs',
        min_stock_level: 3,
        current_stock: 0,
        unit_price: 0,
        cost_price: 0,
        condition: 'New',
        serial_number: '',
        barcode: '',
        supplier: '',
        purchase_date: new Date().toISOString().split('T')[0],
        notes: ''
      });
    }
    setError('');
  }, [editingItem, isOpen]);

  if (!isOpen) return null;

  const handleGenerateSKU = () => {
    const cat = categories.find(c => c.id === formData.category_id);
    const catPrefix = cat?.code ? cat.code.replace('CAT-', '') : 'ITM';
    const randomCode = Math.floor(100 + Math.random() * 900);
    setFormData(prev => ({
      ...prev,
      sku: `KAD-${catPrefix}-${randomCode}`
    }));
  };

  const handleAddCategory = () => {
    const name = newCategoryName.trim();
    if (!name) return;
    const existing = categories.find(category => category.name.toLowerCase() === name.toLowerCase());
    const category = existing || addCategory({
      name,
      code: `CAT-${name.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 12) || Date.now()}`,
      description: '',
      icon: 'Package',
      color: '#EE7B26'
    });
    setFormData(previous => ({ ...previous, category_id: category.id }));
    setNewCategoryName('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name.trim()) {
      setError('Item Name is required.');
      return;
    }
    if (!formData.sku.trim()) {
      setError('SKU is required.');
      return;
    }

    try {
      if (editingItem) {
        updateItem(editingItem.id, formData);
      } else {
        addItem(formData);
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Error saving item');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden my-8 animate-fade-in">
        {/* Header */}
        <div className="px-6 py-4 bg-linear-to-r from-[#143817] to-[#1d4e21] text-white flex items-center justify-between">
          <div>
            <h2 className="font-heading font-bold text-base text-white">
              {editingItem ? 'Edit Inventory Item' : 'Add New Inventory Item'}
            </h2>
            <p className="text-xs text-emerald-200/80">
              Manage item details and stock levels
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start space-x-2 text-rose-800 text-xs">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* SKU and Name */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">
                  SKU / Item Code <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={handleGenerateSKU}
                  className="text-[10px] text-[#EE7B26] hover:text-[#D96918] font-bold flex items-center gap-0.5"
                  title="Auto generate SKU based on category"
                >
                  <Sparkles className="w-2.5 h-2.5" /> Auto
                </button>
              </div>
              <input
                type="text"
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase() })}
                placeholder="e.g. KAD-DRN-001"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden font-mono"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Item Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Tattu Plus 22000mAh 12S Smart Battery"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
                required
              />
            </div>
          </div>

          {/* Category */}
          <div className="grid grid-cols-1 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={formData.category_id}
                onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
              >
                <option value="">Uncategorized</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <div className="flex gap-2 mt-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="New category name"
                  className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:border-[#EE7B26] focus:outline-hidden"
                />
                <button type="button" onClick={handleAddCategory} className="px-3 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 rounded-xl">
                  Add category
                </button>
              </div>
            </div>
          </div>

          {/* Stock Quantities & Unit */}
          <div className="grid grid-cols-3 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Current Stock <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                value={formData.current_stock}
                onChange={(e) => setFormData({ ...formData, current_stock: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:border-[#EE7B26] focus:outline-hidden font-semibold"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Min Stock Alert Level
              </label>
              <input
                type="number"
                min="0"
                value={formData.min_stock_level}
                onChange={(e) => setFormData({ ...formData, min_stock_level: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:border-[#EE7B26] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Unit of Measure
              </label>
              <select
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:border-[#EE7B26] focus:outline-hidden"
              >
                <option value="pcs">pcs</option>
                <option value="sets">sets</option>
                <option value="pairs">pairs</option>
                <option value="rolls">rolls</option>
                <option value="boxes">boxes</option>
                <option value="liters">liters</option>
                <option value="meters">meters</option>
                <option value="kg">kg</option>
              </select>
            </div>
          </div>

          {/* Pricing & Condition */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Unit Price (₹ INR)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.unit_price}
                onChange={(e) => setFormData({ ...formData, unit_price: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cost Price (₹ INR)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.cost_price}
                onChange={(e) => setFormData({ ...formData, cost_price: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Condition
              </label>
              <select
                value={formData.condition}
                onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
              >
                <option value="New">New</option>
                <option value="Operational">Operational</option>
                <option value="Needs Repair">Needs Repair</option>
                <option value="Damaged">Damaged</option>
                <option value="Decommissioned">Decommissioned</option>
              </select>
            </div>
          </div>

          {/* Tracking / Hardware Details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Serial / Batch No
              </label>
              <input
                type="text"
                value={formData.serial_number}
                onChange={(e) => setFormData({ ...formData, serial_number: e.target.value })}
                placeholder="e.g. SN-8921-X"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Supplier / Manufacturer
              </label>
              <input
                type="text"
                value={formData.supplier}
                onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                placeholder="e.g. Grepow, CubePilot"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Purchase / Intake Date
              </label>
              <input
                type="date"
                value={formData.purchase_date}
                onChange={(e) => setFormData({ ...formData, purchase_date: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
              />
            </div>
          </div>

          {/* Description & Technical Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description & Specifications
            </label>
            <textarea
              rows="2"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Technical specs, compatibility, pinout or dimensions..."
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Notes & Handling Guidelines
            </label>
            <textarea
              rows="1"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="e.g. Store in fireproof bag at 3.85V per cell..."
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
            />
          </div>

          {/* Footer Buttons */}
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
              className="px-5 py-2 bg-[#EE7B26] hover:bg-[#D96918] text-white text-xs font-bold rounded-xl shadow-md transition"
            >
              {editingItem ? 'Save Changes' : 'Create Inventory Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
