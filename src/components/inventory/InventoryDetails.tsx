import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Package,
  MapPin,
  Calendar,
  DollarSign,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Clock,
  User,
  Building2,
  Edit,
  History,
  Truck,
  ShoppingCart,
  RefreshCw
} from 'lucide-react';
 import { inventoryAPI, InventoryRecord } from '../../services/inventoryAPI';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';
import ProductJourneyDetails from './ProductJourneyDetails';

const InventoryDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { hasPermission } = useAuthStore();

  const [loading, setLoading] = useState(true);
  const [inventory, setInventory] = useState<InventoryRecord | null>(null);

  useEffect(() => {
    if (id) {
      loadInventoryDetails();
    }
  }, [id]);

  const loadInventoryDetails = async () => {
    if (!id) return;

    try {
      setLoading(true);
      const response = await inventoryAPI.getInventoryRecord(id);
      if (response){
      setInventory(response.data);
      console.log(response.data);
      console.log(response.data);
      }
    } catch (error) {
      console.error('Error loading inventory details:', error);
      toast.error('Failed to load inventory details');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'bg-green-100 text-green-800';
      case 'reserved':
        return 'bg-yellow-100 text-yellow-800';
      case 'blocked':
        return 'bg-red-100 text-red-800';
      case 'expired':
        return 'bg-gray-100 text-gray-800';
      case 'damaged':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'available':
        return <CheckCircle className="w-4 h-4" />;
      case 'reserved':
        return <Clock className="w-4 h-4" />;
      case 'blocked':
        return <AlertTriangle className="w-4 h-4" />;
      case 'expired':
        return <AlertTriangle className="w-4 h-4" />;
      case 'damaged':
        return <AlertTriangle className="w-4 h-4" />;
      default:
        return <Package className="w-4 h-4" />;
    }
  };

  const getExpiryStatusColor = (status?: string) => {
    switch (status) {
      case 'expired':
        return 'text-red-600';
      case 'near_expiry':
        return 'text-orange-600';
      case 'expiring_soon':
        return 'text-yellow-600';
      case 'good':
        return 'text-green-600';
      default:
        return 'text-gray-600';
    }
  };

  const formatDate = (dateString: string | Date) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const transformProductJourney = (journeyArray: any) => {
    if (!Array.isArray(journeyArray)) return journeyArray;
    
    const transformed: any = {};
    
    journeyArray.forEach((item: any) => {
      switch (item.stage?.toLowerCase()) {
        case 'purchase order':
          transformed.purchaseOrder = item.details;
          break;
        case 'invoice receiving':
          transformed.invoiceReceiving = item.details;
          break;
        case 'quality control':
          transformed.qualityControl = item.details;
          break;
        case 'warehouse approval':
          transformed.warehouseApproval = item.details;
          break;
        case 'stock movements':
          transformed.stockMovements = item.details;
          break;
        case 'current location':
          transformed.currentLocation = item.details;
          break;
      }
    });
    
    return transformed;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!inventory) {
    return (
      <div className="text-center py-12">
        <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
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
            onClick={() => navigate('/inventory')}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{inventory.productName}</h1>
            <p className="text-gray-600">Product Code: {inventory.productCode} | Batch: {inventory.batchNo}</p>
          </div>
        </div>

        <div className="flex space-x-3">
          <button
            onClick={loadInventoryDetails}
            className="inline-flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </button>

          {hasPermission('inventory', 'stock_adjust') && (
            <button
              onClick={() => navigate(`/inventory/${inventory._id}/adjust`)}
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Edit className="w-4 h-4 mr-2" />
              Adjust Stock
            </button>
          )}
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Package className="w-8 h-8 text-blue-600" />
            </div>
            <div className="ml-4">
              <div className="text-2xl font-bold text-gray-900">{inventory.currentStock}</div>
              <div className="text-sm text-gray-600">Current Stock</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <div className="ml-4">
              <div className="text-2xl font-bold text-gray-900">{inventory.availableStock}</div>
              <div className="text-sm text-gray-600">Available Stock</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Clock className="w-8 h-8 text-yellow-600" />
            </div>
            <div className="ml-4">
              <div className="text-2xl font-bold text-gray-900">{inventory.reservedStock}</div>
              <div className="text-sm text-gray-600">Reserved Stock</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <DollarSign className="w-8 h-8 text-purple-600" />
            </div>
            <div className="ml-4">
              <div className="text-2xl font-bold text-gray-900">{formatCurrency(inventory.totalValue)}</div>
              <div className="text-sm text-gray-600">Total Value</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Product Information */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Information */}
          
 {inventory.productJourney && (
  <ProductJourneyDetails
    productJourney={transformProductJourney(inventory.productJourney)}
    productName={inventory.productName}
    productCode={inventory.productCode}
    batchNo={inventory.batchNo}
    uniqueCode={inventory.uniqueCode}
    mfgDate={inventory.mfgDate}
    expDate={inventory.expDate}
    daysUntilExpiry={inventory.daysUntilExpiry}
    currentStock={inventory.currentStock}
    batchDetails={inventory.batchDetails}
  />
)}  
        {/* Dates and Expiry */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Dates & Expiry</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Manufacturing Date</label>
                <div className="flex items-center text-sm text-gray-900">
                  <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                  {formatDate(inventory.mfgDate)}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Date</label>
                <div className="flex items-center text-sm">
                  <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                  <span className={getExpiryStatusColor(inventory.expiryStatus)}>
                    {formatDate(inventory.expDate)}
                  </span>
                </div>
                {inventory.daysUntilExpiry !== undefined && (
                  <div className={`text-xs mt-1 ${getExpiryStatusColor(inventory.expiryStatus)}`}>
                    {inventory.daysUntilExpiry > 0
                      ? `${inventory.daysUntilExpiry} days until expiry`
                      : inventory.daysUntilExpiry === 0
                      ? 'Expires today'
                      : `Expired ${Math.abs(inventory.daysUntilExpiry)} days ago`
                    }
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Created Date</label>
                <div className="flex items-center text-sm text-gray-900">
                  <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                  {formatDate(inventory.createdAt)}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Last Updated</label>
                <div className="flex items-center text-sm text-gray-900">
                  <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                  {formatDate(inventory.updatedAt)}
                </div>
              </div>
            </div>
          </div>
          

          {/* Location Information */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Location Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Warehouse</label>
                <div className="flex items-center text-sm text-gray-900">
                  <Building2 className="w-4 h-4 mr-2 text-gray-400" />
                  {typeof inventory.warehouse === 'object' ? inventory.warehouse?.name : 'N/A'}
                </div>
                {typeof inventory.warehouse === 'object' && inventory.warehouse?.location && (
                  <div className="text-xs text-gray-500 mt-1 ml-6">
                    {inventory.warehouse?.location}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Storage Location</label>
                <div className="flex items-center text-sm text-gray-900">
                  <MapPin className="w-4 h-4 mr-2 text-gray-400" />
                  {inventory.location?.zone && `Zone: ${inventory.location.zone}`}
                  {inventory.location?.rack && `, Rack: ${inventory.location.rack}`}
                  {inventory.location?.shelf && `, Shelf: ${inventory.location.shelf}`}
                  {inventory.location?.bin && `, Bin: ${inventory.location.bin}`}
                </div>
              </div>
            </div>
          </div>

          {/* Stock Movements */}
          {inventory.stockMovements && inventory.stockMovements.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Recent Stock Movements</h3>
                <button
                  onClick={() => navigate(`/inventory/${inventory._id}/history`)}
                  className="text-blue-600 hover:text-blue-800 text-sm"
                >
                  View All
                </button>
              </div>
              <div className="space-y-3">
                {inventory.stockMovements.slice(0, 5).map((movement, index) => (
                  <div key={`movement-${inventory._id}-${index}-${movement._id || movement.movementDate}`} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      {movement.movementType === 'inward' ? (
                        <TrendingUp className="w-4 h-4 text-green-600 mr-3" />
                      ) : (
                        <TrendingDown className="w-4 h-4 text-red-600 mr-3" />
                      )}
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {movement.movementType === 'inward' ? 'Stock In' : 'Stock Out'} - {movement.quantity}
                        </div>
                        <div className="text-xs text-gray-500">{movement.reason}</div>
                      </div>
                    </div>
                    <div className="text-xs text-gray-500">
                      {formatDate(movement.movementDate)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
            <div className="space-y-3">
              {hasPermission('inventory', 'stock_adjust') && (
                <button
                  onClick={() => navigate(`/inventory/${inventory._id}/adjust`)}
                  className="w-full flex items-center px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  <Edit className="w-4 h-4 mr-3 text-blue-600" />
                  Stock Adjustment
                </button>
              )}

              {hasPermission('inventory', 'stock_transfer') && (
                <button
                  onClick={() => navigate(`/inventory/${inventory._id}/transfer`)}
                  className="w-full flex items-center px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  <Truck className="w-4 h-4 mr-3 text-purple-600" />
                  Transfer Stock
                </button>
              )}

              {hasPermission('inventory', 'stock_reserve') && (
                <button
                  onClick={() => navigate(`/inventory/${inventory._id}/reserve`)}
                  className="w-full flex items-center px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  <ShoppingCart className="w-4 h-4 mr-3 text-yellow-600" />
                  Reserve Stock
                </button>
              )}

              <button
                onClick={() => navigate(`/inventory/${inventory._id}/history`)}
                className="w-full flex items-center px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
              >
                <History className="w-4 h-4 mr-3 text-green-600" />
                View History
              </button>
            </div>
          </div>

          {/* Stock Levels */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Stock Levels</h3>
            <div className="space-y-3">
              {inventory.minimumStock && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Minimum Stock:</span>
                  <span className="text-sm font-medium text-gray-900">{inventory.minimumStock}</span>
                </div>
              )}
              {inventory.maximumStock && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Maximum Stock:</span>
                  <span className="text-sm font-medium text-gray-900">{inventory.maximumStock}</span>
                </div>
              )}
              {inventory.reorderLevel && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Reorder Level:</span>
                  <span className="text-sm font-medium text-gray-900">{inventory.reorderLevel}</span>
                </div>
              )}
              {inventory.needsReorder && (
                <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-center">
                    <AlertTriangle className="w-4 h-4 text-yellow-600 mr-2" />
                    <span className="text-sm text-yellow-800">Needs Reorder</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Financial Information */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Financial Information</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Unit Cost:</span>
                <span className="text-sm font-medium text-gray-900">{formatCurrency(inventory.unitCost)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Total Value:</span>
                <span className="text-sm font-medium text-gray-900">{formatCurrency(inventory.totalValue)}</span>
              </div>
              {inventory.stockValue && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Stock Value:</span>
                  <span className="text-sm font-medium text-gray-900">{formatCurrency(inventory.stockValue)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Created/Updated By */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Record Information</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Created By</label>
                <div className="flex items-center text-sm text-gray-900">
                  <User className="w-4 h-4 mr-2 text-gray-400" />
                  {typeof inventory.createdBy === 'object' ? inventory.createdBy.name : 'System'}
                </div>
              </div>
              {inventory.updatedBy && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Updated By</label>
                  <div className="flex items-center text-sm text-gray-900">
                    <User className="w-4 h-4 mr-2 text-gray-400" />
                    {typeof inventory.updatedBy === 'object' ? inventory.updatedBy.name : 'System'}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InventoryDetails;