import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  X,
  ArrowRight,
  Download,
  RefreshCw,
  FileText
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';
import { downloadSampleInventoryTemplate } from '../lib/exportUtils';

export default function ExcelImporterModal({ isOpen, onClose }) {
  const { items, importItemsBatch } = useInventory();

  const [step, setStep] = useState(1); // 1: Upload, 2: Column Mapping, 3: Preview & Validate, 4: Results
  const [file, setFile] = useState(null);
  const [headers, setHeaders] = useState([]);
  const [rawRows, setRawRows] = useState([]);
  const [columnMapping, setColumnMapping] = useState({});
  const [parsedItems, setParsedItems] = useState([]);
  const [validationIssues, setValidationIssues] = useState([]);
  const [updateExisting, setUpdateExisting] = useState(true);
  const [importResult, setImportResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [isImporting, setIsImporting] = useState(false);

  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const targetFields = [
    { key: 'name', label: 'Item Name', required: true, matchPatterns: ['item', 'name', 'product', 'part', 'description', 'title'] },
    { key: 'sku', label: 'SKU / Item Code', required: false, matchPatterns: ['sku', 'code', 'id', 'item_code', 'part_no', 'part_number'] },
    { key: 'category_name', label: 'Category', required: false, matchPatterns: ['cat', 'category', 'type', 'group'] },
    { key: 'current_stock', label: 'Current Stock Quantity', required: true, matchPatterns: ['qty', 'stock', 'quantity', 'count', 'units', 'current_stock'] },
    { key: 'min_stock_level', label: 'Min Stock Level', required: false, matchPatterns: ['min', 'threshold', 'alert', 'reorder', 'min_stock'] },
    { key: 'unit', label: 'Unit of Measure', required: false, matchPatterns: ['unit', 'uom', 'measure'] },
    { key: 'unit_price', label: 'Unit Price (₹)', required: false, matchPatterns: ['price', 'cost', 'rate', 'mrp', 'amount', 'unit_price'] },
    { key: 'condition', label: 'Condition', required: false, matchPatterns: ['cond', 'condition', 'state', 'health'] },
    { key: 'supplier', label: 'Supplier / Vendor', required: false, matchPatterns: ['supplier', 'vendor', 'source', 'make', 'brand'] },
    { key: 'serial_number', label: 'Serial / Batch No', required: false, matchPatterns: ['serial', 'sn', 'batch', 'tag'] },
    { key: 'notes', label: 'Notes / Remarks', required: false, matchPatterns: ['note', 'remarks', 'comment', 'description'] }
  ];

  // Auto detect columns
  const autoMapHeaders = (detectedHeaders) => {
    const mapping = {};
    targetFields.forEach(target => {
      const match = detectedHeaders.find(h => {
        const clean = h.toLowerCase().replace(/[^a-z0-9]/g, '');
        return target.matchPatterns.some(pattern => clean.includes(pattern));
      });
      if (match) {
        mapping[target.key] = match;
      }
    });
    setColumnMapping(mapping);
  };

  const processSelectedFile = async (selectedFile) => {
    if (!selectedFile) return;

    setErrorMsg('');
    setFile(selectedFile);

    try {
      const data = new Uint8Array(await selectedFile.arrayBuffer());
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) throw new Error('The spreadsheet does not contain a worksheet.');
      const worksheet = workbook.Sheets[firstSheetName];
      const json = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

      if (!json || json.length < 2) {
        setErrorMsg('The spreadsheet appears empty or missing data rows.');
        return;
      }

      const maxColumns = Math.max(...json.map(row => row.length));
      const detectedHeaders = Array.from({ length: maxColumns }, (_, index) =>
        String(json[0][index] || '').trim() || `Column ${index + 1}`
      );
      const rows = json.slice(1).filter(row => row.some(cell => String(cell).trim() !== ''));

      if (!rows.length) {
        setErrorMsg('The spreadsheet has headers but no inventory rows.');
        return;
      }

      setHeaders(detectedHeaders);
      setRawRows(rows);
      autoMapHeaders(detectedHeaders);
      setStep(2);
    } catch (err) {
      setErrorMsg('Failed to read spreadsheet file: ' + err.message);
    }
  };

  const handleFileUpload = (event) => {
    const selectedFile = event.target.files?.[0];
    event.target.value = '';
    processSelectedFile(selectedFile);
  };

  const handleFileDrop = (event) => {
    event.preventDefault();
    processSelectedFile(event.dataTransfer.files?.[0]);
  };

  const handleProcessMapping = () => {
    if (!columnMapping.name || !columnMapping.current_stock) {
      setErrorMsg('Please map both the "Item Name" and "Current Stock Quantity" columns.');
      return;
    }

    const issues = [];
    const parsed = rawRows.map((row, idx) => {
      const item = {};
      targetFields.forEach(field => {
        const mappedHeader = columnMapping[field.key];
        if (mappedHeader) {
          const headerIdx = headers.indexOf(mappedHeader);
          if (headerIdx !== -1) {
            item[field.key] = row[headerIdx];
          }
        }
      });

      // Name validation
      let isValid = true;
      if (!item.name || String(item.name).trim() === '') {
        issues.push(`Row ${idx + 2}: Missing required Item Name`);
        isValid = false;
      }

      const qty = Number(String(item.current_stock ?? '').replace(/[,\s]/g, ''));
      if (item.current_stock === undefined || item.current_stock === null || String(item.current_stock).trim() === '' || !Number.isInteger(qty) || qty < 0) {
        issues.push(`Row ${idx + 2}: Current stock must be a non-negative whole number`);
        isValid = false;
      } else {
        item.current_stock = qty;
      }
      for (const field of ['min_stock_level', 'unit_price']) {
        if (item[field] !== undefined && String(item[field]).trim() !== '') {
          const numericValue = Number(String(item[field]).replace(/[₹,\s]/g, ''));
          const validValue = field === 'unit_price' ? Number.isFinite(numericValue) && numericValue >= 0 : Number.isInteger(numericValue) && numericValue >= 0;
          if (!validValue) {
            issues.push(`Row ${idx + 2}: ${field === 'unit_price' ? 'Unit price' : 'Minimum stock'} must be a valid non-negative number`);
            isValid = false;
          } else {
            item[field] = numericValue;
          }
        }
      }
      item._isValid = isValid;

      // Check duplicates against current inventory
      const existing = items.find(
        i => (i.sku && item.sku && String(i.sku).trim().toLowerCase() === String(item.sku).trim().toLowerCase()) ||
             (i.name && item.name && String(i.name).trim().toLowerCase() === String(item.name).trim().toLowerCase())
      );

      item._isDuplicate = Boolean(existing);
      item._existingItem = existing;
      item._rowNumber = idx + 2;

      return item;
    });

    setParsedItems(parsed);
    setValidationIssues(issues);
    setErrorMsg('');
    setStep(3);
  };

  const handleConfirmImport = async () => {
    setIsImporting(true);
    setErrorMsg('');
    try {
      const result = await importItemsBatch(parsedItems, updateExisting);
      setImportResult(result);
      setStep(4);
    } catch (err) {
      setErrorMsg('Import error: ' + err.message);
    } finally {
      setIsImporting(false);
    }
  };

  const resetModal = () => {
    setStep(1);
    setFile(null);
    setHeaders([]);
    setRawRows([]);
    setColumnMapping({});
    setParsedItems([]);
    setValidationIssues([]);
    setImportResult(null);
    setErrorMsg('');
    setIsImporting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden my-8 animate-fade-in">
        {/* Header */}
        <div className="px-6 py-4 bg-linear-to-r from-[#143817] to-[#1d4e21] text-white flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <FileSpreadsheet className="w-5 h-5 text-[#EE7B26]" />
            <div>
              <h2 className="font-heading font-bold text-base text-white">
                Excel & CSV Inventory Importer
              </h2>
              <p className="text-xs text-emerald-200/80">
                Map spreadsheet columns into inventory
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              resetModal();
              onClose();
            }}
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper Progress */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-3 flex items-center justify-between text-xs">
          {[
            { num: 1, label: 'Upload File' },
            { num: 2, label: 'Map Columns' },
            { num: 3, label: 'Preview & Validate' },
            { num: 4, label: 'Imported' }
          ].map((s) => (
            <div key={s.num} className="flex items-center space-x-2">
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] ${
                  step === s.num
                    ? 'bg-[#EE7B26] text-white'
                    : step > s.num
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {step > s.num ? '✓' : s.num}
              </span>
              <span className={`font-semibold hidden sm:inline ${step === s.num ? 'text-slate-900' : 'text-slate-500'}`}>
                {s.label}
              </span>
            </div>
          ))}
        </div>

        {/* Content Area */}
        <div className="p-6">
          {errorMsg && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start space-x-2 text-rose-800 text-xs">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* STEP 1: UPLOAD */}
          {step === 1 && (
            <div className="space-y-6">
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={event => event.preventDefault()}
                onDrop={handleFileDrop}
                className="border-2 border-dashed border-slate-300 hover:border-[#EE7B26] bg-slate-50 hover:bg-amber-50/20 rounded-2xl p-8 text-center cursor-pointer transition flex flex-col items-center justify-center space-y-3"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept=".xlsx, .xls, .csv"
                  className="hidden"
                />
                <div className="w-14 h-14 rounded-2xl bg-amber-100 flex items-center justify-center text-[#EE7B26]">
                  <Upload className="w-7 h-7" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800 font-heading">
                    Click or drag your office inventory spreadsheet here
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Supports Microsoft Excel (.xlsx, .xls) and CSV (.csv) exports
                  </p>
                </div>
                <span className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 shadow-xs">
                  Browse Files
                </span>
              </div>

              {/* Template Download Option */}
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-emerald-950 font-heading">
                    Need an inventory spreadsheet template?
                  </p>
                  <p className="text-emerald-800 text-[11px] mt-0.5">
                    Download a blank template, add your inventory records, and import the completed file.
                  </p>
                </div>
                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    onClick={() => downloadSampleInventoryTemplate('xlsx')}
                    className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg transition flex items-center gap-1 shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Excel</span>
                  </button>
                  <button
                    onClick={() => downloadSampleInventoryTemplate('csv')}
                    className="px-3 py-1.5 bg-white hover:bg-slate-50 text-emerald-900 border border-emerald-300 font-bold rounded-lg transition flex items-center gap-1"
                  >
                    <span>CSV</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: MAP COLUMNS */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-heading font-bold text-sm text-slate-900">
                    Map Spreadsheet Columns to Database Fields
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    File: <span className="font-medium text-slate-700">{file?.name}</span> ({rawRows.length} rows detected)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => autoMapHeaders(headers)}
                  className="text-xs text-[#EE7B26] hover:underline font-bold flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> Auto Detect
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {targetFields.map((field) => (
                  <div key={field.key} className="p-3 bg-white hover:bg-slate-50 flex items-center justify-between gap-4 text-xs">
                    <div className="min-w-44">
                      <span className="font-bold text-slate-800">
                        {field.label}
                      </span>
                      {field.required && (
                        <span className="text-rose-500 font-bold ml-1">*Required</span>
                      )}
                    </div>
                    <div className="flex-1 max-w-xs">
                      <select
                        value={columnMapping[field.key] || ''}
                        onChange={(e) => setColumnMapping({ ...columnMapping, [field.key]: e.target.value })}
                        className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-[#EE7B26] focus:outline-hidden"
                      >
                        <option value="">-- Ignore / Not Mapped --</option>
                        {headers.map((h) => (
                          <option key={h} value={h}>{h}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => setStep(1)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  &larr; Back to Upload
                </button>
                <button
                  onClick={handleProcessMapping}
                  className="px-5 py-2 bg-[#EE7B26] hover:bg-[#D96918] text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5"
                >
                  <span>Preview & Validate</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: PREVIEW & VALIDATE */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-heading font-bold text-sm text-slate-900">
                    Preview Records ({parsedItems.length} items parsed)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Invalid rows will be skipped. Review values and duplicate detection before importing.
                  </p>
                </div>

                <div className="flex items-center space-x-2 text-xs bg-slate-100 px-3 py-1.5 rounded-lg">
                  <label className="flex items-center space-x-1.5 cursor-pointer font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={updateExisting}
                      onChange={(e) => setUpdateExisting(e.target.checked)}
                      className="rounded text-[#EE7B26] focus:ring-[#EE7B26]"
                    />
                    <span>Update matching existing records (SKU / Name)</span>
                  </label>
                </div>
              </div>

              {/* Validation warnings */}
              {validationIssues.length > 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 space-y-1 max-h-28 overflow-y-auto">
                  <div className="flex items-center space-x-1.5 font-bold text-amber-900">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>{validationIssues.length} Validation Warning(s)</span>
                  </div>
                  {validationIssues.map((v, i) => (
                    <p key={i} className="text-[11px] text-amber-700 pl-5">{v}</p>
                  ))}
                </div>
              )}

              {/* Preview Table */}
              <div className="max-h-72 overflow-x-auto overflow-y-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-heading sticky top-0">
                    <tr>
                      <th className="p-2.5">Row</th>
                      <th className="p-2.5">SKU</th>
                      <th className="p-2.5">Item Name</th>
                      <th className="p-2.5">Category</th>
                      <th className="p-2.5 text-right">Stock</th>
                      <th className="p-2.5 text-right">Unit Price</th>
                      <th className="p-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedItems.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-2.5 text-slate-400 font-mono text-[10px]">#{item._rowNumber}</td>
                        <td className="p-2.5 font-mono text-slate-700">{item.sku || 'Auto-generate'}</td>
                        <td className="p-2.5 font-semibold text-slate-900 max-w-xs truncate">{item.name}</td>
                        <td className="p-2.5 text-slate-600">{item.category_name || 'General'}</td>
                        <td className="p-2.5 text-right font-bold text-slate-800">{item.current_stock} {item.unit || 'pcs'}</td>
                        <td className="p-2.5 text-right text-slate-700">₹{Number(item.unit_price || 0).toLocaleString('en-IN')}</td>
                        <td className="p-2.5">
                          {item._isDuplicate ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                              {updateExisting ? 'Will Update' : 'Skip Existing'}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              New Item
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => setStep(2)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  &larr; Back to Mapping
                </button>
                <button
                  onClick={handleConfirmImport}
                  disabled={isImporting || parsedItems.every(item => !item._isValid)}
                  className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isImporting ? 'Importing…' : 'Confirm & Import Records'}</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: RESULTS */}
          {step === 4 && (
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-md">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="font-heading font-extrabold text-lg text-slate-900">
                  Spreadsheet Successfully Imported!
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Shared inventory records have been saved to the database.
                </p>
              </div>

              <div className="inline-flex items-center space-x-6 bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs">
                <div>
                  <span className="block text-2xl font-extrabold text-emerald-600 font-heading">
                    +{importResult?.addedCount || 0}
                  </span>
                  <span className="text-slate-500 font-medium">New Items Created</span>
                </div>
                <div className="h-8 w-px bg-slate-200" />
                <div>
                  <span className="block text-2xl font-extrabold text-blue-600 font-heading">
                    {importResult?.updatedCount || 0}
                  </span>
                  <span className="text-slate-500 font-medium">Records Updated</span>
                </div>
                <div className="h-8 w-px bg-slate-200" />
                <div>
                  <span className="block text-2xl font-extrabold text-slate-600 font-heading">
                    {importResult?.skippedCount || 0}
                  </span>
                  <span className="text-slate-500 font-medium">Rows Skipped</span>
                </div>
              </div>

              <div className="pt-4 flex justify-center space-x-3">
                <button
                  onClick={() => {
                    resetModal();
                    onClose();
                  }}
                  className="px-6 py-2 bg-[#EE7B26] hover:bg-[#D96918] text-white text-xs font-bold rounded-xl shadow-md transition"
                >
                  View Updated Inventory
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
