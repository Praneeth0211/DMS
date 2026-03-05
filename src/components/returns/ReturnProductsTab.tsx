// src/modules/returns/ReturnProductsTab.tsx
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { returnsAPI } from '../../services/returnsAPI';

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
}

const ReturnProductsTab = () => {
  const { id } = useParams();
  const [products, setProducts] = useState<ReturnedProduct[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await returnsAPI.getReturn(id as string);
      setProducts(res.data.data.returnedProducts || []);
    } catch (err) {
      console.error('Failed to fetch products', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchProducts();
  }, [id]);

  if (loading) return <div className="p-6">Loading products...</div>;

  return (
    <div className="p-6 bg-white rounded-xl shadow">
      <h2 className="font-semibold mb-4">Returned Products ({products.length})</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-4 py-3 text-left">Product & Batch</th>
              <th className="px-4 py-3 text-right">Qty</th>
              <th className="px-4 py-3 text-right">Unit Price</th>
              <th className="px-4 py-3 text-right">Value</th>
              <th className="px-4 py-3 text-left">Reason</th>
              <th className="px-4 py-3 text-left">Remarks</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p._id} className="border-t">
                <td className="px-4 py-3">
                  <div className="font-medium">{p.productName}</div>
                  <div className="text-xs text-gray-500">{p.productCode} - {p.batchNo}</div>
                </td>
                <td className="px-4 py-3 text-right">{p.returnedQty}</td>
                <td className="px-4 py-3 text-right">₹{p.unitPrice}</td>
                <td className="px-4 py-3 text-right">₹{p.returnValue}</td>
                <td className="px-4 py-3 capitalize">{p.returnReason.replace(/_/g, ' ')}</td>
                <td className="px-4 py-3">{p.returnRemarks}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ReturnProductsTab;