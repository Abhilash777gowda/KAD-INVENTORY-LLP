-- =========================================================================
-- KRISHI ABHI DRONES LLP - OFFICE & DRONE INVENTORY MANAGEMENT SYSTEM
-- Supabase PostgreSQL Schema with RLS and Auto Stock Triggers
-- =========================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'employee' CHECK (role IN ('super_admin', 'employee', 'inventory_manager', 'flight_instructor', 'technician', 'viewer')),
    department TEXT DEFAULT 'Operations',
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ALTER COLUMN role SET DEFAULT 'employee';
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check
    CHECK (role IN ('super_admin', 'employee', 'inventory_manager', 'flight_instructor', 'technician', 'viewer'));

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''), NEW.email),
        'employee'
    )
    ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = EXCLUDED.full_name;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

INSERT INTO public.profiles (id, email, full_name, role)
SELECT id, email, COALESCE(NULLIF(raw_user_meta_data ->> 'full_name', ''), email), 'employee'
FROM auth.users
WHERE email IS NOT NULL
ON CONFLICT (id) DO NOTHING;

-- 2. INVENTORY CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS public.inventory_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    code TEXT NOT NULL UNIQUE,
    description TEXT,
    icon TEXT DEFAULT 'Package',
    color TEXT DEFAULT '#EE7B26',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. INVENTORY LOCATIONS TABLE
CREATE TABLE IF NOT EXISTS public.inventory_locations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    code TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL DEFAULT 'Warehouse' CHECK (type IN ('Warehouse', 'RPTO Ground', 'Assembly Lab', 'Field Van', 'Office Store', 'R&D Lab')),
    address TEXT,
    manager_name TEXT,
    phone TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. INVENTORY ITEMS TABLE
CREATE TABLE IF NOT EXISTS public.inventory_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sku TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT,
    category_id UUID REFERENCES public.inventory_categories(id) ON DELETE SET NULL,
    location_id UUID REFERENCES public.inventory_locations(id) ON DELETE SET NULL,
    unit TEXT NOT NULL DEFAULT 'pcs' CHECK (unit IN ('pcs', 'sets', 'pairs', 'rolls', 'liters', 'meters', 'kg', 'boxes')),
    min_stock_level INTEGER NOT NULL DEFAULT 5,
    current_stock INTEGER NOT NULL DEFAULT 0 CHECK (current_stock >= 0),
    unit_price NUMERIC(12, 2) DEFAULT 0.00,
    cost_price NUMERIC(12, 2) DEFAULT 0.00,
    condition TEXT NOT NULL DEFAULT 'New' CHECK (condition IN ('New', 'Operational', 'Needs Repair', 'Damaged', 'Decommissioned')),
    serial_number TEXT,
    barcode TEXT,
    supplier TEXT,
    purchase_date DATE,
    notes TEXT,
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. EMPLOYEES TABLE
CREATE TABLE IF NOT EXISTS public.employees (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    emp_code TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    email TEXT,
    department TEXT NOT NULL CHECK (department IN ('RPTO Pilots & Instructors', 'Drone Engineering', 'Field Operations', 'Admin & Accounts', 'R&D Tech')),
    role TEXT NOT NULL,
    phone TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'on_leave', 'resigned')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. ASSET ALLOCATIONS TABLE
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
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'returned', 'overdue')),
    remarks TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. INVENTORY TRANSACTIONS TABLE
CREATE TABLE IF NOT EXISTS public.inventory_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    item_id UUID NOT NULL REFERENCES public.inventory_items(id) ON DELETE CASCADE,
    transaction_type TEXT NOT NULL CHECK (transaction_type IN ('stock_in', 'stock_out', 'adjustment', 'transfer', 'damaged', 'lost')),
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

-- INDEXES FOR FAST QUERYING
CREATE INDEX IF NOT EXISTS idx_inventory_items_category ON public.inventory_items(category_id);
CREATE INDEX IF NOT EXISTS idx_inventory_items_location ON public.inventory_items(location_id);
CREATE INDEX IF NOT EXISTS idx_inventory_items_sku ON public.inventory_items(sku);
CREATE INDEX IF NOT EXISTS idx_transactions_item ON public.inventory_transactions(item_id);
CREATE INDEX IF NOT EXISTS idx_allocations_employee ON public.asset_allocations(employee_id);
CREATE INDEX IF NOT EXISTS idx_allocations_item ON public.asset_allocations(item_id);

-- AUTOMATIC STOCK UPDATE TRIGGER
CREATE OR REPLACE FUNCTION public.handle_inventory_transaction()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.inventory_items
    SET current_stock = NEW.new_stock,
        updated_at = NOW()
    WHERE id = NEW.item_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_inventory_transaction ON public.inventory_transactions;
CREATE TRIGGER trg_inventory_transaction
AFTER INSERT ON public.inventory_transactions
FOR EACH ROW
EXECUTE FUNCTION public.handle_inventory_transaction();

-- ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public Read Categories" ON public.inventory_categories;
DROP POLICY IF EXISTS "Public Write Categories" ON public.inventory_categories;
DROP POLICY IF EXISTS "Public Read Locations" ON public.inventory_locations;
DROP POLICY IF EXISTS "Public Write Locations" ON public.inventory_locations;
DROP POLICY IF EXISTS "Public Read Items" ON public.inventory_items;
DROP POLICY IF EXISTS "Public Write Items" ON public.inventory_items;
DROP POLICY IF EXISTS "Public Read Employees" ON public.employees;
DROP POLICY IF EXISTS "Public Write Employees" ON public.employees;
DROP POLICY IF EXISTS "Public Read Allocations" ON public.asset_allocations;
DROP POLICY IF EXISTS "Public Write Allocations" ON public.asset_allocations;
DROP POLICY IF EXISTS "Public Read Transactions" ON public.inventory_transactions;
DROP POLICY IF EXISTS "Public Write Transactions" ON public.inventory_transactions;
DROP POLICY IF EXISTS "Authenticated manage categories" ON public.inventory_categories;
DROP POLICY IF EXISTS "Authenticated manage locations" ON public.inventory_locations;
DROP POLICY IF EXISTS "Authenticated manage items" ON public.inventory_items;
DROP POLICY IF EXISTS "Authenticated manage employees" ON public.employees;
DROP POLICY IF EXISTS "Authenticated manage allocations" ON public.asset_allocations;
DROP POLICY IF EXISTS "Authenticated manage transactions" ON public.inventory_transactions;
DROP POLICY IF EXISTS "Authenticated users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Authenticated users can create employee profile" ON public.profiles;
DROP POLICY IF EXISTS "Public Read Profiles" ON public.profiles;
DROP POLICY IF EXISTS "Public Write Profiles" ON public.profiles;

CREATE POLICY "Authenticated manage categories" ON public.inventory_categories
    FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated manage locations" ON public.inventory_locations
    FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated manage items" ON public.inventory_items
    FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated manage employees" ON public.employees
    FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated manage allocations" ON public.asset_allocations
    FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated manage transactions" ON public.inventory_transactions
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can view own profile" ON public.profiles
    FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Authenticated users can create employee profile" ON public.profiles
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = id AND role = 'employee');

-- Promote a registered user to admin from the Supabase SQL Editor (replace the email):
-- UPDATE public.profiles SET role = 'super_admin' WHERE email = lower('admin@example.com');
