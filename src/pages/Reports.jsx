import React, { useState } from 'react';
import {
  FileText,
  Download,
  Boxes,
  MapPin,
  ArrowDownLeft,
  ArrowUpRight,
  AlertTriangle,
  AlertOctagon,
  UsersRound,
  History,
  FileSpreadsheet,
  CheckCircle2
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';
import { exportToExcel, exportToCSV } from '../lib/exportUtils';

export default function Reports() {
  const { items, categories, locations, transactions, allocations, employees } = useInventory();
  const [selectedReport, setSelectedReport] = useState('complete_inventory');

  const activeItems = items.filter(i => !i.is_archived);

  // Generate dataset based on selected report
  const getReportData = () => {
    switch (selectedReport) {
      case 'complete_inventory':
        return activeItems.map(item => {
          const cat = categories.find(c => c.id === item.category_id);
          const loc = locations.find(l => l.id === item.location_id);
          return {
            'SKU': item.sku,
            'Item Name': item.name,
            'Category': cat?.name || 'General',
            'Storage Location': loc?.name || 'Main Lab',
            'Stock Quantity': item.current_stock,
            'Unit': item.unit,
            'Min Stock Threshold': item.min_stock_level,
            'Unit Price (INR)': item.unit_price,
            'Total Valuation (INR)': item.current_stock * item.unit_price,
            'Condition': item.condition,
            'Serial / Batch No': item.serial_number || 'N/A',
            'Supplier': item.supplier || 'N/A',
            'Intake Date': item.purchase_date || 'N/A'
          };
        });

      case 'category_summary':
        return categories.map(cat => {
          const catItems = activeItems.filter(i => i.category_id === cat.id);
          const totalQty = catItems.reduce((acc, i) => acc + (Number(i.current_stock) || 0), 0);
          const totalVal = catItems.reduce((acc, i) => acc + ((Number(i.current_stock) || 0) * (Number(i.unit_price) || 0)), 0);
          return {
            'Category Code': cat.code,
            'Category Name': cat.name,
            'Items Count': catItems.length,
            'Total Stock Units': totalQty,
            'Total Valuation (INR)': totalVal,
            'Description': cat.description
          };
        });

      case 'location_summary':
        return locations.map(loc => {
          const locItems = activeItems.filter(i => i.location_id === loc.id);
          const totalQty = locItems.reduce((acc, i) => acc + (Number(i.current_stock) || 0), 0);
          const totalVal = locItems.reduce((acc, i) => acc + ((Number(i.current_stock) || 0) * (Number(i.unit_price) || 0)), 0);
          return {
            'Location Code': loc.code,
            'Location Name': loc.name,
            'Facility Type': loc.type,
            'Manager In-Charge': loc.manager_name || 'N/A',
            'Items Stored': locItems.length,
            'Total Stock Volume': totalQty,
            'Facility Valuation (INR)': totalVal,
            'Address': loc.address || 'N/A',
            'Status': loc.status.toUpperCase()
          };
        });

      case 'stock_in_report':
        return transactions.filter(t => t.transaction_type === 'stock_in').map(t => {
          const item = items.find(i => i.id === t.item_id);
          const loc = locations.find(l => l.id === t.to_location_id);
          return {
            'Date': new Date(t.date).toLocaleDateString(),
            'Reference / PO #': t.reference_no || 'N/A',
            'SKU': item?.sku || 'N/A',
            'Item Name': item?.name || 'N/A',
            'Received Quantity': t.quantity,
            'Unit': item?.unit || 'pcs',
            'Storage Location': loc?.name || 'Main Lab',
            'Received By': t.person_responsible,
            'Reason / PO Details': t.reason || '',
            'Remarks': t.remarks || ''
          };
        });

      case 'stock_out_report':
        return transactions.filter(t => t.transaction_type === 'stock_out').map(t => {
          const item = items.find(i => i.id === t.item_id);
          const loc = locations.find(l => l.id === t.from_location_id);
          return {
            'Date': new Date(t.date).toLocaleDateString(),
            'Reference #': t.reference_no || 'N/A',
            'SKU': item?.sku || 'N/A',
            'Item Name': item?.name || 'N/A',
            'Issued Quantity': t.quantity,
            'Unit': item?.unit || 'pcs',
            'Dispatched From': loc?.name || 'Store',
            'Issued To / Responsible': t.person_responsible,
            'Purpose / Flight / Assembly': t.reason || '',
            'Remarks': t.remarks || ''
          };
        });

      case 'low_stock_report':
        return activeItems.filter(i => i.current_stock <= i.min_stock_level).map(i => {
          const cat = categories.find(c => c.id === i.category_id);
          const loc = locations.find(l => l.id === i.location_id);
          const deficit = i.min_stock_level - i.current_stock;
          return {
            'Status': i.current_stock === 0 ? 'CRITICAL: OUT OF STOCK' : 'WARNING: LOW STOCK',
            'SKU': i.sku,
            'Item Name': i.name,
            'Category': cat?.name || 'General',
            'Location': loc?.name || 'Store',
            'Current Stock': i.current_stock,
            'Min Threshold': i.min_stock_level,
            'Recommended Reorder Qty': Math.max(deficit + i.min_stock_level, 5),
            'Estimated Cost to Reorder (INR)': (Math.max(deficit + i.min_stock_level, 5)) * (i.unit_price || 0),
            'Supplier': i.supplier || 'N/A'
          };
        });

      case 'damaged_lost_report':
        return transactions.filter(t => ['damaged', 'lost'].includes(t.transaction_type)).map(t => {
          const item = items.find(i => i.id === t.item_id);
          return {
            'Report Date': new Date(t.date).toLocaleDateString(),
            'Type': t.transaction_type.toUpperCase(),
            'SKU': item?.sku || 'N/A',
            'Item Name': item?.name || 'N/A',
            'Quantity Affected': t.quantity,
            'Financial Loss (INR)': t.quantity * (item?.unit_price || 0),
            'Reported By': t.person_responsible,
            'Incident / Failure Reason': t.reason || '',
            'Investigation Remarks': t.remarks || ''
          };
        });

      case 'asset_allocation_register':
        return allocations.map(a => {
          const emp = employees.find(e => e.id === a.employee_id);
          const item = items.find(i => i.id === a.item_id);
          return {
            'Employee Code': emp?.emp_code || 'N/A',
            'Staff Member': emp?.full_name || 'N/A',
            'Department': emp?.department || 'N/A',
            'Role': emp?.role || 'N/A',
            'Assigned Asset SKU': item?.sku || 'N/A',
            'Asset Name': item?.name || 'N/A',
            'Quantity': a.quantity,
            'Issue Date': a.allocation_date,
            'Return Date': a.return_date || 'In Active Use',
            'Condition at Issue': a.condition_at_issue,
            'Condition at Return': a.condition_at_return || 'Pending Return',
            'Status': a.status.toUpperCase(),
            'Mission / Purpose': a.purpose
          };
        });

      default:
        return [];
    }
  };

  const reportData = getReportData();

  const reportOptions = [
    { id: 'complete_inventory', label: 'Complete Office & Drone Inventory', icon: Boxes, desc: 'Complete catalog with SKUs, stock levels, unit prices & valuations' },
    { id: 'category_summary', label: 'Category Distribution Summary', icon: FileSpreadsheet, desc: 'Aggregated stock units and valuations grouped by department category' },
    { id: 'location_summary', label: 'Facility & Location Stock Register', icon: MapPin, desc: 'Stock quantities and asset distribution across Bengaluru and Malur' },
    { id: 'stock_in_report', label: 'Stock In & Purchase Ledger', icon: ArrowDownLeft, desc: 'Complete log of supplier intakes and procurement receipts' },
    { id: 'stock_out_report', label: 'Stock Out & Field Issue Register', icon: ArrowUpRight, desc: 'Inventory dispatched for assembly lines, RPTO flights and demonstrations' },
    { id: 'low_stock_report', label: 'Low Stock & Reorder Requirements', icon: AlertTriangle, desc: 'Urgent restocking recommendations with estimated budget' },
    { id: 'damaged_lost_report', label: 'Damaged & Lost Hardware Report', icon: AlertOctagon, desc: 'Incident reports, test bench failures and written-off components' },
    { id: 'asset_allocation_register', label: 'Employee Asset Allocation Register', icon: UsersRound, desc: 'Log of laptops, transmitters and toolkits issued to staff' }
  ];

  const handleExport = (format) => {
    const reportMeta = reportOptions.find(r => r.id === selectedReport);
    const fileName = `Krishi_Abhi_${reportMeta?.id || 'Report'}`;

    if (format === 'excel') {
      exportToExcel(reportData, fileName, 'Report');
    } else {
      exportToCSV(reportData, fileName);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-heading font-bold text-base text-slate-900">
            Office Inventory Reports & Analytics
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Export comprehensive DGCA compliance, stock movement and valuation reports to Excel or CSV
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={() => handleExport('excel')}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Download Excel (.xlsx)</span>
          </button>
          <button
            onClick={() => handleExport('csv')}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition flex items-center gap-1.5"
          >
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      {/* Reports Grid Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {reportOptions.map((opt) => {
          const Icon = opt.icon;
          const isSelected = selectedReport === opt.id;

          return (
            <button
              key={opt.id}
              onClick={() => setSelectedReport(opt.id)}
              className={`p-4 rounded-xl border text-left transition flex flex-col justify-between ${
                isSelected
                  ? 'bg-amber-50/80 border-[#EE7B26] ring-2 ring-[#EE7B26]/30 shadow-xs'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    isSelected ? 'bg-[#EE7B26] text-white' : 'bg-slate-100 text-slate-600'
                  }`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  {isSelected && (
                    <span className="text-[10px] font-bold text-[#EE7B26] bg-white px-2 py-0.5 rounded-full border border-amber-200 shadow-2xs">
                      Active
                    </span>
                  )}
                </div>
                <h4 className="font-heading font-bold text-xs text-slate-900 leading-snug">
                  {opt.label}
                </h4>
                <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                  {opt.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Report Preview Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
          <div className="flex items-center space-x-2">
            <span className="font-heading font-bold text-slate-800">
              Report Data Preview:
            </span>
            <span className="text-slate-600">
              {reportOptions.find(r => r.id === selectedReport)?.label}
            </span>
            <span className="bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full font-bold text-[10px]">
              {reportData.length} records
            </span>
          </div>

          <span className="text-slate-400 text-[11px]">
            Generated: {new Date().toLocaleDateString()}
          </span>
        </div>

        <div className="overflow-x-auto max-h-[500px]">
          {reportData.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-400">
              No data records found for this report.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 font-heading sticky top-0 border-b border-slate-200 shadow-xs">
                <tr>
                  {Object.keys(reportData[0] || {}).map((header) => (
                    <th key={header} className="p-3 whitespace-nowrap">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reportData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition">
                    {Object.values(row).map((val, cellIdx) => (
                      <td key={cellIdx} className="p-3 text-slate-700 whitespace-nowrap">
                        {typeof val === 'number' && String(Object.keys(row)[cellIdx]).includes('INR')
                          ? `₹${val.toLocaleString('en-IN')}`
                          : String(val)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
