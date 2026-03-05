// src/modules/returns/ReturnsList.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye } from 'lucide-react';
import { returnsAPI } from '../../services/returnsAPI';

/* ==============================
   TYPES
============================== */

interface ReturnItem {
  _id: string;
  returnNoteNumber: string;
  returnType: string;
  overallStatus: string;
  createdAt: string;
  purchaseReceiving?: {
    _id: string;
    prNumber: string;
  };
  returnedProductsCount?: number;
  flowSummary?: {
    creditNote: number;
    replacement: number;
    loss: number;
  };
}


// ✅ Add Flow Summary Type
interface FlowSummaryData {
  totalReturns: number;
  pendingAdminDecisions: number;
  flowsInProgress: number;
  fullyCompleted: number;
  totalCreditValue: number;
  totalReplacementValue: number;
  totalLossValue: number;
  totalProducts: number;
  creditNoteProducts: number;
  replacementProducts: number;
  lossProducts: number;
}

/* ==============================
   FILTER OPTIONS
============================== */

const statusOptions = [
  'pending_admin_decisions',
  'flows_in_progress',
  'partially_completed',
  'fully_completed'
];

const returnTypeOptions = [
  'qc_failure',
  'warehouse_rejection',
  'damage',
  'specification_mismatch',
  'other'
];

/* ==============================
   COMPONENT
============================== */

const ReturnsList = () => {
  const navigate = useNavigate();

  const [data, setData] = useState<ReturnItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openPR, setOpenPR] = useState<string | null>(null);


  // ✅ Add flow summary state
  const [flowSummary, setFlowSummary] = useState<FlowSummaryData | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);

  const [page, setPage] = useState(1);
  const [limit] = useState(100);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [returnType, setReturnType] = useState('');

  /* ==============================
     FETCH FLOW SUMMARY
  ============================== */
  const fetchFlowSummary = async () => {
    try {
      setSummaryLoading(true);
      const res = await returnsAPI.getFlowSummary(); // ← Ensure this method exists in your API service
      setFlowSummary(res.data.data.summary);
    } catch (err) {
      console.error('Failed to load flow summary:', err);
    } finally {
      setSummaryLoading(false);
    }
  };
  const togglePR = (pr: string) => {
  setOpenPR((prev) => (prev === pr ? null : pr));
};


  /* ==============================
     FETCH RETURNS
  ============================== */
  const fetchReturns = async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await returnsAPI.getReturns({
        page,
        limit,
        search: search || undefined,
        status: status || undefined,
        returnType: returnType || undefined
      });

      const responseData = res?.data?.data;
      const returnNotes = Array.isArray(responseData?.returnNotes)
        ? responseData.returnNotes
        : [];

const normalizedData: ReturnItem[] = returnNotes.map((item: any) => ({
  _id: item._id,
  returnNoteNumber: item.returnNoteNumber,
  returnType: item.returnType,
  overallStatus: item.overallStatus,
  createdAt: item.createdAt,
  purchaseReceiving: item.purchaseReceiving
    ? {
        _id: item.purchaseReceiving._id,
        prNumber: item.purchaseReceiving.prNumber
      }
    : undefined,
  returnedProductsCount: item.returnedProducts?.length || 0,
  flowSummary: item.flowSummary
}));



      setData(normalizedData);
      setTotal(responseData?.totalCount || 0);
    } catch (err: any) {
      setError(err?.message || 'Failed to load return notes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFlowSummary();
    fetchReturns();
  }, [page, search, status, returnType]);

  /* ==============================
     FORMAT STATUS
  ============================== */
  const formatStatus = (status: string): string => {
    return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  };

  const getStatusBadgeClass = (status: string): string => {
    switch (status) {
      case 'pending_admin_decisions':
        return 'bg-yellow-100 text-yellow-800';
      case 'flows_in_progress':
        return 'bg-blue-100 text-blue-800';
      case 'partially_completed':
        return 'bg-orange-100 text-orange-800';
      case 'fully_completed':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const groupedByPR = useMemo(() => {
  const map: Record<string, ReturnItem[]> = {};

  data.forEach((item) => {
    const prKey = item.purchaseReceiving?.prNumber || 'NO_PR';
    if (!map[prKey]) {
      map[prKey] = [];
    }
    map[prKey].push(item);
  });

  return map;
}, [data]);


  /* ==============================
     RENDER
  ============================== */

  return (
    <div className="p-6 space-y-6">
      

      {/* Header */}
      <div className="flex items-center justify-between">
  <h1 className="text-2xl font-semibold">Return Notes</h1>
  <div className="flex gap-3">
    <button
  onClick={() => navigate('/returns/statistics')}
  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
>
  📊 View Analytics
</button>
    <button
      onClick={() => navigate('/returns/dashboard')}
      className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center gap-2"
    >
      📊 Dashboard
    </button>
    <button
      type="button"
      onClick={() => navigate('/returns/create')}
      className="px-4 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700 flex items-center gap-2"
    >
      + Create Return
    </button>
  </div>
</div>

      {/* 🔷 FLOW SUMMARY CARD */}
      {!summaryLoading && flowSummary && (
        <div className="bg-white p-5 rounded-xl shadow grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <p className="text-sm text-gray-600">Total Returns</p>
            <p className="text-2xl font-bold">{flowSummary.totalReturns}</p>
          </div>
          <div className="text-center">
            <p className="text-sm text-gray-600">Pending Admin</p>
            <p className="text-2xl font-bold text-yellow-600">{flowSummary.pendingAdminDecisions}</p>
          </div>
          <div className="text-center">
            <p className="text-sm text-gray-600">In Progress</p>
            <p className="text-2xl font-bold text-blue-600">{flowSummary.flowsInProgress}</p>
          </div>
          <div className="text-center">
            <p className="text-sm text-gray-600">Completed</p>
            <p className="text-2xl font-bold text-green-600">{flowSummary.fullyCompleted}</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl shadow flex flex-wrap gap-3 items-center">
        <input
          type="text"
          placeholder="Search PR / Return Note"
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          className="border rounded px-3 py-2 w-64"
        />

        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="border rounded px-3 py-2"
        >
          <option value="">All Status</option>
          {statusOptions.map((s) => (
            <option key={s} value={s}>
              {formatStatus(s)}
            </option>
          ))}
        </select>

        <select
          value={returnType}
          onChange={(e) => {
            setPage(1);
            setReturnType(e.target.value);
          }}
          className="border rounded px-3 py-2"
        >
          <option value="">All Return Types</option>
          {returnTypeOptions.map((t) => (
            <option key={t} value={t}>
              {t.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-sm">
      <thead className="bg-gray-100 text-gray-700">
  <tr>
    <th className="px-4 py-3 text-left">PR Number</th>
    <th className="px-4 py-3 text-center">Returns</th>
    <th className="px-4 py-3 text-center">Products</th>
    <th className="px-4 py-3 text-center">Flow Summary</th>
    <th className="px-4 py-3 text-center">Pending</th>
    <th className="px-4 py-3 text-center">Action</th>
  </tr>
</thead>


          <tbody>
  {loading && (
    <tr>
      <td colSpan={6} className="text-center py-6">
        Loading...
      </td>
    </tr>
  )}

  {!loading && data.length === 0 && (
    <tr>
      <td colSpan={6} className="text-center py-6 text-gray-500">
        No return notes found
      </td>
    </tr>
  )}

  {!loading &&
    Object.entries(groupedByPR).map(([prNumber, returns]) => {
      const isOpen = openPR === prNumber;

      const totalProducts = returns.reduce(
        (sum, r) => sum + (r.returnedProductsCount || 0),
        0
      );

      const pendingReturns = returns.filter(
        (r) => r.overallStatus === 'pending_admin_decisions'
      ).length;

      return (
        <React.Fragment key={prNumber}>
          {/* PR HEADER ROW */}
          <tr
            className="border-t hover:bg-gray-50 cursor-pointer"
            onClick={() => togglePR(prNumber)}
          >
            <td className="px-4 py-3 font-semibold">{prNumber}</td>

            <td className="px-4 py-3 text-center">
              {returns.length}
            </td>

            <td className="px-4 py-3 text-center">
              {totalProducts}
            </td>

            <td className="px-4 py-3 text-center text-xs">
              {/* PR-level Flow Summary (optional) */}
            </td>

            <td className="px-4 py-3 text-center">
              <span className="px-2 py-1 rounded bg-yellow-100 text-yellow-800 text-xs">
                {pendingReturns} Pending
              </span>
            </td>

            <td className="px-4 py-3 text-center text-blue-600">
              {isOpen ? '▲ Collapse' : '▼ Expand'}
            </td>
          </tr>

          {/* RETURN NOTES (EXPANDED) */}
          {isOpen && (
            <tr>
              <td colSpan={6} className="bg-gray-50 px-4 py-3">
                {/* Section header */}
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-1 h-6 bg-blue-500 rounded" />
                  <span className="text-sm font-semibold text-gray-700">
                    Return Notes ({returns.length})
                  </span>
                </div>

                {/* Inline column hints */}
                <div className="grid grid-cols-7 gap-3 text-xs text-gray-500 border-b pb-2 mb-2">
                  <div>Return Note</div>
                  <div>Status</div>
                    <div>Age</div>
  {/* Items */}
  <div>
    Items
  </div>
                  <div>Date</div>
                  <div className="text-center">Action</div>
                </div>

                {/* Return rows */}
                {returns.map((item) => (
                  <div
                    key={item._id}
                    className="grid grid-cols-7 gap-3 items-center py-2 text-sm border-b hover:bg-white rounded"
                  >
                    {/* Return Note */}
                    <div className="font-medium">
                      {item.returnNoteNumber}
                    </div>

                    {/* Status */}
                    <div>
                      <span
                        className={`px-2 py-1 rounded text-xs ${getStatusBadgeClass(
                          item.overallStatus
                        )}`}
                      >
                        {formatStatus(item.overallStatus)}
                      </span>
                    </div>

                    {/* Age */}
                    <div>
    {Math.max(
      1,
      Math.ceil(
        (Date.now() - new Date(item.createdAt).getTime()) /
          (1000 * 60 * 60 * 24)
      )
    )}{" "}
    days
  </div>
  {/* Items */}
  <div className="text-center">
    {item.returnedProductsCount ?? 1}
  </div>
                    {/* Date */}
                    <div>
                      {new Date(item.createdAt).toLocaleDateString()}
                    </div>

                    {/* Action */}
                    <div className="text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/returns/${item._id}`);
                        }}
                        className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                      >
                        <Eye size={14} /> View
                      </button>
                    </div>
                  </div>
                ))}
              </td>
            </tr>
          )}
        </React.Fragment>
      );
    })}
</tbody>

        </table>
      </div>

      {/* Pagination */}
      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-600">
          Page {page} of {Math.ceil(total / limit) || 1}
        </p>
        <div className="flex gap-2">
          <button
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Prev
          </button>
          <button
            disabled={page * limit >= total}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>

      {error && <div className="text-red-600 text-sm">{error}</div>}
    </div>
  );
};

export default ReturnsList;