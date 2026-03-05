import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  History,
  TrendingUp,
  TrendingDown,
  Calendar,
  User,
  FileText,
  Filter,
  Download,
  RefreshCw
} from 'lucide-react';
import { motion } from 'framer-motion';
// import { inventoryAPI, InventoryRecord, StockMovement } from '../../services/inventoryAPI';
import { useAuthStore } from '../../store/authStore';
import { usePermissions } from '../../hooks/usePermissions';
import toast from 'react-hot-toast';
import inventoryAPI, { InventoryRecord, StockMovement } from '../../services/inventoryAPI';

const StockHistory: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { hasPermission } = useAuthStore();
  const { canAccessModule } = usePermissions();

  // Check permissions
  if (!canAccessModule('inventory')) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <History className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to view inventory history.</p>
        </div>
      </div>
    );
  }

  const [loading, setLoading] = useState(true);
  const [inventory, setInventory] = useState<InventoryRecord | null>(null);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({
    page: 1,
    limit: 20
  });

  useEffect(() => {
    if (id) {
      loadInventoryDetails();
      loadStockHistory();
    }
  }, [id, filters]);

  const loadInventoryDetails = async () => {
    if (!id) return;

    try {
      const response = await inventoryAPI.getInventoryRecord(id);
      setInventory(response.data);
    } catch (error) {
      console.error('Error loading inventory details:', error);
      toast.error('Failed to load inventory details');
      navigate('/inventory');
    }
  };

  const loadStockHistory = async () => {
    if (!id) return;

    try {
      setLoading(true);
      const response = await inventoryAPI.getStockMovementHistory(id, filters);
      setMovements(response.data.movements);
      setTotalCount(response.data.totalCount);
      setCurrentPage(response.data.currentPage);
      setTotalPages(response.data.totalPages);
    } catch (error) {
      console.error('Error loading stock history:', error);
      toast.error('Failed to load stock history');
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }));
  };

  const getMovementTypeIcon = (type: string) => {
    switch (type) {
      case 'inward':
        return <TrendingUp className="w-4 h-4 text-green-600" />;
      case 'outward':
        return <TrendingDown className="w-4 h-4 text-red-600" />;
      case 'adjustment':
        return <FileText className="w-4 h-4 text-blue-600" />;
      case 'transfer':
        return <ArrowLeft className="w-4 h-4 text-purple-600" />;
      case 'reservation':
        return <Calendar className="w-4 h-4 text-yellow-600" />;
      case 'utilization':
        return <User className="w-4 h-4 text-orange-600" />;
      default:
        return <FileText className="w-4 h-4 text-gray-600" />;
    }
  };

  const getMovementTypeColor = (type: string) => {
    switch (type) {
      case 'inward':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'outward':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'adjustment':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'transfer':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'reservation':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'utilization':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatDate = (dateString: string | Date) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading && !inventory) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!inventory) {
    return (
      <div className="text-center py-12">
        <History className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Inventory record not found</h3>
        <button
          onClick={() => navigate('/inventory')}
          className="text-blue-600 hover:text-blue-800"
        >
          Return to inventory list
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate(`/inventory/${inventory._id}`)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Stock Movement History</h1>
            <p className="text-gray-600">{inventory.productName} - {inventory.productCode}</p>
          </div>
        </div>

        <div className="flex space-x-3">
          <button
            onClick={loadStockHistory}
            className="inline-flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </button>

          {hasPermission('inventory', 'view') && (
            <button
              onClick={() => {/* TODO: Export functionality */}}
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Download className="w-4 h-4 mr-2" />
              Export
            </button>
          )}
        </div>
      </div>

      {/* Current Stock Summary */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Current Stock Summary</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">{inventory.currentStock}</div>
            <div className="text-sm text-gray-600">Current Stock</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{inventory.availableStock}</div>
            <div className="text-sm text-gray-600">Available</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-yellow-600">{inventory.reservedStock}</div>
            <div className="text-sm text-gray-600">Reserved</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">
              {new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD'
              }).format(inventory.totalValue)}
            </div>
            <div className="text-sm text-gray-600">Total Value</div>
          </div>
        </div>
      </div>

      {/* Movement History */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">Movement History</h3>
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-600">
                Showing {movements.length} of {totalCount} movements
              </span>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : movements.length > 0 ? (
          <div className="divide-y divide-gray-200">
            {movements.map((movement, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="p-6 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4">
                    <div className={`p-2 rounded-lg border ${getMovementTypeColor(movement.movementType)}`}>
                      {getMovementTypeIcon(movement.movementType)}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <h4 className="text-sm font-medium text-gray-900 capitalize">
                          {movement.movementType.replace('_', ' ')}
                        </h4>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${
                          getMovementTypeColor(movement.movementType)
                        }`}>
                          {movement.movementType === 'inward' ? '+' : '-'}{movement.quantity}
                        </span>
                      </div>
                      
                      <p className="text-sm text-gray-600 mb-2">{movement.reason}</p>
                      
                      {movement.remarks && (
                        <p className="text-xs text-gray-500 mb-2">{movement.remarks}</p>
                      )}
                      
                      <div className="flex items-center space-x-4 text-xs text-gray-500">
                        <div className="flex items-center">
                          <Calendar className="w-3 h-3 mr-1" />
                          {formatDate(movement.movementDate)}
                        </div>
                        
                        {movement.movementBy && (
                          <div className="flex items-center">
                            <User className="w-3 h-3 mr-1" />
                            {typeof movement.movementBy === 'object' 
                              ? movement.movementBy.name 
                              : 'System'
                            }
                          </div>
                        )}
                        
                        {movement.referenceType && movement.referenceNumber && (
                          <div className="flex items-center">
                            <FileText className="w-3 h-3 mr-1" />
                            {movement.referenceType}: {movement.referenceNumber}
                          </div>
                        )}
                      </div>
                      
                      {/* Location Information */}
                      {(movement.fromLocation || movement.toLocation) && (
                        <div className="mt-2 text-xs text-gray-500">
                          {movement.fromLocation && (
                            <div>From: {movement.fromLocation.warehouse} 
                              {movement.fromLocation.zone && ` - Zone ${movement.fromLocation.zone}`}
                            </div>
                          )}
                          {movement.toLocation && (
                            <div>To: {movement.toLocation.warehouse} 
                              {movement.toLocation.zone && ` - Zone ${movement.toLocation.zone}`}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-sm font-medium text-gray-900">
                      {movement.movementType === 'inward' ? '+' : '-'}{movement.quantity}
                    </div>
                    <div className="text-xs text-gray-500">
                      {formatDate(movement.movementDate)}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <History className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No movement history found</h3>
            <p className="text-gray-600">No stock movements have been recorded for this item.</p>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
            <div className="flex-1 flex justify-between sm:hidden">
              <button
                onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700">
                  Showing <span className="font-medium">{(currentPage - 1) * filters.limit + 1}</span> to{' '}
                  <span className="font-medium">
                    {Math.min(currentPage * filters.limit, totalCount)}
                  </span>{' '}
                  of <span className="font-medium">{totalCount}</span> movements
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                  <button
                    onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                  >
                    Previous
                  </button>
                  
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const page = i + 1;
                    return (
                      <button
                        key={page}
                        onClick={() => handlePageChange(page)}
                        className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                          currentPage === page
                            ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                            : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                        {page}
                      </button>
                    );
                  })}
                  
                  <button
                    onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                  >
                    Next
                  </button>
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StockHistory;
