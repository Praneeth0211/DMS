// src/modules/returns/ReturnCreate.tsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { returnsAPI } from '../../services/returnsAPI';

/* ==============================
   TYPES
============================== */

interface PRProduct {
  _id: string;
  productCode: string;
  productName: string;
  batchNo?: string;
  rejectedQty: number;
  unitPrice?: number;
}

interface PurchaseReceiving {
  _id: string;
  prNumber: string;
  prDate: string;
  products: PRProduct[];
}

interface ReturnedProduct {
  product: string; // prProductRef
  productCode: string;
  productName: string;
  batchNo?: string;
  returnedQty: number;
  unitPrice?: number;
  returnReason: string;
  returnRemarks?: string;
}

/* ==============================
   CONSTANTS
============================== */

const returnTypeOptions = [
  { value: 'qc_failure', label: 'QC Failure' },
  { value: 'warehouse_rejection', label: 'Warehouse Rejection' },
  { value: 'damage', label: 'Damage' },
  { value: 'specification_mismatch', label: 'Specification Mismatch' },
  { value: 'other', label: 'Other' }
];

// Product-level return reasons (aligned with backend)
const productReturnReasons = [
  { value: 'quality_issue', label: 'Quality Issue' },
  { value: 'damaged_packaging', label: 'Damaged Packaging' },
  { value: 'wrong_item', label: 'Wrong Item Received' },
  { value: 'expired', label: 'Expired Product' },
  { value: 'other', label: 'Other' }
];

/* ==============================
   COMPONENT
============================== */

const ReturnCreate = () => {
  const navigate = useNavigate();

  // PR Selection
  const [prList, setPrList] = useState<PurchaseReceiving[]>([]);
  const [selectedPrId, setSelectedPrId] = useState<string>('');
  const [loadingPRs, setLoadingPRs] = useState(false);

  // Form State
  const [returnType, setReturnType] = useState('');
  const [returnReason, setReturnReason] = useState('');
  const [internalRemarks, setInternalRemarks] = useState('');
  const [products, setProducts] = useState<ReturnedProduct[]>([]);
  const [submitting, setSubmitting] = useState(false);

  /* ==============================
     FETCH PRs WITH REJECTION
  ============================== */
  const fetchPRsWithRejection = async () => {
    try {
      setLoadingPRs(true);
      const res = await returnsAPI.getWarehouses();
      const qcRecords = res.data.data.qcRecords || [];

      const prMap = new Map<string, PurchaseReceiving>();

      qcRecords.forEach((qc: any) => {
        const pr = qc.purchaseReceiving;
        if (!pr) return;

        const rejectedProducts = (qc.products || [])
          .filter((p: any) => (p.failedQty || 0) > 0)
          .map((p: any) => ({
            _id: p.prProductRef,
            productCode: p.productCode,
            productName: p.productName,
            batchNo: p.batchNo,
            rejectedQty: p.failedQty,
            unitPrice: p.unitPrice || 0
          }));

        if (rejectedProducts.length > 0 && !prMap.has(pr._id)) {
          prMap.set(pr._id, {
            _id: pr._id,
            prNumber: pr.prNumber,
            prDate: pr.prDate,
            products: rejectedProducts
          });
        }
      });

      setPrList(Array.from(prMap.values()));
    } catch (err) {
      console.error('Failed to fetch PRs with rejection:', err);
      alert('Failed to load PRs with rejected items');
    } finally {
      setLoadingPRs(false);
    }
  };

  useEffect(() => {
    fetchPRsWithRejection();
  }, []);

  /* ==============================
     HANDLE PR SELECTION
  ============================== */
  const handlePRChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const prId = e.target.value;
    setSelectedPrId(prId);

    if (!prId) {
      setProducts([]);
      return;
    }

    const pr = prList.find(p => p._id === prId);
    if (pr) {
      const returnProducts: ReturnedProduct[] = pr.products.map(p => ({
        product: p._id,
        productCode: p.productCode,
        productName: p.productName,
        batchNo: p.batchNo,
        returnedQty: p.rejectedQty,
        unitPrice: p.unitPrice,
        returnReason: 'quality_issue', // default
        returnRemarks: ''
      }));
      setProducts(returnProducts);
    }
  };

  /* ==============================
     PRODUCT FIELD UPDATES
  ============================== */
  const updateProductQty = (index: number, qty: number) => {
    const pr = prList.find(p => p._id === selectedPrId);
    if (!pr) return;

    const originalRejectedQty = pr.products.find(p => p._id === products[index].product)?.rejectedQty || 0;
    if (qty <= 0 || qty > originalRejectedQty) {
      alert(`Quantity must be between 1 and ${originalRejectedQty}`);
      return;
    }

    const updated = [...products];
    updated[index] = { ...updated[index], returnedQty: qty };
    setProducts(updated);
  };

  const updateProductField = (
    index: number,
    field: keyof ReturnedProduct,
    value: any
  ) => {
    const updated = [...products];
    updated[index] = { ...updated[index], [field]: value };
    setProducts(updated);
  };

  /* ==============================
     SUBMIT
  ============================== */
  const handleSubmit = async () => {
    if (!selectedPrId || !returnType || !returnReason.trim()) {
      alert('Please fill all required fields');
      return;
    }

    if (products.length === 0) {
      alert('No rejected products found');
      return;
    }

    for (const p of products) {
      if (!p.returnReason.trim()) {
        alert('Return reason is required for each product');
        return;
      }
      if (p.returnedQty <= 0) {
        alert('Return quantity must be greater than 0');
        return;
      }
    }

    try {
      setSubmitting(true);

      await returnsAPI.createReturn({
        purchaseReceivingId: selectedPrId,
        returnType,
        returnReason,
        returnedProducts: products,
        internalRemarks: internalRemarks.trim() || undefined
      });

      alert('Return note created successfully!');
      navigate('/returns');
    } catch (err: any) {
      console.error(err);
      alert(err?.message || 'Failed to create return note');
    } finally {
      setSubmitting(false);
    }
  };

  /* ==============================
     RENDER
  ============================== */
  return (
    <div className="p-6 space-y-6 max-w-6xl">
      <h1 className="text-2xl font-semibold">Create Return Note</h1>

      {/* PR SELECTION */}
      <div className="bg-white p-5 rounded-xl shadow">
        <label className="text-sm font-medium block mb-2">
          Select Purchase Receiving (with Rejected Items) *
        </label>
        {loadingPRs ? (
          <p>Loading PRs...</p>
        ) : (
          <select
            value={selectedPrId}
            onChange={handlePRChange}
            className="border rounded px-3 py-2 w-full"
          >
            <option value="">Select PR</option>
            {prList.map((pr) => (
              <option key={pr._id} value={pr._id}>
                {pr.prNumber} - {new Date(pr.prDate).toLocaleDateString()}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* BASIC DETAILS */}
      <div className="bg-white p-5 rounded-xl shadow grid gap-4 md:grid-cols-2">
        <div>
          <label className="text-sm font-medium">Return Type *</label>
          <select
            value={returnType}
            onChange={(e) => setReturnType(e.target.value)}
            className="border rounded px-3 py-2 w-full"
          >
            <option value="">Select</option>
            {returnTypeOptions.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="text-sm font-medium">Overall Return Reason *</label>
          <textarea
            value={returnReason}
            onChange={(e) => setReturnReason(e.target.value)}
            className="border rounded px-3 py-2 w-full"
            rows={2}
            placeholder="E.g., Products failed QC inspection"
          />
        </div>

        <div className="md:col-span-2">
          <label className="text-sm font-medium">Internal Remarks</label>
          <textarea
            value={internalRemarks}
            onChange={(e) => setInternalRemarks(e.target.value)}
            className="border rounded px-3 py-2 w-full"
            rows={2}
          />
        </div>
      </div>

      {/* RETURNED PRODUCTS */}
      {selectedPrId && products.length > 0 && (
        <div className="bg-white p-5 rounded-xl shadow space-y-4">
          <h2 className="font-semibold">Rejected Products (from selected PR)</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-3 py-2 text-left">Product Code</th>
                  <th className="px-3 py-2 text-left">Product Name</th>
                  <th className="px-3 py-2 text-left">Batch</th>
                  <th className="px-3 py-2 text-right">Rejected Qty</th>
                  <th className="px-3 py-2 text-right">Return Qty</th>
                  <th className="px-3 py-2 text-left">Return Reason *</th>
                  <th className="px-3 py-2 text-left">Remarks</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p, idx) => {
                  const pr = prList.find(pr => pr._id === selectedPrId);
                  const originalRejectedQty = pr?.products.find(prod => prod._id === p.product)?.rejectedQty || 0;
                  return (
                    <tr key={idx} className="border-t">
                      <td className="px-3 py-2">{p.productCode}</td>
                      <td className="px-3 py-2">{p.productName}</td>
                      <td className="px-3 py-2">{p.batchNo || '-'}</td>
                      <td className="px-3 py-2 text-right">{originalRejectedQty}</td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          min="1"
                          max={originalRejectedQty}
                          value={p.returnedQty}
                          onChange={(e) => updateProductQty(idx, +e.target.value)}
                          className="border rounded px-2 py-1 w-20"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <select
                          value={p.returnReason}
                          onChange={(e) => updateProductField(idx, 'returnReason', e.target.value)}
                          className="border rounded px-2 py-1 w-full"
                        >
                          {productReturnReasons.map((r) => (
                            <option key={r.value} value={r.value}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <input
                          value={p.returnRemarks || ''}
                          onChange={(e) => updateProductField(idx, 'returnRemarks', e.target.value)}
                          className="border rounded px-2 py-1 w-full"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ACTIONS */}
      <div className="flex gap-3">
        <button
          onClick={handleSubmit}
          disabled={submitting || !selectedPrId}
          className="px-5 py-2 bg-emerald-600 text-white rounded disabled:opacity-50"
        >
          {submitting ? 'Creating…' : 'Create Return Note'}
        </button>

        <button
          onClick={() => navigate('/returns')}
          className="px-5 py-2 border rounded"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

export default ReturnCreate;