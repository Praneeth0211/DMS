import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Clock,
  Archive,
  TrendingDown,
  Eye,
  Package,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { inventoryAPI, InventoryAlerts as IInventoryAlerts } from '../../services/inventoryAPI';
import toast from 'react-hot-toast';

interface InventoryAlertsProps {
  branchId: string;
  warehouseId: string;
}

const InventoryAlerts: React.FC<InventoryAlertsProps> = ({ branchId, warehouseId }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [alerts, setAlerts] = useState<IInventoryAlerts | null>(null);

  useEffect(() => {
    if (warehouseId) {
      loadAlerts();
    }
  }, [warehouseId]);

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const response = await inventoryAPI.getInventoryAlerts({ warehouse: warehouseId });
      setAlerts(response.data);
    } catch (error) {
      console.error('Error loading alerts:', error);
      toast.error('Failed to load inventory alerts');
    } finally {
      setLoading(false);
    }
  };

  const getAlertTypeConfig = (type: string) => {
    switch (type) {
      case 'expired':
        return { title: 'Expired', icon: AlertTriangle, color: 'text-red-600' };
      case 'near_expiry':
        return { title: 'Near Expiry', icon: Clock, color: 'text-orange-600' };
      case 'low_stock':
        return { title: 'Low Stock', icon: TrendingDown, color: 'text-yellow-600' };
      case 'out_of_stock':
        return { title: 'Out of Stock', icon: Archive, color: 'text-gray-600' };
      default:
        return { title: 'Alert', icon: AlertTriangle, color: 'text-blue-600' };
    }
  };

  const renderAlertList = (items: any[], type: string) => {
    if (!items || items.length === 0) return null;

    const config = getAlertTypeConfig(type);
    const Icon = config.icon;

    return (
      <div className="mb-4">
        <div className="flex items-center mb-2">
          <Icon className={`w-5 h-5 ${config.color} mr-2`} />
          <h4 className="text-md font-semibold text-gray-800">{config.title} ({items.length})</h4>
        </div>
        <div className="space-y-2">
          {items.map(item => (
            <motion.div
              key={item._id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-gray-50 p-2 rounded-lg flex items-center justify-between"
            >
              <div>
                <p className="text-sm font-medium text-gray-900">{item.productName}</p>
                <p className="text-xs text-gray-500">
                  {type === 'low_stock' ? `Stock: ${item.availableStock}` : `Expiry: ${new Date(item.expDate).toLocaleDateString()}`}
                </p>
              </div>
              <button
                onClick={() => navigate(`/inventory/${item._id}`)}
                className="text-blue-600 hover:text-blue-800 p-1"
                title="View Details"
              >
                <Eye className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-md">
        <div className="animate-pulse flex space-x-4">
          <div className="flex-1 space-y-4 py-1">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="space-y-2">
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded w-5/6"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h3 className="text-xl font-bold text-gray-900 mb-4">Warehouse Alerts</h3>
      {alerts && alerts.counts.total > 0 ? (
        <>
          {renderAlertList(alerts.alerts.expired, 'expired')}
          {renderAlertList(alerts.alerts.nearExpiry, 'near_expiry')}
          {renderAlertList(alerts.alerts.lowStock, 'low_stock')}
          {renderAlertList(alerts.alerts.outOfStock, 'out_of_stock')}
        </>
      ) : (
        <div className="text-center py-8 text-gray-500">
          <Package className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p>No alerts for this warehouse.</p>
        </div>
      )}
    </div>
  );
};

export default InventoryAlerts;
