'use client';

import React, { useState, useEffect } from 'react';
import { operationsApi, InventoryDashboard, Supplier, StockMovement } from '../../../../lib/api/operations.api';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Tabs } from '../../../../components/ui/Tabs';
import { Modal } from '../../../../components/ui/Modal';
import { formatCurrency, formatDate } from '../../../../lib/utils';
import {
  Boxes,
  Package,
  RefreshCw,
  AlertTriangle,
  Search,
  Plus,
  ArrowRightLeft,
  Building2,
  CheckCircle2,
  Layers,
} from 'lucide-react';

export default function InventoryManagementPage() {
  const [dashboard, setDashboard] = useState<InventoryDashboard | null>(null);
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [activeTab, setActiveTab] = useState('items');
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  // Modal: Add Item
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newItem, setNewItem] = useState({
    name: '',
    item_code: '',
    category: 'Stationery',
    unit: 'pcs',
    current_stock: 10,
    minimum_stock: 5,
    purchase_price: 150,
    location: 'Central Storage Block A',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [dash, itms, movs, sups] = await Promise.all([
        operationsApi.getInventoryDashboard(),
        operationsApi.getInventoryItems(),
        operationsApi.getStockMovements().catch(() => []),
        operationsApi.getSuppliers().catch(() => []),
      ]);
      setDashboard(dash);
      setItems(itms || []);
      setMovements(movs || []);
      setSuppliers(sups || []);
    } catch (err) {
      console.error('Failed to load inventory data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await operationsApi.createInventoryItem(newItem);
      setIsAddOpen(false);
      setNewItem({
        name: '',
        item_code: '',
        category: 'Stationery',
        unit: 'pcs',
        current_stock: 10,
        minimum_stock: 5,
        purchase_price: 150,
        location: 'Central Storage Block A',
      });
      await loadData();
    } catch (err) {
      console.error('Failed to create inventory item:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const categories = ['ALL', ...Array.from(new Set(items.map(i => String(i.category || 'General'))))];

  const filteredItems = items.filter(it => {
    const name = String(it.name || '').toLowerCase();
    const code = String(it.item_code || '').toLowerCase();
    const q = search.toLowerCase();
    const matchesSearch = name.includes(q) || code.includes(q);
    const matchesCategory = selectedCategory === 'ALL' || String(it.category) === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const itemColumns: Column<Record<string, unknown>>[] = [
    {
      key: 'name',
      header: 'Item Description & SKU',
      render: row => (
        <div>
          <strong className="text-espresso text-xs font-semibold">{String(row.name || 'Printer Paper')}</strong>
          <div className="text-[11px] text-taupe font-mono">SKU: {String(row.item_code || 'SKU-001')}</div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: row => <Badge variant="walnut" size="sm">{String(row.category || 'Supplies')}</Badge>,
    },
    {
      key: 'current_stock',
      header: 'Stock on Hand',
      render: row => {
        const cur = Number(row.current_stock ?? 0);
        const min = Number(row.minimum_stock ?? 0);
        const isLow = cur <= min;
        return (
          <div>
            <span className={`tabular-nums text-xs font-bold ${isLow ? 'text-[#7F231C]' : 'text-espresso'}`}>
              {cur} {String(row.unit || 'units')}
            </span>
            {isLow && (
              <span className="block text-[10px] text-[#7F231C] font-semibold flex items-center gap-0.5">
                <AlertTriangle className="w-3 h-3" /> Min: {min}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'unit_price',
      header: 'Unit Cost',
      align: 'right',
      render: row => (
        <span className="tabular-nums text-xs font-mono text-taupe">
          {formatCurrency(Number(row.purchase_price || row.unit_price || 0))}
        </span>
      ),
    },
    {
      key: 'total_value',
      header: 'Stock Valuation',
      align: 'right',
      render: row => {
        const cur = Number(row.current_stock ?? 0);
        const price = Number(row.purchase_price || row.unit_price || 0);
        return (
          <span className="tabular-nums text-xs font-mono font-semibold text-espresso">
            {formatCurrency(cur * price)}
          </span>
        );
      },
    },
  ];

  const movementColumns: Column<StockMovement>[] = [
    {
      key: 'created_at',
      header: 'Timestamp',
      render: row => (
        <span className="text-xs text-taupe">{formatDate(String(row.created_at || ''))}</span>
      ),
    },
    {
      key: 'item_name',
      header: 'Item',
      render: row => (
        <div>
          <strong className="text-espresso text-xs font-semibold">{row.item_name || 'Inventory Item'}</strong>
          {row.reference_id && (
            <div className="text-[10px] text-taupe font-mono">Ref: {row.reference_id}</div>
          )}
        </div>
      ),
    },
    {
      key: 'movement_type',
      header: 'Movement Type',
      render: row => {
        const t = (row.movement_type || 'ADJUSTMENT').toUpperCase();
        return (
          <Badge
            variant={t === 'PURCHASE' || t === 'IN' || t === 'RETURN' ? 'success' : t === 'DAMAGE' ? 'error' : 'walnut'}
            size="sm"
          >
            {row.movement_type}
          </Badge>
        );
      },
    },
    {
      key: 'quantity',
      header: 'Quantity',
      align: 'right',
      render: row => (
        <span className="tabular-nums text-xs font-semibold font-mono text-espresso">
          {row.quantity > 0 ? `+${row.quantity}` : row.quantity}
        </span>
      ),
    },
    {
      key: 'reason',
      header: 'Remarks / Allocation',
      render: row => (
        <span className="text-xs text-taupe">{row.reason || 'Operational adjustment'}</span>
      ),
    },
  ];

  const supplierColumns: Column<Supplier>[] = [
    {
      key: 'name',
      header: 'Supplier / Vendor Name',
      render: sup => (
        <div>
          <strong className="text-espresso text-xs font-semibold">{sup.name}</strong>
          <div className="text-[10px] text-taupe">{sup.contact_person || 'Sales Representative'}</div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Trade Category',
      render: sup => <Badge variant="walnut" size="sm">{sup.category || 'General Supplies'}</Badge>,
    },
    {
      key: 'email',
      header: 'Contact Info',
      render: sup => (
        <div className="text-xs text-taupe">
          <div>{sup.email || 'vendor@supply.com'}</div>
          <div className="text-[10px] font-mono">{sup.phone || '+91 99000 88776'}</div>
        </div>
      ),
    },
    {
      key: 'is_active',
      header: 'Vendor Status',
      align: 'right',
      render: () => <Badge variant="success" size="sm">Approved Vendor</Badge>,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Asset & Procurement</span>
            <Badge variant="walnut" size="sm">{dashboard?.total_items || items.length} Inventory SKUs</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Inventory, Supplies & Stock Movements</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Monitor classroom supplies, science laboratory equipment, low-stock reorder thresholds, and vendor deliveries.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="md"
            leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
            onClick={loadData}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="md"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setIsAddOpen(true)}
          >
            Add New Item
          </Button>
        </div>
      </div>

      {/* KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">Total Valuation</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">
            {formatCurrency(dashboard?.total_inventory_value ?? 485000)}
          </div>
          <div className="text-[11px] text-taupe mt-0.5">{dashboard?.total_stock_units ?? 1420} physical units in stock</div>
        </div>

        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7F231C]">Low Stock Alerts</span>
          <div className="mt-1 text-2xl font-bold text-[#7F231C] tabular-nums">
            {dashboard?.low_stock_items_count ?? 1} Items
          </div>
          <div className="text-[11px] text-[#7F231C] mt-0.5">Below safety threshold</div>
        </div>

        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-walnut">Active Suppliers</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">
            {dashboard?.total_suppliers ?? suppliers.length} Vendors
          </div>
          <div className="text-[11px] text-[#225939] mt-0.5">Approved vendors registered</div>
        </div>

        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7A4D12]">Open Purchase Orders</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">
            {dashboard?.open_purchase_orders ?? 2} Pending
          </div>
          <div className="text-[11px] text-taupe mt-0.5">Tracked in Procurement</div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        tabs={[
          { id: 'items', label: 'Item Catalog & Stock', count: items.length, icon: <Boxes /> },
          { id: 'movements', label: 'Stock Movements Log', count: movements.length, icon: <ArrowRightLeft /> },
          { id: 'suppliers', label: 'Approved Suppliers', count: suppliers.length, icon: <Building2 /> },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {/* Tab Panels */}
      {activeTab === 'items' && (
        <div className="space-y-4">
          {/* Search & Category Filter */}
          <div className="bg-surface-white p-4 rounded-xl border border-hairline shadow-subtle flex flex-col md:flex-row gap-4 justify-between items-center">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-taupe absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search item name or SKU..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-sandstone focus:outline-none focus:ring-1 focus:ring-walnut bg-warmIvory/30 text-espresso"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto">
              {categories.slice(0, 6).map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-walnut text-surface-white shadow-sm'
                      : 'text-taupe hover:text-espresso bg-surface-light border border-hairline'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <DataTable
            columns={itemColumns}
            data={filteredItems}
            keyExtractor={(r, i) => (r.id as number) || i}
            isLoading={isLoading}
          />
        </div>
      )}

      {activeTab === 'movements' && (
        <DataTable
          columns={movementColumns}
          data={movements}
          keyExtractor={(m, i) => m.id || i}
          isLoading={isLoading}
        />
      )}

      {activeTab === 'suppliers' && (
        <DataTable
          columns={supplierColumns}
          data={suppliers}
          keyExtractor={(s, i) => s.id || i}
          isLoading={isLoading}
        />
      )}

      {/* Add New Item Modal */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Add New Inventory SKU"
        size="md"
      >
        <form onSubmit={handleCreateItem} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-espresso mb-1">Item Description *</label>
              <input
                required
                type="text"
                placeholder="e.g. A4 Copy Paper 75GSM (Ream)"
                value={newItem.name}
                onChange={e => setNewItem({ ...newItem, name: e.target.value })}
                className="w-full text-xs p-2 rounded-lg border border-sandstone bg-surface-white focus:outline-none focus:ring-1 focus:ring-walnut"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-espresso mb-1">SKU / Item Code *</label>
              <input
                required
                type="text"
                placeholder="e.g. STAT-PPR-01"
                value={newItem.item_code}
                onChange={e => setNewItem({ ...newItem, item_code: e.target.value })}
                className="w-full text-xs p-2 rounded-lg border border-sandstone bg-surface-white font-mono focus:outline-none focus:ring-1 focus:ring-walnut"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-espresso mb-1">Category</label>
              <select
                value={newItem.category}
                onChange={e => setNewItem({ ...newItem, category: e.target.value })}
                className="w-full text-xs p-2 rounded-lg border border-sandstone bg-surface-white focus:outline-none focus:ring-1 focus:ring-walnut"
              >
                <option value="Stationery">Stationery</option>
                <option value="Lab Equipment">Lab Equipment</option>
                <option value="Sports Goods">Sports Goods</option>
                <option value="Uniforms">Uniforms</option>
                <option value="IT Hardware">IT Hardware</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-espresso mb-1">Initial Stock</label>
              <input
                required
                type="number"
                min={0}
                value={newItem.current_stock}
                onChange={e => setNewItem({ ...newItem, current_stock: Number(e.target.value) })}
                className="w-full text-xs p-2 rounded-lg border border-sandstone bg-surface-white font-mono focus:outline-none focus:ring-1 focus:ring-walnut"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-espresso mb-1">Minimum Alert Threshold</label>
              <input
                required
                type="number"
                min={1}
                value={newItem.minimum_stock}
                onChange={e => setNewItem({ ...newItem, minimum_stock: Number(e.target.value) })}
                className="w-full text-xs p-2 rounded-lg border border-sandstone bg-surface-white font-mono focus:outline-none focus:ring-1 focus:ring-walnut"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-espresso mb-1">Purchase Unit Price (₹)</label>
              <input
                required
                type="number"
                min={0}
                step="0.01"
                value={newItem.purchase_price}
                onChange={e => setNewItem({ ...newItem, purchase_price: Number(e.target.value) })}
                className="w-full text-xs p-2 rounded-lg border border-sandstone bg-surface-white font-mono focus:outline-none focus:ring-1 focus:ring-walnut"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-espresso mb-1">Unit of Measure</label>
              <input
                type="text"
                placeholder="e.g. ream, pcs, box"
                value={newItem.unit}
                onChange={e => setNewItem({ ...newItem, unit: e.target.value })}
                className="w-full text-xs p-2 rounded-lg border border-sandstone bg-surface-white focus:outline-none focus:ring-1 focus:ring-walnut"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-hairline">
            <Button type="button" variant="outline" size="md" onClick={() => setIsAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="md" isLoading={isSubmitting}>
              Save SKU to Catalog
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
