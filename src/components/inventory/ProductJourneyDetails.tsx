// import React from 'react';
// import { Package, Calendar, MapPin, FileText, User, CheckCircle, XCircle } from 'lucide-react';

// interface ProductJourneyProps {
//   productJourney: {
//     purchaseOrder?: {
//       poNumber: string;
//       poDate: string;
//       supplier: {
//         name: string;
//       };
//     };
//     invoiceReceiving?: {
//       invoiceNumber: string;
//       invoiceDate: string;
//       receivedDate: string;
//       receivedBy: {
//         name: string;
//       };
//       receivedQty: number;
//     };
//     qualityControl?: {
//       qcNumber: string;
//       qcDate: string;
//       qcBy: {
//         name: string;
//       };
//       qcStatus: string;
//       qcPassedQty: number;
//       qcFailedQty: number;
//     };
//     warehouseApproval?: {
//       warehouseApprovalNumber: string;
//       warehouseApprovedQty: number;
//       storageLocation?: {
//         zone?: string;
//         rack?: string;
//         shelf?: string;
//         bin?: string;
//       };
//     };
//     currentLocation?: {
//       zone?: string;
//       rack?: string;
//       shelf?: string;
//       bin?: string;
//     };
//     utilization?: any[];
//     stockMovements?: Array<{
//       movementType: string;
//       quantity: number;
//       reason: string;
//       remarks?: string;
//       movementDate: string;
//       movementBy: {
//         name: string;
//       };
//       referenceType: string;
//       referenceNumber: string;
//     }>;
//   };
//   productName: string;
//   productCode: string;
//   batchNo: string;
//   uniqueCode?: string;
//   mfgDate: string;
//   expDate: string;
//   daysUntilExpiry?: number;
//   currentStock: number;
//   batchDetails?: Array<{
//     batchNo: string;
//     uniqueCode?: string;
//     quantity: number;
//     mfgDate: string;
//     expDate: string;
//     daysUntilExpiry?: number;
//     poNumber?: string;
//     prNumber?: string;
//   }>;
// }

// const ProductJourneyDetails: React.FC<ProductJourneyProps> = ({
//   productJourney,
//   productName,
//   productCode,
//   batchNo,
//   uniqueCode,
//   mfgDate,
//   expDate,
//   daysUntilExpiry,
//   currentStock,
//   batchDetails
// }) => {
//   const formatDate = (dateString: string) => {
//     if (!dateString) return 'N/A';
//     return new Date(dateString).toLocaleDateString('en-US', {
//       year: 'numeric',
//       month: '2-digit',
//       day: '2-digit'
//     });
//   };

//   const formatDateTime = (dateString: string) => {
//     if (!dateString) return 'N/A';
//     return new Date(dateString).toLocaleDateString('en-US', {
//       year: 'numeric',
//       month: 'short',
//       day: 'numeric',
//       hour: '2-digit',
//       minute: '2-digit'
//     });
//   };

//   const getExpiryStatus = (days?: number) => {
//     if (days === undefined) return { text: 'N/A', color: 'text-gray-600' };
//     if (days < 0) return { text: 'Expired', color: 'text-red-600' };
//     if (days <= 30) return { text: `${days} days`, color: 'text-orange-600' };
//     return { text: `${days} days`, color: 'text-gray-900' };
//   };

//   const getExpiryDateColor = (days?: number) => {
//     if (days === undefined) return 'text-gray-600';
//     if (days < 0) return 'text-red-600';
//     if (days <= 30) return 'text-orange-600';
//     return 'text-gray-600';
//   };

//   const getQCStatusBadge = (status: string) => {
//     if (status === 'passed') {
//       return (
//         <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
//           <CheckCircle className="w-3 h-3 mr-1" />
//           Passed
//         </span>
//       );
//     }
//     return (
//       <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
//         <XCircle className="w-3 h-3 mr-1" />
//         Failed
//       </span>
//     );
//   };

//   const formatLocation = (location?: { zone?: string; rack?: string; shelf?: string; bin?: string }) => {
//     if (!location) return 'Not assigned';
//     const parts = [];
//     if (location.zone) parts.push(`Zone: ${location.zone}`);
//     if (location.rack) parts.push(`Rack: ${location.rack}`);
//     if (location.shelf) parts.push(`Shelf: ${location.shelf}`);
//     if (location.bin) parts.push(`Bin: ${location.bin}`);
//     return parts.length > 0 ? parts.join(', ') : 'Not assigned';
//   };

//   // Use batchDetails if provided, otherwise create single row from props
//   const displayBatches = batchDetails && batchDetails.length > 0 
//     ? batchDetails 
//     : [{
//         batchNo,
//         uniqueCode,
//         quantity: currentStock,
//         mfgDate,
//         expDate,
//         daysUntilExpiry,
//         poNumber: productJourney.purchaseOrder?.poNumber
//       }];

//   const expiryStatus = getExpiryStatus(daysUntilExpiry);

//   return (
//     <div className="space-y-6">
//       {/* Batch-wise Quantity Details */}
//       <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
//         <div className="flex items-center mb-6">
//           <Package className="w-6 h-6 text-blue-600 mr-3" />
//           <h3 className="text-xl font-semibold text-gray-900">Batch-wise Quantity Details</h3>
//         </div>

//         <div className="overflow-x-auto">
//           <table className="w-full">
//             <thead>
//               <tr className="bg-gray-50 border-b border-gray-200">
//                 <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
//                   PRODUCT NAME
//                 </th>
//                 <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
//                   BATCH NO / UNIQUE CODE
//                 </th>
//                 <th className="px-4 py-3 text-center text-sm font-semibold text-gray-900">
//                   QUANTITY
//                 </th>
//                 <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
//                   MFG / EXP DATE
//                 </th>
//                 <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
//                   PRODUCT LIFE
//                 </th>
//                 <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
//                   PO NUMBER
//                 </th>
//                 <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
//                   PR NUMBER
//                 </th>
//               </tr>
//             </thead>
//             <tbody>
//               {displayBatches.map((batch, index) => (
//                 <tr key={index} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
//                   <td className="px-4 py-4">
//                     <div className="text-sm font-medium text-gray-900">{productName}</div>
//                     <div className="text-xs text-gray-500 mt-1">{productCode}</div>
//                   </td>
//                   <td className="px-4 py-4">
//                     <div className="space-y-1">
//                       <div className="bg-blue-50 text-blue-700 text-sm font-medium px-3 py-1 rounded">
//                         {batch.batchNo}
//                       </div>
//                       {batch.uniqueCode && (
//                         <div className="bg-purple-50 text-purple-700 text-sm font-medium px-3 py-1 rounded">
//                           {batch.uniqueCode}
//                         </div>
//                       )}
//                     </div>
//                   </td>
//                   <td className="px-4 py-4 text-center">
//                     <div className="text-lg font-bold text-gray-900">{batch.quantity}</div>
//                   </td>
//                   <td className="px-4 py-4">
//                     <div className="text-sm">
//                       <div className="text-gray-600 mb-1">
//                         MFG: {formatDate(batch.mfgDate)}
//                       </div>
//                       <div className={`font-medium ${getExpiryDateColor(batch.daysUntilExpiry)}`}>
//                         EXP: {formatDate(batch.expDate)}
//                         {batch.daysUntilExpiry !== undefined && batch.daysUntilExpiry <= 30 && batch.daysUntilExpiry >= 0 && (
//                           <span className="ml-1 text-xs">(Soon)</span>
//                         )}
//                       </div>
//                     </div>
//                   </td>
//                   <td className="px-4 py-4">
//                     <div className={`text-sm font-semibold ${getExpiryStatus(batch.daysUntilExpiry).color}`}>
//                       {getExpiryStatus(batch.daysUntilExpiry).text}
//                     </div>
//                   </td>
//                   <td className="px-4 py-4">
//                     {batch.poNumber ? (
//                       <div className="bg-green-50 text-green-700 text-sm font-medium px-3 py-1 rounded inline-block">
//                         {batch.poNumber}
//                       </div>
//                     ) : (
//                       <span className="text-gray-400 text-sm">N/A</span>
//                     )}
//                   </td>
//                   <td className="px-4 py-4">
//                     {batch.prNumber ? (
//                       <div className="bg-orange-50 text-orange-700 text-sm font-medium px-3 py-1 rounded inline-block">
//                         {batch.prNumber}
//                       </div>
//                     ) : (
//                       <span className="text-gray-400 text-sm">N/A</span>
//                     )}
//                   </td>
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         </div>
//       </div>

     

    
//     </div>
//   );
// };

// // Example usage with the data structure from the response
// export default ProductJourneyDetails;


import React from 'react';
import { Package, Calendar, MapPin, FileText, User, CheckCircle, XCircle } from 'lucide-react';

interface BatchDetail {
  batchNo: string;
  uniqueCode?: string;
  quantity: number;
  mfgDate: string;
  expDate: string;
  daysUntilExpiry?: number;
  poNumber?: string;
  prNumber?: string;
  qcNumber?: string;
  invoiceNumber?: string;
  warehouseApprovalNumber?: string;
}

interface ProductJourneyProps {
  productJourney: {
    purchaseOrder?: {
      poNumber: string;
      poDate: string;
      supplier: {
        name: string;
      };
    };
    invoiceReceiving?: {
      invoiceNumber: string;
      invoiceDate: string;
      receivedDate: string;
      receivedBy: {
        name: string;
      };
      receivedQty: number;
    };
    qualityControl?: {
      qcNumber: string;
      qcDate: string;
      qcBy: {
        name: string;
      };
      qcStatus: string;
      qcPassedQty: number;
      qcFailedQty: number;
    };
    warehouseApproval?: {
      warehouseApprovalNumber: string;
      warehouseApprovedQty: number;
      storageLocation?: {
        zone?: string;
        rack?: string;
        shelf?: string;
        bin?: string;
      };
    };
    currentLocation?: {
      zone?: string;
      rack?: string;
      shelf?: string;
      bin?: string;
    };
    utilization?: any[];
    stockMovements?: Array<{
      movementType: string;
      quantity: number;
      reason: string;
      remarks?: string;
      movementDate: string;
      movementBy: {
        name: string;
      };
      referenceType: string;
      referenceNumber: string;
    }>;
  };
  productName: string;
  productCode: string;
  batchNo: string;
  uniqueCode?: string;
  mfgDate: string;
  expDate: string;
  daysUntilExpiry?: number;
  currentStock: number;
  batchDetails?: BatchDetail[];
  // For splitting quantities into individual rows
  splitByQuantity?: boolean;
}

const ProductJourneyDetails: React.FC<ProductJourneyProps> = ({
  productJourney,
  productName,
  productCode,
  batchNo,
  uniqueCode,
  mfgDate,
  expDate,
  daysUntilExpiry,
  currentStock,
  batchDetails,
  splitByQuantity = true
}) => {
  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  };

  const formatDateTime = (dateString: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getExpiryStatus = (days?: number) => {
    if (days === undefined) return { text: 'N/A', color: 'text-gray-600' };
    if (days < 0) return { text: 'Expired', color: 'text-red-600' };
    if (days <= 30) return { text: `${days} days`, color: 'text-orange-600' };
    return { text: `${days} days`, color: 'text-gray-900' };
  };

  const getExpiryDateColor = (days?: number) => {
    if (days === undefined) return 'text-gray-600';
    if (days < 0) return 'text-red-600';
    if (days <= 30) return 'text-orange-600';
    return 'text-gray-600';
  };

  const getQCStatusBadge = (status: string) => {
    if (status === 'passed') {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
          <CheckCircle className="w-3 h-3 mr-1" />
          Passed
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
        <XCircle className="w-3 h-3 mr-1" />
        Failed
      </span>
    );
  };

  const formatLocation = (location?: { zone?: string; rack?: string; shelf?: string; bin?: string }) => {
    if (!location) return 'Not assigned';
    const parts = [];
    if (location.zone) parts.push(`Zone: ${location.zone}`);
    if (location.rack) parts.push(`Rack: ${location.rack}`);
    if (location.shelf) parts.push(`Shelf: ${location.shelf}`);
    if (location.bin) parts.push(`Bin: ${location.bin}`);
    return parts.length > 0 ? parts.join(', ') : 'Not assigned';
  };

  // Function to split batches by quantity (create one row per unit)
  const splitBatchesByQuantity = (batches: BatchDetail[]): BatchDetail[] => {
    const expandedBatches: BatchDetail[] = [];
    
    batches.forEach(batch => {
      // Create individual rows for each unit in the quantity
      for (let i = 0; i < batch.quantity; i++) {
        expandedBatches.push({
          ...batch,
          quantity: 1, // Each row represents 1 unit
          // Add unique identifier if needed (like UC-MUM-1001, UC-MUM-1002, etc.)
          uniqueCode: batch.uniqueCode 
            ? `${batch.uniqueCode.split('-').slice(0, -1).join('-')}-${String(1001 + expandedBatches.filter(b => b.batchNo === batch.batchNo).length).padStart(4, '0')}`
            : undefined
        });
      }
    });
    
    return expandedBatches;
  };

  // Prepare display batches
  let displayBatches: BatchDetail[];
  
  if (batchDetails && batchDetails.length > 0) {
    displayBatches = splitByQuantity ? splitBatchesByQuantity(batchDetails) : batchDetails;
  } else {
    // Create from single inventory record
    const singleBatch: BatchDetail = {
      batchNo,
      uniqueCode,
      quantity: currentStock,
      mfgDate,
      expDate,
      daysUntilExpiry,
      poNumber: productJourney.purchaseOrder?.poNumber,
      qcNumber: productJourney.qualityControl?.qcNumber,
      invoiceNumber: productJourney.invoiceReceiving?.invoiceNumber,
      warehouseApprovalNumber: productJourney.warehouseApproval?.warehouseApprovalNumber
    };
    
    displayBatches = splitByQuantity ? splitBatchesByQuantity([singleBatch]) : [singleBatch];
  }

  return (
    <div className="space-y-6">
      {/* Batch-wise Quantity Details */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center mb-6">
          <Package className="w-6 h-6 text-blue-600 mr-3" />
          <h3 className="text-xl font-semibold text-gray-900">Batch-wise Quantity Details</h3>
          <span className="ml-auto text-sm text-gray-500">
            Total Rows: {displayBatches.length}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                  PRODUCT NAME
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                  BATCH NO / UNIQUE CODE
                </th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-900">
                  QUANTITY
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                  MFG / EXP DATE
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                  PRODUCT LIFE
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                  PO NUMBER
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                  PR NUMBER
                </th>
              </tr>
            </thead>
            <tbody>
              {displayBatches.map((batch, index) => {
                const batchExpiryStatus = getExpiryStatus(batch.daysUntilExpiry);
                return (
                  <tr key={index} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-4">
                      <div className="text-sm font-medium text-gray-900">{productName}</div>
                      <div className="text-xs text-gray-500 mt-1">{productCode}</div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="space-y-1">
                        <div className="bg-blue-50 text-blue-700 text-sm font-medium px-3 py-1 rounded">
                          {batch.batchNo}
                        </div>
                        {batch.uniqueCode && (
                          <div className="bg-purple-50 text-purple-700 text-sm font-medium px-3 py-1 rounded">
                            {batch.uniqueCode}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <div className="text-lg font-bold text-gray-900">{batch.quantity}</div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm">
                        <div className="text-gray-600 mb-1">
                          MFG: {formatDate(batch.mfgDate)}
                        </div>
                        <div className={`font-medium ${getExpiryDateColor(batch.daysUntilExpiry)}`}>
                          EXP: {formatDate(batch.expDate)}
                          {batch.daysUntilExpiry !== undefined && batch.daysUntilExpiry <= 30 && batch.daysUntilExpiry >= 0 && (
                            <span className="ml-1 text-xs">(Soon)</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className={`text-sm font-semibold ${batchExpiryStatus.color}`}>
                        {batchExpiryStatus.text}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      {batch.poNumber ? (
                        <div className="bg-green-50 text-green-700 text-sm font-medium px-3 py-1 rounded inline-block">
                          {batch.poNumber}
                        </div>
                      ) : (
                        <span className="text-gray-400 text-sm">N/A</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {batch.prNumber ? (
                        <div className="bg-purple-50 text-purple-700 text-sm font-medium px-3 py-1 rounded inline-block">
                          {batch.prNumber}
                        </div>
                      ) : (
                        <span className="text-gray-400 text-sm">N/A</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default ProductJourneyDetails;