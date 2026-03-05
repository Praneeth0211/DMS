import React, { useState, useEffect } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle, Info, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { PurchaseOrder } from '../../services';

interface BatchEntry {
  id: string;
  batchProductIndex: number;
  receivedQty: number;
  batchNo: string;
  mfgDate: string;
  expDate: string;
  barCode?: string;
  uniqueCode?: string;
  unitPrice?: string;
  remarks?: string;

  // QC (read-only reference)
  qcStatus: 'pending' | 'passed' | 'failed';
  qcPassedQty?: number;
  qcRejectedQty?: number;
  qcRemarks?: string;
  qcReasons?: string[];

  //  WAREHOUSE FIELDS
  warehouseStatus: 'pending' | 'approved' | 'rejected';
  approvedQty: number;
  warehouseRemarks: string;
}

interface Product {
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

interface WarehouseProductBatchManagerProps {
  product: Product;
  productIndex: number;
  initialBatches?: BatchEntry[];
  onBatchesChange: (productIndex: number, batches: BatchEntry[]) => void;
  isEditable?: boolean;
  poDetails: PurchaseOrder | null;
}

const WarehouseProductBatchManager: React.FC<WarehouseProductBatchManagerProps> = ({
  product,
  productIndex,
  initialBatches = [],
  onBatchesChange,
  isEditable = true,
  poDetails,
}) => {
  //  Initialize batches from initialBatches prop
  const [batches, setBatches] = useState<BatchEntry[]>(
    initialBatches.length > 0 ? initialBatches : []
  );

  // Sync with parent ONLY when batches actually change
  useEffect(() => {
    onBatchesChange(productIndex, batches);
  }, [batches]);

  //  Update local state when initialBatches change from parent
  useEffect(() => {
    if (initialBatches && initialBatches.length > 0) {
      setBatches(initialBatches);
    }
  }, [initialBatches]);

  //  Update individual batch field
  const updateBatch = (batchId: string, field: keyof BatchEntry, value: any) => {
    setBatches((prev) =>
      prev.map((batch) => {
        if (batch.id === batchId) {
          let updated = { ...batch, [field]: value };

          // Auto-set warehouseStatus based on approvedQty
          if (field === 'approvedQty') {
            const approvedQty = Number(value);
            if (approvedQty === 0) {
              updated.warehouseStatus = 'rejected';
            } else if (approvedQty === updated.receivedQty) {
              updated.warehouseStatus = 'approved';
            } else if (approvedQty > 0 && approvedQty < updated.receivedQty) {
              updated.warehouseStatus = 'approved'; // Partial approval
            }
          }

          // If status is manually changed to rejected, set approvedQty to 0
          if (field === 'warehouseStatus' && value === 'rejected') {
            updated.approvedQty = 0;
          }

          // If status is manually changed to approved, set approvedQty to receivedQty
          if (field === 'warehouseStatus' && value === 'approved' && updated.approvedQty === 0) {
            updated.approvedQty = updated.receivedQty;
          }

          return updated;
        }
        return batch;
      })
    );
  };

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

  // Calculate totals
  const backlogQty = poDetails?.products.find((p) => p.productCode === product.productCode)?.backlogQty || 0;
  const totalReceived = batches.reduce((sum, b) => sum + b.receivedQty, 0);
  const totalApproved = batches.reduce((sum, b) => sum + b.approvedQty, 0);
  const totalRejected = batches.reduce((sum, b) =>
    b.warehouseStatus === 'rejected' ? sum + b.receivedQty : sum, 0
  );
  const isOverReceived = totalReceived > backlogQty;
  const isCompletelyApproved = totalApproved === totalReceived && totalReceived > 0;
   //  Get warehouse status badge
  const getWarehouseStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1.5 text-green-600 text-[10px] font-bold bg-green-50 px-3 py-1 rounded-md border border-green-100 uppercase tracking-wider">
                      <CheckCircle className="w-3 h-3" /> WA APPROVED
                    </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1.5 text-rose-600 text-[10px] font-bold bg-rose-50 px-3 py-1 rounded-md border border-rose-100 uppercase tracking-wider">
              <AlertTriangle className="w-3 h-3" />
                  WA REJECTED
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 text-yellow-600 text-xs font-bold bg-yellow-50 px-2 py-1 rounded border border-yellow-100">
            <AlertCircle className="w-3 h-3" /> PENDING
          </span>
        );
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden mb-6">
      {/* --- PRODUCT HEADER --- */}
      <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-5 border-b">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex-1">
            <h3 className="font-bold text-gray-900 text-xl">{product.productName}</h3>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-gray-600">
              <span>Code: <span className="font-medium">{product.productCode}</span></span>
              {product.hsnCode && <span>HSN: <span className="font-medium">{product.hsnCode}</span></span>}
              <span>Unit: <span className="font-medium">{product.unit}</span></span>
            </div>

            {/* Product Summary */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-4 p-3 bg-white rounded-lg border border-gray-200">
              <div>
                <p className="text-xs text-gray-500 uppercase">Ordered</p>
                <p className="font-semibold text-gray-900">
                  {poDetails?.products.find(p => p.productCode === product.productCode)?.quantity || 0}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase">Previously Received</p>
                <p className="font-semibold text-gray-700">
                  {poDetails?.products.find(p => p.productCode === product.productCode)?.receivedQty || 0}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase">Available</p>
                <p className={`font-semibold ${isOverReceived ? 'text-red-600' : 'text-blue-600'}`}>
                  {backlogQty}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase">Rate/Unit</p>
                <p className="font-semibold text-green-600">{product.unitPrice || 0}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase">Total Value</p>
                <p className="font-semibold text-purple-600">
                  {(totalReceived * (product.unitPrice || 0)).toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* --- BATCHES SECTION --- */}
      <div className="p-5 bg-gray-50/30">
        <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4 flex items-center justify-between">
          <span>Batch Breakup ({batches.length} {batches.length === 1 ? 'Batch' : 'Batches'})</span>
          {isCompletelyApproved && (
            <span className="text-green-600 text-xs flex items-center gap-1">
              <CheckCircle className="w-4 h-4" /> All Batches Approved
            </span>
          )}
        </h4>

        <div className="space-y-4">
          {batches.map((batch, batchIndex) => (
            <div
              key={batch.id}
              className={`bg-white p-4 rounded-lg border shadow-sm hover:shadow-md transition-all ${
                batch.warehouseStatus === 'approved'
                  ? 'border-green-200 bg-green-50/30'
                  : batch.warehouseStatus === 'rejected'
                  ? 'border-red-200 bg-red-50/30'
                  : 'border-gray-200'
              }`}
            >
              {/* Batch Header */}
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs font-bold">
                    BATCH #{batchIndex + 1}
                  </span>
                  <h4 className="font-bold text-gray-800">
                    {batch.batchNo || `Batch-${batchIndex + 1}`}
                  </h4>
                </div>

                <div className="flex items-center gap-2">
                  {/* QC Status (Read-only) */}
                  {batch.qcStatus === 'failed' ? (
                    <span className="inline-flex items-center gap-1.5 text-rose-600 text-[10px] font-bold bg-rose-50 px-3 py-1 rounded-md border border-rose-100 uppercase tracking-wider">
                      <AlertTriangle className="w-3 h-3" /> QC FAILED
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-green-600 text-[10px] font-bold bg-green-50 px-3 py-1 rounded-md border border-green-100 uppercase tracking-wider">
                      <CheckCircle className="w-3 h-3" /> QC PASSED
                    </span>
                  )}

                  {/* Warehouse Status */}
                  {getWarehouseStatusBadge(batch.warehouseStatus)}
                </div>
              </div>

              {/* Batch Fields Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {/* Received Qty (Read Only) */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">
                    Received Qty
                  </label>
                  <div className="px-3 py-2 bg-gray-100 text-gray-700 rounded text-sm font-medium border border-gray-200">
                    {batch.receivedQty} {product.unit}
                  </div>
                </div>

                {/* Approved Qty (Editable) */}
                {/* <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">
                    Approved Qty *
                  </label>
                  <input
                    type="number"
                    disabled={!isEditable}
                    value={batch.approvedQty}
                    onChange={(e) => updateBatch(batch.id, 'approvedQty', Number(e.target.value))}
                    min={0}
                    max={batch.receivedQty}
                    className="w-full px-3 py-2 border border-blue-300 rounded text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  {batch.approvedQty !== batch.receivedQty && batch.approvedQty > 0 && (
                    <p className="text-xs text-orange-600 mt-1">
                      Partial: {batch.receivedQty - batch.approvedQty} rejected
                    </p>
                  )}
                </div> */}

                {/* Batch No */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">
                    Batch No *
                  </label>
                  <input
                    type="text"
                    disabled={!isEditable}
                    value={batch.batchNo || ''}
                    onChange={(e) => updateBatch(batch.id, 'batchNo', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                {/* Mfg Date */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">
                    Mfg Date *
                  </label>
                  <input
                    type="date"
                    disabled={!isEditable}
                    value={formatDateForInput(batch.mfgDate)}
                    onChange={(e) => updateBatch(batch.id, 'mfgDate', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                {/* Exp Date */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">
                    Exp Date *
                  </label>
                  <input
                    type="date"
                    disabled={!isEditable}
                    value={formatDateForInput(batch.expDate)}
                    onChange={(e) => updateBatch(batch.id, 'expDate', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                {/* Bar Code */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">
                    Bar Code
                  </label>
                  <input
                    type="text"
                    disabled={!isEditable}
                    value={batch.barCode || ''}
                    onChange={(e) => updateBatch(batch.id, 'barCode', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                {/* Unique Code */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">
                    Unique Code
                  </label>
                  <input
                    type="text"
                    disabled={!isEditable}
                    value={batch.uniqueCode || ''}
                    onChange={(e) => updateBatch(batch.id, 'uniqueCode', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>


              </div>

              {/* QC Notes */}
              {batch.qcRemarks && (
                <div className="mt-3 p-2 bg-amber-50 rounded text-xs text-amber-800 border border-amber-200 flex items-start gap-2">
                  <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <div>
                    <strong>QC Note:</strong> {batch.qcRemarks}
                  </div>
                </div>
              )}

              {/* PR/General Remarks */}
              {batch.remarks && batch.remarks !== batch.qcRemarks && (
                <div className="mt-2 p-2 bg-blue-50 rounded text-xs text-blue-800 border border-blue-200 flex items-start gap-2">
                  <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <div>
                    <strong>PR Note:</strong> {batch.remarks}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Summary Footer */}
      <div className="mt-4 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-t border-gray-200">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
          <div>
            <span className="text-blue-700 text-xs uppercase block">Total Received</span>
            <p className="text-blue-900 font-bold text-lg">{totalReceived}</p>
          </div>
          <div>
            <span className="text-green-700 text-xs uppercase block">Total Approved</span>
            <p className="text-green-900 font-bold text-lg">{totalApproved}</p>
          </div>
          <div>
            <span className="text-red-700 text-xs uppercase block">Total Rejected</span>
            <p className="text-red-900 font-bold text-lg">{totalRejected}</p>
          </div>
          <div>
            <span className="text-yellow-700 text-xs uppercase block">Pending</span>
            <p className="text-yellow-900 font-bold text-lg">
              {totalReceived - totalApproved - totalRejected}
            </p>
          </div>
          <div>
            <span className="text-purple-700 text-xs uppercase block">Approved Value</span>
            <p className="text-purple-900 font-bold text-lg">
              {(totalApproved * (product.unitPrice || 0)).toFixed(2)}
            </p>
          </div>
        </div>
      </div>

    </div>
  );
};

export default WarehouseProductBatchManager;