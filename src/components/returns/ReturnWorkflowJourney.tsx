// src/modules/returns/ReturnWorkflowJourney.tsx
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { returnsAPI } from '../../services/returnsAPI';
import { Clock, CheckCircle, XCircle, User, Package } from 'lucide-react';

interface WorkflowStep {
  type: string;
  title: string;
  date: string;
  user?: string;
  status: 'completed' | 'pending' | 'rejected';
}

const ReturnWorkflowJourney = () => {
  const { id } = useParams();
  const [steps, setSteps] = useState<WorkflowStep[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchWorkflow = async () => {
    try {
      setLoading(true);
      const res = await returnsAPI.getReturn(id as string);
      const data = res.data.data;

      const workflow: WorkflowStep[] = [
        {
          type: 'created',
          title: 'Return Created',
          date: data.createdAt,
          user: data.createdBy?.name,
          status: 'completed'
        },
        {
          type: 'approved',
          title: 'Approved by Manager',
          date: data.approvedAt || '',
          user: data.approvedBy?.name,
          status: data.status === 'approved' ? 'completed' : 'pending'
        },
        {
          type: 'supplier_notified',
          title: 'Supplier Notified',
          date: data.supplierNotifiedAt || '',
          user: data.notifiedBy?.name,
          status: data.supplierAcknowledged ? 'completed' : 'pending'
        },
        {
          type: 'dispatched',
          title: 'Dispatched via Courier',
          date: data.dispatchedAt || '',
          user: data.dispatchedBy?.name,
          status: data.status === 'dispatched' ? 'completed' : 'pending'
        },
        {
          type: 'delivered',
          title: 'Delivered to Supplier',
          date: data.deliveredAt || '',
          user: data.deliveredBy?.name,
          status: data.status === 'delivered' ? 'completed' : 'pending'
        },
        {
          type: 'closed',
          title: 'Return Closed',
          date: data.closedAt || '',
          user: data.closedBy?.name,
          status: data.status === 'closed' ? 'completed' : 'pending'
        }
      ];

      setSteps(workflow);
    } catch (err) {
      console.error('Failed to fetch workflow', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchWorkflow();
  }, [id]);

  if (loading) return <div className="p-6">Loading workflow...</div>;

  return (
    <div className="p-6 bg-white rounded-xl shadow">
      <h2 className="font-semibold mb-4">Complete Return Journey</h2>
      <div className="space-y-4">
        {steps.map((step, index) => (
          <div key={index} className="flex items-start gap-4">
            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
              step.status === 'completed' ? 'bg-green-100 text-green-600' :
              step.status === 'rejected' ? 'bg-red-100 text-red-600' :
              'bg-yellow-100 text-yellow-600'
            }`}>
              {step.status === 'completed' && <CheckCircle size={16} />}
              {step.status === 'rejected' && <XCircle size={16} />}
              {step.status === 'pending' && <Clock size={16} />}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h3 className="font-medium">{step.title}</h3>
                <span className={`text-xs px-2 py-1 rounded ${
                  step.status === 'completed' ? 'bg-green-100 text-green-700' :
                  step.status === 'rejected' ? 'bg-red-100 text-red-700' :
                  'bg-yellow-100 text-yellow-700'
                }`}>
                  {step.status}
                </span>
              </div>
              {step.date && (
                <p className="text-sm text-gray-500 mt-1">
                  {new Date(step.date).toLocaleString()} by {step.user || 'System'}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ReturnWorkflowJourney;