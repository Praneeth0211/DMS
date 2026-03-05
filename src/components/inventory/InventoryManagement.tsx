import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ShieldAlert, Warehouse, Package } from 'lucide-react';
import toast from 'react-hot-toast';
import { usePermissions } from '../../hooks/usePermissions';
import inventoryAPI from '../../services/inventoryAPI';

/**
 * SCREEN 1: BRANCH INVENTORY OVERVIEW
 * 
 * Purpose: High-level branch-wise health view
 * Data Source: Dashboard statistics API (aggregated by branch)
 * 
 * Display:
 * - Branch cards (ONE per branch)
 * - Each card shows: Branch name, warehouses count, available stock, low stock count, near-expiry count
 * 
 * Interaction:
 * - Click "View" navigates to /inventory/branch/:branchId
 */

interface BranchInventoryData {
  branchId: string;
  branchName: string;
  warehouseCount: number;
  totalStock: number;
  availableStock: number;
  lowStockItems: number;
  nearExpiryItems: number;
}

const InventoryManagement: React.FC = () => {
  const navigate = useNavigate();
  const { canAccessModule } = usePermissions();
  const [branches, setBranches] = useState<BranchInventoryData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // derive boolean to avoid function identity in deps
  const hasInventoryAccess = canAccessModule('inventory');

  useEffect(() => {
    let isMounted = true;

    const fetchBranchOverview = async () => {
      console.debug('[InventoryManagement.fetchBranchOverview] ===== START =====');
      console.debug('[InventoryManagement.fetchBranchOverview] hasInventoryAccess:', hasInventoryAccess);
      console.debug('[InventoryManagement.fetchBranchOverview] isMounted:', isMounted);
      
      setLoading(true);
      setError(null);
      try {
        // Fetch dashboard data
        console.debug('[InventoryManagement.fetchBranchOverview] Calling inventoryAPI.getBranchDashboard()...');
        const dashboardData = await inventoryAPI.getBranchDashboard();
        
        console.debug('🔵 [fetchBranchOverview] Full Dashboard response:', dashboardData);
        console.debug('[InventoryManagement.fetchBranchOverview] Response type:', typeof dashboardData);
        console.debug('[InventoryManagement.fetchBranchOverview] Response keys:', Object.keys(dashboardData || {}));
        console.debug('[InventoryManagement.fetchBranchOverview] dashboardData?.data exists:', !!dashboardData?.data);
        console.debug('[InventoryManagement.fetchBranchOverview] dashboardData?.data type:', typeof dashboardData?.data);
        console.debug('[InventoryManagement.fetchBranchOverview] dashboardData?.data is Array:', Array.isArray(dashboardData?.data));
        console.debug('[InventoryManagement.fetchBranchOverview] dashboardData?.data keys:', Object.keys(dashboardData?.data || {}));
        
        if (!isMounted) {
          console.debug('[InventoryManagement.fetchBranchOverview] Component unmounted, early return');
          return;
        }

        // Extract branch data from warehouse distribution
        // If no warehouse distribution, create single branch entry from statistics
        let branchesData: BranchInventoryData[] = [];
        console.debug('[InventoryManagement.fetchBranchOverview] Starting data extraction logic...');
        
        // If API returns an array of branch summaries (source-of-truth contract)
        if (Array.isArray(dashboardData?.data)) {
          console.debug('[InventoryManagement.fetchBranchOverview] ✓ Case 1: dashboardData.data is Array');
          console.debug('[InventoryManagement.fetchBranchOverview] Array length:', dashboardData.data.length);
          console.debug('[InventoryManagement.fetchBranchOverview] First item sample:', dashboardData.data[0]);
          
          branchesData = dashboardData.data.map((b: any, idx: number) => {
            console.debug(`[InventoryManagement.fetchBranchOverview] Mapping item ${idx}:`, {
              input: b,
              branchId: b.branchId || b._id || 'unknown',
              branchName: b.branchName || b.name || b.branchId || 'Branch',
            });
            return {
              branchId: b.branchId || b._id || 'unknown',
              branchName: b.branchName || b.name || b.branchId || 'Branch',
              warehouseCount: typeof b.warehouseCount === 'number' ? b.warehouseCount : (b.warehouses?.length || 0),
              totalStock: typeof b.totalStock === 'number' ? b.totalStock : (b.totalStock || 0),
              availableStock: typeof b.availableStock === 'number' ? b.availableStock : (b.availableStock || 0),
              lowStockItems: typeof b.lowStockCount === 'number' ? b.lowStockCount : (b.lowStockItems || 0),
              nearExpiryItems: typeof b.nearExpiryCount === 'number' ? b.nearExpiryCount : (b.nearExpiryItems || 0),
            };
          });
          console.debug('[InventoryManagement.fetchBranchOverview] Case 1 mapping complete. branchesData:', branchesData);
        } 
        else if (dashboardData?.data?.warehouseDistribution && Array.isArray(dashboardData.data.warehouseDistribution)) {
          // Group warehouses by branch (legacy shape)
          console.debug('[InventoryManagement.fetchBranchOverview] ✓ Case 2: warehouseDistribution Array found');
          console.debug('[InventoryManagement.fetchBranchOverview] warehouseDistribution length:', dashboardData.data.warehouseDistribution.length);
          console.debug('[InventoryManagement.fetchBranchOverview] First warehouse sample:', dashboardData.data.warehouseDistribution[0]);
          
          const warehousesByBranch = new Map<string, any[]>();
          dashboardData.data.warehouseDistribution.forEach((wh: any, idx: number) => {
            const branchId = wh._id || 'default-branch';
            console.debug(`[InventoryManagement.fetchBranchOverview] Processing warehouse ${idx}: branchId=${branchId}`);
            if (!warehousesByBranch.has(branchId)) warehousesByBranch.set(branchId, []);
            warehousesByBranch.get(branchId)!.push(wh);
          });
          console.debug('[InventoryManagement.fetchBranchOverview] Grouped warehouses. Map size:', warehousesByBranch.size);

          warehousesByBranch.forEach((warehouses, branchId) => {
            const totalWarehouses = warehouses.length;
            const totalStockByBranch = warehouses.reduce((sum, w) => sum + (w.totalStock || 0), 0);
            const stats = dashboardData.data?.statistics || {};
            console.debug('[InventoryManagement.fetchBranchOverview] Branch detail:', { 
              branchId, 
              totalWarehouses, 
              totalStockByBranch,
              stats 
            });
            branchesData.push({
              branchId,
              branchName: branchId === 'default-branch' ? 'Main Branch' : `Branch ${branchId}`,
              warehouseCount: totalWarehouses,
              totalStock: totalStockByBranch,
              availableStock: stats.availableStock || 0,
              lowStockItems: stats.lowStockItems || 0,
              nearExpiryItems: stats.nearExpiryItems || 0,
            });
          });
          console.debug('[InventoryManagement.fetchBranchOverview] Case 2 processing complete. branchesData:', branchesData);
        }

        // Fallback: If no warehouse distribution, create single entry from statistics
        if (branchesData.length === 0) {
          console.debug('[InventoryManagement.fetchBranchOverview] ✓ Case 3 (Fallback): No data from Cases 1 or 2');
          const stats = dashboardData?.data?.statistics || {};
          console.debug('[InventoryManagement.fetchBranchOverview] Fallback statistics:', stats);
          console.debug('[InventoryManagement.fetchBranchOverview] warehouseDistribution?.length:', dashboardData?.data?.warehouseDistribution?.length);
          branchesData = [{
            branchId: 'all-branches',
            branchName: 'All Branches',
            warehouseCount: dashboardData?.data?.warehouseDistribution?.length || 0,
            totalStock: stats.totalStock || 0,
            availableStock: stats.availableStock || 0,
            lowStockItems: stats.lowStockItems || 0,
            nearExpiryItems: stats.nearExpiryItems || 0,
          }];
          console.debug('[InventoryManagement.fetchBranchOverview] Fallback branchesData created:', branchesData);
        }

        console.debug('[InventoryManagement.fetchBranchOverview] ===== FINAL RESULT =====');
        console.debug('[InventoryManagement.fetchBranchOverview] branchesData length:', branchesData.length);
        console.debug('[InventoryManagement.fetchBranchOverview] branchesData:', branchesData);
        
        setBranches(branchesData);
        toast.success(`Loaded ${branchesData.length} branch(es)`);
        console.debug('[InventoryManagement.fetchBranchOverview] ===== SUCCESS =====');
      } catch (err) {
        console.error('[InventoryManagement.fetchBranchOverview] ===== ERROR =====');
        console.error('[InventoryManagement.fetchBranchOverview] Error object:', err);
        console.error('[InventoryManagement.fetchBranchOverview] Error message:', err instanceof Error ? err.message : String(err));
        console.error('[InventoryManagement.fetchBranchOverview] Error stack:', err instanceof Error ? err.stack : 'N/A');
        
        if (!isMounted) {
          console.debug('[InventoryManagement.fetchBranchOverview] Component unmounted, skipping error handling');
          return;
        }
        const errorMessage = err instanceof Error ? err.message : 'Failed to load branch overview';
        setError(errorMessage);
        toast.error(errorMessage);
        console.error('Error fetching branch overview:', err);
      } finally {
        if (isMounted) {
          setLoading(false);
          console.debug('[InventoryManagement.fetchBranchOverview] ===== COMPLETE =====');
        }
      }
    };

    if (hasInventoryAccess) {
      fetchBranchOverview();
    }

    return () => {
      isMounted = false;
    };
  }, [hasInventoryAccess]);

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
    const handleRetry = async () => {
      setLoading(true);
      setError(null);
      try {
        console.debug('[InventoryManagement.handleRetry] Starting retry...');
        const dashboardData = await inventoryAPI.getBranchDashboard();
        console.debug('[InventoryManagement.handleRetry] getBranchDashboard response:', dashboardData);
        
        if (!dashboardData?.data) {
          console.error('[InventoryManagement.handleRetry] Invalid response structure, dashboardData:', dashboardData);
          throw new Error('Invalid dashboard response structure');
        }

        console.debug('[InventoryManagement.handleRetry] dashboardData.data shape:', {
          hasData: !!dashboardData.data,
          isArray: Array.isArray(dashboardData.data),
          keys: Object.keys(dashboardData.data || {}),
          hasWarehouseDistribution: !!dashboardData.data?.warehouseDistribution,
          isWDArray: Array.isArray(dashboardData.data?.warehouseDistribution),
        });

        let branchesData: BranchInventoryData[] = [];
        
        // Case 1: Array of branches (direct data array)
        if (Array.isArray(dashboardData.data)) {
          console.debug('[InventoryManagement.handleRetry] Case 1: dashboardData.data is array, length=', dashboardData.data.length);
          branchesData = dashboardData.data.map((b: any) => ({
            branchId: b.branchId || b._id || 'unknown',
            branchName: b.branchName || b.name || b.branchId || 'Branch',
            warehouseCount: typeof b.warehouseCount === 'number' ? b.warehouseCount : (b.warehouses?.length || 0),
            totalStock: typeof b.totalStock === 'number' ? b.totalStock : (b.totalStock || 0),
            availableStock: typeof b.availableStock === 'number' ? b.availableStock : (b.availableStock || 0),
            lowStockItems: typeof b.lowStockCount === 'number' ? b.lowStockCount : (b.lowStockItems || 0),
            nearExpiryItems: typeof b.nearExpiryCount === 'number' ? b.nearExpiryCount : (b.nearExpiryItems || 0),
          }));
          console.debug('[InventoryManagement.handleRetry] Case 1 mapped branchesData:', branchesData);
        } 
        // Case 2: Warehouse distribution (legacy)
        else if (dashboardData?.data?.warehouseDistribution && Array.isArray(dashboardData.data.warehouseDistribution)) {
          console.debug('[InventoryManagement.handleRetry] Case 2: warehouseDistribution array, length=', dashboardData.data.warehouseDistribution.length);
          const warehousesByBranch = new Map<string, any[]>();
          dashboardData.data.warehouseDistribution.forEach((wh: any) => {
            const branchId = wh._id || 'default-branch';
            if (!warehousesByBranch.has(branchId)) warehousesByBranch.set(branchId, []);
            warehousesByBranch.get(branchId)!.push(wh);
          });
          console.debug('[InventoryManagement.handleRetry] warehousesByBranch map size:', warehousesByBranch.size);

          warehousesByBranch.forEach((warehouses, branchId) => {
            const totalWarehouses = warehouses.length;
            const totalStockByBranch = warehouses.reduce((sum, w) => sum + (w.totalStock || 0), 0);
            const stats = dashboardData.data?.statistics || {};
            console.debug('[InventoryManagement.handleRetry] Processing branch:', branchId, { totalWarehouses, totalStockByBranch, stats });
            branchesData.push({
              branchId,
              branchName: branchId === 'default-branch' ? 'Main Branch' : `Branch ${branchId}`,
              warehouseCount: totalWarehouses,
              totalStock: totalStockByBranch,
              availableStock: stats.availableStock || 0,
              lowStockItems: stats.lowStockItems || 0,
              nearExpiryItems: stats.nearExpiryItems || 0,
            });
          });
          console.debug('[InventoryManagement.handleRetry] Case 2 processed branchesData:', branchesData);
        }

        // Fallback: If no warehouse distribution, create single entry from statistics
        if (branchesData.length === 0) {
          console.debug('[InventoryManagement.handleRetry] Case 3 (Fallback): Creating single entry from statistics');
          const stats = dashboardData?.data?.statistics || {};
          console.debug('[InventoryManagement.handleRetry] Fallback stats:', stats);
          branchesData = [{
            branchId: 'all-branches',
            branchName: 'All Branches',
            warehouseCount: dashboardData?.data?.warehouseDistribution?.length || 0,
            totalStock: stats.totalStock || 0,
            availableStock: stats.availableStock || 0,
            lowStockItems: stats.lowStockItems || 0,
            nearExpiryItems: stats.nearExpiryItems || 0,
          }];
          console.debug('[InventoryManagement.handleRetry] Fallback branchesData:', branchesData);
        }

        if (branchesData.length === 0) {
          console.error('[InventoryManagement.handleRetry] No branch data after all cases');
          throw new Error('No branch data found');
        }

        console.debug('[InventoryManagement.handleRetry] Final branchesData (length=' + branchesData.length + '):', branchesData);
        setBranches(branchesData);
        toast.success('Branch overview reloaded');
      } catch (retryError) {
        console.error('[InventoryManagement.handleRetry] Error:', retryError);
        const retryMessage = retryError instanceof Error ? retryError.message : 'Retry failed';
        setError(retryMessage);
        toast.error(retryMessage);
      } finally {
        setLoading(false);
      }
    };

    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <ShieldAlert className="w-16 h-16 mx-auto text-red-500" />
          <h2 className="mt-4 text-2xl font-bold">Error Loading Branches</h2>
          <p className="mt-2 text-gray-600">{error}</p>
          <div className="mt-4 flex gap-2 justify-center">
            <button 
              onClick={handleRetry}
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
            >
              {loading ? 'Retrying...' : 'Retry'}
            </button>
            <button 
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
            >
              Reload Page
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (branches.length === 0) {
    return (
      <div className="p-6 bg-gray-50 min-h-full">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Inventory Management</h1>
          <p className="mt-1 text-gray-600">
            Branch-wise inventory overview and management
          </p>
        </div>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Package className="w-16 h-16 mx-auto text-gray-400" />
            <h2 className="mt-4 text-2xl font-bold text-gray-600">No Branches Found</h2>
            <p className="mt-2 text-gray-500">
              No branch data is currently available in the system.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50 min-h-full">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Inventory Management</h1>
        <p className="mt-1 text-gray-600">
          {branches.length} branch{branches.length !== 1 ? 'es' : ''} available. Select a branch to view detailed inventory.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {branches.map((branch) => (
          <div
            key={branch.branchId}
            className="bg-white rounded-lg shadow-md border border-gray-200 hover:shadow-xl hover:border-blue-400 transition-all duration-300 overflow-hidden"
          >
            {/* Card Header */}
            <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-200 rounded-lg">
                  <Warehouse className="w-5 h-5 text-blue-700" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    {branch.branchName}
                  </h2>
                  <p className="text-xs text-gray-600 mt-1">
                    ID: {branch.branchId}
                  </p>
                </div>
              </div>
            </div>

            {/* Card Body */}
            <div className="p-6">
              {/* Warehouse Count */}
              <div className="mb-4 pb-4 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-600 uppercase font-semibold">Warehouses</p>
                  <span className="text-2xl font-bold text-blue-600">{branch.warehouseCount}</span>
                </div>
              </div>

              {/* Available Stock */}
              <div className="mb-4 pb-4 border-b border-gray-100">
                <p className="text-sm text-gray-600 uppercase font-semibold mb-2">Available Stock</p>
                <p className="text-2xl font-bold text-gray-900">
                  {(branch.availableStock ?? 0).toLocaleString()}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Total: {(branch.totalStock ?? 0).toLocaleString()}
                </p>
              </div>

              {/* Alerts */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                  <p className="text-xs font-semibold text-orange-700 uppercase">Low Stock</p>
                  <p className="text-lg font-bold text-orange-600 mt-1">{branch.lowStockItems}</p>
                </div>
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-xs font-semibold text-red-700 uppercase">Near Expiry</p>
                  <p className="text-lg font-bold text-red-600 mt-1">{branch.nearExpiryItems}</p>
                </div>
              </div>

              {/* View Button */}
              <button
                onClick={() => navigate(`/inventory/branch/${branch.branchId}`)}
                className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors duration-200"
              >
                View Dashboard →
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default InventoryManagement;
