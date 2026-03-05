import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Package, XCircle } from 'lucide-react';
import { purchaseReceivingAPI } from '../../../services/purchaseReceivingAPI';
import { warehouseApprovalAPI } from '../../../services/warehouseApprovalAPI';
import { formatDate } from '../../../utils/helpers';
import { useAuthStore } from '../../../store/authStore';
import { returnsAPI } from '../../../services/returnsAPI';

const CreateReturnNote: React.FC<{ approvalId: string; prId: string }> = ({ approvalId, prId }) => {
  const [approvalData, setApprovalData] = useState<any>(null);
  const [returns, setReturns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [remarks, setRemarks] = useState('');
  const [selectedDecision, setSelectedDecision] = useState<'approved' | 'rejected' | ''>('');
  const [rejectionReasons, setRejectionReasons] = useState<string[]>([]);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [activeReturnItem, setActiveReturnItem] = useState<any>(null);

  const [returnReason, setReturnReason] = useState<string>('');
  const [returnRemarks, setReturnRemarks] = useState('');

  const { hasPermission } = useAuthStore();

  const REJECTION_OPTIONS = [
    "near_expiring_concern",
    "insufficient_storage_space",
    "batch_conflict",
    "physical_damage_found",
    "packaging_compromise",
    "documentaion_incomplete",
    "other"
  ];

  const RETURN_REASON_OPTIONS = [
    'damaged_packaging',
    'damaged_product',
    'expired',
    'wrong_item',
    'quality_issue',
    'other',
  ];

  const loadData = async () => {
    try {
      setLoading(true);
      const [appRes, returnsRes] = await Promise.all([
        warehouseApprovalAPI.getWarehouseApproval(approvalId),
        returnsAPI.getReturns({ purchaseReceivingId: prId })
      ]);
console.log('returnsRes',returnsRes);

      setApprovalData(appRes.data);
      
    const returnsData =
  returnsRes?.data?.data?.returnNotes ?? [];

setReturns(returnsData);

    } catch (error) {
      console.log('Failed to sync data', error);
      toast.error('Failed to load required data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (approvalId && prId) {
      loadData();
    }
  }, [approvalId, prId]);

  const openModal = (item: any, idx: number) => {
    const absoulteIndex = idx;
    setSelectedItem({ ...item, absoulteIndex });
    setIsModalOpen(true);
    setSelectedDecision('');
    setRemarks('');
  };

  const handleReturnSubmit = async () => {
    if (!activeReturnItem || !returnReason) {
      toast.error('Return Reason is required.');
      return;
    }

    const payload = {
      purchaseReceivingId: prId,
      returnType: 'warehouse_rejection',
      returnReason: returnReason,
      returnedProducts: [
        {
          product: activeReturnItem.product,
          productCode: activeReturnItem.productCode,
          productName: activeReturnItem.productName,
          batchNo: activeReturnItem.batchNo,
          unitPrice: activeReturnItem.unitPrice,
          returnedQty: activeReturnItem.qcRejectedQty || 1, // Assumption
          returnReason: returnReason,
          returnRemarks: returnRemarks || ''
        },
      ],
      internalRemarks: returnRemarks,
    };

    try {
        await returnsAPI.createReturn(payload);
        toast.success('Return note created successfully.');
        setIsReturnModalOpen(false);
        loadData(); // Refresh all data
    } catch (error) {
        toast.error('Failed to create return note.');
    }
  };

  const openReturnModal = (item: any) => {
  const returnDetails = getReturnDetails(item);
  if (returnDetails.exists) {
    toast.error('Return already created for this product.');
    return;
  }

  setActiveReturnItem(item);
  setReturnReason('');
  setReturnRemarks('');
  setIsReturnModalOpen(true);
};


  const handleModalSubmit = async () => {
    if (!selectedItem || !selectedDecision) return;

    const payload = {
      warehouseDecision: selectedDecision,
      remarks: remarks || (selectedDecision === 'approved' ? "Verified and approved" : "Rejected during warehouse check"),
      rejectionReasons: selectedDecision === 'rejected' ? rejectionReasons : [],
      physicalChecks: { packagingIntact: true, labelCorrect: true },
    };

    await warehouseApprovalAPI.updateProductWarehouseCheck(approvalId, selectedItem.absoulteIndex, payload);

    toast.success(`Batch ${selectedDecision === 'approved' ? 'Approved' : 'Rejected'}`);
    loadData();
    setIsModalOpen(false);
  };

 const getReturnDetails = (waProduct: any) => {
  if (!Array.isArray(returns)) {
    return { exists: false, number: null };
  }

  const foundReturn = returns.find((ret: any) =>
    ret.purchaseReceiving?._id === prId &&
    ret.returnedProducts?.some((rp: any) =>
      rp.product === waProduct.product &&
      rp.batchNo === waProduct.batchNo
    )
  );

  return foundReturn
    ? { exists: true, number: foundReturn.returnNoteNumber }
    : { exists: false, number: null };
};


  if (loading) return <div className="p-8 text-center text-gray-500">Loading Warehouse Data...</div>;
  if (!approvalData) return null;

  const groupedData = approvalData?.products.reduce((acc: any, item: any, absoluteIndex: number) => {
    const productName = item.productName || "Unknown Product";
    if (!acc[productName]) acc[productName] = [];
    acc[productName].push({ ...item, absoluteIndex });
    return acc;
  }, {}) || {};

  const isWarehouseStage = ['pending', 'in_progress'].includes(approvalData?.status);
  const isManagerStage = approvalData?.status === 'pending_manager_approval';

  const canWarehouseUpdate = () => hasPermission('warehouse_approval', 'update') && isWarehouseStage;
  const canManagerActOnReturns = () => hasPermission('warehouse_approval', 'approve') && isManagerStage;

  return (
    <div className="space-y-6">
        <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
        <div className="p-4 border-b bg-white flex justify-between items-center">
            <h2 className="text-lg font-semibold flex items-center">
            <Package className="w-5 h-5 mr-2" />
            Product Verification ({approvalData.products.length} items)
            </h2>
        </div>
        <div className="p-4 space-y-6">
            {Object.keys(groupedData).map((productName, idx) => {
                const products = groupedData[productName];
                return (
                    <div key={idx} className="border rounded-lg overflow-hidden bg-white">
                    <div className="bg-white-100 px-4 py-3 flex justify-between items-center border-b">
                        <div>
                        <h3 className="text-md font-bold text-gray-900">{productName}</h3>
                        <p className="text-xs font-mono text-gray-500">{products[0].productCode}</p>
                        </div>
                        <div className="text-right">
                        <span className="text-xs text-gray-500 uppercase font-semibold">QC Passed Qty:</span>
                        <span className="ml-1 text-md font-bold text-gray-900">{products[0].qcPassedQty}</span>
                        </div>
                    </div>
                    <div className="bg-blue-50 border rounded p-3 text-sm flex gap-6 mb-4">
                        <span>Total Received: <b>{products.length}</b></span>
                        <span className="text-yellow-600">Total Pending: <b>{products.reduce((acc: number, product: any) => acc + product.warehousePendingQty, 0)}</b></span>
                    </div>
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50/50">
                        <tr>
                            <th className="px-4 py-2 text-left text-[10px] font-bold text-gray-400 uppercase">Batch No</th>
                            <th className="px-4 py-2 text-left text-[10px] font-bold text-gray-400 uppercase">Details</th>
                            <th className="px-4 py-2 text-center text-[10px] font-bold text-gray-400 uppercase">QC Status</th>
                            <th className="px-4 py-2 text-center text-[10px] font-bold text-gray-400 uppercase">Status</th>
                            <th className="px-4 py-2 text-left text-[10px] font-bold text-gray-400 uppercase">Remarks</th>
                            <th className="px-4 py-2 text-right text-[10px] font-bold text-gray-400 uppercase">Warehouse Action</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                        {products.map((item: any) => {
                            const returnDetails = getReturnDetails(item);
                            const showWarehouseUpdate = canWarehouseUpdate() && item.warehouseDecision === null;
                            const showCreateReturnNote = canManagerActOnReturns() && item.warehouseDecision === 'rejected' && !returnDetails.exists;
    
                            return (
                            <tr key={item.absoluteIndex} className="hover:bg-blue-50/20">
                                <td className="px-4 py-3 text-left text-sm font-mono text-gray-700">{item.batchNo}</td>
                                <td className="px-4 py-3 text-left text-sm">
                                    <p className="font-black text-gray-900 font-mono">MFG: {formatDate(item.mfgDate)}</p>
                                    <p className="font-black text-gray-900 font-mono">EXP: {formatDate(item.expDate)}</p>
                                </td>
                                <td className="px-4 py-3 text-center text-sm font-bold">{purchaseReceivingAPI.getQCStatusLabel(item.qcStatus)}</td>
                                <td className="px-4 py-3 text-center">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                    item.warehouseDecision === 'approved' ? 'bg-green-50 text-green-700 border-green-200'
                                    : item.warehouseDecision === 'rejected' ? 'bg-red-50 text-red-700 border-red-200'
                                    : 'bg-yellow-50 text-yellow-700 border-yellow-200'
                                }`}>
                                    {(item.warehouseDecision || 'pending').toUpperCase()}
                                </span>
                                </td>
                                <td className="px-4 py-3 text-left text-sm text-gray-700">{item.warehouseRemarks || '-'}</td>
                                <td className="px-4 py-3 text-right">
                                    {showWarehouseUpdate && (
                                        <button onClick={() => openModal(item, item.absoluteIndex)} className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50">
                                        Update
                                        </button>
                                    )}
                                    {showCreateReturnNote && (
                                        <button onClick={() => openReturnModal(item)} className="px-4 py-2 text-sm font-semibold text-white bg-orange-600 rounded hover:bg-orange-700">
                                            Create Return Note
                                        </button>
                                    )}
                                 {returnDetails.exists && (
  <div className="flex flex-col items-end gap-1">
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800">
      Return Created
    </span>
    <span className="text-[11px] text-gray-500">
      {returnDetails.number}
    </span>
  </div>
)}

                                 {item.warehouseDecision !== null && !showWarehouseUpdate && !showCreateReturnNote && !returnDetails.exists && (
  <span className="text-xs text-gray-400 italic">
    Warehouse action completed
  </span>
)}

                                </td>
                            </tr>
                            );
                        })}
                        </tbody>
                    </table>
                    </div>
                );
            })}
        </div>
        </div>
  
        {isModalOpen && selectedItem && (
           <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
           <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
             <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
               <div>
                 <h3 className="text-sm font-bold text-slate-900">Update Warehouse Approval</h3>
                 <p className="text-[11px] text-slate-500 mt-0.5">Product: {selectedItem.productName}</p>
               </div>
               <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                 <XCircle className="w-5 h-5" />
               </button>
             </div>
  
             <div className="p-6 space-y-6">
               <div>
                 <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Warehouse Decision</label>
                 <select value={selectedDecision} onChange={(e) => setSelectedDecision(e.target.value as 'approved' | 'rejected')}
                   className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all">
                   <option value="">Select Action</option>
                   <option value="approved">Approve</option>
                   <option value="rejected">Reject</option>
                 </select>
               </div>
  
              {selectedDecision === 'rejected' && (
              <div className="mt-4 p-4 border border-red-100 bg-red-50 rounded-lg animate-in fade-in slide-in-from-top-1">
                  <label className="block text-sm font-semibold text-red-800 mb-2">Select Rejection Reasons *</label>
                  <div className="grid grid-cols-2 gap-2">
                  {REJECTION_OPTIONS.map((reason) => (
                      <label key={reason} className="flex items-center space-x-2 p-2 bg-white rounded border cursor-pointer hover:bg-red-50">
                      <input type="checkbox" className="rounded text-red-600 focus:ring-red-500"
                          checked={rejectionReasons.includes(reason)}
                          onChange={(e) => {
                          if (e.target.checked) {
                              setRejectionReasons([...rejectionReasons, reason]);
                          } else {
                              setRejectionReasons(rejectionReasons.filter(r => r !== reason));
                          }
                          }}
                      />
                      <span className="text-xs text-gray-700">{reason}</span>
                      </label>
                  ))}
                  </div>
              </div>
              )}
               <div>
                 <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Remarks</label>
                 <textarea rows={3} placeholder="Enter remarks (optional)"
                   className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none"
                   value={remarks} onChange={(e) => setRemarks(e.target.value)}
                 />
               </div>
             </div>
  
             <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
               <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-bold text-slate-500 hover:text-slate-700 transition-colors">
                 Cancel
               </button>
               <button onClick={()=>handleModalSubmit()} className="px-6 py-2 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-lg shadow-blue-200 hover:bg-blue-700 active:scale-95 transition-all">
                 Submit
               </button>
             </div>
           </div>
         </div>
        )}
  
        {isReturnModalOpen && activeReturnItem && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50">
            <div className="bg-white w-full max-w-md rounded-xl shadow-xl">
              <div className="px-5 py-4 border-b flex justify-between items-center">
                  <h3 className="text-sm font-bold">Create Return Note</h3>
                  <p className="text-[11px] text-slate-500">{activeReturnItem.productName} · {activeReturnItem.batchNo}</p>
                  <button onClick={() => setIsReturnModalOpen(false)}><XCircle className="w-5 h-5 text-gray-400" /></button>
              </div>
              <div className="p-5 space-y-4">
                  <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1">Return Type</label>
                      <input disabled value="Warehouse Rejection" className="w-full bg-gray-100 border rounded px-3 py-2 text-sm"/>
                  </div>
                  <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1">Return Reason</label>
                      <select value={returnReason} onChange={(e) => setReturnReason(e.target.value)} className="w-full border rounded px-3 py-2 text-sm">
                          <option value="">Select a reason</option>
                          {RETURN_REASON_OPTIONS.map(reason => (
                              <option key={reason} value={reason}>{reason.replace(/_/g, ' ')}</option>
                          ))}
                      </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Remarks</label>
                    <textarea rows={3} placeholder="Internal remarks (optional)"
                      className="w-full border rounded px-3 py-2 text-sm"
                      value={returnRemarks} onChange={(e) => setReturnRemarks(e.target.value)}
                    />
                  </div>
              </div>
              <div className="px-5 py-4 border-t flex justify-end gap-3">
                  <button onClick={() => setIsReturnModalOpen(false)} className="px-4 py-2 text-sm text-gray-600">Cancel</button>
                  <button onClick={handleReturnSubmit} disabled={!returnReason} className="px-5 py-2 text-sm font-semibold text-white bg-orange-600 rounded disabled:opacity-50">
                      Create Return
                  </button>
              </div>
            </div>
          </div>
        )}
    </div>
  );
};
export default CreateReturnNote;