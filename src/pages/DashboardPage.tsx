import { useState, useEffect } from 'react';
import { Car, Wrench, Package, AlertCircle, DollarSign, TrendingUp, Calendar, Users } from 'lucide-react';
import { supabase } from '../lib/supabase';
import StatCard from '../components/StatCard';
import Badge from '../components/Badge';

interface DashboardStats {
  totalVehicles: number;
  activeVehicles: number;
  totalWorkOrders: number;
  openWorkOrders: number;
  completedWorkOrders: number;
  totalParts: number;
  lowStockParts: number;
  overdueMaintenances: number;
  totalMaintenanceCost: number;
  totalIncidents: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalVehicles: 0,
    activeVehicles: 0,
    totalWorkOrders: 0,
    openWorkOrders: 0,
    completedWorkOrders: 0,
    totalParts: 0,
    lowStockParts: 0,
    overdueMaintenances: 0,
    totalMaintenanceCost: 0,
    totalIncidents: 0,
  });
  const [loading, setLoading] = useState(true);
  const [recentWorkOrders, setRecentWorkOrders] = useState<any[]>([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [
        vehiclesResult,
        workOrdersResult,
        partsResult,
        maintenanceResult,
        incidentsResult,
      ] = await Promise.all([
        supabase.from('vehicles').select('status'),
        supabase.from('work_orders').select('status, total_cost, vehicle:vehicles(registration), created_at').order('created_at', { ascending: false }).limit(5),
        supabase.from('parts').select('stock_quantity, reorder_point'),
        supabase.from('maintenance_schedules').select('next_due_date, is_active'),
        supabase.from('incidents').select('id'),
      ]);

      const vehicles = vehiclesResult.data || [];
      const workOrders = workOrdersResult.data || [];
      const parts = partsResult.data || [];
      const maintenances = maintenanceResult.data || [];
      const incidents = incidentsResult.data || [];

      const today = new Date();
      const overdueCount = maintenances.filter((m) => {
        if (!m.next_due_date || !m.is_active) return false;
        return new Date(m.next_due_date) <= today;
      }).length;

      const lowStockCount = parts.filter(
        (p) => p.stock_quantity <= p.reorder_point
      ).length;

      const completedWOs = workOrders.filter((wo) => wo.status === 'completed');
      const totalCost = completedWOs.reduce((sum, wo) => sum + (wo.total_cost || 0), 0);

      setStats({
        totalVehicles: vehicles.length,
        activeVehicles: vehicles.filter((v) => v.status === 'active').length,
        totalWorkOrders: workOrders.length,
        openWorkOrders: workOrders.filter((wo) => wo.status === 'open').length,
        completedWorkOrders: completedWOs.length,
        totalParts: parts.length,
        lowStockParts: lowStockCount,
        overdueMaintenances: overdueCount,
        totalMaintenanceCost: totalCost,
        totalIncidents: incidents.length,
      });

      setRecentWorkOrders(workOrders);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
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
      case 'open':
        return 'default';
      default:
        return 'default';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-slate-600">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-600 mt-1">Fleet management overview and key metrics</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Vehicles"
          value={stats.totalVehicles}
          icon={Car}
          color="blue"
          trend={{ value: `${stats.activeVehicles} active`, positive: true }}
        />
        <StatCard
          title="Work Orders"
          value={stats.openWorkOrders}
          icon={Wrench}
          color="orange"
          trend={{ value: `${stats.completedWorkOrders} completed`, positive: true }}
        />
        <StatCard
          title="Parts Inventory"
          value={stats.totalParts}
          icon={Package}
          color="green"
          trend={{ value: `${stats.lowStockParts} low stock`, positive: false }}
        />
        <StatCard
          title="Maintenance Alerts"
          value={stats.overdueMaintenances}
          icon={AlertCircle}
          color="red"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm font-medium text-slate-600">Maintenance Costs</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                ${stats.totalMaintenanceCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-xs text-slate-500">This month</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm font-medium text-slate-600">Fleet Utilization</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {stats.totalVehicles > 0
                  ? Math.round((stats.activeVehicles / stats.totalVehicles) * 100)
                  : 0}%
              </p>
            </div>
            <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-xs text-slate-500">Active vehicles</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm font-medium text-slate-600">Incidents Reported</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{stats.totalIncidents}</p>
            </div>
            <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-xs text-slate-500">Total incidents</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="p-6 border-b border-slate-200">
            <h3 className="font-semibold text-slate-900">Recent Work Orders</h3>
          </div>
          <div className="p-6">
            {recentWorkOrders.length === 0 ? (
              <p className="text-slate-500 text-center py-8">No work orders yet</p>
            ) : (
              <div className="space-y-4">
                {recentWorkOrders.map((wo) => (
                  <div key={wo.id} className="flex items-center justify-between pb-4 border-b border-slate-100 last:border-0">
                    <div className="flex-1">
                      <p className="font-medium text-slate-900">{wo.vehicle?.registration || 'Unknown Vehicle'}</p>
                      <p className="text-sm text-slate-600 mt-0.5">
                        {new Date(wo.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center space-x-3">
                      <span className="font-semibold text-slate-900">${wo.total_cost?.toFixed(2) || '0.00'}</span>
                      <Badge variant={getStatusVariant(wo.status)}>
                        {wo.status.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="p-6 border-b border-slate-200">
            <h3 className="font-semibold text-slate-900">Quick Actions</h3>
          </div>
          <div className="p-6 grid grid-cols-2 gap-4">
            <a
              href="#work-orders"
              className="p-4 border-2 border-slate-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all group"
            >
              <Wrench className="w-8 h-8 text-slate-600 group-hover:text-blue-600 mb-2" />
              <p className="font-medium text-slate-900">New Work Order</p>
            </a>
            <a
              href="#vehicles"
              className="p-4 border-2 border-slate-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all group"
            >
              <Car className="w-8 h-8 text-slate-600 group-hover:text-blue-600 mb-2" />
              <p className="font-medium text-slate-900">Add Vehicle</p>
            </a>
            <a
              href="#maintenance"
              className="p-4 border-2 border-slate-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all group"
            >
              <Calendar className="w-8 h-8 text-slate-600 group-hover:text-blue-600 mb-2" />
              <p className="font-medium text-slate-900">Schedule Maintenance</p>
            </a>
            <a
              href="#drivers"
              className="p-4 border-2 border-slate-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all group"
            >
              <Users className="w-8 h-8 text-slate-600 group-hover:text-blue-600 mb-2" />
              <p className="font-medium text-slate-900">Add Driver</p>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
