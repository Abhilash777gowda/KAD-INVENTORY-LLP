import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  initialCategories,
  initialLocations,
  initialEmployees,
  initialItems,
  initialTransactions,
  initialAllocations
} from '../data/seedData';
import {
  getSupabaseConfig,
  saveSupabaseConfig,
  getActiveSupabaseClient,
  testSupabaseConnection
} from '../lib/supabase';

const InventoryContext = createContext();

const STORAGE_KEY_ITEMS = 'kad_inventory_items';
const STORAGE_KEY_CATEGORIES = 'kad_inventory_categories';
const STORAGE_KEY_LOCATIONS = 'kad_inventory_locations';
const STORAGE_KEY_EMPLOYEES = 'kad_inventory_employees';
const STORAGE_KEY_TRANSACTIONS = 'kad_inventory_transactions';
const STORAGE_KEY_ALLOCATIONS = 'kad_inventory_allocations';
const STORAGE_KEY_USER = 'kad_current_user';
const STORAGE_KEY_DATA_VERSION = 'kad_inventory_data_version';

if (localStorage.getItem(STORAGE_KEY_DATA_VERSION) !== 'empty-inventory-v1') {
  [
    STORAGE_KEY_ITEMS,
    STORAGE_KEY_CATEGORIES,
    STORAGE_KEY_LOCATIONS,
    STORAGE_KEY_EMPLOYEES,
    STORAGE_KEY_TRANSACTIONS,
    STORAGE_KEY_ALLOCATIONS,
    STORAGE_KEY_USER
  ].forEach(key => localStorage.removeItem(key));
  localStorage.setItem(STORAGE_KEY_DATA_VERSION, 'empty-inventory-v1');
}

export function InventoryProvider({ children }) {
  // Start with clean inventory data; keep new records in this browser.
  const [categories, setCategories] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY_CATEGORIES);
    return saved ? JSON.parse(saved) : initialCategories;
  });

  const [locations, setLocations] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY_LOCATIONS);
    return saved ? JSON.parse(saved) : initialLocations;
  });

  const [employees, setEmployees] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY_EMPLOYEES);
    return saved ? JSON.parse(saved) : initialEmployees;
  });

  const [items, setItems] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY_ITEMS);
    return saved ? JSON.parse(saved) : initialItems;
  });

  const [transactions, setTransactions] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY_TRANSACTIONS);
    return saved ? JSON.parse(saved) : initialTransactions;
  });

  const [allocations, setAllocations] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY_ALLOCATIONS);
    return saved ? JSON.parse(saved) : initialAllocations;
  });

  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY_USER);
    return saved ? JSON.parse(saved) : null;
  });

  // Supabase state
  const [supabaseConfig, setSupabaseConfigState] = useState(getSupabaseConfig());
  const [supabaseStatus, setSupabaseStatus] = useState('disconnected'); // 'disconnected' | 'connected' | 'error' | 'syncing'
  const [supabaseMessage, setSupabaseMessage] = useState('');
  const [lastSyncTime, setLastSyncTime] = useState(null);

  // Notifications
  const [notifications, setNotifications] = useState([]);

  const addNotification = (title, message, type = 'info') => {
    const id = Date.now().toString();
    const newNotif = { id, title, message, type, time: new Date() };
    setNotifications(prev => [newNotif, ...prev.slice(0, 9)]);
    // Auto clear info after 6s
    if (type !== 'error') {
      setTimeout(() => {
        setNotifications(prev => prev.filter(n => n.id !== id));
      }, 6000);
    }
  };

  const removeNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const loadInventoryFromSupabase = useCallback(async () => {
    const client = getActiveSupabaseClient();
    if (!client) throw new Error('Supabase is not configured.');

    setSupabaseStatus('syncing');
    try {
      const { data: sessionData, error: sessionError } = await client.auth.getSession();
      if (sessionError) throw sessionError;
      if (!sessionData.session) throw new Error('Sign in before loading shared inventory.');

      const [categoryResult, itemResult] = await Promise.all([
        client.from('inventory_categories').select('*').order('name'),
        client.from('inventory_items').select('*').order('name')
      ]);
      if (categoryResult.error) throw categoryResult.error;
      if (itemResult.error) throw itemResult.error;

      setCategories(categoryResult.data || []);
      setItems(itemResult.data || []);
      setSupabaseStatus('connected');
      setSupabaseMessage('Shared inventory loaded from Supabase.');
      return true;
    } catch (error) {
      setSupabaseStatus('error');
      setSupabaseMessage(error.message || 'Unable to load shared inventory.');
      addNotification('Inventory load failed', error.message || 'Unable to load shared inventory.', 'error');
      throw error;
    }
  }, []);

  const saveCategoryToSupabase = async (category) => {
    const client = getActiveSupabaseClient();
    if (!client) throw new Error('Supabase is not configured.');
    const { data: sessionData, error: sessionError } = await client.auth.getSession();
    if (sessionError) throw sessionError;
    if (!sessionData.session) throw new Error('Sign in before changing shared inventory.');

    const { data, error } = await client.from('inventory_categories').upsert({
      name: category.name,
      code: category.code,
      description: category.description || '',
      icon: category.icon || 'Package',
      color: category.color || '#EE7B26'
    }, { onConflict: 'code' }).select('id').single();
    if (error) throw error;
    return data.id;
  };

  const saveItemToSupabase = async (item, categoryList = categories) => {
    const client = getActiveSupabaseClient();
    if (!client) throw new Error('Supabase is not configured.');
    const { data: sessionData, error: sessionError } = await client.auth.getSession();
    if (sessionError) throw sessionError;
    if (!sessionData.session) throw new Error('Sign in before changing shared inventory.');

    let categoryId = null;
    if (item.category_id) {
      const category = categoryList.find(entry => entry.id === item.category_id);
      if (!category) throw new Error('The selected inventory category could not be found.');
      const { data, error } = await client.from('inventory_categories').upsert({
        name: category.name,
        code: category.code,
        description: category.description || '',
        icon: category.icon || 'Package',
        color: category.color || '#EE7B26'
      }, { onConflict: 'code' }).select('id').single();
      if (error) throw error;
      categoryId = data.id;
    }

    const itemData = {
      sku: item.sku,
      name: item.name,
      description: item.description || '',
      category_id: categoryId,
      location_id: null,
      unit: item.unit || 'pcs',
      min_stock_level: Number(item.min_stock_level) || 0,
      current_stock: Number(item.current_stock) || 0,
      unit_price: Number(item.unit_price) || 0,
      cost_price: Number(item.cost_price) || 0,
      condition: item.condition || 'New',
      serial_number: item.serial_number || null,
      barcode: item.barcode || null,
      supplier: item.supplier || null,
      purchase_date: item.purchase_date || null,
      notes: item.notes || '',
      is_archived: Boolean(item.is_archived)
    };
    const hasDatabaseId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(item.id || '');
    if (hasDatabaseId) itemData.id = item.id;

    const { data, error } = await client.from('inventory_items')
      .upsert(itemData, { onConflict: hasDatabaseId ? 'id' : 'sku' })
      .select('id')
      .single();
    if (error) throw error;
    return data.id;
  };

  const reportCloudSaveError = (error) => {
    setSupabaseStatus('error');
    setSupabaseMessage(error.message || 'Unable to save shared inventory.');
    addNotification('Inventory save failed', error.message || 'Unable to save shared inventory.', 'error');
  };

  const syncItemToSupabase = (item) => {
    saveItemToSupabase(item).then(databaseId => {
      if (databaseId && databaseId !== item.id) {
        setItems(prev => prev.map(entry => entry.id === item.id ? { ...entry, id: databaseId } : entry));
      }
      setSupabaseStatus('connected');
      setSupabaseMessage('Shared inventory saved.');
    }).catch(reportCloudSaveError);
  };

  // Sync state to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_CATEGORIES, JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_LOCATIONS, JSON.stringify(locations));
  }, [locations]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_EMPLOYEES, JSON.stringify(employees));
  }, [employees]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_ITEMS, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_TRANSACTIONS, JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_ALLOCATIONS, JSON.stringify(allocations));
  }, [allocations]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(currentUser));
  }, [currentUser]);

  // ITEM OPERATIONS
  const addItem = (itemData) => {
    const newItem = {
      ...itemData,
      id: itemData.id || `item-${Date.now()}`,
      current_stock: Number(itemData.current_stock) || 0,
      min_stock_level: Number(itemData.min_stock_level) || 3,
      unit_price: Number(itemData.unit_price) || 0,
      cost_price: Number(itemData.cost_price) || 0,
      is_archived: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    setItems(prev => [newItem, ...prev]);
    syncItemToSupabase(newItem);

    // Record initial stock transaction if stock > 0
    if (newItem.current_stock > 0) {
      const initialTxn = {
        id: `txn-${Date.now()}`,
        item_id: newItem.id,
        transaction_type: 'stock_in',
        quantity: newItem.current_stock,
        previous_stock: 0,
        new_stock: newItem.current_stock,
        from_location_id: null,
        to_location_id: newItem.location_id,
        date: new Date().toISOString(),
        person_responsible: currentUser?.name || 'Inventory user',
        reference_no: 'INIT-ENTRY',
        reason: 'Initial Inventory Entry',
        remarks: 'Item registered with opening stock balance',
        created_at: new Date().toISOString()
      };
      setTransactions(prev => [initialTxn, ...prev]);
    }

    addNotification('Item Added', `${newItem.name} has been added to inventory.`, 'success');
    return newItem;
  };

  const updateItem = (itemId, updatedData) => {
    const currentItem = items.find(item => item.id === itemId);
    if (!currentItem) return;
    const updatedItem = {
      ...currentItem,
      ...updatedData,
      current_stock: Number(updatedData.current_stock !== undefined ? updatedData.current_stock : currentItem.current_stock),
      min_stock_level: Number(updatedData.min_stock_level !== undefined ? updatedData.min_stock_level : currentItem.min_stock_level),
      unit_price: Number(updatedData.unit_price !== undefined ? updatedData.unit_price : currentItem.unit_price),
      cost_price: Number(updatedData.cost_price !== undefined ? updatedData.cost_price : currentItem.cost_price),
      updated_at: new Date().toISOString()
    };
    setItems(prev => prev.map(item => item.id === itemId ? updatedItem : item));
    syncItemToSupabase(updatedItem);
    addNotification('Item Updated', 'Inventory item details updated successfully.', 'success');
  };

  const deleteItem = (itemId) => {
    const item = items.find(i => i.id === itemId);
    setItems(prev => prev.filter(i => i.id !== itemId));
    if (item) {
      const client = getActiveSupabaseClient();
      if (client) {
        const hasDatabaseId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(item.id || '');
        client.from('inventory_items').delete().eq(hasDatabaseId ? 'id' : 'sku', hasDatabaseId ? item.id : item.sku).then(({ error }) => {
          if (error) reportCloudSaveError(error);
        }).catch(reportCloudSaveError);
      }
    }
    // Clean associated allocations
    setAllocations(prev => prev.filter(a => a.item_id !== itemId));
    addNotification('Item Removed', `${item?.name || 'Item'} was removed from inventory.`, 'info');
  };

  const archiveItem = (itemId) => {
    const item = items.find(entry => entry.id === itemId);
    if (!item) return;
    const updatedItem = { ...item, is_archived: !item.is_archived };
    setItems(prev => prev.map(entry => entry.id === itemId ? updatedItem : entry));
    syncItemToSupabase(updatedItem);
    addNotification('Item Status Changed', 'Item archive status updated.', 'info');
  };

  // TRANSACTION OPERATIONS
  const recordTransaction = ({
    itemId,
    type,
    quantity,
    fromLocationId,
    toLocationId,
    personResponsible,
    referenceNo,
    reason,
    remarks
  }) => {
    const item = items.find(i => i.id === itemId);
    if (!item) throw new Error('Item not found');

    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty <= 0) throw new Error('Quantity must be greater than zero');

    const currentStock = item.current_stock || 0;
    let newStock = currentStock;

    if (type === 'stock_in') {
      newStock = currentStock + qty;
    } else if (['stock_out', 'damaged', 'lost'].includes(type)) {
      if (currentStock < qty) {
        throw new Error(`Insufficient stock! Available: ${currentStock}, Requested: ${qty}`);
      }
      newStock = currentStock - qty;
    } else if (type === 'adjustment') {
      // Direct adjustment: quantity passed is target stock count
      newStock = qty;
    } else if (type === 'transfer') {
      if (currentStock < qty) {
        throw new Error(`Insufficient stock to transfer! Available: ${currentStock}, Transfer qty: ${qty}`);
      }
      // Stock quantity remains same, location updates
    }

    const newTxn = {
      id: `txn-${Date.now()}`,
      item_id: itemId,
      transaction_type: type,
      quantity: type === 'adjustment' ? Math.abs(newStock - currentStock) : qty,
      previous_stock: currentStock,
      new_stock: newStock,
      from_location_id: fromLocationId || (type === 'transfer' ? item.location_id : null),
      to_location_id: toLocationId || null,
      date: new Date().toISOString(),
      person_responsible: personResponsible || currentUser?.name || 'Inventory user',
      reference_no: referenceNo || `REF-${Date.now().toString().slice(-6)}`,
      reason: reason || '',
      remarks: remarks || '',
      created_at: new Date().toISOString()
    };

    // Update item stock and location if transfer
    setItems(prev => prev.map(it => {
      if (it.id === itemId) {
        return {
          ...it,
          current_stock: newStock,
          location_id: type === 'transfer' && toLocationId ? toLocationId : it.location_id,
          updated_at: new Date().toISOString()
        };
      }
      return it;
    }));

    setTransactions(prev => [newTxn, ...prev]);

    // Check low stock alert
    if (newStock <= item.min_stock_level) {
      addNotification(
        'Low Stock Warning',
        `${item.name} is now at ${newStock} ${item.unit} (Minimum threshold: ${item.min_stock_level}).`,
        'warning'
      );
    } else {
      addNotification(
        'Transaction Recorded',
        `Recorded ${type.replace('_', ' ').toUpperCase()} for ${item.name} (${qty} ${item.unit}).`,
        'success'
      );
    }

    return newTxn;
  };

  // LOCATIONS
  const addLocation = (locData) => {
    const newLoc = {
      ...locData,
      id: `loc-${Date.now()}`,
      status: locData.status || 'active'
    };
    setLocations(prev => [...prev, newLoc]);
    addNotification('Location Added', `Added ${newLoc.name}`, 'success');
  };

  const updateLocation = (locId, locData) => {
    setLocations(prev => prev.map(l => l.id === locId ? { ...l, ...locData } : l));
    addNotification('Location Updated', 'Location details updated.', 'success');
  };

  const deleteLocation = (locId) => {
    // Check if items are in this location
    const hasItems = items.some(i => i.location_id === locId && !i.is_archived);
    if (hasItems) {
      throw new Error('Cannot delete location with active items. Please reassign items first.');
    }
    setLocations(prev => prev.filter(l => l.id !== locId));
    addNotification('Location Removed', 'Location deleted successfully.', 'info');
  };

  // CATEGORIES
  const addCategory = (catData) => {
    const newCat = {
      ...catData,
      id: `cat-${Date.now()}`
    };
    setCategories(prev => [...prev, newCat]);
    saveCategoryToSupabase(newCat).catch(reportCloudSaveError);
    addNotification('Category Added', `Added ${newCat.name}`, 'success');
    return newCat;
  };

  // EMPLOYEES
  const addEmployee = (empData) => {
    const newEmp = {
      ...empData,
      id: `emp-${Date.now()}`,
      status: 'active'
    };
    setEmployees(prev => [...prev, newEmp]);
    addNotification('Employee Added', `Added ${newEmp.full_name}`, 'success');
  };

  // ASSET ALLOCATION
  const allocateAsset = ({
    itemId,
    employeeId,
    quantity = 1,
    allocationDate,
    returnDate,
    conditionAtIssue = 'Good',
    purpose,
    remarks
  }) => {
    const item = items.find(i => i.id === itemId);
    const emp = employees.find(e => e.id === employeeId);
    if (!item || !emp) throw new Error('Item or Employee not found');

    if (item.current_stock < quantity) {
      throw new Error(`Insufficient stock to allocate! Current stock: ${item.current_stock}`);
    }

    const newAllocation = {
      id: `alloc-${Date.now()}`,
      item_id: itemId,
      employee_id: employeeId,
      quantity: Number(quantity),
      allocation_date: allocationDate || new Date().toISOString().split('T')[0],
      return_date: returnDate || null,
      condition_at_issue: conditionAtIssue,
      condition_at_return: null,
      purpose: purpose || 'Office & Flight Training Assignment',
      status: 'active',
      remarks: remarks || '',
      created_at: new Date().toISOString()
    };

    // Deduct stock for allocated operational item
    recordTransaction({
      itemId,
      type: 'stock_out',
      quantity,
      personResponsible: emp.full_name,
      referenceNo: `ALLOC-${emp.emp_code}`,
      reason: `Allocated to ${emp.full_name} (${emp.role})`,
      remarks: purpose
    });

    setAllocations(prev => [newAllocation, ...prev]);
    addNotification('Asset Allocated', `${item.name} assigned to ${emp.full_name}`, 'success');
    return newAllocation;
  };

  const returnAsset = ({
    allocationId,
    returnDate,
    conditionAtReturn = 'Good',
    remarks
  }) => {
    const alloc = allocations.find(a => a.id === allocationId);
    if (!alloc) throw new Error('Allocation not found');

    const item = items.find(i => i.id === alloc.item_id);
    const emp = employees.find(e => e.id === alloc.employee_id);

    // Update allocation record
    setAllocations(prev => prev.map(a => {
      if (a.id === allocationId) {
        return {
          ...a,
          status: 'returned',
          return_date: returnDate || new Date().toISOString().split('T')[0],
          condition_at_return: conditionAtReturn,
          remarks: remarks ? `${a.remarks ? a.remarks + ' | ' : ''}Return Note: ${remarks}` : a.remarks
        };
      }
      return a;
    }));

    // Stock in the returned asset
    if (item) {
      recordTransaction({
        itemId: item.id,
        type: 'stock_in',
        quantity: alloc.quantity,
        toLocationId: item.location_id,
        personResponsible: emp?.full_name || currentUser?.name || 'Inventory user',
        referenceNo: `RET-${allocationId.slice(-6)}`,
        reason: `Returned by ${emp?.full_name || 'Staff'} (Condition: ${conditionAtReturn})`,
        remarks: remarks || 'Safe return to inventory'
      });
    }

    addNotification('Asset Returned', `${item?.name || 'Asset'} has been safely returned to inventory.`, 'success');
  };

  // BATCH IMPORT FROM EXCEL / CSV
  const importItemsBatch = async (importedRows, updateExisting = true) => {
    let addedCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const now = new Date().toISOString();
    const newItems = [...items];
    const newCategories = [...categories];
    const validRows = importedRows.filter(row => row._isValid !== false);
    if (validRows.length === 0) throw new Error('No valid rows to import.');

    validRows.forEach((row, idx) => {
      const cleanName = String(row.name || '').trim();
      if (!cleanName) {
        skippedCount++;
        return;
      }

      let category = row.category_name
        ? newCategories.find(entry => entry.name.trim().toLowerCase() === String(row.category_name).trim().toLowerCase())
        : null;
      if (row.category_name && !category) {
        const categorySlug = String(row.category_name).toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 12) || 'GENERAL';
        category = {
          id: `cat-imp-${Date.now()}-${idx}`,
          name: String(row.category_name).trim(),
          code: `CAT-${categorySlug}-${idx + 1}`,
          description: 'Imported from spreadsheet',
          icon: 'Package',
          color: '#EE7B26'
        };
        newCategories.push(category);
      }

      const sku = String(row.sku || '').trim() || `IMP-${Date.now().toString(36).toUpperCase()}-${idx + 1}`;
      const existingIdx = newItems.findIndex(item =>
        (item.sku && item.sku.toLowerCase() === sku.toLowerCase()) ||
        (item.name && item.name.trim().toLowerCase() === cleanName.toLowerCase())
      );
      if (existingIdx >= 0 && !updateExisting) {
        skippedCount++;
        return;
      }

      const currentItem = existingIdx >= 0 ? newItems[existingIdx] : null;
      const optionalNumber = (value, fallback) => value === undefined || value === null || value === ''
        ? fallback
        : Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : fallback;
      const mergedItem = {
        ...(currentItem || {}),
        id: currentItem?.id || `item-imp-${Date.now()}-${idx}`,
        sku: currentItem?.sku || sku,
        name: cleanName,
        description: row.description || currentItem?.description || '',
        category_id: category?.id || currentItem?.category_id || null,
        location_id: null,
        unit: row.unit || currentItem?.unit || 'pcs',
        min_stock_level: optionalNumber(row.min_stock_level, currentItem?.min_stock_level ?? 3),
        current_stock: optionalNumber(row.current_stock, currentItem?.current_stock ?? 0),
        unit_price: optionalNumber(row.unit_price, currentItem?.unit_price ?? 0),
        cost_price: optionalNumber(row.cost_price, currentItem?.cost_price ?? 0),
        condition: row.condition || currentItem?.condition || 'New',
        serial_number: row.serial_number || currentItem?.serial_number || '',
        barcode: row.barcode || currentItem?.barcode || '',
        supplier: row.supplier || currentItem?.supplier || '',
        purchase_date: row.purchase_date || currentItem?.purchase_date || now.split('T')[0],
        notes: row.notes || currentItem?.notes || '',
        is_archived: currentItem?.is_archived || false,
        created_at: currentItem?.created_at || now,
        updated_at: now
      };

      if (currentItem) {
        newItems[existingIdx] = mergedItem;
        updatedCount++;
      } else {
        newItems.unshift(mergedItem);
        addedCount++;
      }
    });

    if (addedCount + updatedCount === 0) throw new Error('No valid, non-duplicate records were found.');

    setSupabaseStatus('syncing');
    try {
      const categoryIdMap = new Map();
      for (const category of newCategories) {
        if (category.id.startsWith('cat-imp-')) {
          const databaseId = await saveCategoryToSupabase(category);
          categoryIdMap.set(category.id, databaseId);
        }
      }

      const savedItems = [];
      for (const item of newItems) {
        const databaseId = await saveItemToSupabase(item, newCategories);
        const databaseCategoryId = categoryIdMap.get(item.category_id) || item.category_id;
        savedItems.push({ ...item, id: databaseId, category_id: databaseCategoryId });
      }

      const savedCategories = newCategories.map(category => categoryIdMap.has(category.id)
        ? { ...category, id: categoryIdMap.get(category.id) }
        : category);
      setCategories(savedCategories);
      setItems(savedItems);
      setSupabaseStatus('connected');
      setSupabaseMessage('Spreadsheet records saved to shared inventory.');
    } catch (error) {
      reportCloudSaveError(error);
      throw new Error(`Could not save import to shared inventory: ${error.message}`);
    }

    addNotification(
      'Import Completed',
      `Imported ${addedCount} added and ${updatedCount} updated records. Skipped ${skippedCount}.`,
      'success'
    );

    return { addedCount, updatedCount, skippedCount };
  };

  // SUPABASE CONFIG & SYNC
  const updateSupabaseCredentials = async (url, anonKey) => {
    saveSupabaseConfig(url, anonKey);
    const newConfig = { url, anonKey, isConfigured: Boolean(url && anonKey) };
    setSupabaseConfigState(newConfig);

    if (!newConfig.isConfigured) {
      setSupabaseStatus('disconnected');
      setSupabaseMessage('Supabase credentials cleared.');
      return { success: true };
    }

    setSupabaseStatus('connecting');
    setSupabaseMessage('Testing connection to Supabase...');

    const res = await testSupabaseConnection(url, anonKey);
    if (res.success) {
      setSupabaseStatus('connected');
      setSupabaseMessage(res.message);
      addNotification('Supabase Connected', 'External Supabase PostgreSQL is connected!', 'success');
      return { success: true, message: res.message };
    } else {
      setSupabaseStatus('error');
      setSupabaseMessage(res.message);
      addNotification('Supabase Connection Failed', res.message, 'error');
      return { success: false, message: res.message };
    }
  };

  // Push local data to Supabase PostgreSQL tables
  const pushDataToSupabase = async () => {
    const client = getActiveSupabaseClient();
    if (!client) {
      throw new Error('Supabase client is not configured. Please enter your credentials first.');
    }

    setSupabaseStatus('syncing');
    try {
      // 1. Categories
      for (const cat of categories) {
        await client.from('inventory_categories').upsert({
          name: cat.name,
          code: cat.code,
          description: cat.description,
          icon: cat.icon,
          color: cat.color
        }, { onConflict: 'code' });
      }

      // 2. Locations
      for (const loc of locations) {
        await client.from('inventory_locations').upsert({
          name: loc.name,
          code: loc.code,
          type: loc.type,
          address: loc.address,
          manager_name: loc.manager_name,
          phone: loc.phone,
          status: loc.status
        }, { onConflict: 'code' });
      }

      // Fetch freshly created categories & locations to get their UUIDs
      const { data: dbCats } = await client.from('inventory_categories').select('id, code');
      const { data: dbLocs } = await client.from('inventory_locations').select('id, code');

      const catMap = new Map((dbCats || []).map(c => [c.code, c.id]));
      const locMap = new Map((dbLocs || []).map(l => [l.code, l.id]));

      // 3. Items
      for (const it of items) {
        const localCat = categories.find(c => c.id === it.category_id);
        const localLoc = locations.find(l => l.id === it.location_id);
        const catUuid = localCat ? catMap.get(localCat.code) : null;
        const locUuid = localLoc ? locMap.get(localLoc.code) : null;

        await client.from('inventory_items').upsert({
          sku: it.sku,
          name: it.name,
          description: it.description,
          category_id: catUuid,
          location_id: locUuid,
          unit: it.unit || 'pcs',
          min_stock_level: it.min_stock_level || 3,
          current_stock: it.current_stock || 0,
          unit_price: it.unit_price || 0,
          cost_price: it.cost_price || 0,
          condition: it.condition || 'New',
          serial_number: it.serial_number,
          barcode: it.barcode,
          supplier: it.supplier,
          purchase_date: it.purchase_date,
          notes: it.notes,
          is_archived: it.is_archived || false
        }, { onConflict: 'sku' });
      }

      // 4. Employees
      for (const emp of employees) {
        await client.from('employees').upsert({
          emp_code: emp.emp_code,
          full_name: emp.full_name,
          email: emp.email,
          department: emp.department,
          role: emp.role,
          phone: emp.phone,
          status: emp.status
        }, { onConflict: 'emp_code' });
      }

      setSupabaseStatus('connected');
      const timeStr = new Date().toLocaleTimeString();
      setLastSyncTime(timeStr);
      setSupabaseMessage(`Last synchronized at ${timeStr}`);
      addNotification('Database Synchronized', 'All inventory data pushed to Supabase PostgreSQL!', 'success');
      return { success: true };
    } catch (err) {
      setSupabaseStatus('error');
      setSupabaseMessage(err.message);
      addNotification('Sync Error', err.message, 'error');
      throw err;
    }
  };

  // Clear all locally stored inventory data.
  const resetToDefaults = () => {
    setCategories(initialCategories);
    setLocations(initialLocations);
    setEmployees(initialEmployees);
    setItems(initialItems);
    setTransactions(initialTransactions);
    setAllocations(initialAllocations);
    localStorage.removeItem(STORAGE_KEY_CATEGORIES);
    localStorage.removeItem(STORAGE_KEY_LOCATIONS);
    localStorage.removeItem(STORAGE_KEY_EMPLOYEES);
    localStorage.removeItem(STORAGE_KEY_ITEMS);
    localStorage.removeItem(STORAGE_KEY_TRANSACTIONS);
    localStorage.removeItem(STORAGE_KEY_ALLOCATIONS);
    addNotification('Inventory cleared', 'All local inventory records have been removed.', 'info');
  };

  return (
    <InventoryContext.Provider
      value={{
        categories,
        locations,
        employees,
        items,
        transactions,
        allocations,
        currentUser,
        setCurrentUser,
        supabaseConfig,
        supabaseStatus,
        supabaseMessage,
        lastSyncTime,
        notifications,
        addNotification,
        removeNotification,
        addItem,
        updateItem,
        deleteItem,
        archiveItem,
        recordTransaction,
        addLocation,
        updateLocation,
        deleteLocation,
        addCategory,
        addEmployee,
        allocateAsset,
        returnAsset,
        importItemsBatch,
        updateSupabaseCredentials,
        loadInventoryFromSupabase,
        pushDataToSupabase,
        resetToDefaults
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
}

export function useInventory() {
  const context = useContext(InventoryContext);
  if (!context) {
    throw new Error('useInventory must be used within an InventoryProvider');
  }
  return context;
}
