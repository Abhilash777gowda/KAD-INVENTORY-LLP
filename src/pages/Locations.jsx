import React, { useState } from 'react';
import {
  MapPin,
  Building,
  Plus,
  Boxes,
  Phone,
  User,
  ArrowRight,
  ArrowLeftRight,
  Edit,
  Trash2,
  CheckCircle2
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export default function Locations({ onOpenLocationModal, onOpenStockModal, onSelectItem }) {
  const { locations, items, categories, deleteLocation } = useInventory();
  const [selectedLocId, setSelectedLocId] = useState(locations[0]?.id || null);

  const activeItems = items.filter(i => !i.is_archived);

  const selectedLocation = locations.find(l => l.id === selectedLocId);
  const locationItems = activeItems.filter(i => i.location_id === selectedLocId);
  const totalStockInSelectedLoc = locationItems.reduce((acc, i) => acc + (Number(i.current_stock) || 0), 0);
  const totalValuationInSelectedLoc = locationItems.reduce((acc, i) => acc + ((Number(i.current_stock) || 0) * (Number(i.unit_price) || 0)), 0);

  const handleDelete = (locId, locName) => {
    try {
      if (window.confirm(`Delete storage location "${locName}"?`)) {
        deleteLocation(locId);
        if (selectedLocId === locId) {
          setSelectedLocId(locations.find(l => l.id !== locId)?.id || null);
        }
      }
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-heading font-bold text-base text-slate-900">
            Office & Field Storage Locations
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Bengaluru Assembly Lab, Malur RPTO Hangar, Central Stockrooms & Mobile Deployment Vans
          </p>
        </div>

        <button
          onClick={() => onOpenLocationModal()}
          className="px-4 py-2 bg-[#EE7B26] hover:bg-[#D96918] text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Location</span>
        </button>
      </div>

      {/* Locations Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {locations.map((loc) => {
          const locItemList = activeItems.filter(i => i.location_id === loc.id);
          const totalUnits = locItemList.reduce((acc, i) => acc + (Number(i.current_stock) || 0), 0);
          const isSelected = selectedLocId === loc.id;

          return (
            <div
              key={loc.id}
              onClick={() => setSelectedLocId(loc.id)}
              className={`p-5 rounded-2xl border transition cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'bg-white border-[#EE7B26] ring-2 ring-[#EE7B26]/30 shadow-md'
                  : 'bg-white border-slate-200/80 hover:border-slate-300 shadow-xs'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-mono font-bold text-[10px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                    {loc.code}
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    loc.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {loc.type}
                  </span>
                </div>

                <h3 className="font-heading font-bold text-sm text-slate-900 leading-snug">
                  {loc.name}
                </h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                  {loc.address || 'Address not registered'}
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1 text-slate-500 text-[11px]">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span>In-charge:</span>
                  </div>
                  <span className="font-semibold text-slate-800 text-[11px] truncate max-w-32">
                    {loc.manager_name || 'Unassigned'}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-slate-500 text-[11px]">Inventory Volume:</span>
                  <span className="font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded text-xs">
                    {locItemList.length} items ({totalUnits} units)
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className={`text-[11px] font-bold ${isSelected ? 'text-[#EE7B26]' : 'text-slate-400'}`}>
                    {isSelected ? 'Currently Selected' : 'Click to View Items'}
                  </span>
                  <div className="flex items-center space-x-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => onOpenLocationModal(loc)}
                      className="p-1 text-slate-400 hover:text-slate-700 rounded transition"
                      title="Edit Location"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    {locations.length > 1 && (
                      <button
                        onClick={() => handleDelete(loc.id, loc.name)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded transition"
                        title="Delete Location"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Location Details & Stored Inventory Items */}
      {selectedLocation && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-heading font-bold text-base text-slate-900">
                  Items Stored at {selectedLocation.name}
                </h3>
                <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-700 rounded">
                  {selectedLocation.code}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedLocation.address} • Manager: {selectedLocation.manager_name} ({selectedLocation.phone || 'No phone'})
              </p>
            </div>

            <div className="flex items-center space-x-3 text-xs shrink-0">
              <div className="text-right">
                <span className="text-slate-400 block text-[10px]">Total Stock In Facility</span>
                <span className="font-bold text-slate-900 text-sm">
                  {totalStockInSelectedLoc} units (₹{totalValuationInSelectedLoc.toLocaleString('en-IN')})
                </span>
              </div>

              <button
                onClick={() => onOpenStockModal('transfer')}
                className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-bold rounded-xl transition flex items-center gap-1.5 shadow-2xs"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Transfer Stock</span>
              </button>
            </div>
          </div>

          {/* Stored items table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-heading">
                <tr>
                  <th className="p-3 rounded-l-xl">SKU</th>
                  <th className="p-3">Item Name</th>
                  <th className="p-3">Category</th>
                  <th className="p-3 text-right">Available Stock</th>
                  <th className="p-3 text-right">Unit Price</th>
                  <th className="p-3">Condition</th>
                  <th className="p-3 text-right rounded-r-xl">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {locationItems.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-8 text-center text-xs text-slate-400">
                      No inventory items currently stored in this location. Use "Transfer Stock" or edit items to assign here.
                    </td>
                  </tr>
                ) : (
                  locationItems.map((item) => {
                    const cat = categories.find(c => c.id === item.category_id);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50 transition">
                        <td className="p-3 font-mono font-semibold text-slate-700">
                          {item.sku}
                        </td>
                        <td className="p-3 font-semibold text-slate-900">
                          <button
                            onClick={() => onSelectItem(item)}
                            className="hover:text-[#EE7B26] hover:underline text-left"
                          >
                            {item.name}
                          </button>
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                            {cat?.name || 'General'}
                          </span>
                        </td>
                        <td className="p-3 text-right font-bold text-slate-900">
                          {item.current_stock} {item.unit}
                        </td>
                        <td className="p-3 text-right text-slate-700">
                          ₹{(item.unit_price || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="p-3 text-slate-600">
                          {item.condition || 'Operational'}
                        </td>
                        <td className="p-3 text-right">
                          <button
                            onClick={() => onOpenStockModal('transfer', item.id)}
                            className="text-xs text-blue-600 hover:text-blue-800 font-bold hover:underline"
                          >
                            Transfer &rarr;
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
