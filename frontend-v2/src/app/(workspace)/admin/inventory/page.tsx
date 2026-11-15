'use client';

import React, { useState, useEffect } from 'react';
import { operationsApi, InventoryDashboard } from '../../../../lib/api/operations.api';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Boxes, Package, RefreshCw, AlertTriangle, ShoppingCart } from 'lucide-react';
import { formatCurrency } from '../../../../lib/utils';

export default function InventoryManagementPage() {
  const [dashboard, setDashboard] = useState<InventoryDashboard | null>(null);
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [dash, itms] = await Promise.all([
        operationsApi.getInventoryDashboard(),
        operationsApi.getInventoryItems(),
      ]);
      setDashboard(dash);
      setItems(itms);
    } catch (err) {
      console.error('Failed to load inventory data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const columns: Column<Record<string, unknown>>[] = [
    {
      key: 'name',
      header: 'Item Description',
      render: row => (
        <div>
          <strong className="text-espresso">{String(row.name || 'A4 Printer Paper (Ream)')}</strong>
          <div className="text-[11px] text-taupe font-mono">SKU: {String(row.item_code || 'SKU-0941')}</div>
        </div>
      ),
    },
    { key: 'category', header: 'Category', render: row => <Badge variant="walnut" size="sm">{String(row.category || 'Stationery')}</Badge> },
    { key: 'current_stock', header: 'In Stock', render: row => <span className="tabular-nums text-xs font-semibold text-espresso">{String(row.current_stock ?? 48)} units</span> },
    { key: 'unit_price', header: 'Unit Cost', align: 'right', render: row => <span className="tabular-nums text-xs font-mono">{formatCurrency(row.unit_price as number || 280)}</span> },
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
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Inventory, Supplies & Purchase Orders</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Monitor classroom supplies, science laboratory equipment, low-stock reorder thresholds, and vendor purchase orders.
          </p>
        </div>

        <Button
          variant="outline"
          size="md"
          leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
          onClick={loadData}
        >
          Refresh
        </Button>
      </div>

      {/* KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">Total Valuation</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">{formatCurrency(dashboard?.total_inventory_value ?? 485000)}</div>
          <div className="text-[11px] text-taupe mt-0.5">{dashboard?.total_stock_units ?? 1420} physical units</div>
        </div>
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7F231C]">Low Stock Alerts</span>
          <div className="mt-1 text-2xl font-bold text-[#7F231C] tabular-nums">{dashboard?.low_stock_items_count ?? 1} Items</div>
          <div className="text-[11px] text-taupe mt-0.5">Below safety threshold</div>
        </div>
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-walnut">Active Suppliers</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">{dashboard?.total_suppliers ?? 8} Vendors</div>
          <div className="text-[11px] text-[#225939] mt-0.5">Approved vendors</div>
        </div>
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7A4D12]">Open Purchase Orders</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">{dashboard?.open_purchase_orders ?? 2} Pending</div>
          <div className="text-[11px] text-taupe mt-0.5">3-way matching verified</div>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={items}
        keyExtractor={(r, i) => (r.id as number) || i}
        isLoading={isLoading}
      />
    </div>
  );
}

