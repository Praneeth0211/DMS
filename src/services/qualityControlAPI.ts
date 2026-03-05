

// src/services/qualityControlAPI.ts
import api, { handleApiError } from './api';

export interface QCItemDetail {
  itemNumber: number;
  status: 'pending' | 'passed' | 'failed';
  qcReasons: string[];
  remarks: string;
  qcDate?: string;
  qcBy?: {
    _id: string;
    name: string;
    email: string;
  };
}
export interface QCProductUpdate{
  productIndex:number;
  updates:{
    batchNo?:string;
    mfgDate?:string;
    expDate?:string;
    receivedQty?:number;
    unitPrice?:number;
    uniqueCode?:string;
    barCode?:string;
  };
}
export interface QcEditPRData{
  prLevelUpdates?:{
    prNumber?:string;
    prDate?:string;
    prAmount?:number;
    courierReceivedDetails?:number;
    logisticsReceivedDetails?:{
      dcNo?:string;
      dcDate?:string;
      noOfBoxes?:string;
      totalWeight?:number;
      courierPartnerName?:string;
      courierDocketNo?:string;
      courierContactNo?:string;
    };
  };
  productUpdates?:QCProductUpdate[];

}
export interface QCEditHistory{
  _id:string;
  qcId:string;
  editedBy:{
    _id:string;
    name:string;
    email:string;
    prLevelChanges?:Record<string,any>;
    productChanges?:QCProductUpdate[];
  }
}
export interface QCProduct {
  product: string;
  productCode: string;
  productName: string;
  batchNo: string;
  mfgDate: string;
  expDate: string;
  receivedQty: number;
  barCode?: string;
  uniqueCode?: string;
  qcQty: number;
  passedQty: number;
  failedQty: number;
  itemDetails: QCItemDetail[];
  overallStatus: 'pending' | 'in_progress' | 'passed' | 'failed' | 'partial_pass';
  qcSummary: {
    received_correctly: number;
    damaged_packaging: number;
    damaged_product: number;
    expired: number;
    near_expiry: number;
    wrong_product: number;
    quantity_mismatch: number;
    quality_issue: number;
    labeling_issue: number;
    other: number;
  };
}

export interface QualityControl {
  _id: string;
  qcNumber: string;
 purchaseReceiving: {
    _id: string;
    prNumber: string;
    prDate: string;
  };
  purchaseOrder: {
    _id: string;
    poNumber: string;
    poDate: string;
  };
  qcType: 'standard' | 'urgent' | 'special';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'in_progress' | 'pending_approval' | 'completed' | 'rejected';
  overallResult?: 'pending' | 'passed' | 'failed' | 'partial_pass';
  approvalStatus?: 'pending' | 'approved' | 'rejected';
  assignedTo: {
    _id: string;
    name: string;
    email: string;
  };
  products: QCProduct[];
  qcEnvironment: {
    temperature?: number;
    humidity?: number;
    lightCondition: 'normal' | 'bright' | 'dim';
  };
  qcDate?: string;
  qcBy?: {
    _id: string;
    name: string;
    email: string;
  };
  qcRemarks?: string;
  approvalDate?: string;
  approvedBy?: {
    _id: string;
    name: string;
    email: string;
  };
  approvalRemarks?: string;
  createdBy: {
    _id: string;
    name: string;
    email: string;
  };
  updatedBy?: {
    _id: string;
    name: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface QCFormData {
  qcType?: 'standard' | 'urgent' | 'special';
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  assignedTo?: string;
}

export interface QCItemUpdateData {
  status: 'pending' | 'passed' | 'failed';
  qcReasons?: string[];
  remarks?: string;
}

export interface QCSubmissionData {
  qcRemarks?: string;
  qcEnvironment?: {
    temperature?: number;
    humidity?: number;
    lightCondition?: 'normal' | 'bright' | 'dim';
  };
}

export interface QCFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  result?: string;
  qcType?: string;
  priority?: string;
  assignedTo?: string;
  dateFrom?: string;
  dateTo?: string;
}

export const qualityControlAPI = {
  // Get QC records with pagination and filters
  getQCRecords: async (params?: QCFilters) => {
    try {
      const response = await api.get('/quality-control', { params });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  // Get single QC record
  getQCRecord: async (id: string) => {
    try {
      const response = await api.get(`/quality-control/${id}`);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },
  // get Edit History
  getEditHistory:async(qcId:string)=>{
    try {
      const response = await api.get(`/quality-control/${qcId}/edit-history`)
      return response.data;

    } catch (error) {
      throw handleApiError(error);

    }

  },

  // Create QC record from Purchase receiving
  createQCFromPurchase: async (purchaseReceivingId: string, data: QCFormData) => {
    try {
      const response = await api.post(`/quality-control/from-purchase/${purchaseReceivingId}`, data);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  // Update item-level QC details
  updateItemQC: async (qcId: string, productIndex: number, itemIndex: number, data: QCItemUpdateData) => {
    try {
      const response = await api.put(`/quality-control/${qcId}/product/${productIndex}/item/${itemIndex}`, data);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },
  editPrData :async (qcId:string,data:QcEditPRData) => {
    try {
      const response = await api.patch(`/quality-control/${qcId}/edit-pr-data`,data)
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  validateReferences: async () =>{
    try {
      const response = await api.post(`/quality-control/validate-references`);
      return response.data;

    } catch (error) {
      throw handleApiError(error)

    }
  },

  // Submit QC for approval
  submitQCForApproval: async (id: string, data: QCSubmissionData) => {
    try {
      const response = await api.put(`/quality-control/${id}/submit`, data);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  // Approve QC
  approveQC: async (id: string, approvalRemarks?: string) => {
    try {
      const response = await api.put(`/quality-control/${id}/approve`, { approvalRemarks });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  // Reject QC
  rejectQC: async (id: string, approvalRemarks: string) => {
    try {
      const response = await api.put(`/quality-control/${id}/reject`, { approvalRemarks });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  // Get QC dashboard statistics
  getQCDashboard: async (params?: { timeframe?: string; warehouse?: string }) => {
    try {
      const response = await api.get('/quality-control/dashboard', { params });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  // Bulk assign QC records
  bulkAssignQC: async (data: { qcIds: string[]; assignedTo: string; priority?: string }) => {
    try {
      const response = await api.post('/quality-control/bulk-assign', data);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  // Get QC workload for users
  getQCWorkload: async (params?: { status?: string }) => {
    try {
      const response = await api.get('/quality-control/workload', { params });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  // Get QC statistics
  getQCStatistics: async (params?: { dateFrom?: string; dateTo?: string }) => {
    try {
      const response = await api.get('/quality-control/statistics', { params });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }
};

