import * as XLSX from 'xlsx';

export function exportToExcel(data, fileName = 'Krishi_Abhi_Inventory_Report', sheetName = 'Inventory') {
  if (!data || !data.length) return;

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  // Set column widths
  const colWidths = Object.keys(data[0] || {}).map(key => ({
    wch: Math.max(key.length + 4, 14)
  }));
  ws['!cols'] = colWidths;

  const timestamp = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `${fileName}_${timestamp}.xlsx`);
}

export function exportToCSV(data, fileName = 'Krishi_Abhi_Inventory_Report') {
  if (!data || !data.length) return;

  const ws = XLSX.utils.json_to_sheet(data);
  const csv = XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const timestamp = new Date().toISOString().split('T')[0];
  link.setAttribute('href', url);
  link.setAttribute('download', `${fileName}_${timestamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function downloadSampleInventoryTemplate(format = 'xlsx') {
  const headers = [
    'SKU / Item Code',
    'Item Name',
    'Category',
    'Unit',
    'Current Stock',
    'Min Stock Level',
    'Unit Price (INR)',
    'Condition',
    'Supplier',
    'Serial / Batch No',
    'Notes'
  ];
  const blankTemplate = [Object.fromEntries(headers.map(header => [header, '']))];

  if (format === 'csv') {
    exportToCSV(blankTemplate, 'Inventory_Template');
  } else {
    exportToExcel(blankTemplate, 'Inventory_Template', 'Template');
  }
}
