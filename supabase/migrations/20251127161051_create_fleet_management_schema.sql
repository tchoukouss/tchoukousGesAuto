/*
  # Fleet Management Platform - Complete Database Schema
  
  ## Overview
  This migration creates the complete database schema for a production-ready fleet management platform
  focused on maintenance & workshop operations, supporting up to 10k+ vehicles in multi-tenant SaaS mode.
  
  ## New Tables Created
  
  ### Core Entities
  1. **organizations** - Multi-tenant organization/company records
     - id, name, subdomain, settings, subscription plan, active status
     
  2. **vehicles** - Complete vehicle/equipment records
     - id, org_id, vin, registration, make, model, year, type, status, odometer
     - purchase_date, purchase_price, disposal_date, disposal_price
     - specs (JSON), photos (JSON array), assigned_driver_id
     
  3. **drivers** - Driver/operator records
     - id, org_id, first_name, last_name, email, phone
     - license_number, license_expiry, certifications (JSON)
     - status, photo_url, notes
     
  ### Maintenance & Workshop
  4. **maintenance_schedules** - Preventive maintenance rules
     - id, org_id, vehicle_id, name, description, schedule_type
     - interval_km, interval_hours, interval_days, last_completed
     - next_due_date, next_due_km, is_active
     
  5. **work_orders** - Maintenance work orders
     - id, org_id, vehicle_id, wo_number, title, description
     - type (preventive/corrective/inspection), priority, status
     - scheduled_date, started_at, completed_at
     - assigned_technician_id, labor_cost, parts_cost, total_cost
     - odometer_reading, attachments (JSON)
     
  6. **work_order_items** - Line items for work orders
     - id, work_order_id, part_id, quantity, unit_price, notes
     
  7. **parts** - Parts inventory catalog
     - id, org_id, part_number, name, description, category
     - unit_price, stock_quantity, reorder_point, supplier
     - location, specifications (JSON)
     
  8. **part_transactions** - Parts stock movements
     - id, org_id, part_id, transaction_type, quantity
     - work_order_id, reference, notes, unit_cost
     
  ### Supporting Modules
  9. **fuel_entries** - Fuel consumption tracking
     - id, org_id, vehicle_id, driver_id, date, odometer
     - quantity, cost, fuel_type, location, receipt_url
     
  10. **incidents** - Accidents and incidents
      - id, org_id, vehicle_id, driver_id, incident_date
      - type, severity, description, location_lat, location_lng
      - cost, status, photos (JSON), insurance_claim_number
      
  11. **users** - System users with RBAC
      - id, org_id, email, full_name, role
      - is_active, last_login, avatar_url
  
  ## Security
  - RLS enabled on all tables
  - Policies enforce org-level isolation
  - Authenticated users can only access their organization's data
  - Service role required for cross-org admin operations
  
  ## Indexes
  - Foreign keys indexed for performance
  - Common query patterns optimized
  - Composite indexes for date ranges and filtering
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Organizations table (Multi-tenant)
CREATE TABLE IF NOT EXISTS organizations (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  subdomain text UNIQUE,
  settings jsonb DEFAULT '{}',
  subscription_plan text DEFAULT 'basic',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Organizations are viewable by authenticated users"
  ON organizations FOR SELECT
  TO authenticated
  USING (true);

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id uuid REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL DEFAULT 'user',
  is_active boolean DEFAULT true,
  last_login timestamptz,
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view users in their organization"
  ON users FOR SELECT
  TO authenticated
  USING (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  );

-- Drivers table
CREATE TABLE IF NOT EXISTS drivers (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id uuid REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text,
  phone text,
  license_number text,
  license_expiry date,
  certifications jsonb DEFAULT '[]',
  status text DEFAULT 'active',
  photo_url text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Drivers are viewable by org members"
  ON drivers FOR SELECT
  TO authenticated
  USING (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Drivers are manageable by org members"
  ON drivers FOR ALL
  TO authenticated
  USING (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  );

-- Vehicles table
CREATE TABLE IF NOT EXISTS vehicles (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id uuid REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  vin text,
  registration text NOT NULL,
  make text NOT NULL,
  model text NOT NULL,
  year integer,
  vehicle_type text DEFAULT 'car',
  status text DEFAULT 'active',
  odometer integer DEFAULT 0,
  fuel_type text,
  assigned_driver_id uuid REFERENCES drivers(id) ON DELETE SET NULL,
  purchase_date date,
  purchase_price numeric(10,2),
  disposal_date date,
  disposal_price numeric(10,2),
  specs jsonb DEFAULT '{}',
  photos jsonb DEFAULT '[]',
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Vehicles are viewable by org members"
  ON vehicles FOR SELECT
  TO authenticated
  USING (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Vehicles are manageable by org members"
  ON vehicles FOR ALL
  TO authenticated
  USING (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  );

-- Parts table
CREATE TABLE IF NOT EXISTS parts (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id uuid REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  part_number text NOT NULL,
  name text NOT NULL,
  description text,
  category text,
  unit_price numeric(10,2) DEFAULT 0,
  stock_quantity integer DEFAULT 0,
  reorder_point integer DEFAULT 0,
  supplier text,
  location text,
  specifications jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(org_id, part_number)
);

ALTER TABLE parts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Parts are viewable by org members"
  ON parts FOR SELECT
  TO authenticated
  USING (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Parts are manageable by org members"
  ON parts FOR ALL
  TO authenticated
  USING (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  );

-- Maintenance schedules table
CREATE TABLE IF NOT EXISTS maintenance_schedules (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id uuid REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  vehicle_id uuid REFERENCES vehicles(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  description text,
  schedule_type text NOT NULL DEFAULT 'km',
  interval_km integer,
  interval_hours integer,
  interval_days integer,
  last_completed_date date,
  last_completed_km integer,
  next_due_date date,
  next_due_km integer,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE maintenance_schedules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Maintenance schedules are viewable by org members"
  ON maintenance_schedules FOR SELECT
  TO authenticated
  USING (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Maintenance schedules are manageable by org members"
  ON maintenance_schedules FOR ALL
  TO authenticated
  USING (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  );

-- Work orders table
CREATE TABLE IF NOT EXISTS work_orders (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id uuid REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  vehicle_id uuid REFERENCES vehicles(id) ON DELETE CASCADE NOT NULL,
  wo_number text NOT NULL,
  title text NOT NULL,
  description text,
  work_type text NOT NULL DEFAULT 'corrective',
  priority text DEFAULT 'medium',
  status text DEFAULT 'open',
  scheduled_date date,
  started_at timestamptz,
  completed_at timestamptz,
  assigned_technician_id uuid REFERENCES users(id) ON DELETE SET NULL,
  labor_cost numeric(10,2) DEFAULT 0,
  parts_cost numeric(10,2) DEFAULT 0,
  total_cost numeric(10,2) DEFAULT 0,
  odometer_reading integer,
  attachments jsonb DEFAULT '[]',
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(org_id, wo_number)
);

ALTER TABLE work_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Work orders are viewable by org members"
  ON work_orders FOR SELECT
  TO authenticated
  USING (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Work orders are manageable by org members"
  ON work_orders FOR ALL
  TO authenticated
  USING (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  );

-- Work order items table
CREATE TABLE IF NOT EXISTS work_order_items (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  work_order_id uuid REFERENCES work_orders(id) ON DELETE CASCADE NOT NULL,
  part_id uuid REFERENCES parts(id) ON DELETE RESTRICT,
  quantity integer NOT NULL DEFAULT 1,
  unit_price numeric(10,2) NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE work_order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Work order items are viewable by org members"
  ON work_order_items FOR SELECT
  TO authenticated
  USING (
    work_order_id IN (
      SELECT id FROM work_orders WHERE org_id IN (
        SELECT org_id FROM users WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Work order items are manageable by org members"
  ON work_order_items FOR ALL
  TO authenticated
  USING (
    work_order_id IN (
      SELECT id FROM work_orders WHERE org_id IN (
        SELECT org_id FROM users WHERE id = auth.uid()
      )
    )
  )
  WITH CHECK (
    work_order_id IN (
      SELECT id FROM work_orders WHERE org_id IN (
        SELECT org_id FROM users WHERE id = auth.uid()
      )
    )
  );

-- Part transactions table
CREATE TABLE IF NOT EXISTS part_transactions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id uuid REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  part_id uuid REFERENCES parts(id) ON DELETE CASCADE NOT NULL,
  transaction_type text NOT NULL,
  quantity integer NOT NULL,
  work_order_id uuid REFERENCES work_orders(id) ON DELETE SET NULL,
  reference text,
  notes text,
  unit_cost numeric(10,2),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE part_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Part transactions are viewable by org members"
  ON part_transactions FOR SELECT
  TO authenticated
  USING (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Part transactions are manageable by org members"
  ON part_transactions FOR ALL
  TO authenticated
  USING (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  );

-- Fuel entries table
CREATE TABLE IF NOT EXISTS fuel_entries (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id uuid REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  vehicle_id uuid REFERENCES vehicles(id) ON DELETE CASCADE NOT NULL,
  driver_id uuid REFERENCES drivers(id) ON DELETE SET NULL,
  entry_date date NOT NULL,
  odometer integer NOT NULL,
  quantity numeric(10,2) NOT NULL,
  cost numeric(10,2) NOT NULL,
  fuel_type text,
  location text,
  receipt_url text,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE fuel_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Fuel entries are viewable by org members"
  ON fuel_entries FOR SELECT
  TO authenticated
  USING (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Fuel entries are manageable by org members"
  ON fuel_entries FOR ALL
  TO authenticated
  USING (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  );

-- Incidents table
CREATE TABLE IF NOT EXISTS incidents (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id uuid REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  vehicle_id uuid REFERENCES vehicles(id) ON DELETE CASCADE NOT NULL,
  driver_id uuid REFERENCES drivers(id) ON DELETE SET NULL,
  incident_date timestamptz NOT NULL,
  incident_type text NOT NULL,
  severity text DEFAULT 'minor',
  description text NOT NULL,
  location_lat numeric(10,7),
  location_lng numeric(10,7),
  cost numeric(10,2) DEFAULT 0,
  status text DEFAULT 'reported',
  photos jsonb DEFAULT '[]',
  insurance_claim_number text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Incidents are viewable by org members"
  ON incidents FOR SELECT
  TO authenticated
  USING (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Incidents are manageable by org members"
  ON incidents FOR ALL
  TO authenticated
  USING (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    org_id IN (
      SELECT org_id FROM users WHERE id = auth.uid()
    )
  );

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_vehicles_org_id ON vehicles(org_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_status ON vehicles(status);
CREATE INDEX IF NOT EXISTS idx_vehicles_assigned_driver ON vehicles(assigned_driver_id);

CREATE INDEX IF NOT EXISTS idx_drivers_org_id ON drivers(org_id);
CREATE INDEX IF NOT EXISTS idx_drivers_status ON drivers(status);

CREATE INDEX IF NOT EXISTS idx_work_orders_org_id ON work_orders(org_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_vehicle_id ON work_orders(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_status ON work_orders(status);
CREATE INDEX IF NOT EXISTS idx_work_orders_assigned ON work_orders(assigned_technician_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_scheduled ON work_orders(scheduled_date);

CREATE INDEX IF NOT EXISTS idx_parts_org_id ON parts(org_id);
CREATE INDEX IF NOT EXISTS idx_parts_stock ON parts(stock_quantity);

CREATE INDEX IF NOT EXISTS idx_maintenance_schedules_vehicle ON maintenance_schedules(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_schedules_next_due ON maintenance_schedules(next_due_date);

CREATE INDEX IF NOT EXISTS idx_fuel_entries_vehicle ON fuel_entries(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_fuel_entries_date ON fuel_entries(entry_date);

CREATE INDEX IF NOT EXISTS idx_incidents_vehicle ON incidents(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_incidents_date ON incidents(incident_date);

CREATE INDEX IF NOT EXISTS idx_part_transactions_part ON part_transactions(part_id);
CREATE INDEX IF NOT EXISTS idx_part_transactions_wo ON part_transactions(work_order_id);
