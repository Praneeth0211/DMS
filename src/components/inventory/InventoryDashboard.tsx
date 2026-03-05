import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  DollarSign,
  BarChart3,
  Clock,
  Archive,
  RefreshCw,
  Eye,
  Filter,
  Calendar,
  CheckCircle,
  XCircle,
  Truck,
  ShoppingCart,
  Edit
} from 'lucide-react';
import { motion } from 'framer-motion';
import { inventoryAPI, InventoryDashboardStats, InventoryAlerts } from '../../services/inventoryAPI';
import { useAuthStore } from '../../store/authStore';
import { usePermissions } from '../../hooks/usePermissions';
import toast from 'react-hot-toast';

const InventoryDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { hasPermission } = useAuthStore();
  const { canAccessModule } = usePermissions();

  // Check if user can access inventory module
  if (!canAccessModule('inventory')) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to access Inventory Dashboard.</p>
        </div>
      </div>
    );
  }

  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<InventoryDashboardStats | null>(null);
  const [alerts, setAlerts] = useState<InventoryAlerts | null>(null);
  const [timeframe, setTimeframe] = useState('30');
  const [branches, setBranches] = useState<{ _id: string; name: string }[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string>('');

  // Load mock branches (replace with API call later)
  useEffect(() => {
    setBranches([
      { _id: "693917f9ed7ae8aad6e46fed", name: "Mumbai Branch" },
      { _id: "6944c70a8de79154b2c85c9c", name: "Prathima pharmatrix" },
      // Add more as needed
    ]);
  }, []);

  // Load dashboard data
  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Include branchId in both requests
      const dashboardFilters: any = { timeframe };
      if (selectedBranch) dashboardFilters.branchId = selectedBranch;

      const alertFilters: any = {};
      if (selectedBranch) alertFilters.branchId = selectedBranch;

      const [dashboardResponse, alertsResponse] = await Promise.all([
        inventoryAPI.getInventoryDashboard(dashboardFilters),
        inventoryAPI.getInventoryAlerts(alertFilters)
      ]);

      setDashboardData(dashboardResponse.data);
      setAlerts(alertsResponse.data);
    } catch (error: any) {
      console.error('Error loading dashboard data:', error);
      let errorMessage = 'Failed to load dashboard data';
      if (error.response?.status === 404) {
        errorMessage = 'Dashboard endpoint not found';
      } else if (error.response?.status === 403) {
        errorMessage = 'Access denied to dashboard';
      } else if (error.response?.status === 500) {
        errorMessage = 'Server error loading dashboard';
      }
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Handle branch change
  const handleBranchChange = (branchId: string) => {
    setSelectedBranch(branchId);
  };

  // Re-fetch data when filters change
  useEffect(() => {
    loadDashboardData();
  }, [timeframe, selectedBranch]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (dateString: string | Date) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getAlertColor = (type: string) => {
    switch (type) {
      case 'expired': return 'bg-red-100 text-red-800 border-red-200';
      case 'near_expiry': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'low_stock': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'out_of_stock': return 'bg-gray-100 text-gray-800 border-gray-200';
      default: return 'bg-blue-100 text-blue-800 border-blue-200';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory Dashboard</h1>
          <p className="text-gray-600 mt-1">Overview of inventory status and key metrics</p>
        </div>

        <div className="flex space-x-3">
          <select
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last year</option>
          </select>

          {/* Branch Filter */}
          <select
            value={selectedBranch}
            onChange={(e) => handleBranchChange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Branches</option>
            {branches.map(branch => (
              <option key={branch._id} value={branch._id}>{branch.name}</option>
            ))}
          </select>

          <button
            onClick={loadDashboardData}
            className="inline-flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      {dashboardData && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
          >
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Package className="w-8 h-8 text-blue-600" />
              </div>
              <div className="ml-4">
                <div className="text-2xl font-bold text-gray-900">
                  {dashboardData.statistics.totalItems.toLocaleString()}
                </div>
                <div className="text-sm text-gray-600">Total Items</div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
          >
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <DollarSign className="w-8 h-8 text-green-600" />
              </div>
              <div className="ml-4">
                <div className="text-2xl font-bold text-gray-900">
                  {formatCurrency(dashboardData.statistics.totalValue)}
                </div>
                <div className="text-sm text-gray-600">Total Value</div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
          >
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <div className="ml-4">
                <div className="text-2xl font-bold text-gray-900">
                  {dashboardData.statistics.availableStock.toLocaleString()}
                </div>
                <div className="text-sm text-gray-600">Available Stock</div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
          >
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Clock className="w-8 h-8 text-yellow-600" />
              </div>
              <div className="ml-4">
                <div className="text-2xl font-bold text-gray-900">
                  {dashboardData.statistics.reservedStock.toLocaleString()}
                </div>
                <div className="text-sm text-gray-600">Reserved Stock</div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
          >
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <AlertTriangle className="w-8 h-8 text-red-600" />
              </div>
              <div className="ml-4">
                <div className="text-2xl font-bold text-gray-900">
                  {alerts?.counts.total || 0}
                </div>
                <div className="text-sm text-gray-600">Total Alerts</div>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Alert Summary */}
      {alerts && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-red-600">{alerts.counts.expired}</div>
                <div className="text-sm text-gray-600">Expired Items</div>
              </div>
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
            {alerts.counts.expired > 0 && (
              <button
                onClick={() => navigate('/inventory/alerts?type=expired')}
                className="mt-2 text-xs text-red-600 hover:text-red-800"
              >
                View Details →
              </button>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-orange-600">{alerts.counts.nearExpiry}</div>
                <div className="text-sm text-gray-600">Near Expiry</div>
              </div>
              <Clock className="w-8 h-8 text-orange-600" />
            </div>
            {alerts.counts.nearExpiry > 0 && (
              <button
                onClick={() => navigate('/inventory/alerts?type=near_expiry')}
                className="mt-2 text-xs text-orange-600 hover:text-orange-800"
              >
                View Details →
              </button>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-yellow-600">{alerts.counts.lowStock}</div>
                <div className="text-sm text-gray-600">Low Stock</div>
              </div>
              <TrendingDown className="w-8 h-8 text-yellow-600" />
            </div>
            {alerts.counts.lowStock > 0 && (
              <button
                onClick={() => navigate('/inventory/alerts?type=low_stock')}
                className="mt-2 text-xs text-yellow-600 hover:text-yellow-800"
              >
                View Details →
              </button>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-gray-600">{alerts.counts.outOfStock}</div>
                <div className="text-sm text-gray-600">Out of Stock</div>
              </div>
              <Archive className="w-8 h-8 text-gray-600" />
            </div>
            {alerts.counts.outOfStock > 0 && (
              <button
                onClick={() => navigate('/inventory/alerts?type=out_of_stock')}
                className="mt-2 text-xs text-gray-600 hover:text-gray-800"
              >
                View Details →
              </button>
            )}
          </motion.div>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Movements */}
        {dashboardData && dashboardData.recentMovements.length > 0 && (
          <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Recent Stock Movements</h3>
              <button
                onClick={() => navigate('/inventory/movements')}
                className="text-blue-600 hover:text-blue-800 text-sm"
              >
                View All
              </button>
            </div>
            <div className="space-y-3">
              {dashboardData.recentMovements.slice(0, 8).map((item, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center">
                    <Package className="w-4 h-4 text-gray-400 mr-3" />
                    <div>
                      <div className="text-sm font-medium text-gray-900">{item.productName}</div>
                      <div className="text-xs text-gray-500">
                        {item?.destinationBranch?.name || 'N/A'} • Stock: {item.currentStock}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-gray-900">
                      {item.stockMovements.length > 0 && (
                        <>
                          {item.stockMovements[0].movementType === 'inward' ? (
                            <TrendingUp className="w-4 h-4 text-green-600 inline mr-1" />
                          ) : (
                            <TrendingDown className="w-4 h-4 text-red-600 inline mr-1" />
                          )}
                          {item.stockMovements[0].quantity}
                        </>
                      )}
                    </div>
                    <div className="text-xs text-gray-500">
                      {item.stockMovements.length > 0 && formatDate(item.stockMovements[0].movementDate)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Top Products by Value */}
        {dashboardData && dashboardData.topProductsByValue.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Top Products by Value</h3>
              <BarChart3 className="w-5 h-5 text-gray-400" />
            </div>
            <div className="space-y-3">
              {dashboardData.topProductsByValue.slice(0, 5).map((item, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium mr-3">
                      {index + 1}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-900">{item.productName}</div>
                      <div className="text-xs text-gray-500">
                        {item.destinationBranch?.name || 'N/A'}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-gray-900">
                      {formatCurrency(item.totalValue)}
                    </div>
                    <div className="text-xs text-gray-500">Stock: {item.currentStock}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Branch Distribution */}
      {dashboardData && dashboardData.warehouseDistribution.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Branch Distribution</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {dashboardData.warehouseDistribution.map((branch, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.1 }}
                className="bg-gray-50 rounded-lg p-4"
              >
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-sm font-medium text-gray-900">{branch.warehouseName}</h4>
                  <button
                    onClick={() => navigate(`/inventory?branchId=${branch._id}`)}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-600">Items:</span>
                    <span className="font-medium">{branch.totalItems.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-600">Stock:</span>
                    <span className="font-medium">{branch.totalStock.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-600">Value:</span>
                    <span className="font-medium">{formatCurrency(branch.totalValue)}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            onClick={() => navigate('/inventory')}
            className="flex items-center justify-center px-4 py-3 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors"
          >
            <Package className="w-5 h-5 mr-2" />
            View All Inventory
          </button>

          {hasPermission('inventory', 'stock_adjust') && (
            <button
              onClick={() => navigate('/inventory/adjustment')}
              className="flex items-center justify-center px-4 py-3 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors"
            >
              <Edit className="w-5 h-5 mr-2" />
              Stock Adjustment
            </button>
          )}

          <button
            onClick={() => navigate('/inventory/alerts')}
            className="flex items-center justify-center px-4 py-3 bg-yellow-50 text-yellow-700 rounded-lg hover:bg-yellow-100 transition-colors"
          >
            <AlertTriangle className="w-5 h-5 mr-2" />
            View Alerts
          </button>

          <button
            onClick={() => navigate('/inventory/reports')}
            className="flex items-center justify-center px-4 py-3 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-colors"
          >
            <BarChart3 className="w-5 h-5 mr-2" />
            Reports
          </button>
        </div>
      </div>
    </div>
  );
};

export default InventoryDashboard;