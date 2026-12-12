import React, { useState, useEffect } from 'react';
import { X, MapPin, AlertTriangle } from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export default function LocationModal({ isOpen, onClose, editingLocation = null }) {
  const { addLocation, updateLocation, employees } = useInventory();

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    type: 'Warehouse',
    address: '',
    manager_name: '',
    phone: '',
    status: 'active'
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (editingLocation) {
      setFormData({
        name: editingLocation.name || '',
        code: editingLocation.code || '',
        type: editingLocation.type || 'Warehouse',
        address: editingLocation.address || '',
        manager_name: editingLocation.manager_name || '',
        phone: editingLocation.phone || '',
        status: editingLocation.status || 'active'
      });
    } else {
      setFormData({
        name: '',
        code: `LOC-${Date.now().toString().slice(-4)}`,
        type: 'Warehouse',
        address: '',
        manager_name: employees[0]?.full_name || '',
        phone: '+91 ',
        status: 'active'
      });
    }
    setError('');
  }, [editingLocation, isOpen, employees]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name.trim()) {
      setError('Location name is required.');
      return;
    }
    if (!formData.code.trim()) {
      setError('Location code is required.');
      return;
    }

    try {
      if (editingLocation) {
        updateLocation(editingLocation.id, formData);
      } else {
        addLocation(formData);
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Error saving location');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden my-8 animate-fade-in">
        {/* Header */}
        <div className="px-6 py-4 bg-linear-to-r from-[#143817] to-[#1d4e21] text-white flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <MapPin className="w-5 h-5 text-[#EE7B26]" />
            <div>
              <h2 className="font-heading font-bold text-base text-white">
                {editingLocation ? 'Edit Storage Location' : 'Add New Storage Location'}
              </h2>
              <p className="text-xs text-emerald-200/80">
                Bengaluru Tech HQ • Malur RPTO Grounds • Mobile Units
              </p>
            </div>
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Location Code <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="e.g. LOC-BLR-02"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden font-mono"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Location Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Malur Flight Training Ground (RPTO)"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Location Type
              </label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
              >
                <option value="Assembly Lab">Assembly Lab</option>
                <option value="RPTO Ground">RPTO Training Ground</option>
                <option value="Office Store">Central Office Store</option>
                <option value="R&D Lab">R&D Lab / Testing Cell</option>
                <option value="Field Van">Mobile Field Van</option>
                <option value="Warehouse">Warehouse / Hangar</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Facility Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
              >
                <option value="active">Active & Operational</option>
                <option value="inactive">Inactive / Standby</option>
                <option value="maintenance">Under Maintenance</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                In-Charge / Manager
              </label>
              <input
                type="text"
                value={formData.manager_name}
                onChange={(e) => setFormData({ ...formData, manager_name: e.target.value })}
                placeholder="e.g. Rajesh Kumar"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Phone
              </label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+91 98450 XXXXX"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Physical Address & Hangar Details
            </label>
            <textarea
              rows="2"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="Building, room number, survey plot or vehicle registration..."
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
            />
          </div>

          {/* Action buttons */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end space-x-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#EE7B26] hover:bg-[#D96918] text-white text-xs font-bold rounded-xl shadow-md transition"
            >
              {editingLocation ? 'Save Changes' : 'Create Location'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
