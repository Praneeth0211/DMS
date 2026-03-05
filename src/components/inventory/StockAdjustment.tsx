import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Package,
  Plus,
  Minus,
  Save,
  AlertTriangle,
  Info
} from 'lucide-react';
import { inventoryAPI, InventoryRecord, StockAdjustmentData } from '../../services/inventoryAPI';
import { useAuthStore } from '../../store/authStore';
import { usePermissions } from '../../hooks/usePermissions';
import toast from 'react-hot-toast';

const StockAdjustment: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { hasPermission } = useAuthStore();
  const { canAccessModule } = usePermissions();

  // Check permissions
  if (!canAccessModule('inventory') || !hasPermission('inventory', 'stock_adjust')) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to adjust stock.</p>
        </div>
      </div>
    );
  }

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [inventory, setInventory] = useState<InventoryRecord | null>(null);
  const [adjustmentData, setAdjustmentData] = useState<StockAdjustmentData>({
    adjustmentType: 'add',
    quantity: 0,
    reason: '',
    remarks: ''
  });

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
      setInventory(response.data);
    } catch (error) {
      console.error('Error loading inventory details:', error);
      toast.error('Failed to load inventory details');
      navigate('/inventory');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!inventory || !adjustmentData.quantity || !adjustmentData.reason) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (adjustmentData.adjustmentType === 'remove' && adjustmentData.quantity > inventory.availableStock) {
      toast.error('Cannot remove more stock than available');
      return;
    }

    try {
      setSubmitting(true);
      await inventoryAPI.adjustStock(inventory._id, adjustmentData);
      toast.success('Stock adjustment completed successfully');
      navigate(`/inventory/${inventory._id}`);
    } catch (error) {
      console.error('Error adjusting stock:', error);
      toast.error('Failed to adjust stock');
    } finally {
      setSubmitting(false);
    }
  };

  const calculateNewStock = () => {
    if (!inventory) return 0;
    
    if (adjustmentData.adjustmentType === 'add') {
      return inventory.currentStock + adjustmentData.quantity;
    } else {
      return inventory.currentStock - adjustmentData.quantity;
    }
  };

  const calculateNewAvailableStock = () => {
    if (!inventory) return 0;
    
    if (adjustmentData.adjustmentType === 'add') {
      return inventory.availableStock + adjustmentData.quantity;
    } else {
      return inventory.availableStock - adjustmentData.quantity;
    }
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
      <div className="flex items-center space-x-4">
        <button
          onClick={() => navigate(`/inventory/${inventory._id}`)}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Stock Adjustment</h1>
          <p className="text-gray-600">{inventory.productName} - {inventory.productCode}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Adjustment Form */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Adjustment Details</h3>
            
            <div className="space-y-6">
              {/* Adjustment Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">Adjustment Type</label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setAdjustmentData(prev => ({ ...prev, adjustmentType: 'add' }))}
                    className={`flex items-center justify-center px-4 py-3 rounded-lg border-2 transition-colors ${
                      adjustmentData.adjustmentType === 'add'
                        ? 'border-green-500 bg-green-50 text-green-700'
                        : 'border-gray-300 text-gray-700 hover:border-green-300'
                    }`}
                  >
                    <Plus className="w-5 h-5 mr-2" />
                    Add Stock
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => setAdjustmentData(prev => ({ ...prev, adjustmentType: 'remove' }))}
                    className={`flex items-center justify-center px-4 py-3 rounded-lg border-2 transition-colors ${
                      adjustmentData.adjustmentType === 'remove'
                        ? 'border-red-500 bg-red-50 text-red-700'
                        : 'border-gray-300 text-gray-700 hover:border-red-300'
                    }`}
                  >
                    <Minus className="w-5 h-5 mr-2" />
                    Remove Stock
                  </button>
                </div>
              </div>

              {/* Quantity */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quantity <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max={adjustmentData.adjustmentType === 'remove' ? inventory.availableStock : undefined}
                  value={adjustmentData.quantity || ''}
                  onChange={(e) => setAdjustmentData(prev => ({ 
                    ...prev, 
                    quantity: parseInt(e.target.value) || 0 
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter quantity"
                  required
                />
                {adjustmentData.adjustmentType === 'remove' && (
                  <p className="text-xs text-gray-500 mt-1">
                    Maximum available: {inventory.availableStock}
                  </p>
                )}
              </div>

              {/* Reason */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Reason <span className="text-red-500">*</span>
                </label>
                <select
                  value={adjustmentData.reason}
                  onChange={(e) => setAdjustmentData(prev => ({ ...prev, reason: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">Select reason</option>
                  {adjustmentData.adjustmentType === 'add' ? (
                    <>
                      <option value="Stock received">Stock received</option>
                      <option value="Inventory count correction">Inventory count correction</option>
                      <option value="Return from customer">Return from customer</option>
                      <option value="Transfer from another location">Transfer from another location</option>
                      <option value="Production completion">Production completion</option>
                      <option value="System error correction">System error correction</option>
                      <option value="Other">Other</option>
                    </>
                  ) : (
                    <>
                      <option value="Damaged goods">Damaged goods</option>
                      <option value="Expired items">Expired items</option>
                      <option value="Quality issue">Quality issue</option>
                      <option value="Theft or loss">Theft or loss</option>
                      <option value="Inventory count correction">Inventory count correction</option>
                      <option value="Transfer to another location">Transfer to another location</option>
                      <option value="System error correction">System error correction</option>
                      <option value="Other">Other</option>
                    </>
                  )}
                </select>
              </div>

              {/* Remarks */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
                <textarea
                  value={adjustmentData.remarks}
                  onChange={(e) => setAdjustmentData(prev => ({ ...prev, remarks: e.target.value }))}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Additional remarks or notes..."
                />
              </div>

              {/* Preview */}
              {adjustmentData.quantity > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start">
                    <Info className="w-5 h-5 text-blue-600 mt-0.5 mr-3" />
                    <div>
                      <h4 className="text-sm font-medium text-blue-900 mb-2">Adjustment Preview</h4>
                      <div className="text-sm text-blue-800 space-y-1">
                        <div>Current Stock: {inventory.currentStock} → {calculateNewStock()}</div>
                        <div>Available Stock: {inventory.availableStock} → {calculateNewAvailableStock()}</div>
                        <div className={`font-medium ${
                          adjustmentData.adjustmentType === 'add' ? 'text-green-700' : 'text-red-700'
                        }`}>
                          {adjustmentData.adjustmentType === 'add' ? '+' : '-'}{adjustmentData.quantity} units
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Form Actions */}
            <div className="flex justify-end space-x-3 mt-8 pt-6 border-t border-gray-200">
              <button
                type="button"
                onClick={() => navigate(`/inventory/${inventory._id}`)}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              
              <button
                type="submit"
                disabled={submitting || !adjustmentData.quantity || !adjustmentData.reason}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {submitting ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                {submitting ? 'Processing...' : 'Apply Adjustment'}
              </button>
            </div>
          </form>
        </div>

        {/* Current Stock Information */}
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Current Stock Information</h3>
            
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Product:</span>
                <span className="text-sm font-medium text-gray-900">{inventory.productName}</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Code:</span>
                <span className="text-sm font-medium text-gray-900">{inventory.productCode}</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Batch:</span>
                <span className="text-sm font-medium text-gray-900">{inventory.batchNo}</span>
              </div>
              
              <hr className="border-gray-200" />
              
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Current Stock:</span>
                <span className="text-sm font-medium text-gray-900">{inventory.currentStock}</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Available Stock:</span>
                <span className="text-sm font-medium text-green-600">{inventory.availableStock}</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Reserved Stock:</span>
                <span className="text-sm font-medium text-yellow-600">{inventory.reservedStock}</span>
              </div>
              
              <hr className="border-gray-200" />
              
              {inventory.minimumStock && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Minimum Stock:</span>
                  <span className="text-sm font-medium text-gray-900">{inventory.minimumStock}</span>
                </div>
              )}
              
              {inventory.reorderLevel && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Reorder Level:</span>
                  <span className="text-sm font-medium text-gray-900">{inventory.reorderLevel}</span>
                </div>
              )}
            </div>
          </div>

          {/* Warehouse Information */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Location Information</h3>
            
            <div className="space-y-3">
              <div>
                <span className="text-sm text-gray-600">Warehouse:</span>
                <div className="text-sm font-medium text-gray-900">
                  {typeof inventory.warehouse === 'object' ? inventory.warehouse?.name : 'N/A'}
                </div>
              </div>
              
              <div>
                <span className="text-sm text-gray-600">Location:</span>
                <div className="text-sm text-gray-900">
                  {inventory.location.zone && `Zone: ${inventory.location.zone}`}
                  {inventory.location.rack && `, Rack: ${inventory.location.rack}`}
                  {inventory.location.shelf && `, Shelf: ${inventory.location.shelf}`}
                  {inventory.location.bin && `, Bin: ${inventory.location.bin}`}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StockAdjustment;


