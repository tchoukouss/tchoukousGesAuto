export interface Organization {
  id: string;
  name: string;
  subdomain: string | null;
  settings: Record<string, any>;
  subscription_plan: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Driver {
  id: string;
  org_id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  license_number: string | null;
  license_expiry: string | null;
  certifications: any[];
  status: string;
  photo_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Vehicle {
  id: string;
  org_id: string;
  vin: string | null;
  registration: string;
  make: string;
  model: string;
  year: number | null;
  vehicle_type: string;
  status: string;
  odometer: number;
  fuel_type: string | null;
  assigned_driver_id: string | null;
  purchase_date: string | null;
  purchase_price: number | null;
  disposal_date: string | null;
  disposal_price: number | null;
  specs: Record<string, any>;
  photos: string[];
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Part {
  id: string;
  org_id: string;
  part_number: string;
  name: string;
  description: string | null;
  category: string | null;
  unit_price: number;
  stock_quantity: number;
  reorder_point: number;
  supplier: string | null;
  location: string | null;
  specifications: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface MaintenanceSchedule {
  id: string;
  org_id: string;
  vehicle_id: string;
  name: string;
  description: string | null;
  schedule_type: string;
  interval_km: number | null;
  interval_hours: number | null;
  interval_days: number | null;
  last_completed_date: string | null;
  last_completed_km: number | null;
  next_due_date: string | null;
  next_due_km: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface WorkOrder {
  id: string;
  org_id: string;
  vehicle_id: string;
  wo_number: string;
  title: string;
  description: string | null;
  work_type: 'preventive' | 'corrective' | 'inspection';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'on_hold' | 'completed' | 'cancelled';
  scheduled_date: string | null;
  started_at: string | null;
  completed_at: string | null;
  assigned_technician_id: string | null;
  labor_cost: number;
  parts_cost: number;
  total_cost: number;
  odometer_reading: number | null;
  attachments: any[];
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkOrderItem {
  id: string;
  work_order_id: string;
  part_id: string | null;
  quantity: number;
  unit_price: number;
  notes: string | null;
  created_at: string;
}

export interface PartTransaction {
  id: string;
  org_id: string;
  part_id: string;
  transaction_type: string;
  quantity: number;
  work_order_id: string | null;
  reference: string | null;
  notes: string | null;
  unit_cost: number | null;
  created_at: string;
}

export interface FuelEntry {
  id: string;
  org_id: string;
  vehicle_id: string;
  driver_id: string | null;
  entry_date: string;
  odometer: number;
  quantity: number;
  cost: number;
  fuel_type: string | null;
  location: string | null;
  receipt_url: string | null;
  notes: string | null;
  created_at: string;
}

export interface Incident {
  id: string;
  org_id: string;
  vehicle_id: string;
  driver_id: string | null;
  incident_date: string;
  incident_type: string;
  severity: string;
  description: string;
  location_lat: number | null;
  location_lng: number | null;
  cost: number;
  status: string;
  photos: any[];
  insurance_claim_number: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
