import { useState, useEffect } from 'react';
import { Plus, Search, Calendar, AlertTriangle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { MaintenanceSchedule, Vehicle } from '../types/database';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';

interface MaintenanceWithVehicle extends MaintenanceSchedule {
  vehicle?: Vehicle;
}

export default function MaintenancePage() {
  const [schedules, setSchedules] = useState<MaintenanceWithVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadMaintenanceSchedules();
  }, []);

  const loadMaintenanceSchedules = async () => {
    try {
      const { data, error } = await supabase
        .from('maintenance_schedules')
        .select(`
          *,
          vehicle:vehicles(*)
        `)
        .order('next_due_date', { ascending: true });

      if (error) throw error;
      setSchedules(data || []);
    } catch (error) {
      console.error('Error loading maintenance schedules:', error);
    } finally {
      setLoading(false);
    }
  };

  const isDueOrOverdue = (schedule: MaintenanceSchedule) => {
    if (!schedule.next_due_date) return false;
    const dueDate = new Date(schedule.next_due_date);
    const today = new Date();
    return dueDate <= today;
  };

  const filteredSchedules = schedules.filter(
    (s) =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.vehicle?.registration.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const dueSchedules = filteredSchedules.filter((s) => isDueOrOverdue(s));

  const columns = [
    {
      key: 'vehicle',
      label: 'Vehicle',
      render: (s: MaintenanceWithVehicle) => (
        <span className="font-semibold text-slate-900">{s.vehicle?.registration || '-'}</span>
      ),
    },
    {
      key: 'name',
      label: 'Maintenance Task',
      render: (s: MaintenanceWithVehicle) => s.name,
    },
    {
      key: 'schedule_type',
      label: 'Schedule Type',
      render: (s: MaintenanceWithVehicle) => (
        <span className="capitalize">{s.schedule_type}</span>
      ),
    },
    {
      key: 'interval',
      label: 'Interval',
      render: (s: MaintenanceWithVehicle) => {
        if (s.schedule_type === 'km' && s.interval_km) {
          return `${s.interval_km.toLocaleString()} km`;
        }
        if (s.schedule_type === 'hours' && s.interval_hours) {
          return `${s.interval_hours} hours`;
        }
        if (s.schedule_type === 'date' && s.interval_days) {
          return `${s.interval_days} days`;
        }
        return '-';
      },
    },
    {
      key: 'next_due_date',
      label: 'Next Due',
      render: (s: MaintenanceWithVehicle) => {
        if (!s.next_due_date) return '-';
        const isOverdue = isDueOrOverdue(s);
        return (
          <div className="flex items-center space-x-2">
            {isOverdue && <AlertTriangle className="w-4 h-4 text-red-500" />}
            <span className={isOverdue ? 'text-red-600 font-semibold' : ''}>
              {new Date(s.next_due_date).toLocaleDateString()}
            </span>
          </div>
        );
      },
    },
    {
      key: 'is_active',
      label: 'Status',
      render: (s: MaintenanceWithVehicle) => (
        <Badge variant={s.is_active ? 'success' : 'default'}>
          {s.is_active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-slate-600">Loading maintenance schedules...</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Preventive Maintenance</h1>
          <p className="text-slate-600 mt-1">Manage scheduled maintenance tasks</p>
        </div>
        <Button icon={Plus}>Add Schedule</Button>
      </div>

      {dueSchedules.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="flex items-start space-x-3">
            <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5" />
            <div>
              <h3 className="font-semibold text-red-900">
                {dueSchedules.length} Maintenance Task{dueSchedules.length > 1 ? 's' : ''} Due
              </h3>
              <p className="text-sm text-red-700 mt-1">
                The following maintenance tasks are due or overdue and require immediate attention.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">Total Schedules</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">{schedules.length}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center">
              <Calendar className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">Due/Overdue</p>
              <p className="mt-2 text-3xl font-bold text-red-600">{dueSchedules.length}</p>
            </div>
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">Active Schedules</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {schedules.filter((s) => s.is_active).length}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 text-green-600 rounded-lg flex items-center justify-center">
              <Calendar className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="p-4 border-b border-slate-200">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by task name or vehicle..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <Table columns={columns} data={filteredSchedules} />
      </div>
    </div>
  );
}
