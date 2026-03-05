
// src/modules/warehouse-approval/WarehouseApprovalList.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  RefreshCcw,
  Search,
  Filter,
  Eye,
  Edit,
  Info,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ClipboardCheck,
  PackageCheck,
  Clock,
  FileSearch,
  ShieldCheck,
  BarChart3
} from 'lucide-react';
import toast from 'react-hot-toast';

import {
  warehouseApprovalAPI,
  QCRecord,
  WarehouseApprovalListResponse
} from '../../services/warehouseApprovalAPI';
import { useAuthStore } from '../../store/authStore';

/* ======================================================
   TYPES
====================================================== */

type StatusFilter = 'all' | 'pending' | 'completed';
type PriorityFilter = 'all' | 'low' | 'medium' | 'high' | 'urgent';

/* ======================================================
   COMPONENT
====================================================== */
// 1. Defined OUTSIDE the main component to maintain stable identity
const SearchBar = ({ value, onChange, placeholder }) => (
  <div className="relative flex-1 max-w-md">
    <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
    <input
      className="pl-10 pr-4 py-2.5 w-full border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </div>
);

const WarehouseApprovalList: React.FC = () => {
  const navigate = useNavigate();

  /* ---------------- STATE ---------------- */

  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState<QCRecord[]>([]);
  const [summary, setSummary] =
    useState<WarehouseApprovalListResponse['summary'] | null>(null);

  // Backend pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [limit, setLimit] = useState(10);
  const { hasPermission } = useAuthStore();
const [search, setSearch] = useState('');
const [debouncedSearch, setDebouncedSearch] = useState('');  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [priorityFilter, setPriorityFilter] =
    useState<PriorityFilter>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  /* -------- BULK SELECTION -------- */

  const [selectedIds, setSelectedIds] = useState<string[]>([]);


  useEffect(() => {
    load();
}, [currentPage, limit, debouncedSearch, statusFilter, priorityFilter, fromDate, toDate]);
 // 2. Debounce: Only update debouncedSearch after user stops typing for 500ms
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);
    return () => clearTimeout(handler); // Cleanup clears the timer on next keystroke
  }, [search]);

 // 4. Update the load function to use the debounced value
const load = async () => {
  setLoading(true);
try{
  const params: any = {
    page: currentPage,
    limit: limit,
    // Use debouncedSearch here
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(statusFilter !== 'all' && { status: statusFilter }),
    ...(priorityFilter !== 'all' && { priority: priorityFilter }),
    ...(fromDate && { fromDate }),
    ...(toDate && { toDate }),
  };

  const res = await warehouseApprovalAPI.getWarehouseApprovals(params);
      setRecords(res.data.qcRecords);
      setSummary(res.data.summary);

      setTotalCount(res.data.totalCount);
      setTotalPages(res.data.totalPages);
      setCurrentPage(res.data.currentPage);
      console.log(">>>>>>>>>>>>>>>>>><<<<<<<<<<<<<",res);

    } catch (error) {
      console.error('Failed to load warehouse approvals:', error);
      toast.error('Failed to load warehouse approvals');
    } finally {
      setLoading(false);
    }
  };

  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      setSelectedIds([]); // Clear selection when changing pages
    }
  };

  // const handleLimitChange = (newLimit: number) => {
  //   setLimit(newLimit);
  //   setCurrentPage(1); // Reset to first page
  //   setSelectedIds([]);
  // };


const handleSearchChange = (value: string) => {
  setSearch(value);      // Triggers the debounce timer
  setCurrentPage(1);     // Reset pagination immediately
};


  const handleFilterChange = (
    filterType: 'status' | 'priority' | 'fromDate' | 'toDate',
    value: string
  ) => {
    switch (filterType) {
      case 'status':
        setStatusFilter(value as StatusFilter);
        break;
      case 'priority':
        setPriorityFilter(value as PriorityFilter);
        break;
      case 'fromDate':
        setFromDate(value);
        break;
      case 'toDate':
        setToDate(value);
        break;
    }
    setCurrentPage(1); // Reset to first page on filter change
  };

  const clearFilters = () => {
    setStatusFilter('all');
    setPriorityFilter('all');
    setFromDate('');
    setToDate('');
    setCurrentPage(1);
  };


  const getRowId = (r: QCRecord) => r.warehouseApproval?._id ?? r._id;

  const toggleSelect = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const selectAll = () => setSelectedIds(records.map(getRowId));

  const clearSelection = () => setSelectedIds([]);

const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const onView = (r: QCRecord) => {
    if (r.warehouseApproval?._id) {
      navigate(`/warehouse-approvals/${r.warehouseApproval._id}`);
    } else {
      navigate(`/warehouse-approvals/qc/${r._id}`);
    }
  };

  const canEdit = (rec: QCRecord) => {
      return  hasPermission('warehouse_approval', 'inspect')&&
        ['pending', 'submitted','in_progress'].includes(rec.warehouseDecisionStatus);
    };
  const onInspect = (r: QCRecord) => {
    if (r.warehouseApproval?._id) {
      navigate(`/warehouse-approvals/${r.warehouseApproval._id}/edit`);
    } else if (r.canCreateWarehouseApproval) {
      navigate(`/warehouse-approvals/qc/${r._id}/create`);
    }
  };



  const startIndex = (currentPage - 1) * limit + 1;
  const endIndex = Math.min(currentPage * limit, totalCount);




  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-[1400px] mx-auto space-y-6">
        {/* HEADER */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Warehouse Approvals
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Review and approve products for warehouse entry
            </p>
          </div>

          <div className='flex gap-2'>
            <button
            onClick={load}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium bg-white hover:bg-gray-50 transition-colors shadow-sm"
          >
            <RefreshCcw className="w-4 h-4" />
            Refresh
          </button>
         {hasPermission('warehouse_approval','statistics')&& <button
            onClick={()=>navigate("/warehouse-approvals/statistics")}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium bg-white hover:bg-gray-50 transition-colors shadow-sm"
          >
            <BarChart3 className="w-4 h-4" />
            Statistics
          </button>}
          </div>
        </div>

      {summary && (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">

    {/* 1. Total Records */}

    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex items-center gap-4">
      <div className="flex-shrink-0 w-11 h-11 flex items-center justify-center rounded-xl bg-indigo-50 border border-indigo-100">
        <div className="w-5 h-5 text-indigo-600 font-bold flex items-center justify-center text-xs">Σ</div>
      </div>
      <div>
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tight">Total</p>
        <h3 className="text-xl font-bold text-gray-900 leading-none mt-1">{totalCount}</h3>
        <p className="text-[10px] text-indigo-600 font-medium mt-1">Global Records</p>
      </div>
    </div>

    {/* 2. Pending */}
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex items-center gap-4">
      <div className="flex-shrink-0 w-11 h-11 flex items-center justify-center rounded-xl bg-amber-50 border border-amber-100">
        <Clock className="w-5 h-5 text-amber-600" />
      </div>
      <div>
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tight">Queue</p>
        <h3 className="text-xl font-bold text-gray-900 leading-none mt-1">
 {records.filter(w => w.warehouseDecisionStatus === 'pending').length}        </h3>
        <p className="text-[10px] text-amber-600 font-medium mt-1">Pending Decision</p>
      </div>
    </div>

    {/* 3. Awaiting Approval */}
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex items-center gap-4">
      <div className="flex-shrink-0 w-11 h-11 flex items-center justify-center rounded-xl bg-orange-50 border border-orange-100">
        <FileSearch className="w-5 h-5 text-orange-600" />
      </div>
      <div>
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tight">Review</p>
        <h3 className="text-xl font-bold text-gray-900 leading-none mt-1">
        {records.filter(w => w.warehouseDecisionStatus === 'pending_manager_approval').length}
        </h3>
        <p className="text-[10px] text-orange-600 font-medium mt-1">Awaiting Approval</p>
      </div>
    </div>

    {/* 4. Completed */}
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex items-center gap-4">
      <div className="flex-shrink-0 w-11 h-11 flex items-center justify-center rounded-xl bg-emerald-50 border border-emerald-100">
        <ShieldCheck className="w-5 h-5 text-emerald-600" />
      </div>
      <div>
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tight">Warehouse</p>
        <h3 className="text-xl font-bold text-gray-900 leading-none mt-1">
          {summary.warehouseCompleted}
        </h3>
        <p className="text-[10px] text-emerald-600 font-medium mt-1">Completed</p>
      </div>
    </div>

  </div>
)}


        {/* SEARCH BAR & TOTAL COUNT */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <SearchBar
      value={search}
      onChange={setSearch}
      placeholder="Search by PR, PO, or QC number..."
    />
            </div>

            <div className="flex items-center gap-3">
              <div className="text-sm text-gray-600 font-medium bg-gray-50 px-4 py-2.5 rounded-lg border border-gray-200">
                Total: <span className="text-gray-900 font-semibold">{totalCount}</span> records
              </div>

              <button
                onClick={() => setShowFilters(v => !v)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 border rounded-lg text-sm font-medium transition-colors ${
                  showFilters
                    ? 'bg-blue-50 border-blue-200 text-blue-700'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Filter className="w-4 h-4" />
                Filters
              </button>
            </div>
          </div>
        </div>

        {/* FILTER PANEL */}
        {showFilters && (
          <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-5">
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <FilterSelect
                  label="Status"
                  value={statusFilter}
                  onChange={(v) => handleFilterChange('status', v)}
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="completed">Completed</option>
                </FilterSelect>

                <FilterSelect
                  label="Priority"
                  value={priorityFilter}
                  onChange={(v) => handleFilterChange('priority', v)}
                >
                  <option value="all">All Priorities</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </FilterSelect>

                <FilterDate
                  label="From Date"
                  value={fromDate}
                  onChange={(v) => handleFilterChange('fromDate', v)}
                />
                <FilterDate
                  label="To Date"
                  value={toDate}
                  onChange={(v) => handleFilterChange('toDate', v)}
                />
              </div>

              <div className="flex justify-end">
                <button
                  onClick={clearFilters}
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  Clear All Filters
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TABLE */}


        {loading ? (
       <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
     ): (
       <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-[1100px] w-full">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                <tr>
                  {/* <th className="px-4 py-4 text-left">
                    <input
                      type="checkbox"
                      className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      checked={
                        selectedIds.length > 0 &&
                        selectedIds.length === records.length
                      }
                      onChange={e =>
                        e.target.checked ? selectAll() : clearSelection()
                      }
                    />
                  </th> */}
                  <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    WA Details
                  </th>
                  <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    PR / PO
                  </th>
                  <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    QC Details
                  </th>
                  <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Progress
                  </th>
                  <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="bg-white divide-y divide-gray-100">
                {records.map(r => {
                  const id = getRowId(r);
                  const percent =
                    r.itemLevelAnalysis.totalItems > 0
                      ? Math.round(
                          (r.itemLevelAnalysis.passedItems /
                            r.itemLevelAnalysis.totalItems) *
                            100
                        )
                      : 0;

                  const warehouseStatus =
                    r.warehouseApproval?.status ?? r.warehouseDecisionStatus;

                  return (
                    <tr key={id} className="hover:bg-blue-50/50 transition-colors">
                      {/* <td className="px-4 py-4">
                        <input
                          type="checkbox"
                          className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          checked={selectedIds.includes(id)}
                          onChange={() => toggleSelect(id)}
                        />
                      </td> */}

                      <td className="px-4 py-4 text-sm font-semibold text-gray-900">

                        <div className="flex items-center">
                      <ClipboardCheck className="w-6 h-6 text-blue-600 mr-2" />
                      <div>
                        <div className="font-medium text-gray-900">
                        {r.warehouseApproval?.warehouseApprovalNumber || ''}
                        </div>
                        <div className="text-sm text-gray-500">
                          Created {formatDate(r.warehouseApproval?.createdAt || "")}
                        </div>
                      </div>
                    </div>
                      </td>



                      <td className="px-4 py-4">
                        <div className="text-sm font-medium text-gray-900">
                          {r.purchaseReceiving.prNumber}
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          PO: {r.purchaseReceiving.purchaseOrder.poNumber}
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <div className="text-sm font-medium text-gray-900">
                          {r.qcNumber}
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          Status: {r.status}
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                          warehouseStatus === 'completed'
                            ? 'bg-green-100 text-green-800'
                            : warehouseStatus === 'pending'
                            ? 'bg-yellow-100 text-yellow-800'
                            : warehouseStatus === 'pending_manager_approval'
                            ? 'bg-orange-100 text-orange-800'
                            : warehouseStatus === 'in_progress'
                            ? 'bg-indigo-100 text-indigo-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {warehouseStatus}
                        </span>
                      </td>

                      <td className="px-4 py-4" title={`${percent}%`}>
                        <div className="w-full bg-gray-200 rounded-full h-2 mb-1.5">
                          <div
                            className="bg-blue-600 h-2 rounded-full transition-all"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <div className="text-xs text-gray-600 font-medium">
                          {r.itemLevelAnalysis.totalItems} products Â· P:{r.itemLevelAnalysis.passedItems} Â· F:{r.itemLevelAnalysis.failedItems}
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => onView(r)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                            title="View"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                           {r.requiresWarehouseDecision && canEdit(r)&&(
                            <button
                              onClick={() => navigate(`/warehouse-approvals/${r.warehouseApproval?._id}`, {
    state: { activeTab: 'products' }
  })}
                              className="p-1.5 text-purple-600 hover:bg-purple-50 rounded transition-colors"
                              title="Inspect"
                            >
                              <PackageCheck className="w-4 h-4" />
                            </button>
                          )}

                          { canEdit(r)&&(
                            <button
                              onClick={() => onInspect(r)}
                              className="p-1.5 text-green-600 hover:bg-green-50 rounded transition-colors"
                              title="EDit"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {records.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center">
                      <div className="text-gray-400">
                        <Search className="w-12 h-12 mx-auto mb-3 opacity-50" />
                        <p className="text-sm font-medium text-gray-500">No records found</p>
                        <p className="text-xs text-gray-400 mt-1">Try adjusting your search or filters</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>


        </div>)}
        {/* Pagination */}
          {totalPages > 1 && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 px-6 py-3">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Showing {startIndex} to {endIndex} of {totalCount} results
                </div>

                <div className="flex items-center space-x-2">
                   <button
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="p-2 rounded-md border border-gray-300 bg-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                    title="Previous page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <span className="px-3 py-1 text-sm">
                    Page {currentPage} of {totalPages}
                  </span>

                  <button
                    onClick={() => goToPage(currentPage+1)}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1 border border-gray-300 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

        {/* BULK SELECTION BAR */}
        {selectedIds.length > 0 && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-white border border-gray-300 rounded-lg shadow-lg px-5 py-3 flex items-center gap-4 z-50">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                <Info className="w-4 h-4 text-blue-600" />
              </div>
              <span className="text-sm font-medium text-gray-700">
                <span className="text-blue-600 font-semibold">{selectedIds.length}</span> selected
              </span>
            </div>
            <div className="h-6 w-px bg-gray-300"></div>
            <span className="text-sm text-gray-600">
              Bulk actions available inside record
            </span>
            <button
              onClick={() => navigate(`/warehouse-approvals/${selectedIds[0]}`)}
              className="px-4 py-1.5 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors"
            >
              Open
            </button>
            <button
              onClick={clearSelection}
              className="text-sm text-gray-600 hover:text-gray-900 font-medium"
            >
              Clear
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* ======================================================
   UI HELPER COMPONENTS
====================================================== */

const FilterSelect = ({
  label,
  value,
  onChange,
  children
}: any) => (
  <div>
    <label className="block text-xs font-semibold text-gray-700 mb-2">
      {label}
    </label>
    <select
      className="block w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      value={value}
      onChange={e => onChange(e.target.value)}
    >
      {children}
    </select>
  </div>
);

const FilterDate = ({ label, value, onChange }: any) => (
  <div>
    <label className="block text-xs font-semibold text-gray-700 mb-2">
      {label}
    </label>
    <input
      type="date"
      className="block w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      value={value}
      onChange={e => onChange(e.target.value)}
    />
  </div>
);

const StatCard = ({
  label,
  value,
  color
}: {
  label: string;
  value: number;
  color?: 'green' | 'yellow' | 'red' | 'blue';
}) => (
  <div className="bg-white border border-gray-200 rounded-xl p-5 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow">
    <div
      className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg ${
        color === 'green'
          ? 'bg-green-100 text-green-600'
          : color === 'yellow'
          ? 'bg-yellow-100 text-yellow-600'
          : color === 'red'
          ? 'bg-red-100 text-red-600'
          : 'bg-blue-100 text-blue-600'
      }`}
    >
      {value}
    </div>
    <div>
      <div className="text-xs text-gray-500 font-medium uppercase tracking-wide">{label}</div>
      <div className="text-2xl font-bold text-gray-900 mt-0.5">
        {value}
      </div>
    </div>
  </div>
);

export default WarehouseApprovalList;
