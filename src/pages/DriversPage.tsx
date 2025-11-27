import { useState, useEffect } from 'react';
import { Plus, Search } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Driver } from '../types/database';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';

export default function DriversPage() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadDrivers();
  }, []);

  const loadDrivers = async () => {
    try {
      const { data, error } = await supabase
        .from('drivers')
        .select('*')
        .order('last_name', { ascending: true });

      if (error) throw error;
      setDrivers(data || []);
    } catch (error) {
      console.error('Error loading drivers:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredDrivers = drivers.filter(
    (d) =>
      `${d.first_name} ${d.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const columns = [
    {
      key: 'name',
      label: 'Name',
      render: (d: Driver) => (
        <span className="font-semibold text-slate-900">
          {d.first_name} {d.last_name}
        </span>
      ),
    },
    {
      key: 'email',
      label: 'Email',
      render: (d: Driver) => d.email || '-',
    },
    {
      key: 'phone',
      label: 'Phone',
      render: (d: Driver) => d.phone || '-',
    },
    {
      key: 'license_number',
      label: 'License',
      render: (d: Driver) => d.license_number || '-',
    },
    {
      key: 'status',
      label: 'Status',
      render: (d: Driver) => (
        <Badge variant={d.status === 'active' ? 'success' : 'error'}>
          {d.status}
        </Badge>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-slate-600">Loading drivers...</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Drivers</h1>
          <p className="text-slate-600 mt-1">Manage driver information and assignments</p>
        </div>
        <Button icon={Plus}>Add Driver</Button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="p-4 border-b border-slate-200">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <Table columns={columns} data={filteredDrivers} />
      </div>
    </div>
  );
}
