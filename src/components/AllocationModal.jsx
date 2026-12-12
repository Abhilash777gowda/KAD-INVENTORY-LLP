import React, { useState, useEffect } from 'react';
import { X, Users, AlertTriangle, CheckCircle2, RotateCcw } from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export default function AllocationModal({ isOpen, onClose, returningAllocation = null }) {
  const { items, employees, allocateAsset, returnAsset } = useInventory();

  const isReturn = Boolean(returningAllocation);

  const [itemId, setItemId] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [allocationDate, setAllocationDate] = useState(new Date().toISOString().split('T')[0]);
  const [returnDate, setReturnDate] = useState(new Date().toISOString().split('T')[0]);
  const [conditionAtIssue, setConditionAtIssue] = useState('Brand New');
  const [conditionAtReturn, setConditionAtReturn] = useState('Good Condition');
  const [purpose, setPurpose] = useState('');
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (isReturn && returningAllocation) {
        setReturnDate(new Date().toISOString().split('T')[0]);
        setConditionAtReturn('Good Condition');
        setRemarks('');
      } else {
        const availableItems = items.filter(i => !i.is_archived && i.current_stock > 0);
        setItemId(availableItems[0]?.id || '');
        setEmployeeId(employees[0]?.id || '');
        setQuantity(1);
        setAllocationDate(new Date().toISOString().split('T')[0]);
        setConditionAtIssue('Operational');
        setPurpose('');
        setRemarks('');
      }
      setError('');
    }
  }, [isOpen, isReturn, returningAllocation, items, employees]);

  if (!isOpen) return null;

  const selectedItem = items.find(i => i.id === (isReturn ? returningAllocation?.item_id : itemId));
  const selectedEmp = employees.find(e => e.id === (isReturn ? returningAllocation?.employee_id : employeeId));

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    try {
      if (isReturn) {
        returnAsset({
          allocationId: returningAllocation.id,
          returnDate,
          conditionAtReturn,
          remarks
        });
      } else {
        if (!itemId) {
          setError('Please select an item to allocate.');
          return;
        }
        if (!employeeId) {
          setError('Please select an employee.');
          return;
        }
        if (!purpose.trim()) {
          setError('Please state the allocation purpose / project.');
          return;
        }

        allocateAsset({
          itemId,
          employeeId,
          quantity: parseInt(quantity, 10) || 1,
          allocationDate,
          conditionAtIssue,
          purpose,
          remarks
        });
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Error processing allocation');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden my-8 animate-fade-in">
        {/* Header */}
        <div className="px-6 py-4 bg-linear-to-r from-[#143817] to-[#1d4e21] text-white flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Users className="w-5 h-5 text-[#EE7B26]" />
            <div>
              <h2 className="font-heading font-bold text-base text-white">
                {isReturn ? 'Record Asset Return' : 'Allocate Asset to Staff'}
              </h2>
              <p className="text-xs text-emerald-200/80">
                Krishi Abhi Drones LLP • Flight Crew & Engineering Equipment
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

          {isReturn ? (
            /* RETURN WORKFLOW */
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Allocated Asset:</span>
                  <span className="font-bold text-slate-800">{selectedItem?.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Assigned To:</span>
                  <span className="font-semibold text-slate-800">{selectedEmp?.full_name} ({selectedEmp?.role})</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Allocated On:</span>
                  <span className="text-slate-800 font-medium">{returningAllocation?.allocation_date}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Condition at Issue:</span>
                  <span className="text-slate-800 font-medium">{returningAllocation?.condition_at_issue}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Return Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Condition upon Return <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={conditionAtReturn}
                    onChange={(e) => setConditionAtReturn(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                  >
                    <option value="Good Condition">Good Condition (No Defect)</option>
                    <option value="Operational">Operational / Normal Wear</option>
                    <option value="Needs Cleaning/Maintenance">Needs Cleaning / Maintenance</option>
                    <option value="Damaged">Damaged / Defective</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Inspection Notes & Remarks
                </label>
                <textarea
                  rows="2"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Checked flight logs, battery voltage, physical casing..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                />
              </div>
            </div>
          ) : (
            /* NEW ALLOCATION WORKFLOW */
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Asset / Equipment <span className="text-rose-500">*</span>
                </label>
                <select
                  value={itemId}
                  onChange={(e) => setItemId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
                  required
                >
                  <option value="" disabled>-- Select Available Equipment --</option>
                  {items.filter(i => !i.is_archived && i.current_stock > 0).map(i => (
                    <option key={i.id} value={i.id}>
                      [{i.sku}] {i.name} ({i.current_stock} {i.unit} available)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assign To Staff Member <span className="text-rose-500">*</span>
                </label>
                <select
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
                  required
                >
                  <option value="" disabled>-- Select Employee --</option>
                  {employees.map(e => (
                    <option key={e.id} value={e.id}>
                      {e.full_name} — {e.role} ({e.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Allocation Date
                  </label>
                  <input
                    type="date"
                    value={allocationDate}
                    onChange={(e) => setAllocationDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Condition at Issue
                  </label>
                  <select
                    value={conditionAtIssue}
                    onChange={(e) => setConditionAtIssue(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                  >
                    <option value="Brand New">Brand New</option>
                    <option value="Good Condition">Good Condition</option>
                    <option value="Operational">Operational</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Purpose / Project / Mission <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="e.g. DGCA RPTO Student Practical Flights Batch #15"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Remarks / Security Tag
                </label>
                <textarea
                  rows="2"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="e.g. Flight case includes dual battery charger and lanyard"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
                />
              </div>
            </div>
          )}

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
              {isReturn ? 'Confirm Return to Inventory' : 'Assign Equipment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
