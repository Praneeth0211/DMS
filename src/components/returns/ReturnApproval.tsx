// src/modules/returns/ReturnApproval.tsx
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle, XCircle, Clock, AlertTriangle } from 'lucide-react';
import { returnsAPI } from '../../services/returnsAPI';

interface ReturnApprovalData {
  _id: string;
  returnNoteNumber: string;
  status: string;
  returnType: string;
  createdAt: string;
  returnedProducts: {
    _id: string;
    productName: string;
    returnedQty: number;
    returnReason: string;
  }[];
  totalReturnValue: number;
  supplierAcknowledged: boolean;
  replacementExpected: boolean;
  createdBy?: {
    name: string;
  };
}

const ReturnApproval = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<ReturnApprovalData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReturn = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await returnsAPI.getReturn(id as string);
      setData(res.data.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load return');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchReturn();
  }, [id]);

  const handleApprove = async () => {
    if (!id) return;
    try {
      await returnsAPI.approveReturn(id);
      alert('Return approved successfully');
      fetchReturn(); // Refresh data
    } catch (err) {
      alert('Failed to approve return');
    }
  };

  const handleReject = async () => {
    if (!id) return;
    const remarks = prompt('Enter rejection remarks:');
    if (!remarks) return;
    try {
      await returnsAPI.rejectReturn(id, { rejectionRemarks: remarks });
      alert('Return rejected successfully');
      fetchReturn(); // Refresh data
    } catch (err) {
      alert('Failed to reject return');
    }
  };

  if (loading) return <div className="p-6">Loading...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;
  if (!data) return <div className="p-6">No data found</div>;

  const getStatusCard = (label: string, count: number, icon: JSX.Element, color: string) => (
    <div className={`flex items-center gap-3 p-4 rounded-xl border ${color}`}>
      {icon}
      <div>
        <div className="text-sm text-gray-500">{label}</div>
        <div className="text-xl font-semibold">{count}</div>
      </div>
    </div>
  );

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1 text-sm text-blue-600 hover:underline"
          >
            <ArrowLeft size={16} /> Back
          </button>
          <h1 className="text-2xl font-semibold">
            Return Approval – {data.returnNoteNumber}
          </h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleApprove}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 flex items-center gap-2"
          >
            <CheckCircle size={16} /> Approve
          </button>
          <button
            onClick={handleReject}
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 flex items-center gap-2"
          >
            <XCircle size={16} /> Reject
          </button>
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {getStatusCard(
          'Total Products',
          data.returnedProducts.length,
          <AlertTriangle size={24} className="text-yellow-600" />,
          'bg-yellow-50 border-yellow-200'
        )}
        {getStatusCard(
          'Approved',
          data.returnedProducts.filter(p => p.returnReason === 'approved').length,
          <CheckCircle size={24} className="text-green-600" />,
          'bg-green-50 border-green-200'
        )}
        {getStatusCard(
          'Rejected',
          data.returnedProducts.filter(p => p.returnReason === 'rejected').length,
          <XCircle size={24} className="text-red-600" />,
          'bg-red-50 border-red-200'
        )}
        {getStatusCard(
          'Pending',
          data.returnedProducts.filter(p => p.returnReason === 'pending').length,
          <Clock size={24} className="text-blue-600" />,
          'bg-blue-50 border-blue-200'
        )}
      </div>

      {/* Return Summary */}
      <div className="bg-white p-5 rounded-xl shadow">
        <h2 className="font-semibold mb-4">Return Summary</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-gray-500">Return Type</p>
            <p className="capitalize">{data.returnType.replace(/_/g, ' ')}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Status</p>
            <span className={`px-2 py-1 rounded text-xs ${getStatusClass(data.status)}`}>
              {data.status}
            </span>
          </div>
          <div>
            <p className="text-xs text-gray-500">Created At</p>
            <p>{new Date(data.createdAt).toLocaleDateString()}</p>
          </div>
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-4 py-3 text-left">Product</th>
              <th className="px-4 py-3 text-right">Qty</th>
              <th className="px-4 py-3 text-left">Reason</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {data.returnedProducts.map((p) => (
              <tr key={p._id} className="border-t">
                <td className="px-4 py-3">{p.productName}</td>
                <td className="px-4 py-3 text-right">{p.returnedQty}</td>
                <td className="px-4 py-3 capitalize">{p.returnReason.replace(/_/g, ' ')}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded text-xs ${getStatusClass(p.returnReason)}`}>
                    {p.returnReason}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  <button className="text-blue-600 hover:underline">Approve</button>
                  <span className="mx-2">|</span>
                  <button className="text-red-600 hover:underline">Reject</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const getStatusClass = (status: string) => {
  switch (status) {
    case 'approved':
      return 'bg-green-100 text-green-700';
    case 'rejected':
      return 'bg-red-100 text-red-700';
    case 'pending':
      return 'bg-yellow-100 text-yellow-700';
    default:
      return 'bg-blue-100 text-blue-700';
  }
};

export default ReturnApproval;