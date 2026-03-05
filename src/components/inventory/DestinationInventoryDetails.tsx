// import React, { useEffect, useMemo, useState } from 'react';
// import { useLocation, useNavigate } from 'react-router-dom';
// import {
//   ArrowLeft,
//   ChevronDown,
//   ChevronRight,
//   Building2,
//   Warehouse,
//   Search
// } from 'lucide-react';
// import { inventoryAPI } from '../../services/inventoryAPI';
// import toast from 'react-hot-toast';

// interface BatchRow {
//   productId: string;
//   productName: string;
//   productCode: string;
//   hsn: string;
//   supplierName: string;

//   warehouseId: string;
//   warehouseName: string;

//   batchNo: string;
//   uniqueCode: string;

//   quantity: number;

//   mfgDate: string;
//   expDate: string;
//   expiryStatus: 'expired' | 'near_expiry' | 'good';
//   daysUntilExpiry: number;

//   poNumber: string;
//   prNumber: string;
// }

// const DestinationInventoryDetails: React.FC = () => {
//   const navigate = useNavigate();
//   const { search } = useLocation();
//   const params = new URLSearchParams(search);

//   const branchId = params.get('branchId')!;
//   const initialWarehouseId = params.get('warehouseId') || '';

//   const [loading, setLoading] = useState(true);
//   const [rows, setRows] = useState<BatchRow[]>([]);
//   const [expandedPRs, setExpandedPRs] = useState<Set<string>>(new Set());

//   // Filters
//   const [warehouseFilter, setWarehouseFilter] = useState(initialWarehouseId);
//   const [productFilter, setProductFilter] = useState('');
//   const [principalFilter, setPrincipalFilter] = useState('');
//   const [searchText, setSearchText] = useState('');

//   // Load data
//   useEffect(() => {
//     const load = async () => {
//       try {
//         setLoading(true);

//         /**
//          * IMPORTANT:
//          * This API should return inventory records (product/batch/PR level)
//          * We flatten it here for UI consumption.
//          */
//         const res = await inventoryAPI.getInventoryRecords({
//           branchId,
//           warehouse: warehouseFilter || undefined,
//           limit: 500
//         });

//         const items = res.data.inventoryItems || [];

//         const flat: BatchRow[] = items.map((item: any) => ({
//           productId: item.product?._id,
//           productName: item.productName,
//           productCode: item.productCode,
//           hsn: item.hsn,
//           supplierName: item.principal?.name || 'N/A',

//           warehouseId: item.warehouse?._id || 'BRANCH',
//           warehouseName: item.warehouse?.name || 'Branch Storage',

//           batchNo: item.batchNo,
//           uniqueCode: item.uniqueCode,

//           quantity: item.currentStock,

//           mfgDate: item.mfgDate,
//           expDate: item.expDate,
//           expiryStatus: item.expiryStatus,
//           daysUntilExpiry: item.daysUntilExpiry,

//           poNumber: item.poNumber,
//           prNumber: item.prNumber
//         }));

//         setRows(flat);
//       } catch (e) {
//         toast.error('Failed to load destination inventory');
//       } finally {
//         setLoading(false);
//       }
//     };

//     load();
//   }, [branchId, warehouseFilter]);

//   // Derived filters
//   const warehouses = useMemo(
//     () =>
//       Array.from(
//         new Map(
//           rows.map(r => [r.warehouseId, r.warehouseName])
//         ).entries()
//       ),
//     [rows]
//   );

//   const products = useMemo(
//     () => Array.from(new Set(rows.map(r => r.productName))),
//     [rows]
//   );

//   const principals = useMemo(
//     () => Array.from(new Set(rows.map(r => r.supplierName))),
//     [rows]
//   );

//   const filteredRows = useMemo(() => {
//     return rows.filter(r => {
//       if (warehouseFilter && r.warehouseId !== warehouseFilter) return false;
//       if (productFilter && r.productName !== productFilter) return false;
//       if (principalFilter && r.supplierName !== principalFilter) return false;

//       if (searchText) {
//         const s = searchText.toLowerCase();
//         return (
//           r.productName.toLowerCase().includes(s) ||
//           r.batchNo.toLowerCase().includes(s) ||
//           r.uniqueCode.toLowerCase().includes(s) ||
//           r.poNumber.toLowerCase().includes(s) ||
//           r.prNumber.toLowerCase().includes(s)
//         );
//       }

//       return true;
//     });
//   }, [rows, warehouseFilter, productFilter, principalFilter, searchText]);

//   // Group by PR for expandable view
//   const groupedByPR = useMemo(() => {
//     const map = new Map<string, BatchRow[]>();
//     filteredRows.forEach(r => {
//       if (!map.has(r.prNumber)) map.set(r.prNumber, []);
//       map.get(r.prNumber)!.push(r);
//     });
//     return Array.from(map.entries());
//   }, [filteredRows]);

//   const filteredItems = inventory
//   .filter(i => !selectedWarehouse || i.warehouse?._id === selectedWarehouse)
//   .filter(i => !selectedProduct || i.productId === selectedProduct)
//   .filter(i => !selectedPrincipal || i.principalId === selectedPrincipal)
//   .filter(i =>
//     search === ''
//       ? true
//       : [
//           i.productName,
//           i.productCode,
//           i.batchNo,
//           i.poNumber,
//           i.prNumber
//         ]
//           .join(' ')
//           .toLowerCase()
//           .includes(search.toLowerCase())
//   );


//   return (
//     <div className="space-y-6 p-6">
//       {/* HEADER */}
//       <div className="flex items-center justify-between">
//         <div className="flex items-center gap-3">
//           <button onClick={() => navigate(-1)}>
//             <ArrowLeft />
//           </button>
//           <h1 className="text-xl font-semibold">
//             Destination Inventory Details
//           </h1>
//         </div>
//       </div>

//       {/* FILTER BAR */}
//       <div className="bg-white p-4 rounded border grid grid-cols-1 md:grid-cols-5 gap-3">
//         <select
//           value={warehouseFilter}
//           onChange={e => setWarehouseFilter(e.target.value)}
//           className="border p-2 rounded"
//         >
//           <option value="">All Warehouses</option>
//           {warehouses.map(([id, name]) => (
//             <option key={id} value={id}>
//               {name}
//             </option>
//           ))}
//         </select>

//         <select
//           value={productFilter}
//           onChange={e => setProductFilter(e.target.value)}
//           className="border p-2 rounded"
//         >
//           <option value="">All Products</option>
//           {products.map(p => (
//             <option key={p} value={p}>
//               {p}
//             </option>
//           ))}
//         </select>

//         <select
//           value={principalFilter}
//           onChange={e => setPrincipalFilter(e.target.value)}
//           className="border p-2 rounded"
//         >
//           <option value="">All Principals</option>
//           {principals.map(p => (
//             <option key={p} value={p}>
//               {p}
//             </option>
//           ))}
//         </select>

//         <div className="col-span-2 relative">
//           <Search className="absolute left-2 top-2.5 w-4 h-4 text-gray-400" />
//           <input
//             className="border p-2 pl-8 rounded w-full"
//             placeholder="Search batch / unique / PO / PR"
//             value={searchText}
//             onChange={e => setSearchText(e.target.value)}
//           />
//         </div>
//       </div>

//       {/* TABLE */}
//       <div className="bg-white border rounded overflow-x-auto">
//         <table className="min-w-full text-sm">
//           <thead className="bg-gray-50">
//             <tr>
//               <th />
//               <th>Product</th>
//               <th>Batch / Unique</th>
//               <th>Qty</th>
//               <th>MFG / EXP</th>
//               <th>Life</th>
//               <th>PO</th>
//               <th>PR</th>
//             </tr>
//           </thead>

//         <tbody className="divide-y">
//   {filteredItems.map(item => (
//     <tr key={`${item._id}-${item.batchNo}`}>
//       {/* PRODUCT */}
//       <td className="px-4 py-3">
//         <div className="font-medium">{item.productName}</div>
//         <div className="text-xs text-gray-500">
//           {item.productCode}
//         </div>
//       </td>

//       {/* BATCH */}
//       <td className="px-4 py-3">
//         <div className="inline-block px-2 py-1 rounded bg-blue-100 text-blue-700 text-xs">
//           {item.batchNo}
//         </div>
//         {item.uniqueCode && (
//           <div className="mt-1 text-xs text-gray-500">
//             {item.uniqueCode}
//           </div>
//         )}
//       </td>

//       {/* WAREHOUSE */}
//       <td className="px-4 py-3 text-sm">
//         {item.warehouse?.name || 'Branch'}
//       </td>

//       {/* QTY */}
//       <td className="px-4 py-3 font-semibold">
//         {item.currentStock}
//       </td>

//       {/* EXPIRY */}
//       <td className="px-4 py-3">
//         <div>{formatDate(item.expDate)}</div>
//         <div className="text-xs text-orange-600">
//           {item.daysUntilExpiry} days
//         </div>
//       </td>

//       {/* PO */}
//       <td className="px-4 py-3">
//         <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded">
//           {item.poNumber}
//         </span>
//       </td>

//       {/* PR */}
//       <td className="px-4 py-3">
//         <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded">
//           {item.prNumber}
//         </span>
//       </td>

//       {/* ACTION */}
//       <td className="px-4 py-3">
//         <button
//           onClick={() => navigate(`/inventory/product/${item._id}`)}
//           className="text-blue-600 hover:underline text-sm"
//         >
//           View
//         </button>
//       </td>
//     </tr>
//   ))}
// </tbody>

//         </table>
//       </div>
//     </div>
//   );
// };

// export default DestinationInventoryDetails;
import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
 import { inventoryAPI } from '../../services/inventoryAPI';
import toast from 'react-hot-toast';
import {
  Eye,
  Edit,
  History,
  Truck,
  ShoppingCart,
  ArrowLeft,
   Building2,
    Warehouse,
     Search,
     AlertTriangle,
     Clock,
     TrendingUp,
     Package,
     Archive,
     PackageX
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

interface BatchRow {
  id: string;
  productName: string;
  productCode: string;
  supplierName: string;

  warehouseId: string;
  warehouseName: string;

  batchNo: string;
  uniqueCode?: string;

  quantity: number;

  expDate: string;
  daysUntilExpiry: number;

  poNumber: string;
  prNumber: string;
}

const DestinationInventoryDetails: React.FC = () => {
    const { hasPermission } = useAuthStore();
  
  const navigate = useNavigate();
  const { search } = useLocation();
  const params = new URLSearchParams(search);

  const branchId = params.get('branchId');
  const initialWarehouseId = params.get('warehouseId') || '';

  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<BatchRow[]>([]);

  // Filters
  const [warehouseFilter, setWarehouseFilter] = useState(initialWarehouseId);
  const [productFilter, setProductFilter] = useState('');
  const [principalFilter, setPrincipalFilter] = useState('');
  const [searchText, setSearchText] = useState('');

  /* ---------------- LOAD DATA ---------------- */
  useEffect(() => {
    if (!branchId) return;

    const load = async () => {
      try {
        setLoading(true);

        const res = await inventoryAPI.getInventoryRecords({
          branchId,
          warehouse: warehouseFilter || undefined,
          limit: 500
        });

   console.log('getInventoryRecords', res);
 
        const items = res?.data?.inventoryItems || [];
        items.forEach(i => {
  console.log('HAS productJourney?', i.productJourney);
});


        const flat: BatchRow[] = items.map((item: any) => ({
          id: item._id,
          productName: item.productName,
          productCode: item.productCode,
          supplierName: item.productHistory.purchaseOrder.supplierName ,

          warehouseId: item.warehouse?._id || 'BRANCH',
          warehouseName: item.warehouse?.name || 'Branch Storage',

          batchNo: item.batchNo,
          uniqueCode: item.uniqueCode,

          quantity: item.currentStock,

          expDate: item.expDate,
          daysUntilExpiry: item.daysUntilExpiry,

          prNumber: item.productHistory.invoiceReceiving.invoiceNumber,
          poNumber: item.productHistory.purchaseOrder.poNumber,
          qcNumber: item.productHistory.qualityControl.qcNumber,
          warehouseApprovalNumber: item.productHistory.warehouseApproval.warehouseApprovalNumber
        }));

        setRows(flat);
      } catch {
        toast.error('Failed to load destination inventory');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [branchId, warehouseFilter]);


  /* ---------------- FILTER OPTIONS ---------------- */
  const warehouses = useMemo(
    () =>
      Array.from(
        new Map(rows.map(r => [r.warehouseId, r.warehouseName])).entries()
      ),
    [rows]
  );

  const products = useMemo(
    () => Array.from(new Set(rows.map(r => r.productName))),
    [rows]
  );

  const principals = useMemo(
    () => Array.from(new Set(rows.map(r => r.supplierName,
       ))),
    [rows]
  );

  /* ---------------- FILTERED ROWS ---------------- */
  const filteredRows = useMemo(() => {
    return rows.filter(r => {
      if (warehouseFilter && r.warehouseId !== warehouseFilter) return false;
      if (productFilter && r.productName !== productFilter) return false;
      if (principalFilter && r.supplierName !== principalFilter) return false;

      if (searchText) {
        const s = searchText.toLowerCase();
        return (
          r.productName.toLowerCase().includes(s) ||
          r.productCode.toLowerCase().includes(s) ||
          r.batchNo.toLowerCase().includes(s) ||
          r.poNumber.toLowerCase().includes(s) ||
          r.prNumber.toLowerCase().includes(s)
        );
      }
      return true;
    });
  }, [rows, warehouseFilter, productFilter, principalFilter, searchText]);
console.log('RAW ITEM', filteredRows);

  /* ---------------- UI ---------------- */
  return (
    <div className="space-y-6 p-6">
      {/* HEADER */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)}>
          <ArrowLeft />
        </button>
        <h1 className="text-xl font-semibold">
          Destination Inventory Details
        </h1>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-6 gap-6">
  {/* Total Products */}
  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
    <div className="flex items-center">
      <Package className="w-8 h-8 text-blue-600" />
      <div className="ml-4">
        <div className="text-2xl font-bold text-gray-600">
          {new Set(rows.map(r => r.productCode)).size}
        </div>
        <div className="text-sm text-gray-600">Products</div>
      </div>
    </div>
  </div>

  {/* Total Batches */}
  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
    <div className="flex items-center">
      <Archive className="w-8 h-8 text-purple-600" />
      <div className="ml-4">
        <div className="text-2xl font-bold text-gray-600">
          {rows.length}
        </div>
        <div className="text-sm text-gray-600">Batches</div>
      </div>
    </div>
  </div>

  {/* Total Stock */}
  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
    <div className="flex items-center">
      <TrendingUp className="w-8 h-8 text-green-600" />
      <div className="ml-4">
        <div className="text-2xl font-bold text-gray-600">
          {rows.reduce((sum, r) => sum + r.quantity, 0)}
        </div>
        <div className="text-sm text-gray-600">Total Stock</div>
      </div>
    </div>
  </div>

  {/* Warehouses */}
  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
    <div className="flex items-center">
      <Warehouse className="w-8 h-8 text-indigo-600" />
      <div className="ml-4">
        <div className="text-2xl font-bold text-gray-600">
          {new Set(rows.map(r => r.warehouseId)).size}
        </div>
        <div className="text-sm text-gray-600">Warehouses</div>
      </div>
    </div>
  </div>

  {/* Near Expiry */}
  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
    <div className="flex items-center">
      <Clock className="w-8 h-8 text-yellow-600" />
      <div className="ml-4">
        <div className="text-2xl font-bold text-gray-600">
          {rows.filter(
            r => r.daysUntilExpiry > 0 && r.daysUntilExpiry <= 30
          ).length}
        </div>
        <div className="text-sm text-gray-600">Near Expiry</div>
      </div>
    </div>
  </div>

  {/* Expired */}
  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
    <div className="flex items-center">
      <AlertTriangle className="w-8 h-8 text-red-600" />
      <div className="ml-4">
        <div className="text-2xl font-bold text-gray-600">
          {rows.filter(r => r.daysUntilExpiry <= 0).length}
        </div>
        <div className="text-sm text-gray-600">Expired</div>
      </div>
    </div>
  </div>
</div>


      {/* FILTER BAR */}
      <div className="bg-white p-4 rounded border grid grid-cols-1 md:grid-cols-5 gap-3">
        <select
          value={warehouseFilter}
          onChange={e => setWarehouseFilter(e.target.value)}
          className="border p-2 rounded"
        >
          <option value="">All Warehouses</option>
          {warehouses.map(([id, name]) => (
            <option key={id} value={id}>{name}</option>
          ))}
        </select>

        <select
          value={productFilter}
          onChange={e => setProductFilter(e.target.value)}
          className="border p-2 rounded"
        >
          <option value="">All Products</option>
          {products.map(p => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>

        <select
          value={principalFilter}
          onChange={e => setPrincipalFilter(e.target.value)}
          className="border p-2 rounded"
        >
          <option value="">All Principals</option>
          {principals.map(p => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>

        <div className="col-span-2 relative">
          <Search className="absolute left-2 top-2.5 w-4 h-4 text-gray-400" />
          <input
            className="border p-2 pl-8 rounded w-full"
            placeholder="Search product / batch / PO / PR"
            value={searchText}
            onChange={e => setSearchText(e.target.value)}
          />
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white border rounded overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-3 text-left">Product</th>
              <th className="p-3 text-left">Batch</th>
              <th className="p-3 text-left">Warehouse</th>
              <th className="p-3 text-left">Qty</th>
              <th className="p-3 text-left">Expiry</th>
              <th className="p-3 text-left">PO/PR</th>
              <th className="p-3 text-left">WA/QC</th>
              <th className="p-3 text-left">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y">
             {!loading && filteredRows.length === 0 && (
    <tr>
      <td colSpan={8} className="p-10 text-center">
        <div className="flex flex-col items-center gap-2 text-gray-500">
          <PackageX className="w-10 h-10 text-gray-400" />
          <div className="text-sm font-medium">
            No products found
          </div>
          <div className="text-xs text-gray-400">
            No inventory available for the selected filters
          </div>
        </div>
      </td>
    </tr>
  )}
            {!loading && filteredRows.map(item => (

              <tr key={item.id}>
                <td className="p-3">
                  <div className="font-medium">{item.productName}</div>
                  <div className="text-xs text-gray-500">{item.productCode}</div>
                </td>

                <td className="p-3">
                  <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">
                    {item.batchNo}
                  </span>
                  {item.uniqueCode && (
                    <div className="text-xs text-gray-500 mt-1">
                      {item.uniqueCode}
                    </div>
                  )}
                </td>

                <td className="p-3">{item.warehouseName}</td>
                <td className="p-3 font-semibold">{item.quantity}</td>

                <td className="p-3">
                  {item.daysUntilExpiry} days
                </td>

<td className="p-3">
  <div className="space-y-1">
    {item.poNumber && (
      <div className="inline-flex items-center px-2 py-0.5 rounded bg-green-100 text-green-700 text-xs font-medium">
        PO: {item.poNumber}
      </div>
    )}

    {item.prNumber && (
      <div className="inline-flex items-center px-2 py-0.5 rounded bg-blue-100 text-blue-700 text-xs font-medium">
        PR: {item.prNumber}
      </div>
    )}

    {!item.poNumber && !item.prNumber && (
      <span className="text-xs text-gray-400">—</span>
    )}
  </div>
</td>
<td >
  <div className="space-y-1">
    {item.warehouseApprovalNumber && (
      <div className="inline-flex items-center px-2 py-0.5 rounded bg-purple-100 text-purple-700 text-xs font-medium">
        WA: {item.warehouseApprovalNumber}
      </div>
    )}

    {item.qcNumber && (
      <div className="inline-flex items-center px-2 py-0.5 rounded bg-orange-100 text-orange-700 text-xs font-medium">
        QC: {item.qcNumber}
      </div>
    )}

    {!item.prNumber && !item.qcNumber && (
      <span className="text-xs text-gray-400">—</span>
    )}
  </div>
</td>

 <td className="p-3 whitespace-nowrap text-sm font-medium">
  <div className="flex items-center space-x-2">
    {/* VIEW */}
    <button
      onClick={() => navigate(`/inventory/${item.id}`)}
      className="text-blue-600 hover:text-blue-900 p-1 rounded hover:bg-blue-50 transition-colors"
      title="View Inventory"
    >
      <Eye className="w-4 h-4" />
    </button>

    {/* HISTORY */}
    <button
      onClick={() => navigate(`/inventory/${item.id}/history`)}
      className="text-green-600 hover:text-green-900 p-1 rounded hover:bg-green-50 transition-colors"
      title="View History"
    >
      <History className="w-4 h-4" />
    </button>

    {/* ADJUST */}
    {hasPermission('inventory', 'stock_adjust') && (
      <button
        onClick={() => navigate(`/inventory/${item.id}/adjust`)}
        className="text-purple-600 hover:text-purple-900 p-1 rounded hover:bg-purple-50 transition-colors"
        title="Stock Adjustment"
      >
        <Edit className="w-4 h-4" />
      </button>
    )}

    {/* TRANSFER */}
    {hasPermission('inventory', 'stock_transfer') && (
      <button
        onClick={() => navigate(`/inventory/${item.id}/transfer`)}
        className="text-orange-600 hover:text-orange-900 p-1 rounded hover:bg-orange-50 transition-colors"
        title="Transfer Stock"
      >
        <Truck className="w-4 h-4" />
      </button>
    )}

    {/* RESERVE */}
    {hasPermission('inventory', 'stock_reserve') && (
      <button
        onClick={() => navigate(`/inventory/${item.id}/reserve`)}
        className="text-yellow-600 hover:text-yellow-900 p-1 rounded hover:bg-yellow-50 transition-colors"
        title="Reserve Stock"
      >
        <ShoppingCart className="w-4 h-4" />
      </button>
    )}
  </div>
</td>


              </tr>
            ))}

            {!loading && filteredRows.length === 0 && (
              <tr>
                <td colSpan={8} className="p-6 text-center text-gray-500">
                  No records found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DestinationInventoryDetails;
