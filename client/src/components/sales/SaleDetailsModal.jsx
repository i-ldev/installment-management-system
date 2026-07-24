import { useState, useEffect } from 'react';
import saleService from '../../services/saleService';
import paymentService from '../../services/paymentService';
import toast from 'react-hot-toast';

const SaleDetailsModal = ({ saleId, onClose }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState('cash');
  const [selectedMonthIndex, setSelectedMonthIndex] = useState(0); // NEW
  const [isPaying, setIsPaying] = useState(false);

  const fetchDetails = async () => {
    try {
      const res = await saleService.getSaleById(saleId);
      setData(res.data);
      
      if (res.data.plan && res.data.plan.schedule.length > 0) {
        // Find the first unpaid month to default the dropdown to
        const firstUnpaid = res.data.plan.schedule.findIndex(e => e.status !== 'paid');
        setSelectedMonthIndex(firstUnpaid !== -1 ? firstUnpaid : 0);
        
        // Pre-fill amount with the amount due for that specific month
        setAmount(res.data.plan.schedule[firstUnpaid !== -1 ? firstUnpaid : 0]?.amountDue || 0);
      }
    } catch (error) {
      toast.error('Failed to fetch sale details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [saleId]);

  const handleMonthChange = (index) => {
    setSelectedMonthIndex(index);
    // Auto-fill the amount box with the remaining balance for that specific month
    const entry = data.plan.schedule[index];
    const owedForThisMonth = entry.amountDue - entry.paidAmount;
    setAmount(owedForThisMonth > 0 ? owedForThisMonth : 0);
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    if (!data || !data.plan) return;
    setIsPaying(true);
    try {
      await paymentService.recordPayment({
        planId: data.plan._id,
        amountPaid: Number(amount),
        method,
        scheduleIndex: selectedMonthIndex // NEW: Send the selected month to backend
      });
      toast.success('Payment recorded successfully!');
      fetchDetails();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to record payment');
    } finally {
      setIsPaying(false);
    }
  };

  const formatPrice = (val) => `Rs ${(Number(val) || 0).toLocaleString()}`;

  if (loading) {
    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white p-8 rounded-lg">Loading sale details...</div>
      </div>
    );
  }
  
  if (!data || !data.sale) {
    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white p-8 rounded-lg text-red-500">Failed to load sale data.</div>
      </div>
    );
  }

  const { sale, plan, payments } = data;
  const totalPaid = plan ? (plan.totalAmount - plan.remainingBalance) : sale.totalAmount;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        
        <div className="flex justify-between items-start mb-4 border-b pb-4">
          <div>
            <h2 className="text-xl font-bold text-gray-800">Sale Receipt #{sale._id.substring(0, 8).toUpperCase()}</h2>
            <p className="text-sm text-gray-500">{new Date(sale.saleDate).toLocaleString()}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl no-print">&times;</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <h3 className="font-semibold text-gray-700 mb-1">Customer</h3>
            <p className="text-sm text-gray-600">{sale.customerId?.name || 'N/A'}</p>
            <p className="text-sm text-gray-500">{sale.customerId?.phone || 'N/A'}</p>
            <p className="text-sm text-gray-500">{sale.customerId?.cnic || 'N/A'}</p>
          </div>
          <div>
            <h3 className="font-semibold text-gray-700 mb-1">Items Purchased</h3>
            {sale.items.map((item, i) => (
              <div key={i} className="text-sm text-gray-600 bg-gray-50 p-2 rounded mb-1">
                <p className="font-medium">{item.stockUnitId?.productId?.name || 'Item'}</p>
                <p className="text-xs text-gray-500">IMEI: {item.stockUnitId?.imei || 'N/A'} - {formatPrice(item.unitPrice)}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-gray-50 p-4 rounded-lg mb-6">
          <div className="flex justify-between text-sm mb-1">
            <span className="text-gray-500">Original Total:</span>
            <span className="font-medium">{formatPrice(sale.totalAmount + sale.discount - sale.tax)}</span>
          </div>
          {sale.discount > 0 && (
            <div className="flex justify-between text-sm mb-1">
              <span className="text-red-500">Discount:</span>
              <span className="font-medium text-red-500">- {formatPrice(sale.discount)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-lg pt-2 border-t mt-1">
            <span>Final Total:</span>
            <span className="text-blue-600">{formatPrice(sale.totalAmount)}</span>
          </div>
        </div>

        {sale.saleType === 'installment' && plan ? (
          <div className="border-2 border-blue-100 rounded-lg p-4 mb-6 bg-white">
            <h3 className="font-bold text-blue-700 mb-3 border-b border-blue-50 pb-2">Installment Management</h3>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-gray-50 p-3 rounded-lg text-center">
                <p className="text-xs text-gray-500">Down Payment</p>
                <p className="font-bold text-gray-800 mt-1 text-sm">{formatPrice(plan.downPayment)}</p>
              </div>
              <div className="bg-green-50 p-3 rounded-lg text-center">
                <p className="text-xs text-green-600">Paid Amount</p>
                <p className="font-bold text-green-700 mt-1 text-sm">{formatPrice(totalPaid)}</p>
              </div>
              <div className="bg-red-50 p-3 rounded-lg text-center">
                <p className="text-xs text-red-600">Remaining Balance</p>
                <p className="font-bold text-red-700 mt-1 text-sm">{formatPrice(plan.remainingBalance)}</p>
              </div>
              <div className="bg-blue-50 p-3 rounded-lg text-center">
                <p className="text-xs text-blue-600">Final Due Date</p>
                <p className="font-bold text-blue-700 mt-1 text-sm">
                  {plan.finalDueDate ? new Date(plan.finalDueDate).toLocaleDateString() : 'N/A'}
                </p>
              </div>
            </div>

            {plan.status === 'completed' ? (
              <div className="bg-green-100 text-green-700 p-4 rounded-lg text-center font-semibold mb-4">
                ✓ Installment Completed! Balance fully paid.
              </div>
            ) : (
              <form onSubmit={handlePayment} className="flex flex-col sm:flex-row gap-2 mb-6 bg-blue-50 p-3 rounded-lg no-print">
                {/* NEW: Select Month Dropdown */}
                <select 
                  value={selectedMonthIndex} 
                  onChange={(e) => handleMonthChange(Number(e.target.value))}
                  className="border rounded p-2 text-sm"
                >
                  {plan.schedule.map((entry, index) => (
                    <option key={index} value={index} disabled={entry.status === 'paid'}>
                      Month {index + 1} {entry.status === 'paid' ? '(Paid)' : `(- ${formatPrice(entry.amountDue - entry.paidAmount)})`}
                    </option>
                  ))}
                </select>

                <input 
                  type="number" 
                  min="1" 
                  value={amount} 
                  onChange={(e) => setAmount(e.target.value)} 
                  placeholder="Amount to Pay" 
                  required 
                  className="flex-1 border rounded p-2"
                />
                <select value={method} onChange={(e) => setMethod(e.target.value)} className="border rounded p-2">
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="transfer">Transfer</option>
                </select>
                <button type="submit" disabled={isPaying} className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50">
                  {isPaying ? 'Saving...' : 'Record Payment'}
                </button>
              </form>
            )}

            <h4 className="text-sm font-semibold text-gray-600 mb-2">Monthly Schedule & Due Dates</h4>
            <div className="border rounded-lg overflow-hidden overflow-x-auto mb-6">
              <table className="w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="text-left p-2">Month</th>
                    <th className="text-left p-2">Due Date</th>
                    <th className="text-right p-2">Amount Due</th>
                    <th className="text-right p-2">Paid</th>
                    <th className="text-center p-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {plan.schedule.map((entry, index) => (
                    <tr key={index} className="border-t">
                      <td className="p-2 font-medium text-gray-700">Month {index + 1}</td>
                      <td className="p-2 text-gray-600">{new Date(entry.dueDate).toLocaleDateString()}</td>
                      <td className="p-2 text-right text-gray-600">{formatPrice(entry.amountDue)}</td>
                      <td className="p-2 text-right font-medium text-green-600">{formatPrice(entry.paidAmount)}</td>
                      <td className="p-2 text-center">
                        <span className={`px-2 py-1 rounded text-xs ${
                          entry.status === 'paid' ? 'bg-green-100 text-green-800' : 
                          entry.status === 'overdue' ? 'bg-red-100 text-red-800' : 
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {entry.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h4 className="text-sm font-semibold text-gray-600 mb-2">Payment History</h4>
            <div className="border rounded-lg overflow-hidden overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="text-left p-2">Date</th>
                    <th className="text-left p-2">Description</th>
                    <th className="text-right p-2">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t bg-gray-50">
                    <td className="p-2">{new Date(plan.createdAt).toLocaleDateString()}</td>
                    <td className="p-2 font-medium text-gray-700">Down Payment</td>
                    <td className="p-2 text-right font-medium text-gray-700">{formatPrice(plan.downPayment)}</td>
                  </tr>
                  
                  {payments.length === 0 ? (
                    <tr><td colSpan="3" className="text-center p-4 text-gray-500">No installment payments recorded yet.</td></tr>
                  ) : (
                    payments.map(p => (
                      <tr key={p._id} className="border-t">
                        <td className="p-2">{new Date(p.paymentDate).toLocaleDateString()}</td>
                        <td className="p-2 text-gray-600">Payment received by {p.receivedBy?.name || 'Staff'}</td>
                        <td className="p-2 text-right font-medium text-green-600">{formatPrice(p.amountPaid)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-green-100 text-green-700 p-3 rounded-lg text-center font-medium mb-6">
            Cash Sale - Fully Paid
          </div>
        )}

        <div className="flex justify-end gap-2 pt-4 border-t no-print">
          <button onClick={() => window.print()} className="px-4 py-2 bg-gray-200 rounded-md hover:bg-gray-300">
            Print / Save as PDF
          </button>
          <button onClick={onClose} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default SaleDetailsModal;