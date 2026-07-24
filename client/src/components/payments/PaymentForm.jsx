import { useState, useEffect } from 'react';
import installmentService from '../../services/installmentService';
import paymentService from '../../services/paymentService';

const PaymentForm = ({ onClose, onPaymentRecorded }) => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [planId, setPlanId] = useState('');
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState('cash');

  useEffect(() => {
    const fetchActivePlans = async () => {
      try {
        const { data } = await installmentService.getPlans();
        // Only show active plans in the dropdown
        setPlans(data.filter(p => p.status === 'active'));
      } catch (error) {
        console.error('Error fetching plans', error);
      } finally {
        setLoading(false);
      }
    };
    fetchActivePlans();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await paymentService.recordPayment({ planId, amountPaid: Number(amount), method });
      onPaymentRecorded();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to record payment');
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
        <h2 className="text-xl font-bold mb-4">Record New Payment</h2>
        
        {loading ? <p>Loading plans...</p> : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium">Select Installment Plan</label>
              <select value={planId} onChange={(e) => setPlanId(e.target.value)} required className="mt-1 w-full border rounded-md p-2">
                <option value="">Select a customer...</option>
                {plans.map(plan => (
                  <option key={plan._id} value={plan._id}>
                    {plan.saleId?.customerId?.name} - ${plan.monthlyAmount}/mo
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium">Amount ($)</label>
              <input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} required className="mt-1 w-full border rounded-md p-2" />
            </div>

            <div>
              <label className="block text-sm font-medium">Payment Method</label>
              <select value={method} onChange={(e) => setMethod(e.target.value)} className="mt-1 w-full border rounded-md p-2">
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="transfer">Bank Transfer</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 rounded-md hover:bg-gray-300">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700">Record Payment</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default PaymentForm;