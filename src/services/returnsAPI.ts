// import api, { handleApiError } from './api';
// import { useAuthStore } from '../store/authStore';

// /* ==============================
//    INTERFACES
// ============================== */

// export interface ReturnedProduct {
//   product: string;
//   productCode: string;
//   productName: string;
//   batchNo?: string;
//   returnedQty: number;
//   unitPrice?: number;
//   returnReason: string;
//   returnRemarks?: string;
// }

// export interface CourierDetails {
//   courierPartner?: string;
//   awbNumber?: string;
//   dispatchDate?: string;
//   expectedDeliveryDate?: string;
//   actualDeliveryDate?: string;
//   courierCharges?: number;
//   trackingUrl?: string;
// }

// export interface CreditNote {
//   creditNoteNumber: string;
//   creditAmount: number;
//   creditDate?: string;
// }

// export interface ReturnFormData {
//   purchaseReceivingId: string;
//   returnType: string;
//   returnReason: string;
//   returnedProducts: ReturnedProduct[];
//   courierDetails?: CourierDetails;
//   replacementExpected?: boolean;
//   internalRemarks?: string;
// }

// /* ==============================
//    AUTH HEADER HELPER
// ============================== */

// const getAuthHeaders = () => {
//   const token = useAuthStore.getState().accessToken;
//   return {
//     ...(token && { Authorization: `Bearer ${token}` })
//   };
// };

// /* ==============================
//    RETURNS API SERVICE
// ============================== */

// export const returnsAPI = {

//   /* ---------- LIST (PAGINATED) ---------- */
//   getReturns: async (params?: {
//     page?: number;
//     limit?: number;
//     status?: string;
//     returnType?: string;
//     search?: string;
//     dateFrom?: string;
//     dateTo?: string;
//   }) => {
//     try {
//       console.log('Fetching Returns List:', params);
//       const response = await api.get('/returns', {
//         params,
//         headers: getAuthHeaders()
//       });
//       return response;
//     } catch (error) {
//       console.error('Error fetching returns list:', error);
//       throw error;
//     }
//   },

//   /* ---------- DASHBOARD STATS (optional) ---------- */
//   getDashboardStats: async () => {
//     try {
//       console.log('Fetching dashboard statistics...');
//       const response = await api.get('/returns');
//       console.log('Dashboard stats response:', response.data);
//       return response.data;
//     } catch (error) {
//       console.error('Error fetching dashboard stats:', error);
//       throw error;
//     }
//   },

//  // In returnsAPI object
// getWarehouses: async () => {
//   try {
//     const response = await api.get('/warehouse-approval', {
//       headers: getAuthHeaders()
//     });
//     return response;
//   } catch (error) {
//     console.error('Error fetching warehouse approvals:', error);
//     throw error;
//   }
// },


//   // Add to returnsAPI object
// getQCRecords: async () => {
//   try {
//     const response = await api.get('/qc-records', {
//       headers: getAuthHeaders()
//     });
//     return response;
//   } catch (error) {
//     console.error('Error fetching QC records:', error);
//     throw error;
//   }
// },

//   /* ---------- GET BY ID ---------- */
//   getReturn: async (id: string) => {
//     try {
//       console.log('Fetching Return ID:', id);
//       const response = await api.get(`/returns/${id}`, {
//         headers: getAuthHeaders()
//       });
//       return response;
//     } catch (error) {
//       console.error('Error fetching return:', error);
//       throw error;
//     }
//   },

//   /* ---------- CREATE ---------- */
//   createReturn: async (data: ReturnFormData) => {
//     try {
//       console.log('Creating Return:', data);
//       const response = await api.post('/returns', data, {
//         headers: getAuthHeaders()
//       });
//       return response;
//     } catch (error) {
//       console.error('Error creating return:', error);
//       throw error;
//     }
//   },

//   /* ---------- UPDATE ---------- */
//   updateReturn: async (id: string, data: Partial<ReturnFormData>) => {
//     try {
//       console.log('Updating Return:', id, data);
//       const response = await api.put(`/returns/${id}`, data, {
//         headers: getAuthHeaders()
//       });
//       return response;
//     } catch (error) {
//       console.error('Error updating return:', error);
//       throw error;
//     }
//   },

//   /* ---------- APPROVAL ---------- */
//   approveReturn: async (id: string, data?: { approvalRemarks?: string }) => {
//     try {
//       console.log('Approving Return:', id);
//       const response = await api.put(`/returns/${id}/approve`, data, {
//         headers: getAuthHeaders()
//       });
//       return response;
//     } catch (error) {
//       console.error('Error approving return:', error);
//       throw error;
//     }
//   },

//   rejectReturn: async (id: string, data: { rejectionRemarks: string }) => {
//     try {
//       console.log('Rejecting Return:', id);
//       const response = await api.post(`/returns/${id}/reject`, data, {
//         headers: getAuthHeaders()
//       });
//       return response;
//     } catch (error) {
//       console.error('Error rejecting return:', error);
//       throw error;
//     }
//   },

//   /* ---------- SUPPLIER ---------- */
//   notifySupplier: async (id: string, data?: { notificationMessage?: string }) => {
//     try {
//       console.log('Notify Supplier:', id);
//       const response = await api.post(`/returns/${id}/notify-supplier`, data, {
//         headers: getAuthHeaders()
//       });
//       return response;
//     } catch (error) {
//       console.error('Error notifying supplier:', error);
//       throw error;
//     }
//   },

//   supplierAcknowledgement: async (
//     id: string,
//     data: { acknowledged: boolean; supplierRemarks?: string }
//   ) => {
//     try {
//       console.log('Supplier acknowledgment:', id);
//       const response = await api.put(`/returns/${id}/supplier-ack`, data, {
//         headers: getAuthHeaders()
//       });
//       return response;
//     } catch (error) {
//       console.error('Error supplier acknowledgment:', error);
//       throw error;
//     }
//   },

//   /* ---------- COURIER ---------- */
//   dispatchReturn: async (id: string, data: { courierDetails: CourierDetails }) => {
//     try {
//       console.log('Dispatch Return:', id);
//       const response = await api.put(`/returns/${id}/dispatch`, data, {
//         headers: getAuthHeaders()
//       });
//       return response;
//     } catch (error) {
//       console.error('Error dispatching return:', error);
//       throw error;
//     }
//   },

//   updateCourier: async (id: string, data: CourierDetails) => {
//     try {
//       console.log('Update Courier:', id);
//       const response = await api.put(`/returns/${id}/courier`, data, {
//         headers: getAuthHeaders()
//       });
//       return response;
//     } catch (error) {
//       console.error('Error updating courier:', error);
//       throw error;
//     }
//   },

//   /* ---------- FINANCE ---------- */
//   recordCreditNote: async (id: string, data: CreditNote) => {
//     try {
//       console.log('Recording Credit Note:', id);
//       const response = await api.put(`/returns/${id}/credit-note`, data, {
//         headers: getAuthHeaders()
//       });
//       return response;
//     } catch (error) {
//       console.error('Error recording credit note:', error);
//       throw error;
//     }
//   },

//   recordReplacementPR: async (id: string, data: { replacementPRId: string }) => {
//     try {
//       console.log('Recording Replacement PR:', id);
//       const response = await api.post(`/returns/${id}/replacement`, data, {
//         headers: getAuthHeaders()
//       });
//       return response;
//     } catch (error) {
//       console.error('Error recording replacement PR:', error);
//       throw error;
//     }
//   },

//   /* ---------- ADMIN ---------- */
//   markAsLoss: async (id: string, data?: { lossRemarks?: string }) => {
//     try {
//       console.log('Mark Return as Loss:', id);
//       const response = await api.post(`/returns/${id}/mark-loss`, data, {
//         headers: getAuthHeaders()
//       });
//       return response;
//     } catch (error) {
//       console.error('Error marking loss:', error);
//       throw error;
//     }
//   },

//   /* ---------- CLOSE ---------- */
//   closeReturn: async (id: string, data?: { closureRemarks?: string }) => {
//     try {
//       console.log('Closing Return:', id);
//       const response = await api.post(`/returns/${id}/close`, data, {
//         headers: getAuthHeaders()
//       });
//       return response;
//     } catch (error) {
//       console.error('Error closing return:', error);
//       throw error;
//     }
//   },

//   /* ---------- STATS ---------- */
//   getStatistics: async (params?: { dateFrom?: string; dateTo?: string }) => {
//     try {
//       console.log('Fetching Return Statistics');
//       const response = await api.get('/returns/statistics', {
//         params,
//         headers: getAuthHeaders()
//       });
//       return response;
//     } catch (error) {
//       console.error('Error fetching return stats:', error);
//       throw error;
//     }
//   },

//   // In returnsAPI object
// getReturnsStatistics: async () => {
//   try {
//     const response = await api.get('/returns/statistics', {
//       headers: getAuthHeaders()
//     });
//     return response;
//   } catch (error) {
//     console.error('Error fetching return statistics:', error);
//     throw error;
//   }
// },

  
// };


import api, { handleApiError } from './api';
import { useAuthStore } from '../store/authStore';

/* ==============================
   INTERFACES
============================== */

export interface ReturnedProduct {
  _id?: string;
  product: string;
  productCode: string;
  productName: string;
  batchNo?: string;
  returnedQty: number;
  unitPrice?: number;
  returnReason: string;
  returnRemarks?: string;
  returnValue?: number;
  // New fields for 3-flow system
  adminDecision?: 'credit_note' | 'replacement' | 'loss' | null;
  productStatus?: string;
  creditNote?: {
    creditNoteNumber: string;
    creditAmount: number;
    creditDate: string;
    maxCredit: number;
    remainingAsLoss: number;
  };
  replacement?: {
    supplierAcknowledged: boolean;
    supplierRemarks?: string;
    acknowledgedAt?: string;
    dispatchDetails?: {
      courierName: string;
      awbNumber: string;
      trackingUrl?: string;
      dispatchedAt: string;
    };
    replacementDetails?: {
      replacementBatchNo: string;
      replacementMfgDate: string;
      replacementExpDate: string;
      receivedQty: number;
      replacementPRId: string;
      receivedAt: string;
    };
    qcStatus?: string;
  };
  loss?: {
    lossReason: string;
    lossValue: number;
    approvalRemarks?: string;
    writeOffReference?: string;
    approvedAt: string;
  };
}

export interface ReturnFormData {
  purchaseReceivingId: string;
  returnType: string;
  returnReason: string;
  returnedProducts: ReturnedProduct[];
  internalRemarks?: string;
}

export interface AdminDecision {
  productId: string;
  decisionType: 'credit_note' | 'replacement' | 'loss';
  remarks: string;
}

export interface CreditNoteData {
  creditNoteNumber: string;
  creditAmount: number;
  creditDate: string;
}

export interface ReplacementDispatchData {
  courierName: string;
  awbNumber: string;
  trackingUrl?: string;
}

export interface ReplacementReceiveData {
  replacementBatchNo: string;
  replacementMfgDate: string;
  replacementExpDate: string;
  receivedQty: number;
}

export interface LossApprovalData {
  lossReason: string;
  approvalRemarks?: string;
  writeOffReference?: string;
}

/* ==============================
   AUTH HEADER HELPER
============================== */

const getAuthHeaders = () => {
  const token = useAuthStore.getState().accessToken;
  return {
    ...(token && { Authorization: `Bearer ${token}` })
  };
};

/* ==============================
   RETURNS API SERVICE (UPDATED)
============================== */

export const returnsAPI = {
  /* ---------- LIST (PAGINATED) ---------- */
  getReturns: async (params?: {
    purchaseReceivingId: string;
    page?: number;
    limit?: number;
    status?: string;
    returnType?: string;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
  }) => {
    try {
      console.log('Fetching Returns List:', params);
      const response = await api.get('/returns', {
        params,
        headers: getAuthHeaders()
      });
      return response;
    } catch (error) {
      console.error('Error fetching returns list:', error);
      throw error;
    }
  },

  /* ---------- GET BY ID ---------- */
  getReturn: async (id: string) => {
    try {
      console.log('Fetching Return ID:', id);
      const response = await api.get(`/returns/${id}`, {
        headers: getAuthHeaders()
      });
      return response;
    } catch (error) {
      console.error('Error fetching return:', error);
      throw error;
    }
  },

//   getReturn : async (returnId: string) => {
//   try {
//     // Make sure the payload is correct
//     const response = await api.post('/returns/create', {
//       returnId: returnId,  // Ensure this is correctly formatted
//       reason: 'Some reason here', // Ensure you have the right reason
//     });
//     return response.data;
//   } catch (error) {
//     console.error('Error fetching return:', error);
//     throw error;  // Optionally rethrow the error to handle it in the calling function
//   }
// },


  /* ---------- CREATE ---------- */
  createReturn: async (data: ReturnFormData) => {
    try {
      console.log('Creating Return:', data);
      const response = await api.post('/returns', data, {
        headers: getAuthHeaders()
      });
      return response;
    } catch (error) {
      console.error('Error creating return:', error);
      throw error;
    }
  },

  /* ---------- ADMIN DECISIONS (NEW) ---------- */
  submitAdminDecisions: async (id: string, productDecisions: AdminDecision[]) => {
    try {
      console.log('Submitting Admin Decisions:', id, productDecisions);
      const response = await api.post(`/returns/${id}/admin-decisions`,
        { productDecisions },
        { headers: getAuthHeaders() }
      );
      return response;
    } catch (error) {
      console.error('Error submitting admin decisions:', error);
      throw error;
    }
  },

  /* ---------- CREDIT NOTE FLOW (NEW) ---------- */
  submitCreditNote: async (id: string, productId: string, data: CreditNoteData) => {
    try {
      console.log('Submitting Credit Note:', id, productId, data);
      const response = await api.post(
        `/returns/${id}/products/${productId}/credit-note`,
        data,
        { headers: getAuthHeaders() }
      );
      return response;
    } catch (error) {
      console.error('Error submitting credit note:', error);
      throw error;
    }
  },

  /* ---------- REPLACEMENT FLOW (NEW) ---------- */
  acknowledgeReplacement: async (id: string, productId: string, supplierRemarks?: string) => {
    try {
      console.log('Acknowledging Replacement:', id, productId);
      const response = await api.post(
        `/returns/${id}/products/${productId}/replacement/acknowledge`,
        { supplierRemarks },
        { headers: getAuthHeaders() }
      );
      return response;
    } catch (error) {
      console.error('Error acknowledging replacement:', error);
      throw error;
    }
  },

  dispatchReplacement: async (id: string, productId: string, data: ReplacementDispatchData) => {
    try {
      console.log('Dispatching Replacement:', id, productId, data);
      const response = await api.post(
        `/returns/${id}/products/${productId}/replacement/dispatch`,
        data,
        { headers: getAuthHeaders() }
      );
      return response;
    } catch (error) {
      console.error('Error dispatching replacement:', error);
      throw error;
    }
  },

  receiveReplacement: async (id: string, productId: string, data: ReplacementReceiveData) => {
    try {
      console.log('Receiving Replacement:', id, productId, data);
      const response = await api.post(
        `/returns/${id}/products/${productId}/replacement/receive`,
        data,
        { headers: getAuthHeaders() }
      );
      return response;
    } catch (error) {
      console.error('Error receiving replacement:', error);
      throw error;
    }
  },

  /* ---------- LOSS FLOW (NEW) ---------- */
  approveLoss: async (id: string, productId: string, data: LossApprovalData) => {
    try {
      console.log('Approving Loss:', id, productId, data);
      const response = await api.post(
        `/returns/${id}/products/${productId}/loss/approve`,
        data,
        { headers: getAuthHeaders() }
      );
      return response;
    } catch (error) {
      console.error('Error approving loss:', error);
      throw error;
    }
  },

  /* ---------- CLOSE ---------- */
  closeReturn: async (id: string) => {
    try {
      console.log('Closing Return:', id);
      const response = await api.post(`/returns/${id}/close`, {}, {
        headers: getAuthHeaders()
      });
      return response;
    } catch (error) {
      console.error('Error closing return:', error);
      throw error;
    }
  },

  /* ---------- DASHBOARD (NEW) ---------- */
  getAdminPendingReturns: async () => {
    try {
      console.log('Fetching Admin Pending Returns');
      const response = await api.get('/returns/dashboard/admin-pending', {
        headers: getAuthHeaders()
      });
      return response;
    } catch (error) {
      console.error('Error fetching admin pending returns:', error);
      throw error;
    }
  },

  getFlowSummary: async (params?: { dateFrom?: string; dateTo?: string }) => {
    try {
      console.log('Fetching Flow Summary');
      const response = await api.get('/returns/dashboard/flow-summary', {
        params,
        headers: getAuthHeaders()
      });
      return response;
    } catch (error) {
      console.error('Error fetching flow summary:', error);
      throw error;
    }
  },

  /* ---------- STATS ---------- */
  getStatistics: async (params?: { dateFrom?: string; dateTo?: string }) => {
    try {
      console.log('Fetching Return Statistics');
      const response = await api.get('/returns/statistics', {
        params,
        headers: getAuthHeaders()
      });
      return response;
    } catch (error) {
      console.error('Error fetching return stats:', error);
      throw error;
    }
  }
};

