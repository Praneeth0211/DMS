import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Package, AlertTriangle, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import { usePermissions } from '../../hooks/usePermissions';
import inventoryAPI from '../../services/inventoryAPI';

/**
 * SCREEN 2: BRANCH INVENTORY DASHBOARD
 * 
 * Purpose: Branch-specific inventory dashboard with warehouse filter
 * Data Source: GET /inventory/dashboard?branch=<branchId>&warehouse=<warehouseId>
 * 
 * Display:
 * - KPI Cards (total stock, warehouses count, low stock, near expiry)
 * - Warehouse Filter Dropdown
 * - Alerts Summary
 * - Drill-down to inventory list
 */

interface DashboardStats {
  statistics?: {
    totalItems?: number;
    totalValue?: number;
    totalStock?: number;
    availableStock?: number;
    reservedStock?: number;
    lowStockItems?: number;
    outOfStockItems?: number;
    nearExpiryItems?: number;
    expiredItems?: number;
  };
  warehouseDistribution?: Array<{
    _id?: string;
    warehouseName?: string;
    totalItems?: number;
    totalValue?: number;
    totalStock?: number;
  }>;
}

interface WarehouseType {
  _id: string;
  name: string;
  location?: string;
  branch?: string;
}

const BranchInventoryDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { branchId } = useParams<{ branchId: string }>();
  const { canAccessModule } = usePermissions();
  const hasInventoryAccess = canAccessModule('inventory');

  const [dashboard, setDashboard] = useState<DashboardStats | null>(null);
  const [warehouses, setWarehouses] = useState<WarehouseType[]>([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState<string | null>(null);
  const [inventoryList, setInventoryList] = useState<any[]>([]);
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [inventoryError, setInventoryError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  console.debug('[BranchInventoryDashboard] render', { branchId, selectedWarehouse, hasInventoryAccess, warehousesCount: warehouses.length });

  useEffect(() => {
    let isMounted = true;

    const fetchDashboardData = async () => {
      setLoading(true);
      setError(null);
      try {
        // Determine effective branchId (use param or fallback to URL parse)
        const pathMatch = window?.location?.pathname?.match(/inventory\/branch\/([^\/\?]+)/);
        const effectiveBranchId = branchId || (pathMatch && pathMatch[1]) || null;
        console.debug('[BranchInventoryDashboard] hasInventoryAccess=', hasInventoryAccess, 'branchId=', branchId, 'effectiveBranchId=', effectiveBranchId);

        if (!effectiveBranchId) {
          throw new Error('Branch ID is required');
        }

        // Fetch dashboard data for the branch
        const params: any = { branch: effectiveBranchId };
        if (selectedWarehouse) {
          params.warehouse = selectedWarehouse;
        }

        console.debug('[BranchDashboard] calling getInventoryDashboard with params:', params);
        const dashboardData = await inventoryAPI.getInventoryDashboard(params);

        console.debug('🔵 [BranchDashboard] Dashboard response:', dashboardData);

        if (!isMounted) return;

        if (!dashboardData?.data) {
          throw new Error('Invalid dashboard response structure');
        }

        setDashboard(dashboardData.data);

        // Fetch warehouses for this branch
        console.debug('[BranchDashboard] calling getBranchWarehouses for:', effectiveBranchId);
        const warehousesData = await inventoryAPI.getBranchWarehouses(effectiveBranchId);
        console.debug('🔵 [BranchDashboard] Warehouses response:', warehousesData);

        if (!isMounted) return;

        // Robust extraction: support multiple response shapes
        const extractArray = (resp: any): any[] => {
          if (!resp) return [];
          if (Array.isArray(resp)) return resp;
          if (Array.isArray(resp.data)) return resp.data;
          if (Array.isArray(resp.warehouses)) return resp.warehouses;
          if (Array.isArray(resp.data?.warehouses)) return resp.data.warehouses;
          if (Array.isArray(resp.items)) return resp.items;
          // Fallback: find first array property on the object
          for (const key of Object.keys(resp)) {
            if (Array.isArray((resp as any)[key])) return (resp as any)[key];
          }
          return [];
        };

        const extracted = extractArray(warehousesData);
        console.debug('[BranchDashboard] extracted warehouses array length=', extracted.length);
        if (extracted.length > 0) {
          setWarehouses(extracted as WarehouseType[]);
          // Auto-select first warehouse if none selected
          if (!selectedWarehouse) {
            const firstId = extracted[0]._id || extracted[0].id || null;
            console.debug('[BranchDashboard] auto-selecting first warehouse id=', firstId);
            setSelectedWarehouse(firstId);
          }
        } else {
          console.warn('Unexpected warehouse response structure:', warehousesData);
          setWarehouses([]);
        }

        toast.success('Dashboard loaded successfully');
      } catch (err) {
        if (!isMounted) return;
        const errorMessage = err instanceof Error ? err.message : 'Failed to load dashboard';
        setError(errorMessage);
        toast.error(errorMessage);
        console.error('Error fetching dashboard:', err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    if (hasInventoryAccess) {
      fetchDashboardData();
    }

    return () => {
      isMounted = false;
    };
  }, [branchId, selectedWarehouse, hasInventoryAccess]);

  // Fetch inventory list for the selected warehouse
  useEffect(() => {
    let isMounted = true;

    const fetchInventoryList = async () => {
      if (!selectedWarehouse) {
        setInventoryList([]);
        return;
      }

      setInventoryLoading(true);
      setInventoryError(null);
      try {
        console.debug('[BranchDashboard] calling getInventoryRecords for warehouse=', selectedWarehouse);
        const resp = await inventoryAPI.getInventoryRecords({ warehouse: selectedWarehouse, page: 1, limit: 25 });
        console.debug('[BranchDashboard] getInventoryRecords response:', resp);
        if (!isMounted) return;

        // Normalize response shapes (array or { data: [...] } or { records: [...] })
        let items: any[] = [];
        if (Array.isArray(resp)) items = resp;
        else if (Array.isArray((resp as any).data)) items = (resp as any).data;
        else if (Array.isArray((resp as any).records)) items = (resp as any).records;
        else if (Array.isArray((resp as any).items)) items = (resp as any).items;
        else items = [];

        console.debug('[BranchDashboard] normalized inventory items count=', items.length);
        setInventoryList(items);
      } catch (err) {
        if (!isMounted) return;
        const msg = err instanceof Error ? err.message : 'Failed to load inventory list';
        setInventoryError(msg);
        console.error('Error fetching inventory list:', err);
      } finally {
        if (isMounted) setInventoryLoading(false);
      }
    };

    fetchInventoryList();

    return () => {
      isMounted = false;
    };
  }, [selectedWarehouse]);

  if (!hasInventoryAccess) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <AlertTriangle className="w-16 h-16 mx-auto text-red-500" />
          <h2 className="mt-4 text-2xl font-bold">Access Denied</h2>
          <p className="mt-2 text-gray-600">
            You do not have permission to view the inventory module.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <button
          onClick={() => navigate('/inventory')}
          className="mb-4 flex items-center gap-2 text-blue-600 hover:text-blue-700"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Branches
        </button>

        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <ShieldAlert className="w-16 h-16 mx-auto text-red-500" />
            <h2 className="mt-4 text-2xl font-bold">Error Loading Dashboard</h2>
            <p className="mt-2 text-gray-600">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="p-6">
        <button
          onClick={() => navigate('/inventory')}
          className="mb-4 flex items-center gap-2 text-blue-600 hover:text-blue-700"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Branches
        </button>

        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Package className="w-16 h-16 mx-auto text-gray-400" />
            <h2 className="mt-4 text-2xl font-bold text-gray-600">No Dashboard Data</h2>
          </div>
        </div>
      </div>
    );
  }

  const stats = dashboard.statistics || {};

  return (
    <div className="p-6 bg-gray-50 min-h-full">
      {/* Header */}
      <button
        onClick={() => navigate('/inventory')}
        className="mb-4 flex items-center gap-2 text-blue-600 hover:text-blue-700"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Branches
      </button>

      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Branch Inventory Dashboard</h1>
        <p className="mt-1 text-gray-600">
          Branch {branchId} - Inventory metrics and warehouse distribution
        </p>
      </div>

      {/* Warehouse Filter */}
      {warehouses.length > 0 && (
        <div className="mb-8 bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Filter by Warehouse</h3>
          <div className="flex gap-3 flex-wrap">
            <button
              onClick={() => setSelectedWarehouse(null)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                selectedWarehouse === null
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
              }`}
            >
              All Warehouses
            </button>
            {warehouses.map((warehouse) => (
              <button
                key={warehouse._id}
                onClick={() => setSelectedWarehouse(warehouse._id)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  selectedWarehouse === warehouse._id
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                }`}
              >
                {warehouse.name || warehouse._id}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {/* Total Stock Card */}
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
          <p className="text-gray-600 text-sm uppercase font-semibold">Total Stock</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">
            {stats.totalStock?.toLocaleString() || 0}
          </p>
        </div>

        {/* Warehouses Count Card */}
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-500">
          <p className="text-gray-600 text-sm uppercase font-semibold">Warehouses</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">
            {dashboard.warehouseDistribution?.length || 0}
          </p>
        </div>

        {/* Low Stock Items Card */}
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-orange-500">
          <p className="text-gray-600 text-sm uppercase font-semibold">Low Stock</p>
          <p className="text-3xl font-bold text-orange-600 mt-2">
            {stats.lowStockItems || 0}
          </p>
        </div>

        {/* Near Expiry Items Card */}
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-red-500">
          <p className="text-gray-600 text-sm uppercase font-semibold">Near Expiry</p>
          <p className="text-3xl font-bold text-red-600 mt-2">
            {stats.nearExpiryItems || 0}
          </p>
        </div>
      </div>

      {/* Warehouse Distribution Table */}
      {dashboard.warehouseDistribution && dashboard.warehouseDistribution.length > 0 && (
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-bold text-gray-900">Warehouse Distribution</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Warehouse</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Total Items</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Total Stock</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Total Value</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.warehouseDistribution.map((warehouse, index) => (
                  <tr key={warehouse._id || index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-6 py-4 text-sm text-gray-900 font-medium">{warehouse.warehouseName || warehouse._id}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{warehouse.totalItems || 0}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{warehouse.totalStock?.toLocaleString() || 0}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {warehouse.totalValue ? `$${warehouse.totalValue.toLocaleString()}` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Inventory List (for selected warehouse) */}
      {selectedWarehouse && (
        <div className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">Products in Warehouse</h3>
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate(`/inventory/list/${selectedWarehouse}`)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors duration-200"
              >
                Open Full List
              </button>
            </div>
          </div>

          {inventoryLoading ? (
            <div className="flex items-center justify-center p-6">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : inventoryError ? (
            <div className="p-4 bg-red-50 border border-red-200 rounded">
              <p className="text-sm text-red-700">{inventoryError}</p>
            </div>
          ) : inventoryList.length === 0 ? (
            <div className="p-6 bg-white rounded-lg shadow">
              <p className="text-sm text-gray-600">No products found in this warehouse.</p>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Product</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Code</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Batch</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Available</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Current</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Expiry</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {inventoryList.map((it, idx) => (
                    <tr key={it._id || idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="px-6 py-4 text-sm text-gray-900 font-medium">{it.productName || it.product?.name || it.product?.productName || '-'}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{it.productCode || it.product?.code || '-'}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{it.batchNo || '-'}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{(it.availableStock ?? it.currentStock ?? 0).toLocaleString()}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{(it.currentStock ?? 0).toLocaleString()}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{it.expDate ? new Date(it.expDate).toLocaleDateString() : '-'}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        <button
                          onClick={() => navigate(`/inventory/${it._id}`)}
                          className="px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded text-sm"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default BranchInventoryDashboard;
