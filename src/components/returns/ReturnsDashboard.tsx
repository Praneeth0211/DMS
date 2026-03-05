// src/modules/returns/ReturnDashboard.tsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Package,
  BarChart3,
  TrendingUp,
  CreditCard,
  PieChart,
  ArrowRight,
} from 'lucide-react';
import { returnsAPI } from '../../services/returnsAPI';

// --- Types ---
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
  adminDecision: {
    decisionType: 'pending' | 'credit_note' | 'replacement' | 'loss';
    isDecisionMandatory: boolean;
  };
}

interface AdminPendingReturn {
  _id: string;
  returnNoteNumber: string;
  returnType: string;
  overallStatus: string;
  returnReason: string;
  createdAt: string;
  returnDate: string;
  purchaseReceiving?: { _id: string; prNumber: string; prDate: string };
  purchaseOrder?: { _id: string; poNumber: string };
  returnedProducts: ReturnedProduct[];
  totalReturnValue: number;
  flowSummary: {
    totalProducts: number;
    pendingDecisions: number;
  };
  closureValidation: {
    pendingActions: string[];
  };
}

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

const ReturnDashboard = () => {
  const navigate = useNavigate();
  const [pendingReturns, setPendingReturns] = useState<AdminPendingReturn[]>([]);
  const [flowSummary, setFlowSummary] = useState<FlowSummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [pendingRes, summaryRes] = await Promise.all([
        returnsAPI.getAdminPendingReturns(),
        returnsAPI.getFlowSummary(), // ← Ensure this method exists
      ]);

      setPendingReturns(pendingRes.data.data || []);
      setFlowSummary(summaryRes.data.data.summary);
    } catch (err: any) {
      setError('Failed to load dashboard data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) return <div className="p-6">Loading dashboard...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  const formatCurrency = (value: number) => `₹${value.toLocaleString()}`;

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center gap-2">
        <BarChart3 className="text-blue-500" size={24} />
        <h1 className="text-2xl font-semibold">Returns Dashboard</h1>
      </div>

      {/* 🔷 FLOW SUMMARY CARDS */}
      {flowSummary && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <StatCard
            title="Total Returns"
            value={flowSummary.totalReturns}
            icon={<Package className="text-blue-600" />}
          />
          <StatCard
            title="Pending Admin"
            value={flowSummary.pendingAdminDecisions}
            icon={<AlertTriangle className="text-yellow-600" />}
          />
          <StatCard
            title="In Progress"
            value={flowSummary.flowsInProgress}
            icon={<TrendingUp className="text-purple-600" />}
          />
          <StatCard
            title="Completed"
            value={flowSummary.fullyCompleted}
            icon={<BarChart3 className="text-green-600" />}
          />
          <StatCard
            title="Total Products"
            value={flowSummary.totalProducts}
            icon={<PieChart className="text-indigo-600" />}
          />
          <StatCard
            title="Credit Value"
            value={formatCurrency(flowSummary.totalCreditValue)}
            icon={<CreditCard className="text-emerald-600" />}
          />
        </div>
      )}

      {/* 🔶 PENDING RETURNS SECTION */}
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <div className="p-4 border-b">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <AlertTriangle size={20} className="text-yellow-600" />
            Returns Awaiting Admin Decisions ({pendingReturns.length})
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            These returns require mandatory product-level decisions (Credit / Replacement / Loss).
          </p>
        </div>

        {pendingReturns.length === 0 ? (
          <div className="p-8 text-center text-green-600">
            ✅ No returns require admin decisions.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-3 text-left">Return Note</th>
                <th className="px-4 py-3 text-left">PR Number</th>
                <th className="px-4 py-3 text-left">Products</th>
                <th className="px-4 py-3 text-right">Value (₹)</th>
                <th className="px-4 py-3 text-left">Pending Actions</th>
                <th className="px-4 py-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {pendingReturns.map((r) => (
                <tr key={r._id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{r.returnNoteNumber}</td>
                  <td className="px-4 py-3">{r.purchaseReceiving?.prNumber || '-'}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <Package size={14} />
                      <span>{r.flowSummary.totalProducts} product(s)</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">₹{r.totalReturnValue}</td>
                  <td className="px-4 py-3 text-sm text-yellow-700">
                    {r.closureValidation.pendingActions.length > 0 ? (
                      <ul className="list-disc list-inside space-y-1">
                        {r.closureValidation.pendingActions.slice(0, 2).map((action, i) => (
                          <li key={i}>{action}</li>
                        ))}
                        {r.closureValidation.pendingActions.length > 2 && (
                          <li>+{r.closureValidation.pendingActions.length - 2} more</li>
                        )}
                      </ul>
                    ) : (
                      'No actions pending'
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => navigate(`/returns/${r._id}`)}
                      className="text-blue-600 hover:underline flex items-center gap-1"
                    >
                      Review <ArrowRight size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="text-sm text-gray-500 mt-4">
        ℹ️ All listed returns are in <code>pending_admin_decisions</code> status and require mandatory product-level decisions.
      </div>
    </div>
  );
};

// Reusable Stat Card Component
const StatCard = ({
  title,
  value,
  icon,
}: {
  title: string;
  value: string | number;
  icon: React.ReactNode;
}) => (
  <div className="bg-white p-4 rounded-xl shadow flex items-center gap-3">
    <div className="p-2 bg-gray-100 rounded-lg">{icon}</div>
    <div>
      <p className="text-xs text-gray-600">{title}</p>
      <p className="text-lg font-bold">{value}</p>
    </div>
  </div>
);

export default ReturnDashboard;