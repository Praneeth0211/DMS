
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  Send,
  Package,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  Building2,
  MapPin,
  User,
  Calendar,
  FileText,
  Plus,
  Minus,
  Search,
  CheckCircle2,
  Edit2,
  X,
  Check
} from 'lucide-react';
import { warehouseApprovalAPI, WarehouseApproval, WarehouseApprovalProduct } from '../../services/warehouseApprovalAPI';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';
import purchaseOrderAPI, { PurchaseOrder } from '../../services/purchaseOrderAPI';
import { PurchaseReceiving, purchaseReceivingAPI, PurchaseReceivingFormData, ReceivedProduct } from '../../services/purchaseReceivingAPI';
 import WarehouseProductBatchManager from './WarehouseProductBatchManager';


const QC_REASONS = [
  { value: 'damaged_packaging', label: 'Damaged Packaging' },
  { value: 'damaged_product', label: 'Damaged Product' },
  { value: 'expired', label: 'Expired' },
  { value: 'near_expiry', label: 'Near Expiry' },
  { value: 'wrong_product', label: 'Wrong Product' },
  { value: 'quantity_mismatch', label: 'Quantity Mismatch' },
  { value: 'quality_issue', label: 'Quality Issue' },
  { value: 'labeling_issue', label: 'Labeling Issue' },
  { value: 'other', label: 'Other' }
];

interface BatchEntry {
  id:string;
  batchProductIndex: number;

  batchNo: string;
  receivedQty: number;
  mfgDate: string;
  expDate: string;

  qcStatus: 'pending' | 'passed' | 'failed';
  qcRemarks?: string;

  //Warehouse-level (NEW)
  warehouseStatus?: 'pending' | 'approved' | 'rejected'|undefined;
  approvedQty?: number;
  warehouseRemarks?: string;

  barCode?: string;
  uniqueCode?: string;
  remarks?: string;
}

interface ProductWithBatches {
  product: string;
  productName: string;
  productCode: string;
  orderedQty: number;
  alreadyReceived: number;
  remainingQuantity: number;
  unitPrice: number;
  unit: string;
  hsnCode?: string;
  batches: BatchEntry[];
}



const WarehouseApprovalEdit: React.FC = ({ approvalData }) => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [loading, setLoading] = useState(true);
  // const [productUpadte,setProductUpdate]=useState(false)
  const [saving, setSaving] = useState(false);
  const [hasChanged,setHaschanged]= useState(false)
  const [approval, setApproval] = useState<WarehouseApproval | null>(null);
  const [dueDate, setDueDate] = useState<Date>();
  const [poDetails, setPoDetails] = useState<PurchaseOrder | null>(null);
  const [prDetails,setPrDetails]=useState<PurchaseReceiving|null>(null);
  const [productsWithBatches, setProductsWithBatches] = useState<any[]>([]);
   const [errors, setErrors] = useState<Record<string, string>>({});
const [formData, setFormData] = useState<PurchaseReceivingFormData>({
    purchaseOrder:'',
    prNumber: '',
    prDate: new Date().toISOString().split('T')[0],
    prAmount: 0,
    transport: '',
    trackingNumber: '',
    placeOfSupply: '',
    // principal: '',
    receivedDate: new Date().toISOString().split('T')[0],
    logisticsReceivedDetails: {
      dcNo: '',
      dcDate: new Date().toISOString().split('T')[0],
      noOfBoxes: 0,
      totalWeight: 0,
      courierPartnerName: '',
      courierContactNo: '',
      courierDocketNo: ''
    },
    products:[],
    remarks:'',
    paymentStatus: "pending",
    courierReceivingCharges: 0,
    receivedProducts: [],
    documents: [],
    notes: '',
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
    console.log(' Loaded warehouse approval:', response.data);
    setApproval(response.data);

    // Load related purchase receiving data
    await loadPurchaseReceiving(response.data.purchaseReceiving._id);

    // //  NEW LOGIC: Process products and batches correctly
    // const productsWithBatchesData: ProductWithBatches[] = [];

    // // Group products by productCode to combine batches under same product
    // const productMap = new Map<string, {
    //   productInfo: any;
    //   batches: BatchEntry[];
    // }>();

    // // Process each product from the warehouse approval
    // response.data.products.forEach((product: any, originalIndex: number) => {
    //   const productCode = product.productCode;

    //   // Create batch entry from product data
    //   const batchEntry: BatchEntry = {
    //     id: product._id || `batch-${productCode}-${product.batchNo}-${originalIndex}`,
    //     batchProductIndex: originalIndex, // Track original index for API updates
    //     receivedQty: (product.qcPassedQty || 0)||(product.qcRejectedQty),
    //     batchNo: product.batchNo || 'N/A',
    //     mfgDate: formatDateForInput(product.mfgDate),
    //     expDate: formatDateForInput(product.expDate),
    //     barCode: product.barCode || '',
    //     uniqueCode: product.uniqueCode || '',
    //     unitPrice: product.unitPrice,

    //     // QC Status (read-only from QC process)
    //     qcStatus: product.qcStatus || 'pending',
    //     qcPassedQty: product.qcPassedQty || 0,
    //     qcRejectedQty: product.qcRejectedQty || 0,
    //     qcRemarks: product.qcRemarks || '',

    //     // Warehouse Status (editable by warehouse team)
    //     warehouseStatus: product.warehouseStatus || 'pending',
    //     approvedQty: product.warehouseApprovedQty || 0,
    //     warehouseRemarks: product.warehouseRemarks || '',
    //     remarks: product.remarks || '',

    //     storageConditions: product.storageConditions || {
    //       temperature: {},
    //       humidity: {},
    //       lightCondition: 'normal',
    //     },
    //   };
    //   console.log("><><><><><><><>>>>>>>>",batchEntry);

    //   // Group by productCode
    //   if (!productMap.has(productCode)) {
    //     productMap.set(productCode, {
    //       productInfo: product,
    //       batches: []
    //     });
    //   }

    //   productMap.get(productCode)!.batches.push(batchEntry);
    // });

    // // Convert map to array of ProductWithBatches
    // productMap.forEach((data, productCode) => {
    //   const { productInfo, batches } = data;

    //   // Calculate totals from all batches of this product
    //   const totalReceivedQty = batches.reduce((sum, b) => sum + b.receivedQty, 0);
    //   const totalApprovedQty = batches.reduce((sum, b) => sum + b?.approvedQty, 0);

    //   productsWithBatchesData.push({
    //     product: productInfo.product || productCode,
    //     productName: productInfo.productName,
    //     productCode: productCode,
    //     orderedQty: totalReceivedQty,
    //     alreadyReceived: totalReceivedQty,
    //     remainingQuantity: totalReceivedQty - totalApprovedQty,
    //     unitPrice: productInfo.unitPrice || 0,
    //     unit: productInfo.unit || 'PCS',
    //     hsnCode: productInfo.hsnCode || '',
    //     batches: batches
    //   });
    // });

    // console.log(' Products with batches processed:', productsWithBatchesData);
    // setProductsWithBatches(productsWithBatchesData);

    // Initialize warehouse remarks and environment conditions


  } catch (error) {
    console.error('âŒ Error loading warehouse approval:', error);
    toast.error('Failed to load warehouse approval');
    navigate('/warehouse-approvals');
  } finally {
    setLoading(false);
  }
};



useEffect(() => {
  if (!prDetails || !productsWithBatches.length) return;
    const orginalPrAmount = prDetails.prAmount
  setFormData((prev):any => ({
    ...prev,
     prAmount: orginalPrAmount!==undefined?orginalPrAmount:calCulateTotalPrAmount(),
    prDate: prDetails?.prDate || "",
    prNumber: prDetails?.prNumber || "",
    receivedDate: prDetails?.receivedDate || "",
    purchaseOrder: prDetails?.purchaseOrder._id || "",
    courierReceivingCharges: prDetails?.courierReceivingCharges || 0,
    dueDate: dueDate,
        remarks: prDetails?.remarks || "",


    logisticsReceivedDetails: {
      dcDate: prDetails?.logisticsReceivedDetails?.dcDate || "",
      dcNo: prDetails?.logisticsReceivedDetails?.dcNo || "",
      noOfBoxes: prDetails?.logisticsReceivedDetails?.noOfBoxes || 0,
      totalWeight: prDetails?.logisticsReceivedDetails?.totalWeight || 0,
      courierPartnerName: prDetails?.logisticsReceivedDetails?.courierPartnerName || "",
      courierContactNo: prDetails?.logisticsReceivedDetails?.courierContactNo || "",
      courierDocketNo: prDetails?.logisticsReceivedDetails?.courierDocketNo || ""
    },

    products: productsWithBatches.map((p) => ({
      product: p.product,
      productName: p.productName,
      productCode: p.productCode,
      batches: p.batches.map((batch:any) => ({
        id: batch.id,
        productIndex: batch.batchProductIndex,
        batchProductIndex: batch.batchProductIndex, // Original index for API
        batchNo: batch.batchNo,
        mfgDate: batch.mfgDate,
        expDate: batch.expDate,
        barCode: batch.barCode,
        uniqueCode: batch.uniqueCode,
        unitPrice: batch.unitPrice,
        receivedQty: (batch.receivedQty),
        approvedQty: (batch.approvedQty || 0),
        warehouseStatus: batch.warehouseStatus,
        warehouseRemarks: batch.warehouseRemarks || '',
        qcStatus: batch.qcStatus,
        qcPassedQty: batch.qcPassedQty || 0,
        qcRejectedQty: batch.qcRejectedQty || 0,
      })),
    })),
  }));
}, [prDetails, productsWithBatches, dueDate]);

  const loadPurchaseReceiving = async (id: string) => {
    try {
      setLoading(true);
      const response = await purchaseReceivingAPI.getPurchaseReceiving(id);
      const receiving = response.data;
      setPrDetails(response.data);
       //  NEW LOGIC: Process products and batches correctly
    const productsWithBatchesData: ProductWithBatches[] = [];

    // Group products by productCode to combine batches under same product
    const productMap = new Map<string, {
      productInfo: any;
      batches: BatchEntry[];
    }>();

    // Process each product from the warehouse approval
    response.data.products.forEach((product: any, originalIndex: number) => {
      const productCode = product.productCode;

      // Create batch entry from product data
      const batchEntry: BatchEntry = {
        id: product._id || `batch-${productCode}-${product.batchNo}-${originalIndex}`,
        batchProductIndex: originalIndex, // Track original index for API updates
        receivedQty: product.receivedQty,
        batchNo: product.batchNo || 'N/A',
        mfgDate: formatDateForInput(product.mfgDate),
        expDate: formatDateForInput(product.expDate),
        barCode: product.barCode || '',
        uniqueCode: product.uniqueCode || '',
        // unitPrice: product.unitPrice,

        // QC Status (read-only from QC process)
        qcStatus: product.qcStatus || 'pending',
        // qcPassedQty: product.qcPassedQty || 0,
        // qcRejectedQty: product.qcRejectedQty || 0,
        qcRemarks: product.qcRemarks || '',

        // Warehouse Status (editable by warehouse team)
        warehouseStatus: approval?.products.filter(p=>p.productCode)[originalIndex].warehouseDecision,
        approvedQty: product.warehouseApprovedQty || 0,
        warehouseRemarks: product.warehouseRemarks || '',
        remarks: product.remarks || '',


      };
      console.log("><><><><><><><>>>>>>>>",batchEntry);

      // Group by productCode
      if (!productMap.has(productCode)) {
        productMap.set(productCode, {
          productInfo: product,
          batches: []
        });
      }

      productMap.get(productCode)!.batches.push(batchEntry);
    });

    // Convert map to array of ProductWithBatches
    productMap.forEach((data, productCode) => {
      const { productInfo, batches } = data;

      // Calculate totals from all batches of this product
      const totalReceivedQty = batches.reduce((sum, b) => sum + b.receivedQty, 0);
      const totalApprovedQty = batches.reduce((sum, b) => sum +
      (b?.approvedQty||0), 0);

      productsWithBatchesData.push({
        product: productInfo.product || productCode,
        productName: productInfo.productName,
        productCode: productCode,
        orderedQty: totalReceivedQty,
        alreadyReceived: totalReceivedQty,
        remainingQuantity: totalReceivedQty - totalApprovedQty,
        unitPrice: productInfo.unitPrice || 0,
        unit: productInfo.unit || 'PCS',
        hsnCode: productInfo.hsnCode || '',
        batches: batches
      });
    });

    console.log(' Products with batches processed:', productsWithBatchesData);
    setProductsWithBatches(productsWithBatchesData);

      // Load PO data if available
      let poId = '';
      if (typeof receiving.purchaseOrder === 'string') {
        poId = receiving.purchaseOrder;
      } else if (typeof receiving.purchaseOrder === 'object') {
        poId = receiving.purchaseOrder._id || '';
      }

      let poData: PurchaseOrder | null = null;
      if (poId) {
        try {
          const poResponse = await purchaseOrderAPI.getPurchaseOrder(poId);
          poData = poResponse.purchaseOrder;
          setPoDetails(poData);
        } catch (error) {
          console.error('Error loading PO:', error);
        }
      }

    } catch (error) {
      console.error('Error loading purchase receiving:', error);
      toast.error('Failed to load purchase receiving data');
    } finally {
      setLoading(false);
    }
  };



// Helper component to handle Toggle Logic




 // Helper function to convert date to YYYY-MM-DD format
  const formatDateForInput = (date: any): string => {
    if (!date) return '';
    try {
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

    const handleBatchesChange = useCallback((productIndex: number, batches: any[]) => {
  setProductsWithBatches(prev => prev.map((product, index) =>
    index === productIndex ? { ...product, batches } : product
  ));
}, []);

// Add dependencies as needed (likely none in this case)

   const  calCulateTotalPrAmount = ()=>{
    const totalval=Number(prDetails?.prAmount)
    return totalval + Number(formData.courierReceivingCharges ?? 0);
  }




  const getStatusColor = (status: string | undefined) => {
    if (!status) {
      return 'bg-gray-100 text-gray-800';
    }

    switch (status) {
      case 'pending':
        return 'bg-gray-100 text-gray-800';
      case 'in_progress':
        return 'bg-blue-100 text-blue-800';
      case 'Pending_Manager_Approval':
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

  const getStatusLabel = (status: string | undefined) => {
    if (!status) {
      return 'Pending';
    }

    return status.split('_').map(word =>
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  const formatDate = (date: string | undefined) => {
    if (!date) return 'N/A';

    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };



//approval.products but as we are getting incorrect data we are getting from need to change later approval?.qualityControl.products


  const handleInputChange = (fieldName:any, value:any) => {
    setFormData({
      ...formData,
      [fieldName]: value,
    });
  };

  const handleLogisticsChange = (fieldName:any, value:any) => {
    setFormData({
      ...formData,
      logisticsReceivedDetails: {
        ...formData.logisticsReceivedDetails,
        [fieldName]: value,
      },
    });
  };

  const calculateDueDate = (poDate: any, creditPeriod: number) => {
    const dueDate = new Date(poDate);
    dueDate.setDate(dueDate.getDate() + creditPeriod);
    setDueDate(dueDate);
  };

const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors: Record<string, string> = {};

    if (!formData.purchaseOrder) {
      newErrors.purchaseOrder = 'Purchase Order is required';
    }

    // Validate that at least one batch exists
    const hasProducts = productsWithBatches.some(p => p.batches && p.batches.length > 0);
    if (!hasProducts) {
      newErrors.receivedProducts = 'At least one product batch must be present';
      toast.error('No products to update');
      return;
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSaving(true);

    try {
      // 1. Prepare PR Level Data
      const prLevelUpdates = {
        prNumber: formData.prNumber,
        prDate: formatDateForInput(formData.prDate),
        receivedDate: formatDateForInput(formData.receivedDate),
        prAmount: formData.prAmount,
        dueDate: formData.dueDate || dueDate,
        paymentStatus: formData.paymentStatus,
        courierReceivingCharges: formData.courierReceivingCharges,
        logisticsReceivedDetails: formData.logisticsReceivedDetails,
        remarks:formData.remarks,
      };

      // 2. Prepare Product/Batch Updates for the Bulk API
      const productUpdates = productsWithBatches.flatMap(product =>
        product.batches.map((batch: any) => ({
          batchDbId: batch.id,
          productIndex: batch.batchProductIndex,
          updates: {
            product: product.productCode,
            productIndex: product.originalIndex,
            productCode: product.productCode,
            productName: product.productName,
            receivedQty: batch.receivedQty,
            batchNo: batch.batchNo,
            mfgDate: batch.mfgDate || null,
            expDate: batch.expDate || null,
            barCode: batch.barCode || '',
            uniqueCode: batch.uniqueCode || '',
          }
        }))
      );

      const submitData = {
        prLevelUpdates,
        productUpdates
      };

      console.log('WAREHOUSE PR Updates...', submitData);

      // 3. Call the main Warehouse PR API
      const mainRes = await warehouseApprovalAPI.editWarehousePRData(approval?._id, submitData);
      console.log('Main PR Update Success:', mainRes);
        await loadWarehouseApproval(approval._id);
toast.success('Warehouse approval and all product details updated successfully');
    } catch (error:object) {
      console.error('Submit error:', error);
      const errorMessage = error.response?.data?.message || 'Failed to update warehouse data';
      toast.error(errorMessage);
    } finally {
      setSaving(false);
    }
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

  // const isReadOnly = !canEdit() && !canApprove();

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
            <h1 className="text-2xl font-bold text-gray-600">
              Warehouse Approval - {approval.warehouseApprovalNumber}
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


      </div>


  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
  <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
    <FileText className="w-5 h-5 mr-2" />
    Reference Information
  </h2>

  {/* Main container: 3 columns on desktop, stacks on mobile */}
  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
   {/* Purchase Order Section */}
    <div className="p-4 bg-indigo-50 rounded-lg border border-indigo-100">
      <h3 className="text-xs font-bold text-indigo-700 uppercase tracking-wider mb-2 flex items-center">
        <Package className="w-3.5 h-3.5 mr-1.5" />
        Purchase Order
      </h3>
      <div className="flex flex-col gap-1">
        <div className="text-sm">
          <span className="text-indigo-600/70 text-xs block">Number</span>
          <p className="text-indigo-900 font-semibold">{approval.purchaseReceiving.purchaseOrder?.poNumber || 'N/A'}</p>
        </div>
        <div className="text-sm">
          <span className="text-indigo-600/70 text-xs block">Date</span>
          <p className="text-indigo-900">{formatDate(approval.purchaseReceiving.purchaseOrder?.poDate)}</p>
        </div>
      </div>
    </div>
    {/* Purchase Receiving Section */}
    <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
      <h3 className="text-xs font-bold text-blue-700 uppercase tracking-wider mb-2 flex items-center">
        <FileText className="w-3.5 h-3.5 mr-1.5" />
        Receiving
      </h3>
      <div className="flex flex-col gap-1">
        <div className="text-sm">
          <span className="text-blue-600/70 text-xs block">Number</span>
          <p className="text-blue-900 font-semibold">{approval.purchaseReceiving?.prNumber || 'N/A'}</p>
        </div>
        <div className="text-sm">
          <span className="text-blue-600/70 text-xs block">Date</span>
          <p className="text-blue-900">{formatDate(approval.purchaseReceiving?.prDate)}</p>
        </div>
      </div>
    </div>

    {/* Quality Control Section */}
    <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-100">
      <h3 className="text-xs font-bold text-emerald-700 uppercase tracking-wider mb-2 flex items-center">
        <CheckCircle className="w-3.5 h-3.5 mr-1.5" />
        Quality Control
      </h3>
      <div className="flex flex-col gap-1">
        <div className="text-sm">
          <span className="text-emerald-600/70 text-xs block">Number</span>
          <p className="text-emerald-900 font-semibold">{approval.qualityControl?.qcNumber || 'N/A'}</p>
        </div>
        <div className="text-sm">
          <span className="text-emerald-600/70 text-xs block">Date</span>
          <p className="text-emerald-900">{formatDate(approval.qualityControl?.qcDate)}</p>
        </div>
      </div>
    </div>

  </div>
</div>

{/* Unified Purchase & Logistics Card */}
<div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden p-6">
  {/* Header with isPrEditing Toggle */}
 <div className="px-6 py-5 bg-white border-b border-slate-200/80 flex justify-between items-center shadow-sm">
  <div className="space-y-1">
    <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 flex items-center">
      <FileText className="w-4 h-4 mr-2 text-indigo-500 stroke-[2.5px]" />
      Purchase & Logistics
    </h2>
    <p className="text-xs text-slate-400 font-medium pl-6">
      Manage procurement routes and shipping schedules
    </p>
  </div>
</div>


      <form onSubmit={handleSubmit} className="p-y-6">
    {/* Purchase Info Section */}
    <section>
      <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">General Details</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Purchase Number */}
        <div className="flex flex-col">
          <label className="text-sm font-medium text-gray-700" htmlFor="prNumber">Purchase Number</label>
            <input
              type="text"
              value={formData.prNumber}
              onChange={(e) => handleInputChange('prNumber', e.target.value)}
              id="prNumber"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            />

        </div>

        {/* Purchase Date */}
        <div className="flex flex-col">
          <label className="text-sm font-medium text-gray-700" htmlFor="prDate">Purchase Date</label>
             <input
              type="date"
              value={formatDateForInput(formData.prDate)}
              onChange={(e) => handleInputChange('prDate', e.target.value)}
              id="prDate"
              disabled
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />

        </div>

        {/* Received Date */}
        <div className="flex flex-col">
          <label className="text-sm font-medium text-gray-700" htmlFor="receivedDate">Received Date</label>
             <input
              type="date"
              value={formatDateForInput(formData.receivedDate)}
              onChange={(e) => handleInputChange('receivedDate', e.target.value)}
              disabled
              id="receivedDate"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
         </div>
      </div>
    </section>

    {/* Payment Section */}
    <section className="pt-6 border-t border-gray-100">
      <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Payment & Amount</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Purchase Amount */}
        <div className="flex flex-col">
          <label className="text-sm font-medium text-gray-700">Purchase Amount</label>
             <input
              type="number"
              disabled
              value={hasChanged?(calCulateTotalPrAmount()-Number(prDetails?.courierReceivingCharges)):formData.prAmount}
              className="w-full px-3 py-2 border border-gray-200 bg-gray-100 rounded-lg text-gray-500 cursor-not-allowed"
            />
         </div>

        {/* Payment Status */}
        <div className="flex flex-col">
          <label className="text-sm font-medium text-gray-700" htmlFor="paymentStatus">Payment Status</label>
             <select
              value={formData.paymentStatus}
              onChange={(e) => handleInputChange('paymentStatus', e.target.value)}
              id="paymentStatus"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="">Select Payment Status</option>
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="partially paid">Partially Paid</option>
            </select>
         </div>
      </div>
    </section>

     {/* Logistics Section */}
<section className="pt-6 border-t border-gray-100">
  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Logistics Information</h3>
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
    {/* DC Number */}
    <div className="flex flex-col">
      <label className="text-sm font-medium text-gray-700" htmlFor="dcNo">DC Number</label>
         <input
          type="text"
          value={formData.logisticsReceivedDetails.dcNo}
          onChange={(e) => handleLogisticsChange('dcNo', e.target.value)}
          id="dcNo"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none"
        />
     </div>

    {/* DC Date */}
    <div className="flex flex-col">
      <label className="text-sm font-medium text-gray-700" htmlFor="dcDate">DC Date</label>
         <input
          type="date"
          value={formatDateForInput(formData.logisticsReceivedDetails.dcDate)}
          onChange={(e) => handleLogisticsChange('dcDate', e.target.value)}
          id="dcDate"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none"
        />
     </div>

    {/* No. of Boxes */}
    <div className="flex flex-col">
      <label className="text-sm font-medium text-gray-700" htmlFor="noOfBoxes">No. of Boxes</label>
         <input
          type="number"
          value={formData.logisticsReceivedDetails.noOfBoxes}
          onChange={(e) => handleLogisticsChange('noOfBoxes', e.target.value)}
          id="noOfBoxes"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none"
        />
     </div>

    {/* Total Weight */}
    <div className="flex flex-col">
      <label className="text-sm font-medium text-gray-700" htmlFor="totalWeight">Total Weight (kg)</label>
         <input
          type="number"
          value={formData.logisticsReceivedDetails.totalWeight}
          onChange={(e) => handleLogisticsChange('totalWeight', e.target.value)}
          id="totalWeight"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none"
        />
     </div>

    {/* Courier Partner */}
    <div className="flex flex-col">
      <label className="text-sm font-medium text-gray-700" htmlFor="courierPartnerName">Courier Partner</label>
         <input
          type="text"
          value={formData.logisticsReceivedDetails.courierPartnerName}
          onChange={(e) => handleLogisticsChange('courierPartnerName', e.target.value)}
          id="courierPartnerName"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none"
        />

    </div>

    {/* Courier Contact */}
    <div className="flex flex-col">
      <label className="text-sm font-medium text-gray-700" htmlFor="courierContactNo">Courier Contact</label>
         <input
          type="text"
          value={formData.logisticsReceivedDetails.courierContactNo}
          onChange={(e) => handleLogisticsChange('courierContactNo', e.target.value)}
          id="courierContactNo"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none"
        />
     </div>

    {/* Docket Number */}
    <div className="flex flex-col">
      <label className="text-sm font-medium text-gray-700" htmlFor="courierDocketNo">Docket Number</label>
         <input
          type="text"
          value={formData.logisticsReceivedDetails.courierDocketNo}
          onChange={(e) => handleLogisticsChange('courierDocketNo', e.target.value)}
          id="courierDocketNo"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none"
        />
     </div>

    {/* Receiving Charges */}
    <div className="flex flex-col">
      <label className="text-sm font-medium text-gray-700" htmlFor="courierReceivingCharges">Receiving Charges</label>
         <input
          type="number"
          value={formData.courierReceivingCharges}
          onChange={(e) =>{setHaschanged(true);handleInputChange('courierReceivingCharges', e.target.value)} }
          id="courierReceivingCharges"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none"
        />
     </div>
  </div>
</section>
  {/* Products List */}
    {productsWithBatches.length > 0 ? (
        <div className="space-y-6">
         {productsWithBatches.map((product, index) => (
                <div key={`${product.product}-${index}`}>

              <WarehouseProductBatchManager
                product={product}
                productIndex={index}
                initialBatches={product.batches}
                onBatchesChange={handleBatchesChange}
                isEditable={true}
                poDetails={poDetails}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 text-center">
          <Package className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-600">No products to display</p>
        </div>
      )}
  {/* Warehouse Remarks */}
         <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Warehouse Remarks
            </label>
            <textarea
              value={formData.remarks}
              onChange={(e) => handleInputChange('remarks', e.target.value)}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter Warehouse Remarks..."
            />
          </div>
  </form>
</div>




      {productsWithBatches.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg shadow-sm border border-gray-200">
          <Package className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-600">No products found</h3>
          <p className="mt-1 text-sm text-gray-500">
            Try adjusting your search or filter criteria.
          </p>
        </div>
      )}



<button
           onClick={handleSubmit}
            disabled={saving || productsWithBatches.length === 0 }
            className="inline-flex items-center px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Update
              </>
            )}
          </button>
    </div>
  );
};

export default WarehouseApprovalEdit;
