// src/services/inventoryAPI.ts
import api from './api';

// Interfaces
export interface InventoryLocation {
  zone?: string;
  rack?: string;
  shelf?: string;
  bin?: string;
}

export interface StorageConditions {
  temperature?: {
    min?: number;
    max?: number;
    unit?: string;
  };
  humidity?: {
    min?: number;
    max?: number;
  };
  lightCondition?: string;
  specialRequirements?: string[];
}

export interface StockMovement {
  _id?: string;
  movementType: 'inward' | 'outward' | 'adjustment' | 'transfer' | 'reservation' | 'utilization';
  quantity: number;
  fromLocation?: InventoryLocation & { warehouse?: string };
  toLocation?: InventoryLocation & { warehouse?: string; hospital?: string };
  reason: string;
  remarks?: string;
  movementDate: Date;
  movementBy: string | { _id: string; name: string; email: string };
  referenceType?: string;
  referenceId?: string;
  referenceNumber?: string;
}

export interface StockReservation {
  _id?: string;
  reservedFor: string;
  reservedQty: number;
  reservedBy: string | { _id: string; name: string; email: string };
  reservationDate: Date;
  expiryDate?: Date;
  referenceId?: string;
  referenceNumber?: string;
  remarks?: string;
  status: 'active' | 'expired' | 'released' | 'utilized';
}

export interface ProductHistoryPO {
  purchaseOrderId?: string;
  purchaseOrderNumber?: string;
  purchaseOrderDate?: Date;
  supplier?: {
    supplierId?: string;
    supplierName?: string;
  };
}

export interface ProductHistoryPR {
  purchaseReceivingId?: string;
  prNumber?: string;
  prDate?: Date;
  receivedDate?: Date;
  receivedBy?: string;
  receivedQty?: number;
}

export interface ProductHistoryQC {
  qualityControlId?: string;
  qualityControlNumber?: string;
  qualityControlDate?: Date;
  qcBy?: string;
  qcPassedQty?: number;
  qcFailedQty?: number;
  qcStatus?: string;
  qcRemarks?: string;
}

export interface ProductHistoryWA {
  warehouseApprovalId?: string;
  warehouseApprovalNumber?: string;
  warehouseApprovalDate?: Date;
  warehouseApprovedBy?: string;
  warehouseApprovedQty?: number;
  storageLocation?: InventoryLocation;
}

export interface ProductHistoryUtilization {
  hospital?: string;
  hospitalName?: string;
  caseNumber?: string;
  patient?: string;
  patientName?: string;
  patientId?: string;
  doctor?: string;
  doctorName?: string;
  utilizationDate: Date;
  utilizationQty: number;
  utilizationReason?: string;
  utilizationBy?: string;
  utilizationRemarks?: string;
}

export interface ProductHistory {
  purchaseOrder?: ProductHistoryPO;
  invoiceReceiving?: ProductHistoryPR;
  qualityControl?: ProductHistoryQC;
  warehouseApproval?: ProductHistoryWA;
  utilization?: ProductHistoryUtilization[];
}

export interface InventoryRecord {
  _id: string;
  product: string | { _id: string; name: string; code: string; category?: string };
  productCode: string;
  productName: string;
  batchNo: string;
  mfgDate: Date;
  expDate: Date;
  warehouse: string | { _id: string; name: string; location?: string };
  location: InventoryLocation;
  currentStock: number;
  availableStock: number;
  reservedStock: number;
  minimumStock?: number;
  maximumStock?: number;
  reorderLevel?: number;
  unitCost: number;
  totalValue: number;
  stockStatus: 'available' | 'reserved' | 'blocked' | 'expired' | 'damaged';
  storageConditions?: StorageConditions;
  productHistory: ProductHistory;
  stockMovements: StockMovement[];
  reservations?: StockReservation[];
  alerts?: Array<{
    _id?: string;
    alertType: 'low_stock' | 'out_of_stock' | 'near_expiry' | 'expired';
    message: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    acknowledgedBy?: string;
    acknowledgedAt?: Date;
  }>;
  isActive: boolean;
  createdBy: string | { _id: string; name: string; email: string };
  updatedBy?: string | { _id: string; name: string; email: string };
  createdAt: Date;
  updatedAt: Date;
  // Computed fields
  needsReorder?: boolean;
  stockValue?: number;
  daysUntilExpiry?: number;
  expiryStatus?: 'expired' | 'near_expiry' | 'expiring_soon' | 'good';
  productJourney?: Array<{
    stage: string;
    status: string;
    date: Date;
    details: any;
  }>;
}

export interface InventoryFilters {
  warehouse?: string;
  product?: string;
  stockStatus?: 'available' | 'reserved' | 'blocked' | 'expired' | 'damaged';
  expiryStatus?: 'expired' | 'near_expiry' | 'expiring_soon' | 'good';
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  lowStock?: boolean;
  nearExpiry?: boolean;
  dateFrom?: string;
  dateTo?: string;
}

export interface InventoryUpdateData {
  minimumStock?: number;
  maximumStock?: number;
  reorderLevel?: number;
  location?: InventoryLocation;
  storageConditions?: StorageConditions;
  stockStatus?: 'available' | 'reserved' | 'blocked' | 'expired' | 'damaged';
}

export interface StockAdjustmentData {
  adjustmentType: 'add' | 'remove';
  quantity: number;
  reason: string;
  remarks?: string;
}

export interface StockReservationData {
  reservedFor: string;
  reservedQty: number;
  expiryDate?: string;
  referenceId?: string;
  referenceNumber?: string;
  remarks?: string;
}

export interface StockTransferData {
  quantity: number;
  toWarehouse?: string;
  toLocation?: InventoryLocation;
  reason: string;
  remarks?: string;
  referenceNumber?: string;
}

export interface StockUtilizationData {
  quantity: number;
  hospital?: string;
  hospitalName: string;
  caseNumber?: string;
  patient?: string;
  patientName?: string;
  patientId?: string;
  doctor?: string;
  doctorName?: string;
  utilizationReason: string;
  remarks?: string;
}

export interface BulkUpdateData {
  inventoryIds: string[];
  updateData: {
    minimumStock?: number;
    maximumStock?: number;
    reorderLevel?: number;
    storageConditions?: StorageConditions;
    location?: InventoryLocation;
  };
}

export interface InventoryStatistics {
  overview: {
    totalValue: number;
    totalItems: number;
    totalStock: number;
  };
  stockStatusBreakdown: Array<{
    _id: string;
    count: number;
    totalStock: number;
    totalValue: number;
  }>;
  alerts: {
    lowStock: number;
    nearExpiry: number;
    expired: number;
  };
  topProductsByValue: Array<{
    _id: string;
    productName: string;
    totalValue: number;
    totalStock: number;
  }>;
  warehouseBreakdown: Array<{
    _id: string;
    warehouseName: string;
    totalItems: number;
    totalStock: number;
    totalValue: number;
  }>;
}

export interface InventoryDashboardStats {
  statistics: {
    totalItems: number;
    totalValue: number;
    totalStock: number;
    availableStock: number;
    reservedStock: number;
    lowStockItems: number;
    outOfStockItems: number;
    nearExpiryItems: number;
    expiredItems: number;
  };
  recentMovements: Array<{
    _id: string;
    productName: string;
    productCode: string;
    currentStock: number;
    stockMovements: StockMovement[];
    warehouse: {
      _id: string;
      name: string;
    };
  }>;
  topProductsByValue: Array<{
    _id: string;
    productName: string;
    productCode: string;
    currentStock: number;
    totalValue: number;
    warehouse: {
      _id: string;
      name: string;
    };
  }>;
  warehouseDistribution: Array<{
    _id: string;
    warehouseName: string;
    totalItems: number;
    totalValue: number;
    totalStock: number;
  }>;
}

export interface InventoryAlerts {
  alerts: {
    lowStock: Array<{
      _id: string;
      productName: string;
      productCode: string;
      availableStock: number;
      minimumStock: number;
      warehouse: {
        _id: string;
        name: string;
      };
    }>;
    outOfStock: Array<{
      _id: string;
      productName: string;
      productCode: string;
      availableStock: number;
      warehouse: {
        _id: string;
        name: string;
      };
    }>;
    nearExpiry: Array<{
      _id: string;
      productName: string;
      productCode: string;
      expDate: Date;
      availableStock: number;
      warehouse: {
        _id: string;
        name: string;
      };
    }>;
    expired: Array<{
      _id: string;
      productName: string;
      productCode: string;
      expDate: Date;
      availableStock: number;
      warehouse: {
        _id: string;
        name: string;
      };
    }>;
  };
  counts: {
    lowStock: number;
    outOfStock: number;
    nearExpiry: number;
    expired: number;
    total: number;
  };
}

export interface InventoryValuation {
  overallTotals: {
    totalItems: number;
    totalStock: number;
    totalValue: number;
    availableStock: number;
    availableValue: number;
    reservedStock: number;
    reservedValue: number;
  };
  warehouseValuation: Array<{
    _id: string;
    warehouseName: string;
    totalItems: number;
    totalStock: number;
    totalValue: number;
    availableValue: number;
    reservedValue: number;
  }>;
  categoryValuation: Array<{
    _id: string;
    category: string;
    totalItems: number;
    totalStock: number;
    totalValue: number;
  }>;
}


export interface Branch {
  _id: string;
  name: string;
  warehouses: Warehouse[];
}

export interface Warehouse {
  _id: string;
  name: string;
  location: string;
  branch: string;
}
// API Methods
// Cache and request debouncing to prevent rate limiting (429 errors)
const requestCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_DURATION = 30000; // 30 seconds

export const inventoryAPI = {
  
  getInventoryRecords: async (filters: InventoryFilters = {}) => {
    const params = new URLSearchParams();


    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, value.toString());
      }
    });

    const response = await api.get(`/inventory?${params.toString()}`);
    return response.data;
  },


    getBranches: async () => {
    const response = await api.get('/branches');
    return response.data; 
    // expected shape: { success: true, data: Branch[] }
  },
  // Get single inventory record by ID with complete history
  getInventoryRecord: async (id: string) => {
    const response = await api.get(`/inventory/${id}`);
    return response.data;
  },

  // Update inventory record
  updateInventoryRecord: async (id: string, data: InventoryUpdateData) => {
    const response = await api.put(`/inventory/${id}`, data);
    return response.data;
  },

  // Stock adjustment (add/remove stock)
  adjustStock: async (id: string, data: StockAdjustmentData) => {
    const response = await api.post(`/inventory/${id}/adjust`, data);
    return response.data;
  },

  // Reserve stock
  reserveStock: async (id: string, data: StockReservationData) => {
    const response = await api.post(`/inventory/${id}/reserve`, data);
    return response.data;
  },

  // Release stock reservation
  releaseReservation: async (id: string, reservationId: string) => {
    const response = await api.delete(`/inventory/${id}/reservations/${reservationId}`);
    return response.data;
  },

  // Transfer stock between locations/warehouses
  transferStock: async (id: string, data: StockTransferData) => {
    const response = await api.post(`/inventory/${id}/transfer`, data);
    return response.data;
  },

  // Record stock utilization (to hospital/patient)
  recordUtilization: async (id: string, data: StockUtilizationData) => {
    const response = await api.post(`/inventory/${id}/utilize`, data);
    return response.data;
  },

  // Get stock movement history for a specific inventory item
  getStockMovementHistory: async (id: string, filters: { page?: number; limit?: number } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, value.toString());
      }
    });

    const response = await api.get(`/inventory/${id}/movements?${params.toString()}`);
    console.log("api/inventory/movements","response");
    
    return response.data;

  },

// Get inventory statistics overview
getInventoryStatistics: async (filters: { warehouse?: string; dateFrom?: string; dateTo?: string } = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      params.append(key, value.toString());
    }
  });

  const response = await api.get(`/inventory/statistics/overview?${params.toString()}`);
  return response.data as { data: InventoryStatistics };
},

getBranchDashboard: async (params: { branch?: string } = {}) => {
    const cacheKey = 'branch_dashboard';
    const cached = requestCache.get(cacheKey);
    const now = Date.now();

    // Return cached data if still valid (within 30 seconds)
    if (cached && now - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    try {
      // First attempt: Try to fetch from the actual API endpoint
      const response = await api.get('/inventory/dashboard', { params });
      const data = response.data;
      
      // Cache the successful response
      requestCache.set(cacheKey, { data, timestamp: now });
      return data;
    } catch (error) {
      // Fallback: Load from local JSON file (development/testing)
      // This ensures the component always works with the defined structure
      try {
        const response = await fetch('/inventory_dashboard_response.json');
        if (!response.ok) throw new Error('Failed to load dashboard data');
        const data = await response.json();
        
        // Cache the fallback response
        requestCache.set(cacheKey, { data, timestamp: now });
        return data;
      } catch (fallbackError) {
        console.error('Failed to load inventory dashboard:', fallbackError);
        // Return empty structure to prevent component crashes
        return { success: false, data: [], message: 'Failed to load dashboard data' };
      }
    }
  },

  getWarehouseDashboard: async (params: { branch: string, warehouse?: string }) => {
    const response = await api.get('/inventory/dashboard', { params });
    return response.data;
  },

  getBranchWarehouses: async (branchId: string) => {
    const response = await api.get(`/warehouses?branch=${branchId}`);
    console.log("Warehouse",response.data);
    
    return response.data;

  },

  // Get inventory dashboard statistics
  getInventoryDashboard: async (filters: { timeframe?: string; warehouse?: string } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        // Convert timeframe to integer for backend validation
        if (key === 'timeframe') {
          params.append(key, parseInt(value.toString()).toString());
        } else {
          params.append(key, value.toString());
        }
      }
    });

    const queryString = params.toString();
    const url = queryString ? `/inventory/dashboard?${queryString}` : '/inventory/dashboard';
    const response = await api.get(url);
    return response.data;
  },

  // Bulk update inventory records
  bulkUpdateInventory: async (data: BulkUpdateData) => {
    const response = await api.put('/inventory/bulk-update', data);
    return response.data as { success: boolean; message: string; data: { modifiedCount: number } };
  },

  // Get inventory alerts (low stock, near expiry, expired)
  getInventoryAlerts: async (filters: { warehouse?: string; alertType?: 'all' | 'low_stock' | 'out_of_stock' | 'near_expiry' | 'expired' } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, value.toString());
      }
    });

    const queryString = params.toString();
    const url = queryString ? `/inventory/alerts?${queryString}` : '/inventory/alerts';
    const response = await api.get(url);
    return response.data;
  },

  // Get inventory valuation report
  getInventoryValuation: async (filters: {
    warehouse?: string;
    category?: string;
    dateFrom?: string;
    dateTo?: string;
  } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, value.toString());
      }
    });

    const response = await api.get(`/inventory/valuation?${params.toString()}`);
    return response.data as { success: boolean; data: InventoryValuation };
  }
};

export default inventoryAPI;