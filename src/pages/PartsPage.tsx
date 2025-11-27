import { useState, useEffect } from 'react';
import { Plus, Search, AlertTriangle, Package } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Part } from '../types/database';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';

export default function PartsPage() {
  const [parts, setParts] = useState<Part[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadParts();
  }, []);

  const loadParts = async () => {
    try {
      const { data, error } = await supabase
        .from('parts')
        .select('*')
        .order('name', { ascending: true });

      if (error) throw error;
      setParts(data || []);
    } catch (error) {
      console.error('Error loading parts:', error);
    } finally {
      setLoading(false);
    }
  };

  const isLowStock = (part: Part) => {
    return part.stock_quantity <= part.reorder_point;
  };

  const filteredParts = parts.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.part_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const lowStockParts = filteredParts.filter((p) => isLowStock(p));

  const columns = [
    {
      key: 'part_number',
      label: 'Part Number',
      render: (p: Part) => (
        <span className="font-semibold text-slate-900">{p.part_number}</span>
      ),
    },
    {
      key: 'name',
      label: 'Part Name',
      render: (p: Part) => p.name,
    },
    {
      key: 'category',
      label: 'Category',
      render: (p: Part) => p.category || '-',
    },
    {
      key: 'stock_quantity',
      label: 'Stock',
      render: (p: Part) => {
        const lowStock = isLowStock(p);
        return (
          <div className="flex items-center space-x-2">
            {lowStock && <AlertTriangle className="w-4 h-4 text-orange-500" />}
            <span className={lowStock ? 'text-orange-600 font-semibold' : ''}>
              {p.stock_quantity}
            </span>
          </div>
        );
      },
    },
    {
      key: 'reorder_point',
      label: 'Reorder Point',
      render: (p: Part) => p.reorder_point,
    },
    {
      key: 'unit_price',
      label: 'Unit Price',
      render: (p: Part) => `$${p.unit_price.toFixed(2)}`,
    },
    {
      key: 'supplier',
      label: 'Supplier',
      render: (p: Part) => p.supplier || '-',
    },
  ];

  const totalValue = parts.reduce((sum, part) => sum + part.stock_quantity * part.unit_price, 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-slate-600">Loading parts inventory...</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Parts Inventory</h1>
          <p className="text-slate-600 mt-1">Manage parts, stock levels, and suppliers</p>
        </div>
        <Button icon={Plus}>Add Part</Button>
      </div>

      {lowStockParts.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
          <div className="flex items-start space-x-3">
            <AlertTriangle className="w-5 h-5 text-orange-600 mt-0.5" />
            <div>
              <h3 className="font-semibold text-orange-900">
                {lowStockParts.length} Part{lowStockParts.length > 1 ? 's' : ''} Low on Stock
              </h3>
              <p className="text-sm text-orange-700 mt-1">
                The following parts have reached or fallen below their reorder point.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">Total Parts</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">{parts.length}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center">
              <Package className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">Low Stock Alerts</p>
              <p className="mt-2 text-3xl font-bold text-orange-600">{lowStockParts.length}</p>
            </div>
            <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">Inventory Value</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                ${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 text-green-600 rounded-lg flex items-center justify-center">
              <Package className="w-6 h-6" />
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
              placeholder="Search by part name, number, or category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <Table columns={columns} data={filteredParts} />
      </div>
    </div>
  );
}
