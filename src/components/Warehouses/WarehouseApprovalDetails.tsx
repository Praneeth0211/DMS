// src/components/Warehouses/WarehouseApprovalDetails.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  Edit,
  Package,
  CheckCircle,
  XCircle,
  Clock,
  Building2,
  FileText,
  Calendar,
  User,
  MapPin,
  ClipboardCheck,
  Download,
  Eye,
  MessageSquare,
  Truck,
  Send
} from 'lucide-react';
import { warehouseApprovalAPI, WarehouseApproval } from '../../services/warehouseApprovalAPI';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';
import { PurchaseOrder, purchaseOrderAPI} from '../../services/purchaseOrderAPI';
import { PurchaseReceiving, purchaseReceivingAPI} from '../../services/purchaseReceivingAPI';
import { QualityControl, qualityControlAPI } from '../../services/qualityControlAPI';

import WarehouseApprovalProductsTab from './WarehouseApprovalProductsTab';

const WarehouseApprovalDetails: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation()
  const { id } = useParams();
  const { hasPermission } = useAuthStore();

  const [loading, setLoading] = useState(true);
  const [approval, setApproval] = useState<WarehouseApproval | null>(null);
  const [activeTab, setActiveTab] = useState(location.state?.activeTab||'details');
  const [prData, setPrData] = useState<PurchaseReceiving >();
  const [purchaseOrder,setPurchaseOrder]=useState<PurchaseOrder | null>(null);
  const [qcData,setQcData]= useState<QualityControl | null >(null)
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [approvalAction, setApprovalAction] = useState<'approve' | 'reject'>('approve');
  const [approvalRemarks, setApprovalRemarks] = useState('');
  const [warehouseRemarks, setWarehouseRemarks] = useState('');
  const [environmentConditions, setEnvironmentConditions] = useState({
          temperature: '',
          humidity: '',
          storageCondition: ''
        });
  useEffect(() => {
    if (id) {
      loadWarehouseApproval(id);
    }
  }, [id]);

  const loadWarehouseApproval = async (approvalId: string) => {
    try {
      setLoading(true);
      const response = await warehouseApprovalAPI.getWarehouseApproval(approvalId);
      setApproval(response.data);
      let prId = response.data.purchaseReceiving._id;
      let qcId = response.data.qualityControl._id;
      if (prId) loadPurchaseReceiving(prId);
      if (qcId) loadQualityControl(qcId);
    } catch (error) {
      console.error('Error loading warehouse approval:', error);
      toast.error('Failed to load warehouse approval');
      navigate('/warehouse-approvals');
    } finally {
      setLoading(false);
    }
  };
const loadPurchaseReceiving = async (receivingId: string) => {
    try {
      setLoading(true);
      const response = await purchaseReceivingAPI.getPurchaseReceiving(receivingId);
      setPrData(response.data);
       loadpurchaseorder(response.data.purchaseOrder._id )


        // console.log('PR Record loaded:', response.data);


    } catch (error: any) {
      toast.error('Failed to load purchase receiving details');
      console.error(error)
     } finally {
      setLoading(false);
    }
  };
const loadQualityControl = async (qcId: string) => {
  try {
    setLoading(true);
    const response = await qualityControlAPI.getQCRecord(qcId);

    if (response.success) {
      console.log('QC Record loaded:', response.data);
      const qcData = response.data; // Get the QC data

      setQcData(qcData);
    } else {
      toast.error('Failed to load quality control details');
      navigate('/quality-control');
    }
  } catch (error: any) {
    console.error('Error loading quality control:', error);
    toast.error(error.message || 'Failed to load quality control details');
    navigate('/quality-control');
  } finally {
    setLoading(false);
  }
};
const loadpurchaseorder = async (poId: any) => {
    try {
      setLoading(true);
      const response = await purchaseOrderAPI.getPurchaseOrder(poId);
      // console.log(response)
      setPurchaseOrder(response.purchaseOrder);
        // console.log('PO Record loaded:', response.purchaseOrder);

    } catch (error: any) {
      toast.error('Failed to load purchase order details');
     } finally {
      setLoading(false);
    }
  };

  const canEdit = () => {
    return hasPermission('warehouse_approval', 'update') &&
           approval?.status !== 'completed';
  };
  const canSubmit = () => {
    return hasPermission('warehouse_approval', 'update') &&
           (approval?.status === 'in_progress' || approval?.status === 'pending');
  };

const canApprove = () => {
    return hasPermission('warehouse_approval', 'approve') &&
           approval?.status === 'pending_manager_approval';
  };

    const handleSubmitForApproval = async () => {
    if (!approval) return;
    // await loadWarehouseApproval(approval._id);

    // Check if all products are checked - use warehouseStatus
    const allChecked = approval.products.every(p =>
      p.warehouseStatus && p.warehouseStatus == 'approved'
    );

    if (!allChecked) {
      toast.error('All products must be checked before submission');
      return;
    }
    if (!warehouseRemarks || !environmentConditions.temperature || !environmentConditions.humidity) {
    toast.error('Required fields are missing. Please fill out all the information before submission');
    return;
  }

    try {
      setSubmitting(true);
      await warehouseApprovalAPI.submitForManagerApproval(id, {
        warehouseRemarks,
        environmentConditions: {
          temperature: environmentConditions.temperature ? parseFloat(environmentConditions.temperature) : undefined,
          humidity: environmentConditions.humidity ? parseFloat(environmentConditions.humidity) : undefined,
          storageCondition: environmentConditions.storageCondition || undefined
        }
      });

      toast.success('Submitted for manager approval');
      setShowSubmitModal(false);
      navigate('/warehouse-approvals');
    } catch (error) {
      console.error('Error submitting for approval:', error);
      toast.error('Failed to submit for approval');
    } finally {
      setSubmitting(false);
    }
  };
  const handleManagerAction = async () => {
    if (!approval) return;

    if (!approvalRemarks && approvalAction === 'reject') {
      toast.error('Please provide remarks for rejection');
      return;
    }

    try {
      if (approvalAction === 'approve') {
        // Match the structure: managerApproval { remarks: "..." }
const requestData = {
  managerApproval: {
    remarks: approvalRemarks,
  },
};

        await warehouseApprovalAPI.approve(id, approvalRemarks);
        toast.success('Warehouse approval approved - Products will be added to inventory');
      } else {
        await warehouseApprovalAPI.reject(id, {
          managerRemarks: approvalRemarks
        });
        toast.success('Warehouse approval rejected');
      }

      setShowApprovalModal(false);
      navigate('/warehouse-approvals');
    } catch (error) {
      console.error('Error performing manager action:', error);
      toast.error(`Failed to ${approvalAction} warehouse approval`);
    }
  };


  // Helper function to convert date to YYYY-MM-DD format
  const formatDateForInput = (date: any): string => {
    if (!date) return '';
    try {
      // Handle MongoDB date objects with $date
      let dateValue = date;
      if (typeof date === 'object' && date.$date) {
        dateValue = date.$date;
      }

      const dateObj = new Date(dateValue);
      if (isNaN(dateObj.getTime())) return '';

      const year = dateObj.getFullYear();
      const month = String(dateObj.getMonth() + 1).padStart(2, '0');
      const day = String(dateObj.getDate()).padStart(2, '0');

      return `${year}-${month}-${day}`;
    } catch (error) {
      console.error('Error formatting date:', error, date);
      return '';
    }
  };
    const formatCurrency = (amount: number) => {
    return purchaseReceivingAPI.formatCurrency(amount);
  };
 // Higher-order function to calculate the difference in days
  const calculateDays = (targetDate: Date | any): number => {
    if (!targetDate) return 0;
    const today = new Date();
    const newDate = new Date(targetDate)
    const differenceInMs = newDate.getTime() - today.getTime();
    const diffDays = differenceInMs / (1000 * 3600 * 24);
    return Math.round(diffDays);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-gray-100 text-gray-800';
      case 'in_progress':
        return 'bg-blue-100 text-blue-800';
      case 'pending_manager_approval':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'partial_approved':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    return status?.split('_').map(word =>
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!approval) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Warehouse approval not found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/warehouse-approvals')}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {approval.warehouseApprovalNumber}
            </h1>
            <div className="flex items-center space-x-4 mt-1">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                getStatusColor(approval.status)
              }`}>
                {getStatusLabel(approval.status)}
              </span>
              <span className="text-gray-500 text-sm">
                Created on {formatDate(approval.createdAt)}
              </span>
            </div>
          </div>
        </div>
          <div className="flex item-center space-x-3  ml-auto">
             <div className="flex space-x-3">
          {canEdit() && (
            <Link
              to={`/warehouse-approvals/${id}/edit`}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit / Check Products
            </Link>
          )}
        </div>
          {canSubmit() && (
            <button
              onClick={() => setShowSubmitModal(true)}
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Send className="w-4 h-4 mr-2" />
              Submit for Approval
            </button>
          )}

          {canApprove() && (
            <>
              <button
                onClick={() => {
                  setApprovalAction('approve');
                  setShowApprovalModal(true);
                }}
                className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Approve
              </button>

              <button
                onClick={() => {
                  setApprovalAction('reject');
                  setShowApprovalModal(true);
                }}
                className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                <XCircle className="w-4 h-4 mr-2" />
                Reject
              </button>
            </>
          )}
        </div>

      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <Package className="w-8 h-8 text-blue-600" />
            <div className="ml-4">
              <div className="text-2xl font-bold text-gray-900">{approval.products.length}</div>
              <div className="text-sm text-gray-600">Total Products</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <CheckCircle className="w-8 h-8 text-green-600" />
            <div className="ml-4">
              <div className="text-2xl font-bold text-gray-900">
                {approval.products.filter(p => p.warehouseStatus === 'approved').length}
              </div>
              <div className="text-sm text-gray-600">Approved</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <XCircle className="w-8 h-8 text-red-600" />
            <div className="ml-4">
              <div className="text-2xl font-bold text-gray-900">
                {approval.products.filter(p => p.warehouseStatus === 'rejected').length}
              </div>
              <div className="text-sm text-gray-600">Rejected</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <Clock className="w-8 h-8 text-yellow-600" />
            <div className="ml-4">
              <div className="text-2xl font-bold text-gray-900">
                {approval.products.filter(p => p.warehouseStatus === 'pending').length}
              </div>
              <div className="text-sm text-gray-600">Pending</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'details', label: 'Details', icon: FileText },
            { id: 'products', label: 'Products', icon: Package },
            { id: 'workflow', label: 'Workflow Journey', icon: ClipboardCheck }
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        {/* Details Tab */}
            {(activeTab === 'details' || document.body.classList.contains('printing')) && (
          <div className={`p-6 ${activeTab === 'details' ? 'active-tab-content' : ''}`}>

            <div className="print-only print-section-title">
              PURCHASE RECEIVING & QC DETAILS
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 print-info-grid">

              {/* ================= PURCHASE ORDER ================= */}
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden mb-6">
                <div className="bg-gray-50/50 px-6 py-3 border-b border-gray-100 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-indigo-100 rounded-lg">
                      <Package className="w-4 h-4 text-indigo-600" />
                    </div>
                    <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider">
                      Linked Purchase Order
                    </h3>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => {
                        if (typeof prData?.purchaseOrder === 'object') {
                          navigate(`/purchase-orders/${prData.purchaseOrder._id}`);
                        }
                      }}
                      className="text-[11px] font-bold text-blue-600 hover:text-blue-800 uppercase screen-only"
                    >
                      View Full PO
                    </button>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border shadow-sm ${
                        prData?.purchaseOrder?.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {prData?.purchaseOrder?.status || 'N/A'}
                    </span>
                  </div>
                </div>

                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase">PO Number</label>
                      <p className="text-sm font-black font-mono">
                        {prData?.purchaseOrder?.poNumber || 'N/A'}
                      </p>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase">Ordered Qty</label>
                      <p className="text-sm font-black">
                        {purchaseOrder?.products.reduce((s, p) => s + p.quantity, 0) || 0}
                      </p>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase">Remaining PO Qty</label>
                      <p className="text-sm font-black text-amber-600">
                        {purchaseOrder?.products.reduce((s, p) => s + (p.backlogQty || 0), 0) || 0}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* ================= PURCHASE RECEIVING ================= */}
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden mb-6">
                <div className="bg-gray-50/50 px-6 py-3 border-b border-gray-100 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-blue-100 rounded-lg">
                      <FileText className="w-4 h-4 text-blue-600" />
                    </div>
                    <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider">
                      Purchase Receipt Overview
                    </h3>
                  </div>

                  <button
                    onClick={() => navigate(`/purchase-receiving/${prData?._id}`)}
                    className="text-[11px] font-bold text-blue-600 hover:text-blue-800 uppercase screen-only"
                  >
                    View Full PR
                  </button>
                </div>

                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase">PR Number</label>
                      <p className="text-sm font-black font-mono">{prData?.prNumber}</p>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase">PR Date</label>
                      <p className="text-sm font-black font-mono">
                        {prData?.prDate ? formatDate(prData.prDate) : 'N/A'}
                      </p>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase">Received By</label>
                      <p className="text-sm font-semibold">{prData?.receivedBy?.name || 'N/A'}</p>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase">PR Total</label>
                      <p className="text-xl font-bold text-emerald-600">
                        {formatCurrency(prData?.prAmount)}
                      </p>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase">Payment Status</label>
                      <p className="text-sm font-bold uppercase text-indigo-600">
                        {prData?.paymentStatus || 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* ================= LOGISTICS ================= */}
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden mb-6">
                <div className="bg-gray-50/50 px-6 py-3 border-b border-gray-100 flex items-center gap-2">
                  <div className="p-1.5 bg-blue-100 rounded-lg">
                    <Truck className="w-4 h-4 text-blue-600" />
                  </div>
                  <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider">
                    Logistics & Carrier Details
                  </h3>
                </div>

                <div className="p-6">
                  {prData?.logisticsReceivedDetails ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="text-[10px] font-bold text-gray-400 uppercase">DC Number</label>
                        <p className="text-sm font-black font-mono">
                          {prData.logisticsReceivedDetails.dcNo}
                        </p>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-gray-400 uppercase">Courier Partner</label>
                        <p className="text-sm font-semibold">
                          {prData.logisticsReceivedDetails.courierPartnerName || 'N/A'}
                        </p>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-gray-400 uppercase">Boxes</label>
                        <p className="text-sm font-semibold">
                          {prData.logisticsReceivedDetails.noOfBoxes || 0}
                        </p>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-gray-400 uppercase">Tracking No</label>
                        <p className="text-sm font-black font-mono">
                          {prData.logisticsReceivedDetails.courierDocketNo || 'N/A'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="py-8 text-center text-gray-400 font-bold uppercase text-xs">
                      No Logistics Data Recorded
                    </div>
                  )}
                </div>
              </div>

              {/* ================= QC DETAILS ================= */}
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden mb-6">
                <div className="bg-gray-50/50 px-6 py-3 border-b border-gray-100 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-emerald-100 rounded-lg">
                      <Package className="w-4 h-4 text-emerald-600" />
                    </div>
                    <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider">
                      QC Details
                    </h3>
                  </div>

                  <button
                    onClick={() => navigate(`/quality-control/${qcData?._id}`)}
                    className="text-[11px] font-bold text-blue-600 hover:text-blue-800 uppercase screen-only"
                    disabled={!qcData?._id}
                  >
                    View QC
                  </button>
                </div>

                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase">QC Type</label>
                      <p className="text-sm font-semibold">{qcData?.qcType || 'N/A'}</p>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase">Assigned To</label>
                      <p className="text-sm font-semibold">
                        {qcData?.assignedTo?.name || 'Unassigned'}
                      </p>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase">Priority</label>
                      <p className="text-sm font-bold uppercase text-amber-600">
                        {qcData?.priority || 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* ================= NOTES ================= */}
            {prData?.notes && (
              <div className="mt-8 print-notes-section">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <MessageSquare className="w-5 h-5 mr-2 screen-only" />
                  Notes
                </h3>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-gray-700">{prData.notes}</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Products Tab */}
        <WarehouseApprovalProductsTab  prId ={prData?._id} approvalId={approval._id}/>


        {/* Workflow Journey Tab */}
        {activeTab === 'workflow' && (
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Complete Product Journey</h3>

            <div className="space-y-6">
              {/* Purchase Order */}
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <FileText className="w-5 h-5 text-blue-600" />
                  </div>
                </div>
                <div className="flex-1">
                  <h4 className="text-lg font-medium text-gray-900">Purchase Order</h4>
                  <p className="text-gray-600 mt-1">
                    PO Number: {purchaseOrder?.poNumber || 'N/A'}
                  </p>
                  <div className="text-sm text-gray-500">
                    {purchaseOrder?.poDate ? formatDate(purchaseOrder.poDate) : 'N/A'}
                  </div>
                </div>
              </div>

              {/* Purchase Receiving */}
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <Package className="w-5 h-5 text-green-600" />
                  </div>
                </div>
                <div className="flex-1">
                  <h4 className="text-lg font-medium text-gray-900">Purchase Receiving</h4>
                  <p className="text-gray-600 mt-1">
                    Purchase Number: {prData?.prNumber || 'N/A'}
                  </p>
                  <div className="text-sm text-gray-500">
                    {prData?.prDate ? formatDate(prData?.prDate) : 'N/A'}
                  </div>
                </div>
              </div>

              {/* Quality Control */}
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                    <ClipboardCheck className="w-5 h-5 text-purple-600" />
                  </div>
                </div>
                <div className="flex-1">
                  <h4 className="text-lg font-medium text-gray-900">Quality Control</h4>
                  <p className="text-gray-600 mt-1">
                    QC Number: {approval.qualityControl?.qcNumber || 'N/A'}
                  </p>
                  <div className="text-sm text-gray-500">
                    {approval.qualityControl?.qcDate ? formatDate(approval.qualityControl.qcDate) : 'N/A'}
                  </div>
                </div>
              </div>

              {/* Warehouse Approval */}
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    approval.status === 'completed' ? 'bg-green-100' :
                    approval.status === 'rejected' ? 'bg-red-100' : 'bg-yellow-100'
                  }`}>
                    <Building2 className={`w-5 h-5 ${
                      approval.status === 'completed' ? 'text-green-600' :
                      approval.status === 'rejected' ? 'text-red-600' : 'text-yellow-600'
                    }`} />
                  </div>
                </div>
                <div className="flex-1">
                  <h4 className="text-lg font-medium text-gray-900">Warehouse Approval</h4>
                  <p className="text-gray-600 mt-1">
                    Status: {getStatusLabel(approval.status)}
                  </p>
                  <div className="text-sm text-gray-500">
                    {formatDate(approval.createdAt)}
                  </div>
                </div>
              </div>

              {/* Inventory (if completed) */}
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    approval.status === 'completed' ? 'bg-blue-100' : 'bg-gray-100'
                  }`}>
                    <Package className={`w-5 h-5 ${
                      approval.status === 'completed' ? 'text-blue-600' : 'text-gray-400'
                    }`} />
                  </div>
                </div>
                <div className="flex-1">
                  <h4 className="text-lg font-medium text-gray-900">Inventory</h4>
                  <p className="text-gray-600 mt-1">
                    {approval.status === 'completed'
                      ? 'Products added to inventory'
                      : 'Awaiting warehouse approval'}
                  </p>
                  <div className="text-sm text-gray-500">
                    {approval.status === 'completed' ? 'Completed' : 'Pending'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

            {/* Submit Modal */}
            {showSubmitModal && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="bg-white rounded-lg p-6 w-full max-w-md">
                  <h3 className="text-lg font-medium text-gray-600 mb-4">
                    Submit for Manager Approval
                  </h3>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-2">
                        Warehouse Remarks
                      </label>
                      <textarea
                        value={warehouseRemarks}
                        onChange={(e) => setWarehouseRemarks(e.target.value)}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Add any remarks for the manager..."
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-400 mb-2">
                          Temperature (°C)
                        </label>
                        <input
                          type="number"
                          value={environmentConditions.temperature}
                          onChange={(e) => setEnvironmentConditions(prev => ({
                            ...prev,
                            temperature: e.target.value
                          }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="e.g., 25"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-400 mb-2">
                          Humidity (%)
                        </label>
                        <input
                          type="number"
                          value={environmentConditions.humidity}
                          onChange={(e) => setEnvironmentConditions(prev => ({
                            ...prev,
                            humidity: e.target.value
                          }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="e.g., 60"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-2">
                        Storage Condition
                      </label>
                      <select
                        value={environmentConditions.storageCondition}
                        onChange={(e) => setEnvironmentConditions(prev => ({
                          ...prev,
                          storageCondition: e.target.value
                        }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Select condition</option>
                        <option value="normal">Normal</option>
                        <option value="cold_storage">Cold Storage</option>
                        <option value="controlled_temperature">Controlled Temperature</option>
                        <option value="dry_storage">Dry Storage</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end space-x-3 mt-6">
                    <button
                      onClick={() => setShowSubmitModal(false)}
                      className="px-4 py-2 border border-gray-300 rounded-lg text-gray-400 hover:bg-gray-50"
                    >
                      Cancel
                    </button>

                    <button
                      onClick={handleSubmitForApproval}
                      disabled={submitting}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                    >
                      {submitting ? 'Submitting...' : 'Submit'}
                    </button>
                  </div>

                </div>
              </div>
            )}



            {/* Approval Modal */}
            {showApprovalModal && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="bg-white rounded-lg p-6 w-full max-w-md">
                  <div className="flex items-center mb-4">
                    {approvalAction === 'approve' ? (
                      <CheckCircle className="w-6 h-6 text-green-600 mr-2" />
                    ) : (
                      <XCircle className="w-6 h-6 text-red-600 mr-2" />
                    )}
                    <h3 className="text-lg font-medium text-gray-600">
                      {approvalAction === 'approve' ? 'Approve' : 'Reject'} Warehouse Approval
                    </h3>
                  </div>

                  <p className="text-gray-600 mb-4">
                    {approvalAction === 'approve'
                      ? 'Approved products will be added to inventory. Are you sure you want to proceed?'
                      : 'Are you sure you want to reject this warehouse approval?'}
                  </p>

                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-400 mb-2">
                      Manager Remarks {approvalAction === 'reject' && '*'}
                    </label>
                    <textarea
                      value={approvalRemarks}
                      onChange={(e) => setApprovalRemarks(e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Add your remarks..."
                    />
                  </div>

                  <div className="flex justify-end space-x-3">
                    <button
                      onClick={() => setShowApprovalModal(false)}
                      className="px-4 py-2 border border-gray-300 rounded-lg text-gray-400 hover:bg-gray-50"
                    >
                      Cancel
                    </button>

                    <button
                      onClick={handleManagerAction}
                      className={`px-4 py-2 rounded-lg text-white ${
                        approvalAction === 'approve'
                          ? 'bg-green-600 hover:bg-green-700'
                          : 'bg-red-600 hover:bg-red-700'
                      }`}
                    >
                      Confirm {approvalAction === 'approve' ? 'Approval' : 'Rejection'}
                    </button>
                  </div>
                </div>

              </div>
            )}
    </div>
  );
};

export default WarehouseApprovalDetails;

