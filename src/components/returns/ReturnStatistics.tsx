// src/modules/returns/ReturnStatistics.tsx
import { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, CreditCard, Package, AlertTriangle } from 'lucide-react';
import { returnsAPI } from '../../services/returnsAPI';

interface StatisticsData {
  summary: {
    totalReturns: number;
    totalReturnValue: number;
    totalCreditReceived: number;
    avgReturnValue: number;
  };
  typeBreakdown: Array<{
    _id: string;
    count: number;
    totalValue: number;
  }>;
  statusBreakdown: Array<{
    _id: string | null;
    count: number;
  }>;
}

const ReturnStatistics = () => {
  const [stats, setStats] = useState<StatisticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStatistics = async () => {
    try {
      setLoading(true);
      const res = await returnsAPI.getReturnStatistics();
      setStats(res.data.data);
    } catch (err: any) {
      setError('Failed to load statistics');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatistics();
  }, []);

  if (loading) return <div className="p-6">Loading statistics...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;
  if (!stats) return <div className="p-6">No data available</div>;

  const formatCurrency = (value: number) => `₹${value.toLocaleString()}`;

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-2">
        <BarChart3 size={24} className="text-blue-600" />
        <h1 className="text-2xl font-semibold">Return Analytics</h1>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Returns"
          value={stats.summary.totalReturns}
          icon={<Package className="text-blue-600" />}
        />
        <StatCard
          title="Total Return Value"
          value={formatCurrency(stats.summary.totalReturnValue)}
          icon={<TrendingUp className="text-green-600" />}
        />
        <StatCard
          title="Credit Received"
          value={formatCurrency(stats.summary.totalCreditReceived)}
          icon={<CreditCard className="text-emerald-600" />}
        />
        <StatCard
          title="Avg. Return Value"
          value={formatCurrency(Math.round(stats.summary.avgReturnValue))}
          icon={<BarChart3 className="text-purple-600" />}
        />
      </div>

      {/* Type Breakdown */}
      <div className="bg-white p-5 rounded-xl shadow">
        <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
          <Package size={18} />
          Returns by Type
        </h2>
        <div className="space-y-3">
          {stats.typeBreakdown.map((item) => (
            <div key={item._id} className="flex justify-between items-center p-3 bg-gray-50 rounded">
              <span className="font-medium capitalize">
                {item._id.replace(/_/g, ' ')} ({item.count} returns)
              </span>
              <span className="font-bold">{formatCurrency(item.totalValue)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Status Breakdown (with warning) */}
      <div className="bg-white p-5 rounded-xl shadow">
        <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
          <AlertTriangle size={18} className="text-yellow-600" />
          Return Status Distribution (Legacy System)
        </h2>
        <p className="text-sm text-gray-600 mb-3">
          ⚠️ These statuses reflect pre-v2.0 workflow states. For current status, refer to <code>overallStatus</code>.
        </p>
        <div className="space-y-3 max-h-60 overflow-y-auto">
          {stats.statusBreakdown
            .filter((s) => s._id !== null)
            .map((item) => (
              <div key={item._id || 'unknown'} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                <span className="capitalize">
                  {item._id?.replace(/_/g, ' ') || 'Unknown'} ({item.count})
                </span>
                <span className="font-medium">{item.count}</span>
              </div>
            ))}
          {stats.statusBreakdown.some((s) => s._id === null) && (
            <div className="text-sm text-yellow-600 mt-2">
              ⚠️ {stats.statusBreakdown.filter(s => s._id === null).reduce((sum, s) => sum + s.count, 0)} returns have missing status (likely v2.0 returns).
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Reusable Stat Card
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

export default ReturnStatistics;