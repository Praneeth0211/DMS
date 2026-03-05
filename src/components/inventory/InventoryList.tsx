// import React, { useState, useEffect } from 'react';
// import { useNavigate } from 'react-router-dom';
// import {
//   Package,
//   Search,
//   Filter,
//   Download,
//   Plus,
//   Eye,
//   Edit,
//   History,
//   AlertTriangle,
//   TrendingUp,
//   TrendingDown,
//   BarChart3,
//   RefreshCw,
//   CheckCircle,
//   XCircle,
//   Clock,
//   Truck,
//   ShoppingCart,
//   Archive,
//   ArrowUpDown,
//   Building2,
//   Warehouse
// } from 'lucide-react';
// import { motion } from 'framer-motion';
// import { inventoryAPI, InventoryRecord, InventoryFilters } from '../../services/inventoryAPI';
// import { useAuthStore } from '../../store/authStore';
// import { usePermissions } from '../../hooks/usePermissions';
// import toast from 'react-hot-toast';

// // Extend the InventoryFilters interface to include branchId
// interface ExtendedInventoryFilters extends InventoryFilters {
//   branchId?: string;
// }

// // Helper to map backend "active" status to UI card types
// const getCardTypeFromHistory = (item: InventoryRecord) => {
//   // 1. If utilization exists → outward
//   if (item.productHistory.utilization && item.productHistory.utilization.length > 0) {
//     return 'outward';
//   }

//   // 2. If QC failed → damaged
//   if (item.productHistory.qualityControl?.qcStatus === 'failed') {
//     return 'damaged';
//   }

//   // 3. If reservedStock > 0 → reserved
//   if (item.reservedStock > 0) {
//     return 'reserved';
//   }

//   // 4. If has WA but no utilization → available
//   if (item.productHistory.warehouseApproval) {
//     return 'available';
//   }

//   // 5. If has PR but no WA → transit
//   if (item.productHistory.invoiceReceiving && !item.productHistory.warehouseApproval) {
//     return 'transit';
//   }

//   // 6. Near expiry or expired
//   if (item.expiryStatus === 'expired') {
//     return 'expired';
//   }
//   if (item.expiryStatus === 'near_expiry') {
//     return 'parking'; // or 'near_expiry' if you have that status
//   }

//   // Fallback
//   return 'available';
// };

// const InventoryList: React.FC = () => {
//   const navigate = useNavigate();
//   const { hasPermission } = useAuthStore();
//   const { canAccessModule } = usePermissions();

//   // Check if user can access inventory module
//   if (!canAccessModule('inventory')) {
//     return (
//       <div className="min-h-screen bg-gray-50 flex items-center justify-center">
//         <div className="text-center">
//           <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
//           <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
//           <p className="text-gray-600">You don't have permission to access Inventory Management.</p>
//         </div>
//       </div>
//     );
//   }

//   const [loading, setLoading] = useState(true);
//   const [inventory, setInventory] = useState<InventoryRecord[]>([]);
//   const [totalCount, setTotalCount] = useState(0);
//   const [currentPage, setCurrentPage] = useState(1);
//   const [totalPages, setTotalPages] = useState(1);
//   const [branches, setBranches] = useState<{ _id: string; name: string }[]>([]);
//   const [selectedBranch, setSelectedBranch] = useState<string>('');

//   // Filters and search
//   const [filters, setFilters] = useState<InventoryFilters>({
//     page: 1,
//     limit: 20,
//     search: '',
//     warehouse: '',
//     stockStatus: '',
//     expiryStatus: '',
//     sortBy: 'productName',
//     sortOrder: 'asc'
//   });

//   // Add this useEffect
//   useEffect(() => {
//     setBranches([
//       { _id: "693917f9ed7ae8aad6e46fed", name: "Mumbai Branch" },
//       { _id: "branch2", name: "Delhi Branch" },
//     ]);
//   }, []);

//   // Load inventory data
//   const loadInventoryData = async () => {
//     try {
//       setLoading(true);
      
//       // Include branchId in request parameters
//       const requestParams: ExtendedInventoryFilters = {
//         ...filters,
//         branchId: selectedBranch || undefined
//       };

//       const response = await inventoryAPI.getInventoryRecords(requestParams);
// console.log("response",response);

//       // Handle the response structure
//       if (response && response.data && response.data.inventoryItems) {
//         const inventoryItems = response.data.inventoryItems;
//         const totalCount = response.data.totalCount || inventoryItems.length;
//         const currentPage = response.data.currentPage || filters.page || 1;
//         const totalPages = response.data.totalPages || Math.ceil(totalCount / (filters.limit || 20));

//         setInventory(inventoryItems);
//         setTotalCount(totalCount);
//         setCurrentPage(currentPage);
//         setTotalPages(totalPages);
//       } else if (response && Array.isArray(response)) {
//         setInventory(response);
//         setTotalCount(response.length);
//         setCurrentPage(1);
//         setTotalPages(1);
//       } else {
//         setInventory([]);
//         setTotalCount(0);
//         setCurrentPage(1);
//         setTotalPages(1);
//       }
//     } catch (error: any) {
//       console.error('Error loading inventory:', error);
//       let errorMessage = 'Failed to load inventory data';
//       if (error.response?.status === 400) {
//         errorMessage = `Bad request: ${error.response?.data?.message || 'Invalid parameters'}`;
//       } else if (error.response?.status === 401) {
//         errorMessage = 'Authentication required - please login again';
//       } else if (error.response?.status === 403) {
//         errorMessage = 'Access denied - insufficient permissions';
//       } else if (error.response?.status === 404) {
//         errorMessage = 'Inventory endpoint not found';
//       } else if (error.response?.status >= 500) {
//         errorMessage = 'Server error - please try again later';
//       } else if (!error.response) {
//         errorMessage = 'Network error - check your connection';
//       }

//       toast.error(errorMessage);
//       setInventory([]);
//       setTotalCount(0);
//       setCurrentPage(1);
//       setTotalPages(1);
//     } finally {
//       setLoading(false);
//     }
//   };

//   // Handle filter changes
//   const handleFilterChange = (key: keyof InventoryFilters, value: any) => {
//     setFilters(prev => ({
//       ...prev,
//       [key]: value,
//       page: key !== 'page' ? 1 : value
//     }));
//   };

//   // Handle branch change
//   const handleBranchChange = (branchId: string) => {
//     setSelectedBranch(branchId);
//     setFilters(prev => ({ ...prev, page: 1 })); // Reset to page 1
//   };

//   // Handle sorting
//   const handleSort = (sortBy: string) => {
//     const newSortOrder = filters.sortBy === sortBy && filters.sortOrder === 'asc' ? 'desc' : 'asc';
//     setFilters(prev => ({
//       ...prev,
//       sortBy,
//       sortOrder: newSortOrder
//     }));
//   };

//   // Status styling
//   const getStatusColor = (status: string) => {
//     switch (status) {
//       case 'available': return 'bg-green-100 text-green-800';
//       case 'reserved': return 'bg-yellow-100 text-yellow-800';
//       case 'outward': return 'bg-purple-100 text-purple-800';
//       case 'transit': return 'bg-indigo-100 text-indigo-800';
//       case 'parking': return 'bg-cyan-100 text-cyan-800';
//       case 'expired': return 'bg-red-100 text-red-800';
//       case 'returned': return 'bg-orange-100 text-orange-800';
//       case 'adjustment': return 'bg-teal-100 text-teal-800';
//       case 'damaged': return 'bg-pink-100 text-pink-800';
//       default: return 'bg-gray-100 text-gray-800';
//     }
//   };

//   const getStatusIcon = (status: string) => {
//     switch (status) {
//       case 'available': return <CheckCircle className="w-4 h-4" />;
//       case 'reserved': return <Clock className="w-4 h-4" />;
//       case 'outward': return <TrendingUp className="w-4 h-4" />;
//       case 'transit': return <Truck className="w-4 h-4" />;
//       case 'parking': return <Archive className="w-4 h-4" />;
//       case 'expired': return <XCircle className="w-4 h-4" />;
//       case 'returned': return <RefreshCw className="w-4 h-4" />;
//       case 'adjustment': return <Edit className="w-4 h-4" />;
//       case 'damaged': return <AlertTriangle className="w-4 h-4" />;
//       default: return <Package className="w-4 h-4" />;
//     }
//   };

//   // Expiry status styling
//   const getExpiryStatusColor = (status?: string) => {
//     switch (status) {
//       case 'expired': return 'text-red-600';
//       case 'near_expiry': return 'text-orange-600';
//       case 'expiring_soon': return 'text-yellow-600';
//       case 'good': return 'text-green-600';
//       default: return 'text-gray-600';
//     }
//   };

//   // Utility functions
//   const formatDate = (dateString: string | Date | null) => {
//     if (!dateString) return 'N/A';
//     return new Date(dateString).toLocaleDateString('en-US', {
//       year: 'numeric',
//       month: 'short',
//       day: 'numeric'
//     });
//   };

//   const formatCurrency = (amount: number) => {
//     return new Intl.NumberFormat('en-US', {
//       style: 'currency',
//       currency: 'USD'
//     }).format(amount);
//   };

//   // Re-fetch data when filters or branch change
//   useEffect(() => {
//     loadInventoryData();
//   }, [filters, selectedBranch]);

//   if (loading) {
//     return (
//       <div className="flex items-center justify-center h-64">
//         <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
//       </div>
//     );
//   }

//   return (
//     <div className="space-y-6">
//       {/* Header */}
//       <div className="flex justify-between items-start">
//         <div>
//           <h1 className="text-2xl font-bold text-gray-900">Inventory Management</h1>
//           <p className="text-gray-600 mt-1">Monitor and manage product inventory across all destinations</p>
//         </div>

//         <div className="flex space-x-3">
//           <button
//             onClick={loadInventoryData}
//             className="inline-flex items-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
//           >
//             <RefreshCw className="w-4 h-4 mr-2" />
//             Refresh
//           </button>
//           <button
//             onClick={() => navigate('/inventory/dashboard')}
//             className="inline-flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
//           >
//             <BarChart3 className="w-4 h-4 mr-2" />
//             Dashboard
//           </button>
//           <button
//             onClick={() => navigate('/inventory/alerts')}
//             className="inline-flex items-center px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
//           >
//             <AlertTriangle className="w-4 h-4 mr-2" />
//             Alerts
//           </button>
//           {hasPermission('inventory', 'view') && (
//             <button
//               onClick={() => {/* TODO: Export functionality */}}
//               className="inline-flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
//             >
//               <Download className="w-4 h-4 mr-2" />
//               Export
//             </button>
//           )}
//         </div>
//       </div>

//       {/* Filters and Search */}
//       <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
//         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
//           <div className="relative">
//             <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
//             <input
//               type="text"
//               placeholder="Search products..."
//               value={filters.search || ''}
//               onChange={(e) => handleFilterChange('search', e.target.value)}
//               className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
//             />
//           </div>

//           {/* Branch Filter */}
//           <select
//             value={selectedBranch}
//             onChange={(e) => handleBranchChange(e.target.value)}
//             className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
//           >
//             <option value="">All Branches</option>
//             {branches.map(branch => (
//               <option key={branch._id} value={branch._id}>{branch.name}</option>
//             ))}
//           </select>

//           {/* Warehouse Filter */}
//           <select
//             value={filters.warehouse || ''}
//             onChange={(e) => handleFilterChange('warehouse', e.target.value)}
//             className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
//           >
//             <option value="">All Warehouses</option>
//             {/* Will be populated based on selected branch */}
//           </select>

//           {/* Stock Status Filter */}
//           <select
//             value={filters.stockStatus || ''}
//             onChange={(e) => handleFilterChange('stockStatus', e.target.value)}
//             className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
//           >
//             <option value="">All Status</option>
//             <option value="available">Available</option>
//             <option value="reserved">Reserved</option>
//             <option value="outward">Outward</option>
//             <option value="transit">Transit</option>
//             <option value="parking">Parking</option>
//             <option value="expired">Expired</option>
//             <option value="returned">Returned</option>
//             <option value="adjustment">Adjustment</option>
//             <option value="damaged">Damaged</option>
//           </select>

//           {/* Expiry Status Filter */}
//           <select
//             value={filters.expiryStatus || ''}
//             onChange={(e) => handleFilterChange('expiryStatus', e.target.value)}
//             className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
//           >
//             <option value="">All Expiry Status</option>
//             <option value="good">Good</option>
//             <option value="expiring_soon">Expiring Soon</option>
//             <option value="near_expiry">Near Expiry</option>
//             <option value="expired">Expired</option>
//           </select>

//           {/* Sort Controls */}
//           <div className="flex items-center space-x-2">
//             <select
//               value={filters.sortBy || 'productName'}
//               onChange={(e) => handleFilterChange('sortBy', e.target.value)}
//               className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
//             >
//               <option value="productName">Sort by Name</option>
//               <option value="currentStock">Sort by Stock</option>
//               <option value="stockStatus">Sort by Status</option>
//               <option value="expDate">Sort by Expiry</option>
//               <option value="totalValue">Sort by Value</option>
//             </select>
//             <button
//               onClick={() => handleFilterChange('sortOrder', filters.sortOrder === 'asc' ? 'desc' : 'asc')}
//               className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
//             >
//               <ArrowUpDown className="w-4 h-4" />
//             </button>
//           </div>
//         </div>
//       </div>

//       {/* Inventory Table */}
//       <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
//         <div className="overflow-x-auto">
//           <table className="min-w-full divide-y divide-gray-200">
//             <thead className="bg-gray-50">
//               <tr>
//                 <th
//                   className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
//                   onClick={() => handleSort('productName')}
//                 >
//                   <div className="flex items-center">
//                     Product
//                     <ArrowUpDown className="w-3 h-3 ml-1" />
//                   </div>
//                 </th>
//                 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
//                   Destination
//                 </th>
//                 <th
//                   className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
//                   onClick={() => handleSort('currentStock')}
//                 >
//                   <div className="flex items-center">
//                     Stock Levels
//                     <ArrowUpDown className="w-3 h-3 ml-1" />
//                   </div>
//                 </th>
//                 <th
//                   className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
//                   onClick={() => handleSort('stockStatus')}
//                 >
//                   <div className="flex items-center">
//                     Status
//                     <ArrowUpDown className="w-3 h-3 ml-1" />
//                   </div>
//                 </th>
//                 <th
//                   className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
//                   onClick={() => handleSort('expDate')}
//                 >
//                   <div className="flex items-center">
//                     Expiry
//                     <ArrowUpDown className="w-3 h-3 ml-1" />
//                   </div>
//                 </th>
//                 <th
//                   className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
//                   onClick={() => handleSort('totalValue')}
//                 >
//                   <div className="flex items-center">
//                     Value
//                     <ArrowUpDown className="w-3 h-3 ml-1" />
//                   </div>
//                 </th>
//                 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
//                   Actions
//                 </th>
//               </tr>
//             </thead>
//             <tbody className="bg-white divide-y divide-gray-200">
//               {inventory.map((item, index) => (
//                 <motion.tr
//                   key={`${item._id}-${item.batchNo}-${item.uniqueCode || index}`}
//                   initial={{ opacity: 0 }}
//                   animate={{ opacity: 1 }}
//                   className="hover:bg-gray-50"
//                 >
//                   <td className="px-6 py-4 whitespace-nowrap">
//                     <div>
//                       <div className="text-sm font-medium text-gray-900">{item.productName}</div>
//                       <div className="text-sm text-gray-500">Code: {item.productCode}</div>
//                       <div className="text-sm text-gray-500">Batch: {item.batchNo}</div>
//                     </div>
//                   </td>
// <td className="px-6 py-4 whitespace-nowrap">
//   <div className="space-y-2">
//     {/* Branch */}
//     {item.destinationBranch?.name && (
//       <div className="grid grid-cols-[56px_1fr] items-center">
//         {/* Fixed column */}
//         <div className="flex items-center gap-1 text-xs text-gray-500">
//           <span className="w-6">BR</span>
//           <Building2 className="w-4 h-4 text-gray-400" />
//         </div>

//         {/* Text */}
//         <span className="text-sm text-gray-900">
//           {item.destinationBranch.name}
//         </span>
//       </div>
//     )}

//     {/* Warehouse */}
//     {typeof item.warehouse === "object" && item.warehouse?.name && (
//       <div className="grid grid-cols-[56px_1fr] items-center">
//         {/* Fixed column */}
//         <div className="flex items-center gap-1 text-xs text-gray-500">
//           <span className="w-6">WH</span>
//           <Warehouse className="w-4 h-4 text-gray-400" />
//         </div>

//         {/* Text */}
//         <span className="text-sm text-gray-600">
//           {item.warehouse.name}
//         </span>
//       </div>
//     )}
//   </div>
// </td>


//                   <td className="px-6 py-4 whitespace-nowrap">
//                     <div className="text-sm text-gray-900">
//                       <div>Current: <span className="font-medium">{item.currentStock}</span></div>
//                       <div>Available: <span className="font-medium text-green-600">{item.availableStock}</span></div>
//                       {item.reservedStock > 0 && (
//                         <div>Reserved: <span className="font-medium text-yellow-600">{item.reservedStock}</span></div>
//                       )}
//                     </div>
//                   </td>
//                   <td className="px-6 py-4 whitespace-nowrap">
//                     {(() => {
//                       const cardType = getCardTypeFromHistory(item);
//                       return (
//                         <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
//                           getStatusColor(cardType)
//                         }`}>
//                           {getStatusIcon(cardType)}
//                           <span className="ml-1 capitalize">{cardType}</span>
//                         </span>
//                       );
//                     })()}
//                   </td>
//                   <td className="px-6 py-4 whitespace-nowrap">
//                     <div className="text-sm">
//                       <div className="text-gray-900">{formatDate(item.expDate)}</div>
//                       {item.daysUntilExpiry !== undefined && item.daysUntilExpiry !== null && (
//                         <div className={`text-xs ${getExpiryStatusColor(item.expiryStatus)}`}>
//                           {item.daysUntilExpiry > 0
//                             ? `${item.daysUntilExpiry} days left`
//                             : item.daysUntilExpiry === 0
//                             ? 'Expires today'
//                             : `Expired ${Math.abs(item.daysUntilExpiry)} days ago`
//                           }
//                         </div>
//                       )}
//                       {item.expiryStatus === 'no_expiry' && (
//                         <div className="text-xs text-gray-500">No expiry</div>
//                       )}
//                     </div>
//                   </td>
//                   <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
//                     <div>
//                       <div className="font-medium">{formatCurrency(item.totalValue)}</div>
//                       <div className="text-xs text-gray-500">
//                         Unit: {formatCurrency(item.unitCost)}
//                       </div>
//                     </div>
//                   </td>
//                   <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
//                     <div className="flex items-center space-x-2">
//                       <button
//                         onClick={() => navigate(`/inventory/${item._id}`)}
//                         className="text-blue-600 hover:text-blue-900 p-1 rounded hover:bg-blue-50 transition-colors"
//                         title="View Details"
//                       >
//                         <Eye className="w-4 h-4" />
//                       </button>
//                       <button
//                         onClick={() => navigate(`/inventory/${item._id}/history`)}
//                         className="text-green-600 hover:text-green-900 p-1 rounded hover:bg-green-50 transition-colors"
//                         title="View History"
//                       >
//                         <History className="w-4 h-4" />
//                       </button>
//                       {hasPermission('inventory', 'stock_adjust') && (
//                         <button
//                           onClick={() => navigate(`/inventory/${item._id}/adjust`)}
//                           className="text-purple-600 hover:text-purple-900 p-1 rounded hover:bg-purple-50 transition-colors"
//                           title="Stock Adjustment"
//                         >
//                           <Edit className="w-4 h-4" />
//                         </button>
//                       )}
//                       {hasPermission('inventory', 'stock_transfer') && (
//                         <button
//                           onClick={() => navigate(`/inventory/${item._id}/transfer`)}
//                           className="text-orange-600 hover:text-orange-900 p-1 rounded hover:bg-orange-50 transition-colors"
//                           title="Transfer Stock"
//                         >
//                           <Truck className="w-4 h-4" />
//                         </button>
//                       )}
//                       {hasPermission('inventory', 'stock_reserve') && (
//                         <button
//                           onClick={() => navigate(`/inventory/${item._id}/reserve`)}
//                           className="text-yellow-600 hover:text-yellow-900 p-1 rounded hover:bg-yellow-50 transition-colors"
//                           title="Reserve Stock"
//                         >
//                           <ShoppingCart className="w-4 h-4" />
//                         </button>
//                       )}
//                     </div>
//                   </td>
//                 </motion.tr>
//               ))}
//             </tbody>
//           </table>
//         </div>

//         {/* Pagination */}
//         {totalPages > 1 && (
//           <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
//             <div className="flex-1 flex justify-between sm:hidden">
//               <button
//                 onClick={() => handleFilterChange('page', Math.max(1, currentPage - 1))}
//                 disabled={currentPage === 1}
//                 className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
//               >
//                 Previous
//               </button>
//               <button
//                 onClick={() => handleFilterChange('page', Math.min(totalPages, currentPage + 1))}
//                 disabled={currentPage === totalPages}
//                 className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
//               >
//                 Next
//               </button>
//             </div>
//             <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
//               <div>
//                 <p className="text-sm text-gray-700">
//                   Showing <span className="font-medium">{(currentPage - 1) * (filters.limit || 20) + 1}</span> to{' '}
//                   <span className="font-medium">
//                     {Math.min(currentPage * (filters.limit || 20), totalCount)}
//                   </span>{' '}
//                   of <span className="font-medium">{totalCount}</span> results
//                 </p>
//               </div>
//               <div>
//                 <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
//                   <button
//                     onClick={() => handleFilterChange('page', Math.max(1, currentPage - 1))}
//                     disabled={currentPage === 1}
//                     className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
//                   >
//                     Previous
//                   </button>
//                   {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
//                     const page = i + 1;
//                     return (
//                       <button
//                         key={`pagination-${page}`}
//                         onClick={() => handleFilterChange('page', page)}
//                         className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
//                           currentPage === page
//                             ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
//                             : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
//                         }`}
//                       >
//                         {page}
//                       </button>
//                     );
//                   })}
//                   <button
//                     onClick={() => handleFilterChange('page', Math.min(totalPages, currentPage + 1))}
//                     disabled={currentPage === totalPages}
//                     className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
//                   >
//                     Next
//                   </button>
//                 </nav>
//               </div>
//             </div>
//           </div>
//         )}
//       </div>

//       {inventory.length === 0 && !loading && (
//         <div className="text-center py-12">
//           <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
//           <h3 className="text-lg font-medium text-gray-900 mb-2">No inventory records found</h3>
//           <p className="text-gray-600">Try adjusting your search criteria or filters.</p>
//         </div>
//       )}
//     </div>
//   );
// };

// export default InventoryList;




import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  Search,
  Filter,
  Download,
  Plus,
  Eye,
  Edit,
  History,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  BarChart3,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  Truck,
  ShoppingCart,
  Archive,
  ArrowUpDown,
  Building2,
  Warehouse,
  DollarSign
} from 'lucide-react';
import { motion } from 'framer-motion';
import { inventoryAPI, InventoryRecord, InventoryFilters } from '../../services/inventoryAPI';
import { useAuthStore } from '../../store/authStore';
import { usePermissions } from '../../hooks/usePermissions';
import toast from 'react-hot-toast';

// Extend the InventoryFilters interface to include branchId
interface ExtendedInventoryFilters extends InventoryFilters {
  branchId?: string;
}

 

const InventoryList: React.FC = () => {
  const navigate = useNavigate();
  const { hasPermission } = useAuthStore();
  const { canAccessModule } = usePermissions();

  // Check if user can access inventory module
  if (!canAccessModule('inventory')) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to access Inventory Management.</p>
        </div>
      </div>
    );
  }

  const [loading, setLoading] = useState(true);
  const [inventory, setInventory] = useState<InventoryRecord[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [branches, setBranches] = useState<{ _id: string; name: string }[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string>('');

  // Filters and search
  const [filters, setFilters] = useState<InventoryFilters>({
    page: 1,
    limit: 20,
    search: '',
    warehouse: '',
    stockStatus: '',
    expiryStatus: '',
    sortBy: 'productName',
    sortOrder: 'asc'
  });

  // Add this useEffect

useEffect(() => {
  const loadBranches = async () => {
    try {
      const res = await inventoryAPI.getBranches();

      const list = res?.branches || res?.data || [];

      setBranches(
        list.map((b: any) => ({
          _id: b._id || b.id,
          name: b.name || b.branchName
        }))
      );
      console.log('branches list:',list);
      
    } catch (err) {
      console.error('Failed to load branches', err);
    }
  };

  loadBranches();
}, []);




  // Load inventory data
  const loadInventoryData = async () => {
    try {
      setLoading(true);
      
      // Include branchId in request parameters
    const requestParams = {
  ...filters,
  branchId: selectedBranch || undefined,
  page: 1,
  limit: selectedBranch ? 20 : 10000
};
console.log('Inventory request params:', requestParams);

      const response = await inventoryAPI.getInventoryRecords(requestParams);
console.log("response",response);

      // Handle the response structure
      if (response && response.data && response.data.inventoryItems) {
        const inventoryItems = response.data.inventoryItems;
        inventoryItems.forEach(i => {
  console.log({
    product: i.productName,
    expDate: i.expDate,
    daysUntilExpiry: i.daysUntilExpiry,
    expiryStatus: i.expiryStatus
  });
});

        const totalCount = response.data.totalCount || inventoryItems.length;
        const currentPage = response.data.currentPage || filters.page || 1;
        const totalPages = response.data.totalPages || Math.ceil(totalCount / (filters.limit || 20));

const aggregated = aggregateByBranch(inventoryItems);
setInventory(aggregated);
        setTotalCount(totalCount);
        setCurrentPage(currentPage);
        setTotalPages(totalPages);
        
      } else if (response && Array.isArray(response)) {
        setInventory(response);
        setTotalCount(response.length);
        setCurrentPage(1);
        setTotalPages(1);
      } else {
        setInventory([]);
        setTotalCount(0);
        setCurrentPage(1);
        setTotalPages(1);
      }
    } catch (error: any) {
      console.error('Error loading inventory:', error);
      let errorMessage = 'Failed to load inventory data';
      if (error.response?.status === 400) {
        errorMessage = `Bad request: ${error.response?.data?.message || 'Invalid parameters'}`;
      } else if (error.response?.status === 401) {
        errorMessage = 'Authentication required - please login again';
      } else if (error.response?.status === 403) {
        errorMessage = 'Access denied - insufficient permissions';
      } else if (error.response?.status === 404) {
        errorMessage = 'Inventory endpoint not found';
      } else if (error.response?.status >= 500) {
        errorMessage = 'Server error - please try again later';
      } else if (!error.response) {
        errorMessage = 'Network error - check your connection';
      }

      toast.error(errorMessage);
      setInventory([]);
      setTotalCount(0);
      setCurrentPage(1);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };
const aggregateByBranch = (items) => {
  const branchMap = new Map();

  items.forEach(item => {
    // 🚨 SAFETY CHECK (VERY IMPORTANT)
    if (!item.destinationBranch) return;

    const branchId =
      typeof item.destinationBranch === 'object'
        ? item.destinationBranch._id
        : item.destinationBranch;

    const branchName =
      typeof item.destinationBranch === 'object'
        ? item.destinationBranch.name
        : 'Unknown Branch';

    if (!branchId) return; // extra safety

    const warehouseId =
      typeof item.warehouse === 'object' && item.warehouse
        ? item.warehouse._id
        : 'BRANCH';

    const warehouseName =
      typeof item.warehouse === 'object' && item.warehouse
        ? item.warehouse.name
        : 'Branch Stock';

    // INIT BRANCH
    if (!branchMap.has(branchId)) {
      branchMap.set(branchId, {
        branchId,
        branchName,

        totalStock: 0,
        availableStock: 0,
        reservedStock: 0,
        totalValue: 0,

        expiredCount: 0,
        nearExpiryCount: 0,

        warehouses: new Map()
      });
    }

    const branch = branchMap.get(branchId);

    // ADD TO BRANCH TOTALS
    branch.totalStock += item.currentStock || 0;
    branch.availableStock += item.availableStock || 0;
    branch.reservedStock += item.reservedStock || 0;
    branch.totalValue += item.totalValue || 0;

  if (item.expiryStatus === 'expired') {
  branch.expiredCount += 1;
}

if (
  item.expiryStatus === 'near_expiry' ||
  item.expiryStatus === 'expiring_soon'
) {
  branch.nearExpiryCount += 1;
}

    // INIT WAREHOUSE
    if (!branch.warehouses.has(warehouseId)) {
      branch.warehouses.set(warehouseId, {
        warehouseId,
        warehouseName,
        totalStock: 0
      });
    }

    // ADD TO WAREHOUSE TOTAL
    branch.warehouses.get(warehouseId).totalStock += item.currentStock || 0;
  });

  // FINAL TRANSFORM
  return Array.from(branchMap.values()).map(branch => ({
    ...branch,
    warehouses: Array.from(branch.warehouses.values())
  }));
};


 


  // Handle filter changes
  const handleFilterChange = (key: keyof InventoryFilters, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: key !== 'page' ? 1 : value
    }));
  };

  // Handle branch change
  const handleBranchChange = (branchId: string) => {
    setSelectedBranch(branchId);
    setFilters(prev => ({ ...prev, page: 1 })); // Reset to page 1
  };

  // Handle sorting
  const handleSort = (sortBy: string) => {
    const newSortOrder = filters.sortBy === sortBy && filters.sortOrder === 'asc' ? 'desc' : 'asc';
    setFilters(prev => ({
      ...prev,
      sortBy,
      sortOrder: newSortOrder
    }));
  };

  // Status styling
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'bg-green-100 text-green-800';
      case 'reserved': return 'bg-yellow-100 text-yellow-800';
      case 'outward': return 'bg-purple-100 text-purple-800';
      case 'transit': return 'bg-indigo-100 text-indigo-800';
      case 'parking': return 'bg-cyan-100 text-cyan-800';
      case 'expired': return 'bg-red-100 text-red-800';
      case 'returned': return 'bg-orange-100 text-orange-800';
      case 'adjustment': return 'bg-teal-100 text-teal-800';
      case 'damaged': return 'bg-pink-100 text-pink-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'available': return <CheckCircle className="w-4 h-4" />;
      case 'reserved': return <Clock className="w-4 h-4" />;
      case 'outward': return <TrendingUp className="w-4 h-4" />;
      case 'transit': return <Truck className="w-4 h-4" />;
      case 'parking': return <Archive className="w-4 h-4" />;
      case 'expired': return <XCircle className="w-4 h-4" />;
      case 'returned': return <RefreshCw className="w-4 h-4" />;
      case 'adjustment': return <Edit className="w-4 h-4" />;
      case 'damaged': return <AlertTriangle className="w-4 h-4" />;
      default: return <Package className="w-4 h-4" />;
    }
  };

  // Expiry status styling
  const getExpiryStatusColor = (status?: string) => {
    switch (status) {
      case 'expired': return 'text-red-600';
      case 'near_expiry': return 'text-orange-600';
      case 'expiring_soon': return 'text-yellow-600';
      case 'good': return 'text-green-600';
      default: return 'text-gray-600';
    }
  };

  // Utility functions
  const formatDate = (dateString: string | Date | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  // Re-fetch data when filters or branch change
  useEffect(() => {
    loadInventoryData();
  }, [filters, selectedBranch]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory Management</h1>
          <p className="text-gray-600 mt-1">Monitor and manage product inventory across all destinations</p>
        </div>

        <div className="flex space-x-3">
          <button
            onClick={loadInventoryData}
            className="inline-flex items-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </button>
          <button
            onClick={() => navigate('/inventory/dashboard')}
            className="inline-flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            <BarChart3 className="w-4 h-4 mr-2" />
            Dashboard
          </button>
          <button
            onClick={() => navigate('/inventory/alerts')}
            className="inline-flex items-center px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
          >
            <AlertTriangle className="w-4 h-4 mr-2" />
            Alerts
          </button>
          {hasPermission('inventory', 'view') && (
            <button
              onClick={() => {/* TODO: Export functionality */}}
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Download className="w-4 h-4 mr-2" />
              Export
            </button>
          )}
        </div>
      </div>
<div className="grid grid-cols-1 md:grid-cols-5 gap-6">
  {/* Total Branches */}
  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
    <div className="flex items-center">
      <Building2 className="w-8 h-8 text-blue-600" />
      <div className="ml-4">
        <div className="text-2xl font-bold text-gray-600">
          {inventory.length}
        </div>
        <div className="text-sm text-gray-600">Total Branches</div>
      </div>
    </div>
  </div>

  {/* Total Warehouses */}
  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
    <div className="flex items-center">
      <Warehouse className="w-8 h-8 text-purple-600" />
      <div className="ml-4">
        <div className="text-2xl font-bold text-gray-600">
          {inventory.reduce(
            (sum, b) => sum + (b.warehouses?.length || 0),
            0
          )}
        </div>
        <div className="text-sm text-gray-600">Warehouses</div>
      </div>
    </div>
  </div>

  {/* Total Stock */}
  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
    <div className="flex items-center">
      <Package className="w-8 h-8 text-green-600" />
      <div className="ml-4">
        <div className="text-2xl font-bold text-gray-600">
          {inventory.reduce((sum, b) => sum + (b.totalStock || 0), 0)}
        </div>
        <div className="text-sm text-gray-600">Total Stock</div>
      </div>
    </div>
  </div>

  {/* Inventory Value */}
  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
    <div className="flex items-center">
      <DollarSign className="w-8 h-8 text-indigo-600" />
      <div className="ml-4">
        <div className="text-2xl font-bold text-gray-600">
          {formatCurrency(
            inventory.reduce((sum, b) => sum + (b.totalValue || 0), 0)
          )}
        </div>
        <div className="text-sm text-gray-600">Inventory Value</div>
      </div>
    </div>
  </div>

  {/* Branches with Alerts */}
  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
    <div className="flex items-center">
      <AlertTriangle className="w-8 h-8 text-red-600" />
      <div className="ml-4">
        <div className="text-2xl font-bold text-gray-600">
          {inventory.filter(
            b => (b.expiredCount || 0) + (b.nearExpiryCount || 0) > 0
          ).length}
        </div>
        <div className="text-sm text-gray-600">Branches with Alerts</div>
      </div>
    </div>
  </div>
</div>

      {/* Filters and Search */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search products..."
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Branch Filter */}
          <select
            value={selectedBranch}
            onChange={(e) => handleBranchChange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Branches</option>
            {branches.map(branch => (
              <option key={branch._id} value={branch._id}>{branch.name}</option>
            ))}
          </select>

          

          {/* Stock Status Filter */}
          <select
            value={filters.stockStatus || ''}
            onChange={(e) => handleFilterChange('stockStatus', e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Status</option>
            <option value="available">Available</option>
            <option value="reserved">Reserved</option>
            <option value="outward">Outward</option>
            <option value="transit">Transit</option>
            <option value="parking">Parking</option>
            <option value="expired">Expired</option>
            <option value="returned">Returned</option>
            <option value="adjustment">Adjustment</option>
            <option value="damaged">Damaged</option>
          </select>

          {/* Expiry Status Filter */}
          <select
            value={filters.expiryStatus || ''}
            onChange={(e) => handleFilterChange('expiryStatus', e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Expiry Status</option>
            <option value="good">Good</option>
            <option value="expiring_soon">Expiring Soon</option>
            <option value="near_expiry">Near Expiry</option>
            <option value="expired">Expired</option>
          </select>

          {/* Sort Controls */}
          <div className="flex items-center space-x-2">
            <select
              value={filters.sortBy || 'productName'}
              onChange={(e) => handleFilterChange('sortBy', e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="productName">Sort by Name</option>
              <option value="currentStock">Sort by Stock</option>
              <option value="stockStatus">Sort by Status</option>
              <option value="expDate">Sort by Expiry</option>
              <option value="totalValue">Sort by Value</option>
            </select>
            <button
              onClick={() => handleFilterChange('sortOrder', filters.sortOrder === 'asc' ? 'desc' : 'asc')}
              className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <ArrowUpDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('productName')}
                >
                  <div className="flex items-center">
                    Destination
                    <ArrowUpDown className="w-3 h-3 ml-1" />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Stock Summary
                </th>
                <th
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('currentStock')}
                >
                  <div className="flex items-center">
                    Value
                    <ArrowUpDown className="w-3 h-3 ml-1" />
                  </div>
                </th>
                <th
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('stockStatus')}
                >
                  <div className="flex items-center">
                    Alerts
                    <ArrowUpDown className="w-3 h-3 ml-1" />
                  </div>
                </th>
                <th
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('expDate')}
                >
                  <div className="flex items-center">
                    Actions
                    <ArrowUpDown className="w-3 h-3 ml-1" />
                  </div>
                </th>
              
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
<tbody className="bg-white divide-y divide-gray-200">
  {inventory.map((item, index) => {
    

    return (
      <motion.tr
        key={`${item._id}-${item.batchNo}-${index}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="hover:bg-gray-50"
      >
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-900">
              <Building2 className="w-4 h-4 text-gray-400" />
              {item.branchName || 'Unknown Branch'}
            </div>
            <div className="text-xs text-gray-500">
              {item?.warehouses.length} Warehouses
            </div>
          </div>
        </td>

        <td className="px-6 py-4">
          <div className="text-sm text-gray-900 space-y-1">
            <div>
              Total:  <span className="font-semibold">{item.totalStock}</span>
            </div>
            <div>
              Available: <span className="font-semibold text-green-600">{item.availableStock}</span>
            </div>
            {item.reservedStock > 0 && (
              <div>
                Reserved: <span className="font-semibold text-yellow-600">{item.reservedStock}</span>
              </div>
            )}
          </div>
        </td>

        <td className="px-6 py-4 text-sm font-medium text-gray-900">
          {formatCurrency(item.totalValue)}
        </td>

        <td className="px-6 py-4 text-sm">
{(item.expiredCount + item.nearExpiryCount) > 0 ? (
  <span className="text-red-600 font-medium">
    {item.expiredCount} expired / {item.nearExpiryCount} near expiry
  </span>
) : (
  <span className="text-green-600">No alerts</span>
)}
        </td>

        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
          <div>
            <div className="font-medium">{formatCurrency(item.totalValue)}</div>
          </div>
        </td>

        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
          <div className="flex items-center space-x-2">
            <button
              onClick={() =>
              navigate(`/inventory/destination?branchId=${item.branchId}`)

              }
              className="text-blue-600 hover:text-blue-900 p-1 rounded hover:bg-blue-50 transition-colors"
              title="View Details"
            >
              <Eye className="w-4 h-4" />
            </button>
          
          </div>
        </td>
      </motion.tr>
    );
  })}
</tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
            <div className="flex-1 flex justify-between sm:hidden">
              <button
                onClick={() => handleFilterChange('page', Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => handleFilterChange('page', Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700">
                  Showing <span className="font-medium">{(currentPage - 1) * (filters.limit || 20) + 1}</span> to{' '}
                  <span className="font-medium">
                    {Math.min(currentPage * (filters.limit || 20), totalCount)}
                  </span>{' '}
                  of <span className="font-medium">{totalCount}</span> results
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                  <button
                    onClick={() => handleFilterChange('page', Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                  >
                    Previous
                  </button>
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const page = i + 1;
                    return (
                      <button
                        key={`pagination-${page}`}
                        onClick={() => handleFilterChange('page', page)}
                        className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                          currentPage === page
                            ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                            : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                        {page}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => handleFilterChange('page', Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                  >
                    Next
                  </button>
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>

      {inventory.length === 0 && !loading && (
        <div className="text-center py-12">
          <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No inventory records found</h3>
          <p className="text-gray-600">Try adjusting your search criteria or filters.</p>
        </div>
      )}
    </div>
  );
};

export default InventoryList;