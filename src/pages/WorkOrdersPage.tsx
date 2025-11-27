import { useState, useEffect } from 'react';
import { Plus, Search, Filter, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { WorkOrder, Vehicle } from '../types/database';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';

interface WorkOrderWithVehicle extends WorkOrder {
  vehicle?: Vehicle;
}

export default function WorkOrdersPage() {
  const [workOrders, setWorkOrders] = useState<WorkOrderWithVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    loadWorkOrders();
  }, []);

  const loadWorkOrders = async () => {
    try {
      const { data, error } = await supabase
        .from('work_orders')
        .select(`
          *,
          vehicle:vehicles(*)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setWorkOrders(data || []);
    } catch (error) {
      console.error('Error loading work orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'in_progress':
        return 'info';
      case 'on_hold':
        return 'warning';
      case 'cancelled':
        return 'error';
      default:
        return 'default';
    };
  };

  const getPriorityVariant = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'error';
      case 'high':
        return 'warning';
      case 'medium':
        return 'info';
      default:
        return 'default';
    }
  };

  const filteredWorkOrders = workOrders.filter((wo) => {
    const matchesSearch =
      wo.wo_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      wo.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      wo.vehicle?.registration.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || wo.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const columns = [
    {
      key: 'wo_number',
      label: 'WO Number',
      render: (wo: WorkOrderWithVehicle) => (
        <span className="font-semibold text-slate-900">{wo.wo_number}</span>
      ),
    },
    {
      key: 'vehicle',
      label: 'Vehicle',
      render: (wo: WorkOrderWithVehicle) => (
        <span>{wo.vehicle?.registration || '-'}</span>
      ),
    },
    {
      key: 'title',
      label: 'Title',
      render: (wo: WorkOrderWithVehicle) => wo.title,
    },
    {
      key: 'work_type',
      label: 'Type',
      render: (wo: WorkOrderWithVehicle) => (
        <span className="capitalize">{wo.work_type.replace('_', ' ')}</span>
      ),
    },
    {
      key: 'priority',
      label: 'Priority',
      render: (wo: WorkOrderWithVehicle) => (
        <Badge variant={getPriorityVariant(wo.priority)}>
          {wo.priority}
        </Badge>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (wo: WorkOrderWithVehicle) => (
        <Badge variant={getStatusVariant(wo.status)}>
          {wo.status.replace('_', ' ')}
        </Badge>
      ),
    },
    {
      key: 'total_cost',
      label: 'Total Cost',
      render: (wo: WorkOrderWithVehicle) => (
        <span className="font-semibold">${wo.total_cost.toFixed(2)}</span>
      ),
    },
  ];

  const stats = [
    {
      label: 'Open',
      value: workOrders.filter((wo) => wo.status === 'open').length,
      icon: Clock,
      color: 'bg-blue-100 text-blue-600',
    },
    {
      label: 'In Progress',
      value: workOrders.filter((wo) => wo.status === 'in_progress').length,
      icon: AlertCircle,
      color: 'bg-orange-100 text-orange-600',
    },
    {
      label: 'Completed',
      value: workOrders.filter((wo) => wo.status === 'completed').length,
      icon: CheckCircle2,
      color: 'bg-green-100 text-green-600',
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-slate-600">Loading work orders...</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Work Orders</h1>
          <p className="text-slate-600 mt-1">Manage maintenance and repair work orders</p>
        </div>
        <Button icon={Plus}>Create Work Order</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">{stat.label}</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">{stat.value}</p>
              </div>
              <div className={`w-12 h-12 ${stat.color} rounded-lg flex items-center justify-center`}>
                <stat.icon className="w-6 h-6" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="p-4 border-b border-slate-200 flex items-center space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by WO number, title, or vehicle..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Status</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="on_hold">On Hold</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <Button variant="secondary" icon={Filter}>
            More Filters
          </Button>
        </div>

        <Table columns={columns} data={filteredWorkOrders} />
      </div>
    </div>
  );
}
