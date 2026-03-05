// src/modules/returns/ReturnDetails.tsx
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Package,
  AlertTriangle,
  CheckCircle,
  Receipt,
  Truck,
  Box,
  X,
  Lock,
  FileText,
  MessageSquare,
} from 'lucide-react';
import { returnsAPI } from '../../services/returnsAPI';

/* ==============================
   TYPES (v2.0)
============================== */

interface AdminDecision {
  decisionType: 'pending' | 'credit_note' | 'replacement' | 'loss';
  isDecisionMandatory: boolean;
}

interface ReplacementStatus {
  supplierAcknowledged: boolean;
  dispatched: boolean;
  received: boolean;
}

interface ReturnedProduct {
  _id: string;
  productCode: string;
  productName: string;
  batchNo: string;
  returnedQty: number;
  unitPrice: number;
  returnValue: number;
  returnReason: string;
  returnRemarks: string;
  productStatus: string;
  adminDecision: AdminDecision;
  replacement?: ReplacementStatus;
  creditNote?: {
    creditNoteNumber: string;
    creditAmount: number;
    creditDate: string;
  };
  loss?: {
    approved: boolean;
  };
}

interface ReturnDetails {
  _id: string;
  returnNoteNumber: string;
  returnType: string;
  overallStatus: string;
  returnReason: string;
  createdAt: string;
  returnDate: string;
  purchaseReceiving?: {
    _id: string;
    prNumber: string;
    prDate: string;
  };
  purchaseOrder?: {
    _id: string;
    poNumber: string;
  };
  returnedProducts: ReturnedProduct[];
  totalReturnValue: number;
  flowSummary: {
    totalProducts: number;
    pendingDecisions: number;
    creditNoteProducts: number;
    replacementProducts: number;
    lossProducts: number;
    completedProducts: number;
  };
  closureValidation: {
    allProductsDecided: boolean;
    allProductsCompleted: boolean;
    pendingActions: string[];
  };
  canBeClosed: boolean;
  createdBy?: { name: string; email: string };
  internalRemarks?: string;
}

type ModalType =
  | null
  | 'adminDecisions'
  | 'creditNote'
  | 'acknowledge'
  | 'dispatch'
  | 'receive'
  | 'approveLoss'
  | 'close';

const ReturnDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [data, setData] = useState<ReturnDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'details' | 'products' | 'workflow'>('details');
  const [modal, setModal] = useState<ModalType>(null);

  // Form states
  const [adminDecisions, setAdminDecisions] = useState<
    { productId: string; decisionType: 'credit_note' | 'replacement' | 'loss'; remarks: string }[]
  >([]);
  const [creditNote, setCreditNote] = useState({
    productId: '',
    creditNoteNumber: '',
    creditAmount: 0,
    creditDate: new Date().toISOString().split('T')[0],
  });
  const [acknowledge, setAcknowledge] = useState({ productId: '', remarks: '' });
  const [dispatch, setDispatch] = useState({
    productId: '',
    courierName: '',
    awbNumber: '',
    trackingUrl: '',
  });
  const [receive, setReceive] = useState({
    productId: '',
    replacementBatchNo: '',
    replacementMfgDate: '',
    replacementExpDate: '',
    receivedQty: 0,
  });
  const [loss, setLoss] = useState({ productId: '', remarks: '', writeOffReference: '' });
  const [closureRemarks, setClosureRemarks] = useState('');

  /* ==============================
     FETCH RETURN DETAILS
  ============================== */
  const fetchReturnDetails = async () => {
    try {
      setLoading(true);
      const res = await returnsAPI.getReturn(id!);
      const returnData = res?.data?.data;
      setData(returnData);

      if (returnData) {
        const initialDecisions = returnData.returnedProducts.map((p) => ({
          productId: p._id,
          decisionType: p.adminDecision.decisionType === 'pending' ? 'credit_note' : (p.adminDecision.decisionType as any),
          remarks: '',
        }));
        setAdminDecisions(initialDecisions);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load return details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchReturnDetails();
  }, [id]);

  if (loading) return <div className="p-6">Loading...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;
  if (!data) return <div className="p-6">Return not found</div>;

  /* ==============================
     ACTION HANDLERS (v2.0 ENDPOINTS)
  ============================== */

  const handleSubmitAdminDecisions = async () => {
    if (adminDecisions.some(d => !d.remarks.trim())) {
      alert('Remarks are required for all products');
      return;
    }
    try {
      await returnsAPI.submitAdminDecisions(data._id, {
        productDecisions: adminDecisions.map(d => ({
          productId: d.productId,
          decisionType: d.decisionType,
          remarks: d.remarks,
        })),
      });
      alert('Admin decisions submitted');
      setModal(null);
      fetchReturnDetails();
    } catch (err: any) {
      alert(err?.message || 'Failed to submit decisions');
    }
  };

  const handleRecordCreditNote = async () => {
    if (!creditNote.creditNoteNumber || creditNote.creditAmount <= 0) {
      alert('Valid Credit Note Number and Amount required');
      return;
    }
    try {
      await returnsAPI.recordProductCreditNote(
        data._id,
        creditNote.productId,
        {
          creditNoteNumber: creditNote.creditNoteNumber,
          creditAmount: creditNote.creditAmount,
          creditDate: creditNote.creditDate,
        }
      );
      alert('Credit note recorded');
      setModal(null);
      fetchReturnDetails();
    } catch (err: any) {
      alert(err?.message || 'Failed to record credit note');
    }
  };

  const handleAcknowledgeReplacement = async () => {
    try {
      await returnsAPI.acknowledgeReplacement(
        data._id,
        acknowledge.productId,
        { supplierRemarks: acknowledge.remarks }
      );
      alert('Acknowledged');
      setModal(null);
      fetchReturnDetails();
    } catch (err: any) {
      alert(err?.message || 'Failed to acknowledge');
    }
  };

  const handleDispatchReplacement = async () => {
    if (!dispatch.courierName || !dispatch.awbNumber) {
      alert('Courier and AWB Number required');
      return;
    }
    try {
      await returnsAPI.dispatchReplacement(
        data._id,
        dispatch.productId,
        {
          courierName: dispatch.courierName,
          awbNumber: dispatch.awbNumber,
          trackingUrl: dispatch.trackingUrl,
        }
      );
      alert('Replacement dispatched');
      setModal(null);
      fetchReturnDetails();
    } catch (err: any) {
      alert(err?.message || 'Failed to dispatch');
    }
  };

  const handleReceiveReplacement = async () => {
    if (!receive.replacementBatchNo || receive.receivedQty <= 0) {
      alert('Batch No and Qty required');
      return;
    }
    try {
      await returnsAPI.receiveReplacement(
        data._id,
        receive.productId,
        {
          replacementBatchNo: receive.replacementBatchNo,
          replacementMfgDate: receive.replacementMfgDate,
          replacementExpDate: receive.replacementExpDate,
          receivedQty: receive.receivedQty,
        }
      );
      alert('Replacement received');
      setModal(null);
      fetchReturnDetails();
    } catch (err: any) {
      alert(err?.message || 'Failed to receive');
    }
  };

  const handleApproveLoss = async () => {
    if (!loss.remarks.trim()) {
      alert('Loss remarks required');
      return;
    }
    try {
      await returnsAPI.approveProductLoss(
        data._id,
        loss.productId,
        {
          lossReason: loss.remarks,
          approvalRemarks: 'Approved',
          writeOffReference: loss.writeOffReference,
        }
      );
      alert('Loss approved');
      setModal(null);
      fetchReturnDetails();
    } catch (err: any) {
      alert(err?.message || 'Failed to approve loss');
    }
  };

  const handleCloseReturn = async () => {
    if (!closureRemarks.trim()) {
      alert('Closure remarks required');
      return;
    }
    try {
      await returnsAPI.closeReturn(data._id, { closureRemarks });
      alert('Return closed successfully');
      setModal(null);
      fetchReturnDetails();
    } catch (err: any) {
      alert(err?.message || 'Failed to close return');
    }
  };

  /* ==============================
     RENDER TABS
  ============================== */

  const renderDetailsTab = () => (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white p-5 rounded-xl shadow">
        <div>
          <p className="text-xs text-gray-500">Return Type</p>
          <p className="capitalize">{data.returnType.replace(/_/g, ' ')}</p>
        </div>
        <div>
          <p className="text-xs text-gray-500">Overall Status</p>
          <span className={`px-2 py-1 rounded text-xs ${
            data.overallStatus === 'pending_admin_decisions' ? 'bg-yellow-100 text-yellow-800' :
            data.overallStatus === 'fully_completed' ? 'bg-green-100 text-green-800' :
            'bg-blue-100 text-blue-800'
          }`}>
            {data.overallStatus.replace(/_/g, ' ')}
          </span>
        </div>
        <div>
          <p className="text-xs text-gray-500">Return Date</p>
          <p>{new Date(data.returnDate).toLocaleDateString()}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white p-5 rounded-xl shadow">
        <div>
          <h3 className="font-semibold mb-2">Purchase Receiving</h3>
          <p><b>PR Number:</b> {data.purchaseReceiving?.prNumber || '-'}</p>
        </div>
        <div>
          <h3 className="font-semibold mb-2">Purchase Order</h3>
          <p><b>PO Number:</b> {data.purchaseOrder?.poNumber || '-'}</p>
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl shadow">
        <h3 className="font-semibold mb-2">Flow Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-sm">
          <div>Total Products: {data.flowSummary.totalProducts}</div>
          <div>Pending Decisions: {data.flowSummary.pendingDecisions}</div>
          <div>Credit: {data.flowSummary.creditNoteProducts}</div>
          <div>Replacement: {data.flowSummary.replacementProducts}</div>
          <div>Loss: {data.flowSummary.lossProducts}</div>
        </div>
        {!data.closureValidation.allProductsCompleted && (
          <div className="mt-3 text-sm text-red-600">
            ⚠️ {data.closureValidation.pendingActions.join('; ')}
          </div>
        )}
      </div>
    </>
  );

  const renderProductsTab = () => (
    <div className="bg-white rounded-xl shadow overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-gray-100">
          <tr>
            <th className="px-4 py-3 text-left">Product</th>
            <th className="px-4 py-3 text-left">Batch</th>
            <th className="px-4 py-3 text-right">Qty</th>
            <th className="px-4 py-3 text-right">Value</th>
            <th className="px-4 py-3 text-left">Admin Decision</th>
            <th className="px-4 py-3 text-left">Status</th>
            <th className="px-4 py-3 text-left">Actions</th>
          </tr>
        </thead>
        <tbody>
          {data.returnedProducts.map((p) => (
            <tr key={p._id} className="border-t">
              <td className="px-4 py-3">
                <div className="font-medium">{p.productName}</div>
                <div className="text-xs text-gray-500">{p.productCode}</div>
              </td>
              <td className="px-4 py-3">{p.batchNo || '-'}</td>
              <td className="px-4 py-3 text-right">{p.returnedQty}</td>
              <td className="px-4 py-3 text-right">₹{p.returnValue}</td>
              <td className="px-4 py-3">
                <span className={`px-2 py-1 rounded text-xs ${
                  p.adminDecision.decisionType === 'credit_note' ? 'bg-green-100 text-green-800' :
                  p.adminDecision.decisionType === 'replacement' ? 'bg-blue-100 text-blue-800' :
                  p.adminDecision.decisionType === 'loss' ? 'bg-red-100 text-red-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {p.adminDecision.decisionType.replace(/_/g, ' ')}
                </span>
              </td>
              <td className="px-4 py-3 text-sm text-gray-600">
                {p.productStatus.replace(/_/g, ' ')}
              </td>
              <td className="px-4 py-3">
                {p.adminDecision.decisionType === 'credit_note' && !p.creditNote && (
                  <button
                    onClick={() => {
                      setCreditNote({ ...creditNote, productId: p._id });
                      setModal('creditNote');
                    }}
                    className="text-green-600 hover:underline text-sm"
                  >
                    Record Credit
                  </button>
                )}
                {p.adminDecision.decisionType === 'replacement' && (
                  <div className="flex flex-col gap-1">
                    {!p.replacement?.supplierAcknowledged && (
                      <button
                        onClick={() => {
                          setAcknowledge({ productId: p._id, remarks: '' });
                          setModal('acknowledge');
                        }}
                        className="text-blue-600 hover:underline text-sm"
                      >
                        Acknowledge
                      </button>
                    )}
                    {p.replacement?.supplierAcknowledged && !p.replacement?.dispatched && (
                      <button
                        onClick={() => {
                          setDispatch({ ...dispatch, productId: p._id });
                          setModal('dispatch');
                        }}
                        className="text-purple-600 hover:underline text-sm"
                      >
                        Dispatch
                      </button>
                    )}
                    {p.replacement?.dispatched && (
                      <button
                        onClick={() => {
                          setReceive({ ...receive, productId: p._id, receivedQty: p.returnedQty });
                          setModal('receive');
                        }}
                        className="text-teal-600 hover:underline text-sm"
                      >
                        Receive
                      </button>
                    )}
                  </div>
                )}
                {p.adminDecision.decisionType === 'loss' && !p.loss?.approved && (
                  <button
                    onClick={() => {
                      setLoss({ ...loss, productId: p._id });
                      setModal('approveLoss');
                    }}
                    className="text-red-600 hover:underline text-sm"
                  >
                    Approve Loss
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderWorkflowTab = () => (
    <div className="bg-white p-5 rounded-xl shadow">
      <h3 className="font-semibold mb-4">Workflow Validation</h3>
      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <AlertTriangle size={18} className="text-yellow-500 mt-0.5" />
          <div>
            <div className="font-medium">Admin Decisions</div>
            <p className="text-sm text-gray-600">
              {data.closureValidation.allProductsDecided ? '✅ All decided' : '⚠️ Pending'}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <CheckCircle size={18} className="text-green-500 mt-0.5" />
          <div>
            <div className="font-medium">Completion Status</div>
            <p className="text-sm text-gray-600">
              {data.closureValidation.allProductsCompleted ? '✅ Ready to close' : '🔄 In progress'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  /* ==============================
     MODALS
  ============================== */

  const renderModal = () => {
    switch (modal) {
      case 'adminDecisions':
        return (
          <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
            <h3 className="text-lg font-semibold">Submit Admin Decisions</h3>
            <p className="text-sm text-gray-600">Select resolution for each product.</p>
            {data.returnedProducts.map((p) => {
              const decision = adminDecisions.find(d => d.productId === p._id);
              return (
                <div key={p._id} className="border rounded p-3">
                  <div className="font-medium">{p.productName}</div>
                  <div className="text-sm text-gray-600">{p.batchNo}</div>
                  <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-2">
                    <select
                      value={decision?.decisionType || 'credit_note'}
                      onChange={(e) =>
                        setAdminDecisions(prev =>
                          prev.map(d =>
                            d.productId === p._id
                              ? { ...d, decisionType: e.target.value as any }
                              : d
                          )
                        )
                      }
                      className="border rounded px-2 py-1"
                    >
                      <option value="credit_note">Credit Note</option>
                      <option value="replacement">Replacement</option>
                      <option value="loss">Loss / Write-off</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Remarks (required)"
                      value={decision?.remarks || ''}
                      onChange={(e) =>
                        setAdminDecisions(prev =>
                          prev.map(d =>
                            d.productId === p._id ? { ...d, remarks: e.target.value } : d
                          )
                        )
                      }
                      className="border rounded px-2 py-1"
                    />
                  </div>
                </div>
              );
            })}
            <div className="flex justify-end gap-3">
              <button onClick={() => setModal(null)} className="px-4 py-2 border rounded">
                Cancel
              </button>
              <button onClick={handleSubmitAdminDecisions} className="px-4 py-2 bg-blue-600 text-white rounded">
                Submit Decisions
              </button>
            </div>
          </div>
        );

      case 'creditNote':
        return (
          <div className="p-5 space-y-4">
            <h3 className="text-lg font-semibold">Record Credit Note</h3>
            <input
              placeholder="Credit Note Number *"
              value={creditNote.creditNoteNumber}
              onChange={(e) => setCreditNote({ ...creditNote, creditNoteNumber: e.target.value })}
              className="w-full border rounded px-3 py-2"
            />
            <input
              type="number"
              placeholder="Credit Amount *"
              value={creditNote.creditAmount || ''}
              onChange={(e) => setCreditNote({ ...creditNote, creditAmount: Number(e.target.value) })}
              className="w-full border rounded px-3 py-2"
            />
            <input
              type="date"
              value={creditNote.creditDate}
              onChange={(e) => setCreditNote({ ...creditNote, creditDate: e.target.value })}
              className="w-full border rounded px-3 py-2"
            />
            <div className="flex justify-end gap-3">
              <button onClick={() => setModal(null)} className="px-4 py-2 border rounded">
                Cancel
              </button>
              <button onClick={handleRecordCreditNote} className="px-4 py-2 bg-green-600 text-white rounded">
                Record Credit
              </button>
            </div>
          </div>
        );

      case 'acknowledge':
        return (
          <div className="p-5 space-y-4">
            <h3 className="text-lg font-semibold">Acknowledge Replacement</h3>
            <textarea
              placeholder="Supplier remarks"
              value={acknowledge.remarks}
              onChange={(e) => setAcknowledge({ ...acknowledge, remarks: e.target.value })}
              className="w-full border rounded px-3 py-2"
              rows={3}
            />
            <div className="flex justify-end gap-3">
              <button onClick={() => setModal(null)} className="px-4 py-2 border rounded">
                Cancel
              </button>
              <button onClick={handleAcknowledgeReplacement} className="px-4 py-2 bg-blue-600 text-white rounded">
                Acknowledge
              </button>
            </div>
          </div>
        );

      case 'dispatch':
        return (
          <div className="p-5 space-y-4">
            <h3 className="text-lg font-semibold">Dispatch Replacement</h3>
            <input
              placeholder="Courier Name *"
              value={dispatch.courierName}
              onChange={(e) => setDispatch({ ...dispatch, courierName: e.target.value })}
              className="w-full border rounded px-3 py-2"
            />
            <input
              placeholder="AWB Number *"
              value={dispatch.awbNumber}
              onChange={(e) => setDispatch({ ...dispatch, awbNumber: e.target.value })}
              className="w-full border rounded px-3 py-2"
            />
            <input
              placeholder="Tracking URL"
              value={dispatch.trackingUrl}
              onChange={(e) => setDispatch({ ...dispatch, trackingUrl: e.target.value })}
              className="w-full border rounded px-3 py-2"
            />
            <div className="flex justify-end gap-3">
              <button onClick={() => setModal(null)} className="px-4 py-2 border rounded">
                Cancel
              </button>
              <button onClick={handleDispatchReplacement} className="px-4 py-2 bg-purple-600 text-white rounded">
                Dispatch
              </button>
            </div>
          </div>
        );

      case 'receive':
        return (
          <div className="p-5 space-y-4">
            <h3 className="text-lg font-semibold">Receive Replacement</h3>
            <input
              placeholder="Batch No *"
              value={receive.replacementBatchNo}
              onChange={(e) => setReceive({ ...receive, replacementBatchNo: e.target.value })}
              className="w-full border rounded px-3 py-2"
            />
            <input
              type="date"
              placeholder="Mfg Date"
              value={receive.replacementMfgDate}
              onChange={(e) => setReceive({ ...receive, replacementMfgDate: e.target.value })}
              className="w-full border rounded px-3 py-2"
            />
            <input
              type="date"
              placeholder="Exp Date"
              value={receive.replacementExpDate}
              onChange={(e) => setReceive({ ...receive, replacementExpDate: e.target.value })}
              className="w-full border rounded px-3 py-2"
            />
            <input
              type="number"
              placeholder="Received Qty *"
              value={receive.receivedQty || ''}
              onChange={(e) => setReceive({ ...receive, receivedQty: Number(e.target.value) })}
              className="w-full border rounded px-3 py-2"
            />
            <div className="flex justify-end gap-3">
              <button onClick={() => setModal(null)} className="px-4 py-2 border rounded">
                Cancel
              </button>
              <button onClick={handleReceiveReplacement} className="px-4 py-2 bg-teal-600 text-white rounded">
                Receive
              </button>
            </div>
          </div>
        );

      case 'approveLoss':
        return (
          <div className="p-5 space-y-4">
            <h3 className="text-lg font-semibold text-red-600 flex items-center gap-2">
              <Lock size={20} /> Approve Loss
            </h3>
            <textarea
              placeholder="Loss reason *"
              value={loss.remarks}
              onChange={(e) => setLoss({ ...loss, remarks: e.target.value })}
              className="w-full border rounded px-3 py-2"
              rows={2}
            />
            <input
              placeholder="Write-off Reference"
              value={loss.writeOffReference}
              onChange={(e) => setLoss({ ...loss, writeOffReference: e.target.value })}
              className="w-full border rounded px-3 py-2"
            />
            <div className="flex justify-end gap-3">
              <button onClick={() => setModal(null)} className="px-4 py-2 border rounded">
                Cancel
              </button>
              <button onClick={handleApproveLoss} className="px-4 py-2 bg-red-600 text-white rounded">
                Approve Loss
              </button>
            </div>
          </div>
        );

      case 'close':
        return (
          <div className="p-5 space-y-4">
            <h3 className="text-lg font-semibold">Close Return Note</h3>
            <p className="text-sm text-gray-600">
              {data.closureValidation.allProductsCompleted
                ? 'All products are completed. You may close this return.'
                : '⚠️ Cannot close: Not all products are completed.'}
            </p>
            <textarea
              placeholder="Closure remarks *"
              value={closureRemarks}
              onChange={(e) => setClosureRemarks(e.target.value)}
              className="w-full border rounded px-3 py-2"
              rows={2}
            />
            <div className="flex justify-end gap-3">
              <button onClick={() => setModal(null)} className="px-4 py-2 border rounded">
                Cancel
              </button>
              <button
                onClick={handleCloseReturn}
                disabled={!data.closureValidation.allProductsCompleted}
                className={`px-4 py-2 rounded ${
                  data.closureValidation.allProductsCompleted
                    ? 'bg-gray-600 text-white'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                Close Return
              </button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  /* ==============================
     SMART BUTTONS
  ============================== */

  const showAdminDecisionButton = data.overallStatus === 'pending_admin_decisions';
  const showCloseButton = data.closureValidation.allProductsCompleted;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1 text-sm text-blue-600 hover:underline"
          >
            <ArrowLeft size={16} /> Back
          </button>
          <h1 className="text-2xl font-semibold">Return Note – {data.returnNoteNumber}</h1>
        </div>

        <div className="flex gap-2 flex-wrap">
          {showAdminDecisionButton && (
            <button
              onClick={() => setModal('adminDecisions')}
              className="flex items-center gap-1 px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
            >
              <FileText size={16} /> Submit Admin Decisions
            </button>
          )}
          {showCloseButton && (
            <button
              onClick={() => setModal('close')}
              className="flex items-center gap-1 px-3 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 text-sm"
            >
              <CheckCircle size={16} /> Close Return
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-6">
          {[
            { id: 'details', label: 'Details', icon: FileText },
            { id: 'products', label: 'Products', icon: Package },
            { id: 'workflow', label: 'Workflow', icon: AlertTriangle },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-1.5 py-2 px-1 text-sm font-medium border-b-2 ${
                activeTab === tab.id
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Content */}
      <div className="space-y-6">
        {activeTab === 'details' && renderDetailsTab()}
        {activeTab === 'products' && renderProductsTab()}
        {activeTab === 'workflow' && renderWorkflowTab()}
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-2xl">
            <div className="flex justify-between items-center p-4 border-b">
              <h2 className="font-semibold">Action Required</h2>
              <button onClick={() => setModal(null)} className="text-gray-500 hover:text-gray-700">
                <X size={20} />
              </button>
            </div>
            {renderModal()}
          </div>
        </div>
      )}
    </div>
  );
};

export default ReturnDetails;