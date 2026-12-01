'use client';

import React, { useState, useEffect } from 'react';
import { operationsApi, PurchaseOrder, Supplier } from '../../../../lib/api/operations.api';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Modal } from '../../../../components/ui/Modal';
import { formatCurrency, formatDate } from '../../../../lib/utils';
import {
  ShoppingBag,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  Building2,
  FileText,
  AlertCircle,
  Truck,
  PlusCircle,
  Trash2,
} from 'lucide-react';

export default function FinanceProcurementPage() {
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [itemsList, setItemsList] = useState<Array<Record<string, unknown>>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Detail Modal
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null);
  const [isReceiving, setIsReceiving] = useState(false);

  // Create PO Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [poForm, setPoForm] = useState<{
    supplier_id: number;
    expected_delivery_date: string;
    notes: string;
    items: Array<{ item_id: number; quantity: number; unit_price: number }>;
  }>({
    supplier_id: 0,
    expected_delivery_date: '',
    notes: '',
    items: [{ item_id: 0, quantity: 1, unit_price: 0 }],
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [pos, sups, itms] = await Promise.all([
        operationsApi.getPurchaseOrders(),
        operationsApi.getSuppliers(),
        operationsApi.getInventoryItems(),
      ]);
      setOrders(pos || []);
      setSuppliers(sups || []);
      setItemsList(itms || []);
    } catch (err) {
      console.error('Failed to load procurement data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreatePO = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!poForm.supplier_id) {
      setFeedbackMsg({ type: 'error', text: 'Please select a vendor/supplier.' });
      return;
    }
    const validItems = poForm.items.filter(i => i.item_id > 0 && i.quantity > 0);
    if (validItems.length === 0) {
      setFeedbackMsg({ type: 'error', text: 'Please add at least one line item with quantity > 0.' });
      return;
    }

    setIsSubmitting(true);
    setFeedbackMsg(null);
    try {
      await operationsApi.createPurchaseOrder({
        supplier_id: poForm.supplier_id,
        expected_delivery_date: poForm.expected_delivery_date || undefined,
        notes: poForm.notes || undefined,
        items: validItems,
      });
      setFeedbackMsg({ type: 'success', text: 'Purchase order created successfully.' });
      setTimeout(() => {
        setIsCreateOpen(false);
        setFeedbackMsg(null);
        setPoForm({
          supplier_id: 0,
          expected_delivery_date: '',
          notes: '',
          items: [{ item_id: 0, quantity: 1, unit_price: 0 }],
        });
        loadData();
      }, 1200);
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to create purchase order.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReceiveGoods = async (poId: number) => {
    setIsReceiving(true);
    try {
      await operationsApi.receivePurchaseOrder(poId, {
        actual_delivery_date: new Date().toISOString().split('T')[0],
        notes: 'Goods verified and received into inventory stock by finance inspection.',
      });
      setSelectedPO(null);
      await loadData();
    } catch (err) {
      console.error('Failed to receive purchase order:', err);
    } finally {
      setIsReceiving(false);
    }
  };

  const addLineItem = () => {
    setPoForm(prev => ({
      ...prev,
      items: [...prev.items, { item_id: 0, quantity: 1, unit_price: 0 }],
    }));
  };

  const removeLineItem = (index: number) => {
    setPoForm(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const updateLineItem = (index: number, field: string, value: unknown) => {
    setPoForm(prev => {
      const updated = [...prev.items];
      if (field === 'item_id') {
        const itemId = Number(value);
        const selectedItem = itemsList.find(it => it.id === itemId);
        const unitPrice = (selectedItem?.purchase_price as number) || (selectedItem?.unit_price as number) || 0;
        updated[index] = { ...updated[index], item_id: itemId, unit_price: unitPrice };
      } else if (field === 'quantity') {
        updated[index] = { ...updated[index], quantity: Math.max(1, Number(value)) };
      } else if (field === 'unit_price') {
        updated[index] = { ...updated[index], unit_price: Math.max(0, Number(value)) };
      }
      return { ...prev, items: updated };
    });
  };

  // Calculations for form summary
  const formSubtotal = poForm.items.reduce((acc, it) => acc + (it.quantity * it.unit_price), 0);
  const formTax = Math.round(formSubtotal * 0.05 * 100) / 100;
  const formTotal = formSubtotal + formTax;

  // KPIs
  const totalOrders = orders.length;
  const pendingOrders = orders.filter(o => {
    const s = (o.status || '').toUpperCase();
    return s === 'ORDERED' || s === 'DRAFT';
  }).length;
  const receivedOrders = orders.filter(o => (o.status || '').toUpperCase() === 'RECEIVED').length;
  const totalCommittedSpend = orders.reduce((acc, o) => acc + (o.total_amount || 0), 0);

  // Filtered orders
  const filteredOrders = orders.filter(o => {
    const matchesSearch =
      (o.po_number || '').toLowerCase().includes((search || '').toLowerCase()) ||
      (o.supplier_name || '').toLowerCase().includes((search || '').toLowerCase());
    const matchesStatus =
      statusFilter === 'ALL' || (o.status || '').toUpperCase() === (statusFilter || '').toUpperCase();
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    const s = (status || '').toUpperCase();
    switch (s) {
      case 'RECEIVED':
        return <Badge variant="success" size="sm">Received</Badge>;
      case 'ORDERED':
        return <Badge variant="warning" size="sm">Ordered</Badge>;
      case 'DRAFT':
        return <Badge variant="neutral" size="sm">Draft</Badge>;
      case 'CANCELLED':
        return <Badge variant="error" size="sm">Cancelled</Badge>;
      default:
        return <Badge variant="neutral" size="sm">{status}</Badge>;
    }
  };

  const columns: Column<PurchaseOrder>[] = [
    {
      key: 'po_number',
      header: 'PO Reference',
      render: po => (
        <div>
          <div className="font-semibold text-espresso font-mono text-xs">{po.po_number}</div>
          <div className="text-[11px] text-taupe">{formatDate(po.order_date)}</div>
        </div>
      ),
    },
    {
      key: 'supplier_name',
      header: 'Supplier / Vendor',
      render: po => (
        <div>
          <div className="text-xs font-medium text-espresso">{po.supplier_name || 'Apex Educational Supplies'}</div>
          <div className="text-[11px] text-taupeMuted flex items-center gap-1">
            <Building2 className="w-3 h-3" /> Approved Supplier
          </div>
        </div>
      ),
    },
    {
      key: 'items',
      header: 'Items Included',
      render: po => (
        <span className="text-xs text-taupe tabular-nums">
          {po.items?.length || 1} item line(s)
        </span>
      ),
    },
    {
      key: 'total_amount',
      header: 'Total Value',
      align: 'right',
      render: po => (
        <span className="tabular-nums font-semibold text-espresso text-xs font-mono">
          {formatCurrency(po.total_amount)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      render: po => getStatusBadge(po.status),
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: po => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => setSelectedPO(po)}
        >
          View Details
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Finance & Procurement</span>
            <Badge variant="walnut" size="sm">{orders.length} Purchase Orders</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Procurement & Supplier Orders</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Manage institutional purchasing, track open vendor delivery commitments, and verify stock receipt.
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
            onClick={() => setIsCreateOpen(true)}
          >
            New Purchase Order
          </Button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">Total Orders</span>
            <ShoppingBag className="w-4 h-4 text-walnut" />
          </div>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">{totalOrders}</div>
          <div className="text-[11px] text-taupe mt-0.5">Historical POs recorded</div>
        </div>

        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7A4D12]">Pending Delivery</span>
            <Clock className="w-4 h-4 text-[#7A4D12]" />
          </div>
          <div className="mt-1 text-2xl font-bold text-[#7A4D12] tabular-nums">{pendingOrders}</div>
          <div className="text-[11px] text-taupe mt-0.5">Awaiting fulfillment</div>
        </div>

        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#225939]">Fulfilled & Received</span>
            <CheckCircle2 className="w-4 h-4 text-[#225939]" />
          </div>
          <div className="mt-1 text-2xl font-bold text-[#225939] tabular-nums">{receivedOrders}</div>
          <div className="text-[11px] text-taupe mt-0.5">Stock updated in catalog</div>
        </div>

        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-walnut">Committed Spend</span>
            <FileText className="w-4 h-4 text-walnut" />
          </div>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">{formatCurrency(totalCommittedSpend)}</div>
          <div className="text-[11px] text-taupe mt-0.5">{suppliers.length} active supplier(s)</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-surface-white p-4 rounded-xl border border-hairline shadow-subtle flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-taupe absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search PO # or vendor..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-sandstone focus:outline-none focus:ring-1 focus:ring-walnut bg-warmIvory/30 text-espresso"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto">
          {['ALL', 'ORDERED', 'RECEIVED', 'DRAFT'].map(status => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
                statusFilter === status
                  ? 'bg-walnut text-surface-white shadow-sm'
                  : 'text-taupe hover:text-espresso bg-surface-light border border-hairline'
              }`}
            >
              {status === 'ALL' ? 'All Orders' : status ? status.charAt(0) + status.slice(1).toLowerCase() : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <DataTable
        columns={columns}
        data={filteredOrders}
        keyExtractor={po => po.id}
        isLoading={isLoading}
      />

      {/* PO Detail & Inspection Modal */}
      <Modal
        isOpen={Boolean(selectedPO)}
        onClose={() => setSelectedPO(null)}
        title={`Purchase Order: ${selectedPO?.po_number}`}
        size="lg"
      >
        {selectedPO && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-warmIvory/40 border border-sandstone/50">
              <div>
                <span className="text-[10px] uppercase font-semibold text-taupeMuted">Vendor</span>
                <p className="text-xs font-semibold text-espresso mt-0.5">{selectedPO.supplier_name || 'Apex Supplies'}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-semibold text-taupeMuted">Order Date</span>
                <p className="text-xs font-semibold text-espresso mt-0.5">{formatDate(selectedPO.order_date)}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-semibold text-taupeMuted">Delivery Date</span>
                <p className="text-xs font-semibold text-espresso mt-0.5">
                  {selectedPO.expected_delivery_date ? formatDate(selectedPO.expected_delivery_date) : 'Standard'}
                </p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-semibold text-taupeMuted">Status</span>
                <div className="mt-0.5">{getStatusBadge(selectedPO.status)}</div>
              </div>
            </div>

            {/* Line Items Table */}
            <div>
              <h4 className="text-xs font-semibold text-espresso uppercase tracking-wider mb-2">Order Line Items</h4>
              <div className="rounded-xl border border-hairline overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface-light text-taupe font-semibold text-[11px] border-b border-hairline">
                    <tr>
                      <th className="p-3">Item Name / SKU</th>
                      <th className="p-3 text-right">Quantity</th>
                      <th className="p-3 text-right">Unit Price</th>
                      <th className="p-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {selectedPO.items && selectedPO.items.length > 0 ? (
                      selectedPO.items.map((item, idx) => (
                        <tr key={idx} className="hover:bg-warmIvory/20">
                          <td className="p-3">
                            <span className="font-medium text-espresso">{item.item_name || 'Classroom Inventory Stock'}</span>
                            {item.item_code && <span className="block text-[10px] text-taupe font-mono">{item.item_code}</span>}
                          </td>
                          <td className="p-3 text-right tabular-nums">{item.quantity}</td>
                          <td className="p-3 text-right tabular-nums font-mono">{formatCurrency(item.unit_price)}</td>
                          <td className="p-3 text-right tabular-nums font-mono font-medium text-espresso">
                            {formatCurrency(item.total_price || (item.quantity * item.unit_price))}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="p-3 text-center text-taupe">No line items detailed.</td>
                      </tr>
                    )}
                  </tbody>
                  <tfoot className="bg-surface-light border-t border-hairline font-semibold text-espresso">
                    <tr>
                      <td colSpan={3} className="p-3 text-right text-taupe text-[11px]">Subtotal:</td>
                      <td className="p-3 text-right font-mono">{formatCurrency(selectedPO.subtotal)}</td>
                    </tr>
                    <tr>
                      <td colSpan={3} className="p-3 text-right text-taupe text-[11px]">Estimated Tax (5%):</td>
                      <td className="p-3 text-right font-mono">{formatCurrency(selectedPO.tax_amount)}</td>
                    </tr>
                    <tr className="border-t border-sandstone">
                      <td colSpan={3} className="p-3 text-right text-walnut font-bold">Total Order Value:</td>
                      <td className="p-3 text-right font-mono font-bold text-walnut">{formatCurrency(selectedPO.total_amount)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {selectedPO.notes && (
              <div className="p-3 rounded-lg bg-surface-light border border-hairline text-xs text-taupe">
                <span className="font-semibold text-espresso">Fulfillment Notes: </span>
                {selectedPO.notes}
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-hairline">
              <Button variant="outline" size="md" onClick={() => setSelectedPO(null)}>
                Close
              </Button>

              {(selectedPO.status || '').toUpperCase() === 'ORDERED' && (
                <Button
                  variant="primary"
                  size="md"
                  leftIcon={<Truck className={`w-4 h-4 ${isReceiving ? 'animate-spin' : ''}`} />}
                  onClick={() => handleReceiveGoods(selectedPO.id)}
                  isLoading={isReceiving}
                >
                  Mark Goods Received
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Create Purchase Order Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create New Institutional Purchase Order"
        size="lg"
      >
        <form onSubmit={handleCreatePO} className="space-y-4">
          {feedbackMsg && (
            <div
              className={`p-3 rounded-lg text-xs flex items-center gap-2 ${
                feedbackMsg.type === 'success'
                  ? 'bg-[#EBF7EE] text-[#225939] border border-[#225939]/20'
                  : 'bg-[#FDF2F2] text-[#7F231C] border border-[#7F231C]/20'
              }`}
            >
              {feedbackMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <AlertCircle className="w-4 h-4" />
              )}
              {feedbackMsg.text}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-espresso mb-1">Select Supplier *</label>
              <select
                required
                value={poForm.supplier_id}
                onChange={e => setPoForm({ ...poForm, supplier_id: Number(e.target.value) })}
                className="w-full text-xs p-2 rounded-lg border border-sandstone bg-surface-white focus:outline-none focus:ring-1 focus:ring-walnut"
              >
                <option value={0}>-- Select Approved Supplier --</option>
                {suppliers.map(sup => (
                  <option key={sup.id} value={sup.id}>
                    {sup.name} {sup.category ? `(${sup.category})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-espresso mb-1">Expected Delivery Date</label>
              <input
                type="date"
                value={poForm.expected_delivery_date}
                onChange={e => setPoForm({ ...poForm, expected_delivery_date: e.target.value })}
                className="w-full text-xs p-2 rounded-lg border border-sandstone bg-surface-white focus:outline-none focus:ring-1 focus:ring-walnut"
              />
            </div>
          </div>

          {/* Line items input */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-espresso uppercase tracking-wider">Purchase Items</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
                onClick={addLineItem}
              >
                Add Item
              </Button>
            </div>

            <div className="space-y-2">
              {poForm.items.map((it, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-warmIvory/30 p-2.5 rounded-lg border border-sandstone/60">
                  <div className="flex-1">
                    <select
                      value={it.item_id}
                      onChange={e => updateLineItem(idx, 'item_id', e.target.value)}
                      className="w-full text-xs p-1.5 rounded-md border border-sandstone bg-surface-white focus:outline-none focus:ring-1 focus:ring-walnut"
                    >
                      <option value={0}>-- Select Item --</option>
                      {itemsList.map(item => (
                        <option key={item.id as number} value={item.id as number}>
                          {String(item.name)} ({String(item.category || 'Supplies')})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="w-24">
                    <input
                      type="number"
                      min={1}
                      placeholder="Qty"
                      value={it.quantity}
                      onChange={e => updateLineItem(idx, 'quantity', e.target.value)}
                      className="w-full text-xs p-1.5 rounded-md border border-sandstone bg-surface-white text-right font-mono"
                    />
                  </div>
                  <div className="w-28">
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      placeholder="Unit Price"
                      value={it.unit_price}
                      onChange={e => updateLineItem(idx, 'unit_price', e.target.value)}
                      className="w-full text-xs p-1.5 rounded-md border border-sandstone bg-surface-white text-right font-mono"
                    />
                  </div>
                  <div className="w-24 text-right font-mono text-xs font-semibold text-espresso">
                    {formatCurrency(it.quantity * it.unit_price)}
                  </div>
                  {poForm.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLineItem(idx)}
                      className="p-1 text-taupe hover:text-[#7F231C] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* PO Calculations summary */}
          <div className="p-3 bg-surface-light rounded-xl border border-hairline text-right space-y-1 text-xs">
            <div>
              <span className="text-taupe">Subtotal: </span>
              <span className="font-mono font-medium text-espresso">{formatCurrency(formSubtotal)}</span>
            </div>
            <div>
              <span className="text-taupe">Estimated Tax (5%): </span>
              <span className="font-mono font-medium text-espresso">{formatCurrency(formTax)}</span>
            </div>
            <div className="border-t border-hairline pt-1 text-sm font-bold text-walnut">
              <span>Total Estimated Amount: </span>
              <span className="font-mono">{formatCurrency(formTotal)}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-espresso mb-1">Procurement Notes / Justification</label>
            <textarea
              rows={2}
              value={poForm.notes}
              onChange={e => setPoForm({ ...poForm, notes: e.target.value })}
              placeholder="e.g. Approved under Department of Science laboratory grant 2026..."
              className="w-full text-xs p-2 rounded-lg border border-sandstone bg-surface-white focus:outline-none focus:ring-1 focus:ring-walnut"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-hairline">
            <Button type="button" variant="outline" size="md" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="md" isLoading={isSubmitting}>
              Issue Purchase Order
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

