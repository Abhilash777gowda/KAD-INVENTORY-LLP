import React, { useState } from 'react';
import {
  X,
  Database,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  UploadCloud
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export default function SupabaseModal({ isOpen, onClose }) {
  const {
    supabaseConfig,
    supabaseStatus,
    supabaseMessage,
    updateSupabaseCredentials,
    pushDataToSupabase,
    lastSyncTime
  } = useInventory();

  const [url, setUrl] = useState(supabaseConfig.url || '');
  const [anonKey, setAnonKey] = useState(supabaseConfig.anonKey || '');
  const [testing, setTesting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [copiedSql, setCopiedSql] = useState(false);
  const [activeTab, setActiveTab] = useState('connect'); // 'connect' | 'sql'

  if (!isOpen) return null;

  const handleTestAndSave = async (e) => {
    e.preventDefault();
    setTesting(true);
    setFeedback(null);
    try {
      const res = await updateSupabaseCredentials(url.trim(), anonKey.trim());
      setFeedback(res);
    } catch (err) {
      setFeedback({ success: false, message: err.message });
    } finally {
      setTesting(false);
    }
  };

  const handleSyncData = async () => {
    setSyncing(true);
    setFeedback(null);
    try {
      await pushDataToSupabase();
      setFeedback({ success: true, message: 'All local records successfully synced to Supabase PostgreSQL!' });
    } catch (err) {
      setFeedback({ success: false, message: 'Sync failed: ' + err.message });
    } finally {
      setSyncing(false);
    }
  };

  const sqlSchemaText = `-- =========================================================================
-- KRISHI ABHI DRONES LLP - SUPABASE POSTGRESQL SCHEMA
-- Execute in Supabase Dashboard -> SQL Editor
-- =========================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS public.inventory_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    code TEXT NOT NULL UNIQUE,
    description TEXT,
    icon TEXT DEFAULT 'Package',
    color TEXT DEFAULT '#EE7B26',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. LOCATIONS TABLE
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

-- 3. INVENTORY ITEMS TABLE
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

-- 4. EMPLOYEES TABLE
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

-- 5. ASSET ALLOCATIONS TABLE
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

-- 6. TRANSACTIONS TABLE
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

-- RLS POLICIES FOR INSTANT OFFICE ACCESS
ALTER TABLE public.inventory_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public Read All" ON public.inventory_items FOR ALL USING (true);
CREATE POLICY "Public Read Categories" ON public.inventory_categories FOR ALL USING (true);
CREATE POLICY "Public Read Locations" ON public.inventory_locations FOR ALL USING (true);
CREATE POLICY "Public Read Employees" ON public.employees FOR ALL USING (true);
CREATE POLICY "Public Read Allocations" ON public.asset_allocations FOR ALL USING (true);
CREATE POLICY "Public Read Transactions" ON public.inventory_transactions FOR ALL USING (true);
`;

  const copySqlToClipboard = () => {
    navigator.clipboard.writeText(sqlSchemaText);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden my-8 animate-fade-in">
        {/* Header */}
        <div className="px-6 py-4 bg-linear-to-r from-[#143817] to-[#1d4e21] text-white flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <Database className="w-5 h-5 text-[#EE7B26]" />
            <div>
              <h2 className="font-heading font-bold text-base text-white">
                Supabase PostgreSQL Database
              </h2>
              <p className="text-xs text-emerald-200/80">
                Connect external Supabase project for persistent cloud database storage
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

        {/* Tab switch */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-semibold px-6">
          <button
            onClick={() => setActiveTab('connect')}
            className={`py-3 border-b-2 mr-6 transition ${
              activeTab === 'connect'
                ? 'border-[#EE7B26] text-[#EE7B26]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Connection & Credentials
          </button>
          <button
            onClick={() => setActiveTab('sql')}
            className={`py-3 border-b-2 transition flex items-center gap-1.5 ${
              activeTab === 'sql'
                ? 'border-[#EE7B26] text-[#EE7B26]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <span>PostgreSQL Schema SQL</span>
            <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-1.5 py-0.2 rounded">
              Ready
            </span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {feedback && (
            <div className={`mb-4 p-3 rounded-xl border flex items-start space-x-2 text-xs ${
              feedback.success
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}>
              {feedback.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {activeTab === 'connect' && (
            <form onSubmit={handleTestAndSave} className="space-y-4">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2.5">
                  <span
                    className={`w-3 h-3 rounded-full ${
                      supabaseStatus === 'connected' ? 'bg-emerald-500 ring-2 ring-emerald-200' : 'bg-amber-500'
                    }`}
                  />
                  <div>
                    <span className="font-bold text-slate-800">
                      Status: {supabaseStatus === 'connected' ? 'Connected to Supabase' : 'Offline / Standby Mode'}
                    </span>
                    <p className="text-[11px] text-slate-500">
                      {supabaseMessage || 'System is running with local persistent storage fallback.'}
                    </p>
                  </div>
                </div>
                {lastSyncTime && (
                  <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-1 rounded font-medium">
                    Synced: {lastSyncTime}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Supabase Project URL
                </label>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://xyzcompany.supabase.co"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden font-mono"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Found in your Supabase Dashboard &rarr; Project Settings &rarr; API &rarr; Project URL
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Supabase Anon / Public API Key
                </label>
                <input
                  type="password"
                  value={anonKey}
                  onChange={(e) => setAnonKey(e.target.value)}
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#EE7B26] focus:outline-hidden font-mono"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Found in your Supabase Dashboard &rarr; Project Settings &rarr; API &rarr; Project API keys (anon / public)
                </p>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={handleSyncData}
                  disabled={syncing || !url || !anonKey}
                  className="w-full sm:w-auto px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>{syncing ? 'Pushing Data...' : 'Push Local Data to Supabase'}</span>
                </button>

                <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={testing}
                    className="px-5 py-2 bg-[#EE7B26] hover:bg-[#D96918] disabled:bg-slate-300 text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5"
                  >
                    {testing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : null}
                    <span>{testing ? 'Testing...' : 'Save & Test Connection'}</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {activeTab === 'sql' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-heading font-bold text-xs text-slate-800">
                    Supabase Migration Script
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Paste this into Supabase SQL Editor to initialize all 6 tables and security policies.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={copySqlToClipboard}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-2xs"
                >
                  {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedSql ? 'Copied SQL!' : 'Copy SQL Schema'}</span>
                </button>
              </div>

              <div className="relative">
                <pre className="p-4 bg-slate-900 text-slate-200 rounded-xl text-[11px] font-mono max-h-72 overflow-x-auto overflow-y-auto leading-relaxed border border-slate-800">
                  {sqlSchemaText}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
