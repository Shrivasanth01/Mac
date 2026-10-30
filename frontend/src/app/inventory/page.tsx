"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  inventoryApi,
  InventoryItemData,
  StockMovementData,
  SupplierData,
  PurchaseOrderData,
  AssetAssignmentData,
  InventoryDashboardData,
  api,
  UserSummary,
} from "@/lib/api";
import {
  Boxes,
  Package,
  Layers,
  Truck,
  FileCheck,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Plus,
  RefreshCw,
  Search,
  Filter,
  Check,
  X,
  Loader2,
  DollarSign,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingDown,
  Building,
  Tag
} from "lucide-react";

export default function InventoryPage() {
  const [activeTab, setActiveTab] = useState<"items" | "movements" | "suppliers" | "pos" | "assets">("items");
  const [dashboard, setDashboard] = useState<InventoryDashboardData | null>(null);
  const [items, setItems] = useState<InventoryItemData[]>([]);
  const [movements, setMovements] = useState<StockMovementData[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierData[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderData[]>([]);
  const [assets, setAssets] = useState<AssetAssignmentData[]>([]);
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  // Modals
  const [showItemModal, setShowItemModal] = useState(false);
  const [showMovementModal, setShowMovementModal] = useState(false);
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [showPOModal, setShowPOModal] = useState(false);
  const [showAssetModal, setShowAssetModal] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Forms
  const [itemForm, setItemForm] = useState({
    name: "",
    code: "",
    category: "Stationery",
    unit: "pcs",
    current_stock: 50,
    minimum_stock: 10,
    purchase_price: 50.0,
    storage_location: "Main Store Shelf 1"
  });

  const [movementForm, setMovementForm] = useState({
    item_id: 0,
    transaction_type: "Receipt",
    quantity: 10,
    reference_number: "",
    remarks: ""
  });

  const [supplierForm, setSupplierForm] = useState({
    name: "",
    code: "",
    contact_person: "",
    phone: "",
    email: "",
    payment_terms: "Net 30"
  });

  const [poForm, setPoForm] = useState({
    supplier_id: 0,
    notes: "",
    items: [{ item_id: 0, quantity: 10, unit_price: 50.0 }]
  });

  const [assetForm, setAssetForm] = useState({
    item_id: 0,
    asset_tag: "",
    department: "Science Department",
    room_or_location: "Lab 102",
    condition_on_assignment: "New"
  });

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [dashRes, itRes, mvRes, supRes, poRes, astRes] = await Promise.all([
        inventoryApi.getDashboard().catch(() => null),
        inventoryApi.getItems().catch(() => []),
        inventoryApi.getStockMovements().catch(() => []),
        inventoryApi.getSuppliers().catch(() => []),
        inventoryApi.getPurchaseOrders().catch(() => []),
        inventoryApi.getAssets().catch(() => []),
      ]);

      setDashboard(dashRes);
      setItems(itRes || []);
      setMovements(mvRes || []);
      setSuppliers(supRes || []);
      setPurchaseOrders(poRes || []);
      setAssets(astRes || []);

      api.getUsers()
        .then((res: any) => {
          if (res && res.items) setUsers(res.items);
          else if (Array.isArray(res)) setUsers(res);
        })
        .catch(() => {});
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to load inventory data");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    try {
      await inventoryApi.createItem({
        ...itemForm,
        current_stock: Number(itemForm.current_stock),
        minimum_stock: Number(itemForm.minimum_stock),
        purchase_price: Number(itemForm.purchase_price)
      });
      setSuccessMsg("Inventory item registered successfully!");
      setShowItemModal(false);
      loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create item");
    } finally {
      setModalLoading(false);
    }
  };

  const handleRecordMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    try {
      await inventoryApi.recordStockMovement({
        item_id: Number(movementForm.item_id),
        transaction_type: movementForm.transaction_type,
        quantity: Number(movementForm.quantity),
        reference_number: movementForm.reference_number,
        remarks: movementForm.remarks
      });
      setSuccessMsg("Stock movement logged successfully!");
      setShowMovementModal(false);
      loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || "Movement failed. Check for negative stock violation.");
    } finally {
      setModalLoading(false);
    }
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    try {
      await inventoryApi.createSupplier(supplierForm);
      setSuccessMsg("Supplier registered successfully!");
      setShowSupplierModal(false);
      loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create supplier");
    } finally {
      setModalLoading(false);
    }
  };

  const handleCreatePO = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    try {
      await inventoryApi.createPurchaseOrder({
        supplier_id: Number(poForm.supplier_id),
        notes: poForm.notes,
        items: poForm.items.map((it) => ({
          item_id: Number(it.item_id),
          quantity: Number(it.quantity),
          unit_price: Number(it.unit_price)
        }))
      });
      setSuccessMsg("Purchase order generated successfully!");
      setShowPOModal(false);
      loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create purchase order");
    } finally {
      setModalLoading(false);
    }
  };

  const handleReceivePO = async (poId: number) => {
    setModalLoading(true);
    try {
      await inventoryApi.receivePurchaseOrder(poId, {
        actual_delivery_date: new Date().toISOString().split("T")[0],
        notes: "Goods received and verified in full"
      });
      setSuccessMsg("Purchase order goods received and inventory stock updated!");
      loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to receive purchase order");
    } finally {
      setModalLoading(false);
    }
  };

  const handleAssignAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    try {
      await inventoryApi.assignAsset({
        item_id: Number(assetForm.item_id),
        asset_tag: assetForm.asset_tag,
        department: assetForm.department,
        room_or_location: assetForm.room_or_location,
        condition_on_assignment: assetForm.condition_on_assignment
      });
      setSuccessMsg("Asset tagged and assigned successfully!");
      setShowAssetModal(false);
      loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || "Asset assignment failed");
    } finally {
      setModalLoading(false);
    }
  };

  const handleReturnAsset = async (assetId: number) => {
    try {
      await inventoryApi.returnAsset(assetId, {
        return_date: new Date().toISOString().split("T")[0],
        condition_on_return: "Good",
        notes: "Returned to central store"
      });
      setSuccessMsg("Asset returned to inventory successfully!");
      loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to process asset return");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#EFEBE7] pb-4">
          <div>
            <h1 className="text-2xl font-bold text-[#4E342E] flex items-center gap-2">
              <Boxes className="w-7 h-7 text-[#795548]" />
              Inventory & Asset Management
            </h1>
            <p className="text-sm text-[#A1887F]">
              Stock catalogues, transactions, vendor purchase orders, asset tags & auditable movements
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={loadAllData}
              className="p-2 border border-[#D7CCC8] rounded-lg hover:bg-[#FAF8F6] text-[#795548] transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
            <button
              onClick={() => setShowItemModal(true)}
              className="px-4 py-2 bg-[#795548] text-white rounded-lg hover:bg-[#4E342E] transition-colors flex items-center gap-2 text-sm font-medium shadow-sm"
            >
              <Plus className="w-4 h-4" /> Add Item
            </button>
            <button
              onClick={() => setShowMovementModal(true)}
              className="px-4 py-2 border border-[#795548] text-[#795548] rounded-lg hover:bg-[#EFEBE7] transition-colors flex items-center gap-2 text-sm font-medium"
            >
              <Plus className="w-4 h-4" /> Stock Movement
            </button>
          </div>
        </div>

        {/* Notifications */}
        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
            <button onClick={() => setSuccessMsg(null)}><X className="w-4 h-4" /></button>
          </div>
        )}
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
            <button onClick={() => setErrorMsg(null)}><X className="w-4 h-4" /></button>
          </div>
        )}

        {/* Dashboard Metric Cards */}
        {dashboard && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-[#EFEBE7] shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A1887F]">Catalogue Items</span>
                <Boxes className="w-5 h-5 text-[#795548]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#4E342E]">{dashboard.total_items}</div>
              <div className="text-xs text-[#795548] mt-1">{dashboard.total_stock_units} total physical units</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#EFEBE7] shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A1887F]">Inventory Value</span>
                <DollarSign className="w-5 h-5 text-emerald-700" />
              </div>
              <div className="mt-2 text-2xl font-bold text-emerald-700">₹{dashboard.total_inventory_value.toLocaleString()}</div>
              <div className="text-xs text-[#A1887F] mt-1">Valuation at purchase cost</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#EFEBE7] shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A1887F]">Low Stock Alerts</span>
                <AlertTriangle className="w-5 h-5 text-amber-600" />
              </div>
              <div className="mt-2 text-2xl font-bold text-amber-700">{dashboard.low_stock_items_count}</div>
              <div className="text-xs text-amber-700 font-medium mt-1">Below minimum threshold</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#EFEBE7] shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A1887F]">Open POs & Assets</span>
                <Truck className="w-5 h-5 text-[#795548]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#4E342E]">{dashboard.open_purchase_orders} Open POs</div>
              <div className="text-xs text-[#795548] mt-1">{dashboard.total_active_assigned_assets} tagged assets assigned</div>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex border-b border-[#EFEBE7] gap-2 overflow-x-auto">
          {[
            { key: "items", label: "Item Catalogue & Stock", icon: Boxes },
            { key: "movements", label: "Stock Movement Audit", icon: Layers },
            { key: "pos", label: "Purchase Orders", icon: Truck },
            { key: "assets", label: "Asset Assignments", icon: Tag },
            { key: "suppliers", label: "Suppliers & Vendors", icon: Building },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  isActive
                    ? "border-[#795548] text-[#4E342E] bg-[#FAF8F6]"
                    : "border-transparent text-[#A1887F] hover:text-[#4E342E] hover:border-[#D7CCC8]"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: ITEM CATALOGUE */}
        {activeTab === "items" && (
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-xl border border-[#EFEBE7] flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#A1887F] absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search by item name, SKU, or storage location..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-sm border border-[#D7CCC8] rounded-lg focus:ring-1 focus:ring-[#795548]"
                />
              </div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-1.5 text-sm border border-[#D7CCC8] rounded-lg text-[#4E342E]"
              >
                <option value="all">All Categories</option>
                <option value="Stationery">Stationery</option>
                <option value="Lab Equipment">Lab Equipment</option>
                <option value="Furniture">Furniture</option>
                <option value="Sports Equipment">Sports Equipment</option>
                <option value="Electronics">Electronics</option>
              </select>
            </div>

            <div className="bg-white rounded-xl border border-[#EFEBE7] shadow-sm overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8F6] text-[#795548] border-b border-[#EFEBE7]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Item & SKU</th>
                    <th className="py-3 px-4 font-semibold">Category</th>
                    <th className="py-3 px-4 font-semibold">Stock Level</th>
                    <th className="py-3 px-4 font-semibold">Unit Price</th>
                    <th className="py-3 px-4 font-semibold">Storage Location</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEBE7]">
                  {items
                    .filter((it) => selectedCategory === "all" || it.category.toLowerCase() === selectedCategory.toLowerCase())
                    .filter((it) => !searchQuery || it.name.toLowerCase().includes(searchQuery.toLowerCase()) || it.code.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((it) => (
                      <tr key={it.id} className="hover:bg-[#FAF8F6] transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-bold text-[#4E342E]">{it.name}</div>
                          <div className="font-mono text-[#A1887F] text-[11px]">{it.code}</div>
                        </td>
                        <td className="py-3 px-4 font-medium text-[#795548]">{it.category}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-[#4E342E]">{it.current_stock} {it.unit}</span>
                            {it.is_low_stock && (
                              <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
                                Low Stock (Min: {it.minimum_stock})
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-semibold text-[#4E342E]">₹{it.purchase_price}</td>
                        <td className="py-3 px-4 text-[#795548]">{it.storage_location || "Central Store"}</td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                            {it.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => {
                              setMovementForm({ ...movementForm, item_id: it.id });
                              setShowMovementModal(true);
                            }}
                            className="px-2.5 py-1 bg-[#FAF8F6] border border-[#D7CCC8] text-[#795548] hover:bg-[#EFEBE7] rounded text-[11px] font-medium"
                          >
                            + Stock Tx
                          </button>
                        </td>
                      </tr>
                    ))}
                  {items.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#A1887F]">
                        No inventory items on catalogue.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: STOCK MOVEMENT AUDIT */}
        {activeTab === "movements" && (
          <div className="bg-white rounded-xl border border-[#EFEBE7] shadow-sm overflow-hidden">
            <div className="p-4 border-b border-[#EFEBE7] flex justify-between items-center">
              <h3 className="font-bold text-sm text-[#4E342E]">Immutable Stock Transaction Ledger</h3>
              <button
                onClick={() => setShowMovementModal(true)}
                className="px-3 py-1.5 bg-[#795548] text-white rounded text-xs font-medium hover:bg-[#4E342E]"
              >
                + Record Movement
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8F6] text-[#795548] border-b border-[#EFEBE7]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Date</th>
                    <th className="py-3 px-4 font-semibold">Item & SKU</th>
                    <th className="py-3 px-4 font-semibold">Type</th>
                    <th className="py-3 px-4 font-semibold">Quantity Delta</th>
                    <th className="py-3 px-4 font-semibold">Prev &#8594; New Stock</th>
                    <th className="py-3 px-4 font-semibold">Reference / Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEBE7]">
                  {movements.map((m) => (
                    <tr key={m.id} className="hover:bg-[#FAF8F6] transition-colors">
                      <td className="py-3 px-4 text-[#795548]">{m.date}</td>
                      <td className="py-3 px-4 font-medium text-[#4E342E]">{m.item_name}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          ["Receipt", "Return"].includes(m.transaction_type)
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}>
                          {m.transaction_type}
                        </span>
                      </td>
                      <td className={`py-3 px-4 font-bold ${m.quantity > 0 ? "text-emerald-700" : "text-amber-700"}`}>
                        {m.quantity > 0 ? `+${m.quantity}` : m.quantity} {m.unit}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#795548]">
                        {m.previous_stock} &#8594; <span className="font-bold text-[#4E342E]">{m.new_stock}</span>
                      </td>
                      <td className="py-3 px-4 text-[#795548]">{m.remarks || m.reference_number || "Operational adjustment"}</td>
                    </tr>
                  ))}
                  {movements.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#A1887F]">
                        No stock movement logs recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: PURCHASE ORDERS */}
        {activeTab === "pos" && (
          <div className="bg-white rounded-xl border border-[#EFEBE7] shadow-sm overflow-hidden">
            <div className="p-4 border-b border-[#EFEBE7] flex justify-between items-center">
              <h3 className="font-bold text-sm text-[#4E342E]">Supplier Purchase Orders & Deliveries</h3>
              <button
                onClick={() => setShowPOModal(true)}
                className="px-3 py-1.5 bg-[#795548] text-white rounded text-xs font-medium hover:bg-[#4E342E]"
              >
                + Create PO
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8F6] text-[#795548] border-b border-[#EFEBE7]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">PO Number</th>
                    <th className="py-3 px-4 font-semibold">Supplier</th>
                    <th className="py-3 px-4 font-semibold">Order Date</th>
                    <th className="py-3 px-4 font-semibold">Total Amount</th>
                    <th className="py-3 px-4 font-semibold">Items</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEBE7]">
                  {purchaseOrders.map((po) => (
                    <tr key={po.id} className="hover:bg-[#FAF8F6] transition-colors">
                      <td className="py-3 px-4 font-bold text-[#4E342E]">{po.po_number}</td>
                      <td className="py-3 px-4 text-[#795548]">{po.supplier_name}</td>
                      <td className="py-3 px-4 text-[#795548]">{po.order_date}</td>
                      <td className="py-3 px-4 font-bold text-[#4E342E]">₹{po.total_amount.toLocaleString()}</td>
                      <td className="py-3 px-4 text-[#795548]">{po.items?.length || 0} line items</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          po.status === "Received" ? "bg-emerald-100 text-emerald-800" : "bg-blue-100 text-blue-800"
                        }`}>
                          {po.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {po.status !== "Received" && (
                          <button
                            onClick={() => handleReceivePO(po.id)}
                            className="px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 rounded text-[11px] font-medium"
                          >
                            Receive Goods
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {purchaseOrders.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#A1887F]">
                        No purchase orders on record.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: ASSET ASSIGNMENTS */}
        {activeTab === "assets" && (
          <div className="bg-white rounded-xl border border-[#EFEBE7] shadow-sm overflow-hidden">
            <div className="p-4 border-b border-[#EFEBE7] flex justify-between items-center">
              <h3 className="font-bold text-sm text-[#4E342E]">Fixed Asset Assignments & Barcodes</h3>
              <button
                onClick={() => setShowAssetModal(true)}
                className="px-3 py-1.5 bg-[#795548] text-white rounded text-xs font-medium hover:bg-[#4E342E]"
              >
                + Assign Asset
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8F6] text-[#795548] border-b border-[#EFEBE7]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Asset Tag</th>
                    <th className="py-3 px-4 font-semibold">Item Name</th>
                    <th className="py-3 px-4 font-semibold">Department / Location</th>
                    <th className="py-3 px-4 font-semibold">Assigned User</th>
                    <th className="py-3 px-4 font-semibold">Assignment Date</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEBE7]">
                  {assets.map((a) => (
                    <tr key={a.id} className="hover:bg-[#FAF8F6] transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-[#4E342E]">{a.asset_tag}</td>
                      <td className="py-3 px-4 text-[#795548]">{a.item_name}</td>
                      <td className="py-3 px-4 text-[#4E342E]">{a.department || a.room_or_location || "General"}</td>
                      <td className="py-3 px-4 text-[#795548]">{a.assigned_to_name || "Faculty In-Charge"}</td>
                      <td className="py-3 px-4 text-[#795548]">{a.assignment_date}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          a.status === "Assigned" ? "bg-blue-100 text-blue-800" : "bg-neutral-100 text-neutral-800"
                        }`}>
                          {a.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {a.status === "Assigned" && (
                          <button
                            onClick={() => handleReturnAsset(a.id)}
                            className="px-2.5 py-1 bg-[#FAF8F6] border border-[#D7CCC8] hover:bg-[#EFEBE7] text-[#795548] rounded text-[11px] font-medium"
                          >
                            Return Asset
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {assets.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#A1887F]">
                        No asset assignments recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: SUPPLIERS */}
        {activeTab === "suppliers" && (
          <div className="bg-white rounded-xl border border-[#EFEBE7] shadow-sm overflow-hidden">
            <div className="p-4 border-b border-[#EFEBE7] flex justify-between items-center">
              <h3 className="font-bold text-sm text-[#4E342E]">Authorized Suppliers & Vendors</h3>
              <button
                onClick={() => setShowSupplierModal(true)}
                className="px-3 py-1.5 bg-[#795548] text-white rounded text-xs font-medium hover:bg-[#4E342E]"
              >
                + Register Vendor
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8F6] text-[#795548] border-b border-[#EFEBE7]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Vendor Name</th>
                    <th className="py-3 px-4 font-semibold">Code</th>
                    <th className="py-3 px-4 font-semibold">Contact Person</th>
                    <th className="py-3 px-4 font-semibold">Phone & Email</th>
                    <th className="py-3 px-4 font-semibold">Terms</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEBE7]">
                  {suppliers.map((s) => (
                    <tr key={s.id} className="hover:bg-[#FAF8F6] transition-colors">
                      <td className="py-3 px-4 font-bold text-[#4E342E]">{s.name}</td>
                      <td className="py-3 px-4 font-mono text-[#795548]">{s.code}</td>
                      <td className="py-3 px-4 text-[#795548]">{s.contact_person || "Operations Lead"}</td>
                      <td className="py-3 px-4 text-[#795548]">{s.phone} | {s.email || "N/A"}</td>
                      <td className="py-3 px-4 text-[#795548]">{s.payment_terms}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                          {s.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {suppliers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#A1887F]">
                        No suppliers registered.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MODAL: ADD ITEM */}
        {showItemModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-[#D7CCC8]">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="font-bold text-lg text-[#4E342E]">Add Item to Catalogue</h3>
                <button onClick={() => setShowItemModal(false)}><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleCreateItem} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Item Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Physics Vernier Calipers"
                    value={itemForm.name}
                    onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                    className="w-full p-2 border border-[#D7CCC8] rounded"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">SKU / Code *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. LAB-PHY-001"
                      value={itemForm.code}
                      onChange={(e) => setItemForm({ ...itemForm, code: e.target.value })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Category</label>
                    <select
                      value={itemForm.category}
                      onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    >
                      <option value="Stationery">Stationery</option>
                      <option value="Lab Equipment">Lab Equipment</option>
                      <option value="Furniture">Furniture</option>
                      <option value="Sports Equipment">Sports Equipment</option>
                      <option value="Electronics">Electronics</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Opening Stock</label>
                    <input
                      type="number"
                      min={0}
                      value={itemForm.current_stock}
                      onChange={(e) => setItemForm({ ...itemForm, current_stock: Number(e.target.value) })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Min Threshold</label>
                    <input
                      type="number"
                      min={1}
                      value={itemForm.minimum_stock}
                      onChange={(e) => setItemForm({ ...itemForm, minimum_stock: Number(e.target.value) })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Price (₹)</label>
                    <input
                      type="number"
                      value={itemForm.purchase_price}
                      onChange={(e) => setItemForm({ ...itemForm, purchase_price: Number(e.target.value) })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Storage Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Science Lab Shelf 3"
                    value={itemForm.storage_location}
                    onChange={(e) => setItemForm({ ...itemForm, storage_location: e.target.value })}
                    className="w-full p-2 border border-[#D7CCC8] rounded"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t">
                  <button
                    type="button"
                    onClick={() => setShowItemModal(false)}
                    className="px-4 py-2 border rounded text-[#795548]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={modalLoading}
                    className="px-4 py-2 bg-[#795548] text-white rounded font-medium hover:bg-[#4E342E]"
                  >
                    {modalLoading ? "Saving..." : "Add Item"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: STOCK MOVEMENT */}
        {showMovementModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-[#D7CCC8]">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="font-bold text-lg text-[#4E342E]">Record Stock Transaction</h3>
                <button onClick={() => setShowMovementModal(false)}><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleRecordMovement} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Select Item *</label>
                  <select
                    required
                    value={movementForm.item_id}
                    onChange={(e) => setMovementForm({ ...movementForm, item_id: Number(e.target.value) })}
                    className="w-full p-2 border border-[#D7CCC8] rounded"
                  >
                    <option value={0}>-- Select Item --</option>
                    {items.map((it) => (
                      <option key={it.id} value={it.id}>{it.name} ({it.current_stock} {it.unit} in stock)</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Transaction Type</label>
                    <select
                      value={movementForm.transaction_type}
                      onChange={(e) => setMovementForm({ ...movementForm, transaction_type: e.target.value })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    >
                      <option value="Receipt">Receipt (+ Inward)</option>
                      <option value="Issue">Issue (- Outward)</option>
                      <option value="Return">Return (+ Return)</option>
                      <option value="Damaged">Damaged (- Write-off)</option>
                      <option value="Lost">Lost (- Write-off)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Quantity *</label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={movementForm.quantity}
                      onChange={(e) => setMovementForm({ ...movementForm, quantity: Number(e.target.value) })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Reference / Remarks</label>
                  <input
                    type="text"
                    placeholder="e.g. Issued for Practical Exam"
                    value={movementForm.remarks}
                    onChange={(e) => setMovementForm({ ...movementForm, remarks: e.target.value })}
                    className="w-full p-2 border border-[#D7CCC8] rounded"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t">
                  <button
                    type="button"
                    onClick={() => setShowMovementModal(false)}
                    className="px-4 py-2 border rounded text-[#795548]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={modalLoading}
                    className="px-4 py-2 bg-[#795548] text-white rounded font-medium hover:bg-[#4E342E]"
                  >
                    {modalLoading ? "Processing..." : "Commit Transaction"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </DashboardLayout>
  );
}
