

// src/services/warehouseApprovalAPI.ts
import api, { handleApiError } from './api';

/* ======================================================
   COMMON TYPES
====================================================== */

export type QCOverallResult = 'passed' | 'failed' | 'partial_pass';

export type WarehouseDecision =
  | 'approved'
  | 'rejected'
  | 'partial_approved';

export type WarehouseApprovalStatus =
  | 'pending'
  | 'in_progress'
  | 'pending_manager_approval'
  | 'completed'
  | 'rejected';

export type WarehouseDecisionStatus =
  | 'pending'
  | 'completed'
  | 'pending_manager_approval'
  | 'qc_rejected_awaiting_warehouse_decision';

/* ======================================================
   LIST API – QC DRIVEN RESPONSE
====================================================== */

export interface QCItemAnalysis {
  totalItems: number;
  passedItems: number;
  failedItems: number;
  isPartialPass: boolean;
  allItems?: any[];
  passedItemsList?: any[];
  failedItemsList?: any[];
}

export interface QCListWarehouseApproval {
  _id: string;
  warehouseApprovalNumber: string;
  status: WarehouseApprovalStatus;
  overallResult: WarehouseDecision;
  createdAt: string;
}

export interface QCRecord {
  _id: string;
  qcNumber: string;
  status: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';

  overallResult: QCOverallResult;

  purchaseReceiving: {
    _id: string;
    prNumber: string;
    workflowStatus: string;
    purchaseOrder: {
      poNumber: string;
      principal: {
        name: string;
      };
    };
  };

  itemLevelAnalysis: QCItemAnalysis;

  /* Warehouse decision context */
  warehouseDecisionStatus: WarehouseDecisionStatus;
  requiresWarehouseDecision: boolean;
  canCreateWarehouseApproval: boolean;
  warehouseManagerCanOverride: boolean;

  isQCRejected: boolean;
  isQCPartialPass: boolean;

  warehouseApproval: QCListWarehouseApproval | null;

  warehouseManagerNote?: string;

  createdAt: string;
}

export interface WarehouseApprovalListResponse {
  qcRecords: QCRecord[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  summary: {
    totalQCCompleted: number;
    qcRejectedAwaitingDecision: number;
    warehouseCompleted: number;
    pendingDecision?: number;
    warehouseInProgress?: number;
  };
}

/* ======================================================
   WAREHOUSE APPROVAL – FULL ENTITY (GET BY ID)
====================================================== */

export interface WarehouseApprovalProduct {
  _id: string;

  product: string;
  productCode: string;
  productName: string;

  batchNo: string;
  mfgDate: string;
  expDate: string;

  qcPassedQty: number;

  warehouseApprovedQty: number;
  warehouseRejectedQty: number;
  warehousePendingQty: number;

  warehouseDecision?: WarehouseDecision;
  warehouseStatus: WarehouseDecision | 'pending';

  warehouseRemarks?: string;

  storageLocation?: {
    warehouse?: string;
    zone?: string;
    rack?: string;
    shelf?: string;
    bin?: string;
  };

  storageConditions?: {
    temperature?: number;
    humidity?: number;
    lightCondition?: string;
  };

  warehouseChecks?: Record<string, boolean>;
  rejectionReasons?: string[];
  warehouseImages?: string[];
}

export interface WarehouseApproval {
  _id: string;
  warehouseApprovalNumber: string;

  status: WarehouseApprovalStatus;
  overallResult?: WarehouseDecision;

  priority: 'low' | 'medium' | 'high' | 'urgent';

  purchaseReceiving: {
    _id: string;
    prNumber: string;
    prDate: string;
    receivedDate: string;
    purchaseOrder: {
      _id: string;
      poNumber: string;
      poDate: string;
      principal: {
        name: string;
        email?: string;
      };
    };
  };

  qualityControl: {
    _id: string;
    qcNumber: string;
    qcDate: string;
    overallResult: QCOverallResult;
    products: any[];
  };

  warehouse: {
    _id: string;
    name: string;
  };

  products: WarehouseApprovalProduct[];

  assignedTo?: {
    _id: string;
    name: string;
    email: string;
  };

  environmentConditions?: {
    temperature?: number;
    humidity?: number;
    storageCondition?: string;
  };

  warehouseRemarks?: string;

  managerApprovals?: Array<{
    level: number;
    action: 'approve' | 'reject';
    remarks: string;
    approvalDate: string;
    approvedBy: {
      name: string;
      email?: string;
    };
  }>;

  inventoryIntegrationStatus?: 'pending' | 'completed' | 'failed';

  createdBy?: {
    name: string;
    email?: string;
  };

  createdAt: string;
  updatedAt: string;
}
export interface WarehouseApprovalFilters {
  qcStatus?: string; // Set this to 'all' to get rejected items
  qcOverride?: boolean;
}

/* ======================================================
   API METHODS
====================================================== */

export const warehouseApprovalAPI = {
  /* ---------- LIST (QC DRIVEN) ---------- */
  getWarehouseApprovals: async (params?: Record<string, any>) => {
    const res = await api.get<{
      success: boolean;
      data: WarehouseApprovalListResponse;
    }>('/warehouse-approval', { params });
    return res.data;
  },

  /* ---------- GET BY ID ---------- */
getWarehouseApproval: async (id: string, filters?: WarehouseApprovalFilters) => {
  try {
    const res = await api.get<{
      success: boolean;
      data: WarehouseApproval;
    }>(`/warehouse-approval/${id}`, { params: filters });

    return res.data;
  } catch (error) {
    // Replace with your actual error handler
    console.error('Error fetching warehouse approval:', error);
    throw error;
  }
},
//  editWarehouseProductData: async (
//     waId: string,
//     pIndex:string,
//     data: {
//         batchNo?: string;
//         mfgDate?: string;
//         expDate?: string;
//         remarks?: string;
//     }
//   ) => {
//     const res = await api.put(
//       `/warehouse-approval/${waId}/products/${pIndex}/details`,
//       data
//     );
//     return res.data;
//   },
  // For PR-level updates (logistics, amounts, dates)
  editWarehousePRData: async (warehouseApprovalId: string, data: any) => {
    const response = await api.patch(
      `/warehouse-approval/${warehouseApprovalId}/edit-pr-data`,
      data
    );
    return response.data;
  },

  // For individual product detail updates (batch, dates, barcode, etc.)
  editWarehouseProductData: async (
    warehouseApprovalId: string,
    productIndex: string,
    data: any
  ) => {
    const response = await api.put(
      `/warehouse-approval/${warehouseApprovalId}/products/${productIndex}/details`,
      data
    );
    return response.data;
  },

  /* ---------- CREATE FROM QC ---------- */
  createFromQC: async (
    qcId: string,
    data?: {
      priority?: string;
      assignedTo?: string;
    }
  ) => {
    const res = await api.post(
      `/warehouse-approval/from-qc/${qcId}`,
      data || {}
    );
    return res.data;
  },

  /* ---------- PRODUCT UPDATE (INDEX BASED) ---------- */
  updateProductWarehouseCheck: async (
    waId: string,
    productIndex: number,
    data: {
      warehouseDecision: WarehouseDecision;
      approvedQty?: number;
      warehouseRemarks?: string;
      storageLocation?: WarehouseApprovalProduct['storageLocation'];
      storageConditions?: WarehouseApprovalProduct['storageConditions'];
      physicalChecks?: Record<string, boolean>;
      rejectionReasons?: string[];
    }
  ) => {
    const res = await api.put(
      `/warehouse-approval/${waId}/product/${productIndex}`,
      data
    );
    return res.data;
  },

  /* ---------- BULK PRODUCT UPDATE ---------- */
  bulkUpdateProducts: async (
    waId: string,
    products: Array<{
      productIndex: number;
      warehouseDecision: WarehouseDecision;
      approvedQty?: number;
      remarks?: string;
      storageLocation?: WarehouseApprovalProduct['storageLocation'];
    }>
  ) => {
    const res = await api.put(
      `/warehouse-approval/${waId}/products/bulk`,
      { products }
    );
    return res.data;
  },
  // Get QC statistics
  getStatistics: async (params?: { dateFrom?: string; dateTo?: string }) => {
    try {
      const response = await api.get('warehouse-approval/statistics', { params });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },
  /* ---------- EDIT PR DATA (WAREHOUSE AUTHORITY) ---------- */
  // editWarehousePRData: async (
  //   waId: string,
  //   data: {
  //     prNumber?: string;
  //     prDate?: string;
  //     logisticsReceivedDetails?:{
  //     dcNo?:string;
  //     dcDate?:string;
  //     noOfBoxes?:string;
  //     totalWeight?:number;
  //     courierPartnerName?:string;
  //     courierDocketNo?:string;
  //     courierContactNo?:string;
  //   }
  //     products?: Array<{
  //       productIndex: number;
  //       batchNo?: string;
  //       mfgDate?: string;
  //       expDate?: string;
  //       qcPassedQty?: number;
  //       remarks?: string;
  //     }>;
  //     editReason: string;
  //   }
  // ) => {
  //   const res = await api.patch(
  //     `/warehouse-approval/${waId}/edit-pr-data`,
  //     data
  //   );
  //   return res.data;
  // },

  /* ---------- SUBMIT FOR MANAGER ---------- */
  submitForManagerApproval: async (
    id: string,
    data: {
      warehouseRemarks: string;
      environmentConditions: {
        temperature: number;
        humidity: number;
        storageCondition?: string;
      };
    }
  ) => {
    const res = await api.post(
      `/warehouse-approval/${id}/submit`,
      data
    );
    return res.data;
  },

  /* ---------- MANAGER ACTIONS ---------- */
  approve: async (id: string, remarks?: string) => {
    const res = await api.post(`/warehouse-approval/${id}/approve`, {
      managerRemarks: remarks
    });
    return res.data;
  },

  reject: async (id: string, remarks: string) => {
    const res = await api.post(`/warehouse-approval/${id}/reject`, {
      managerRemarks: remarks
    });
    return res.data;
  }
};

