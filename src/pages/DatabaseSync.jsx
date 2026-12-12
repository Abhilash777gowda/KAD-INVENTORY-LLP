import React, { useState } from 'react';
import {
  Database,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  RefreshCw,
  UploadCloud,
  ShieldCheck,
  Server,
  Lock,
  Layers,
  ArrowRight
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export default function DatabaseSync({ onOpenSupabaseModal }) {
  const {
    items,
    categories,
    locations,
    transactions,
    allocations,
    employees,
    supabaseConfig,
    supabaseStatus,
    supabaseMessage,
    lastSyncTime,
    updateSupabaseCredentials,
    pushDataToSupabase
  } = useInventory();

  const [url, setUrl] = useState(supabaseConfig.url || '');
  const [anonKey, setAnonKey] = useState(supabaseConfig.anonKey || '');
  const [isTesting, setIsTesting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleTestAndSave = async (e) => {
    e.preventDefault();
    setIsTesting(true);
    setFeedback(null);
    try {
      const res = await updateSupabaseCredentials(url.trim(), anonKey.trim());
      setFeedback(res);
    } catch (err) {
      setFeedback({ success: false, message: err.message });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSync = async () => {
    setIsSyncing(true);
    setFeedback(null);
    try {
      await pushDataToSupabase();
      setFeedback({ success: true, message: 'All local records successfully synced to Supabase PostgreSQL!' });
    } catch (err) {
      setFeedback({ success: false, message: 'Sync failed: ' + err.message });
    } finally {
      setIsSyncing(false);
    }
  };

  const sqlSchema = `-- =========================================================================
-- KRISHI ABHI DRONES LLP - SUPABASE POSTGRESQL SCHEMA
-- =========================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'inventory_manager',
    department TEXT DEFAULT 'Operations',
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. CATEGORIES
CREATE TABLE IF NOT EXISTS public.inventory_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    code TEXT NOT NULL UNIQUE,
    description TEXT,
    icon TEXT DEFAULT 'Package',
    color TEXT DEFAULT '#EE7B26',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. LOCATIONS
CREATE TABLE IF NOT EXISTS public.inventory_locations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    code TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL DEFAULT 'Warehouse',
    address TEXT,
    manager_name TEXT,
    phone TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. ITEMS
CREATE TABLE IF NOT EXISTS public.inventory_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sku TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT,
    category_id UUID REFERENCES public.inventory_categories(id) ON DELETE SET NULL,
    location_id UUID REFERENCES public.inventory_locations(id) ON DELETE SET NULL,
    unit TEXT NOT NULL DEFAULT 'pcs',
    min_stock_level INTEGER NOT NULL DEFAULT 5,
    current_stock INTEGER NOT NULL DEFAULT 0 CHECK (current_stock >= 0),
    unit_price NUMERIC(12, 2) DEFAULT 0.00,
    cost_price NUMERIC(12, 2) DEFAULT 0.00,
    condition TEXT NOT NULL DEFAULT 'New',
    serial_number TEXT,
    barcode TEXT,
    supplier TEXT,
    purchase_date DATE,
    notes TEXT,
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. EMPLOYEES
CREATE TABLE IF NOT EXISTS public.employees (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    emp_code TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    email TEXT,
    department TEXT NOT NULL,
    role TEXT NOT NULL,
    phone TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. ASSET ALLOCATIONS
CREATE TABLE IF NOT EXISTS public.asset_allocations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    item_id UUID NOT NULL REFERENCES public.inventory_items(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    allocation_date DATE NOT NULL DEFAULT CURRENT_DATE,
    return_date DATE,
    condition_at_issue TEXT NOT NULL DEFAULT 'Good',
    condition_at_return TEXT,
    purpose TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    remarks TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. TRANSACTIONS
CREATE TABLE IF NOT EXISTS public.inventory_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    item_id UUID NOT NULL REFERENCES public.inventory_items(id) ON DELETE CASCADE,
    transaction_type TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    previous_stock INTEGER NOT NULL DEFAULT 0,
    new_stock INTEGER NOT NULL CHECK (new_stock >= 0),
    from_location_id UUID REFERENCES public.inventory_locations(id) ON DELETE SET NULL,
    to_location_id UUID REFERENCES public.inventory_locations(id) ON DELETE SET NULL,
    date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    person_responsible TEXT NOT NULL,
    reference_no TEXT,
    reason TEXT,
    remarks TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.inventory_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow All Operations" ON public.inventory_items FOR ALL USING (true);
CREATE POLICY "Allow All Categories" ON public.inventory_categories FOR ALL USING (true);
CREATE POLICY "Allow All Locations" ON public.inventory_locations FOR ALL USING (true);
CREATE POLICY "Allow All Employees" ON public.employees FOR ALL USING (true);
CREATE POLICY "Allow All Allocations" ON public.asset_allocations FOR ALL USING (true);
CREATE POLICY "Allow All Transactions" ON public.inventory_transactions FOR ALL USING (true);
`;

  const copySql = () => {
    navigator.clipboard.writeText(sqlSchema);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  };

  const tables = [
    { name: 'inventory_items', count: items.length, desc: 'Master drone parts, payloads, batteries & IT equipment' },
    { name: 'inventory_categories', count: categories.length, desc: 'Avionics, airframes, propulsion, safety & training modules' },
    { name: 'inventory_locations', count: locations.length, desc: 'Bengaluru HQ tech bays, Malur flight field & mobile vans' },
    { name: 'inventory_transactions', count: transactions.length, desc: 'Historical Stock In/Out movements, transfers & damage audit' },
    { name: 'asset_allocations', count: allocations.length, desc: 'Flight gear and laptops assigned to pilots & instructors' },
    { name: 'employees', count: employees.length, desc: 'RPTO pilots, flight instructors & drone assembly engineers' }
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Database className="w-5 h-5 text-[#EE7B26]" />
            <h2 className="font-heading font-bold text-base text-slate-900">
              Supabase PostgreSQL Architecture
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Cloud database configuration, Row Level Security (RLS) policies, and two-way synchronization
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <span className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border ${
            supabaseStatus === 'connected'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}>
            <span className={`w-2 h-2 rounded-full ${supabaseStatus === 'connected' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            <span>{supabaseStatus === 'connected' ? 'Supabase Live' : 'Local Persistence (Standby)'}</span>
          </span>
        </div>
      </div>

      {feedback && (
        <div className={`p-4 rounded-xl border flex items-start space-x-2 text-xs ${
          feedback.success ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          {feedback.success ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Grid: Credentials Form & Tables Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Credentials Form */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-heading font-bold text-sm text-slate-900 mb-1">
              Connect External Supabase Instance
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Enter your Supabase project credentials to connect the inventory tables to PostgreSQL.
            </p>

            <form onSubmit={handleTestAndSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Supabase Project URL
                </label>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://your-project.supabase.co"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Supabase Anon Key
                </label>
                <input
                  type="password"
                  value={anonKey}
                  onChange={(e) => setAnonKey(e.target.value)}
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden font-mono"
                />
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={isTesting}
                  className="px-4 py-2 bg-[#EE7B26] hover:bg-[#D96918] disabled:bg-slate-300 text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5"
                >
                  {isTesting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : null}
                  <span>{isTesting ? 'Testing...' : 'Save & Test Connection'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSync}
                  disabled={isSyncing || !url || !anonKey}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>{isSyncing ? 'Syncing...' : 'Push All Data to Supabase'}</span>
                </button>
              </div>
            </form>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 text-[11px] text-slate-500">
            {lastSyncTime ? (
              <span>Last synchronized to cloud: <strong>{lastSyncTime}</strong></span>
            ) : (
              <span>Local fallback storage active. No remote sync performed yet.</span>
            )}
          </div>
        </div>

        {/* Database Tables Summary */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <h3 className="font-heading font-bold text-sm text-slate-900 mb-1">
            Registered Relational Tables
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            PostgreSQL relational entities mapped to Krishi Abhi Drones inventory
          </p>

          <div className="space-y-2.5">
            {tables.map((tbl) => (
              <div key={tbl.name} className="p-3 bg-slate-50 hover:bg-slate-100/80 rounded-xl transition flex items-center justify-between text-xs">
                <div className="min-w-0 pr-2">
                  <span className="font-mono font-bold text-slate-800 block truncate">
                    {tbl.name}
                  </span>
                  <span className="text-[11px] text-slate-500 block truncate">
                    {tbl.desc}
                  </span>
                </div>
                <span className="bg-white border border-slate-200 font-bold px-2.5 py-1 rounded-lg text-slate-800 text-xs shrink-0 shadow-2xs">
                  {tbl.count} rows
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SQL Migration Schema Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-heading font-bold text-sm text-slate-900">
              Supabase SQL Migration Script
            </h3>
            <p className="text-xs text-slate-500">
              Run this script once in your Supabase project's SQL Editor to set up tables, triggers, and Row Level Security.
            </p>
          </div>

          <button
            onClick={copySql}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-2xs shrink-0"
          >
            {copiedSql ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copiedSql ? 'Copied to Clipboard!' : 'Copy SQL Schema'}</span>
          </button>
        </div>

        <div className="relative">
          <pre className="p-4 bg-slate-900 text-slate-200 rounded-xl text-xs font-mono max-h-80 overflow-x-auto overflow-y-auto leading-relaxed border border-slate-800">
            {sqlSchema}
          </pre>
        </div>
      </div>
    </div>
  );
}
