import { useState, useEffect } from 'react';
import { Plus, Search, Filter } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Vehicle } from '../types/database';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadVehicles();
  }, []);

  const loadVehicles = async () => {
    try {
      const { data, error } = await supabase
        .from('vehicles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setVehicles(data || []);
    } catch (error) {
      console.error('Error loading vehicles:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'active':
        return 'success';
      case 'maintenance':
        return 'warning';
      case 'inactive':
        return 'error';
      default:
        return 'default';
    }
  };

  const filteredVehicles = vehicles.filter(
    (v) =>
      v.registration.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.make.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.model.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const columns = [
    {
      key: 'registration',
      label: 'Registration',
      render: (v: Vehicle) => (
        <span className="font-semibold text-slate-900">{v.registration}</span>
      ),
    },
    {
      key: 'make',
      label: 'Make & Model',
      render: (v: Vehicle) => (
        <span>
          {v.make} {v.model} {v.year && `(${v.year})`}
        </span>
      ),
    },
    {
      key: 'vehicle_type',
      label: 'Type',
      render: (v: Vehicle) => (
        <span className="capitalize">{v.vehicle_type}</span>
      ),
    },
    {
      key: 'odometer',
      label: 'Odometer',
      render: (v: Vehicle) => (
        <span>{v.odometer.toLocaleString()} km</span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (v: Vehicle) => (
        <Badge variant={getStatusVariant(v.status)}>
          {v.status}
        </Badge>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-slate-600">Loading vehicles...</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Vehicle Fleet</h1>
          <p className="text-slate-600 mt-1">Manage and track all vehicles</p>
        </div>
        <Button icon={Plus}>Add Vehicle</Button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="p-4 border-b border-slate-200 flex items-center space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by registration, make, or model..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <Button variant="secondary" icon={Filter}>
            Filter
          </Button>
        </div>

        <Table columns={columns} data={filteredVehicles} />
      </div>
    </div>
  );
}
