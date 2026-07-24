import { useState } from 'react';
import paymentService from '../../services/paymentService';
import { generateWhatsAppLink, SHOP_NAME } from '../../utils/whatsappUtils';
import toast from 'react-hot-toast';

const ScheduleTable = ({ plan, onClose, onPaymentRecorded }) => {
  const [loading, setLoading] = useState(false);
  const [method, setMethod] = useState('cash');

  const customer = plan.saleId?.customerId;
  const customerPhone = customer?.phone || '';

  // Safety helper to prevent NaN crashes
  const formatPrice = (val) => `Rs ${(Number(val) || 0).toLocaleString()}`;

  const handlePay = async () => {
    setLoading(true);
    try {
      await paymentService.recordPayment({
        planId: plan._id,
        amountPaid: Number(plan.monthlyAmount) || 0,
        method: method
      });
      
      toast.success('Payment recorded successfully!');
      onPaymentRecorded(); 
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to record payment');
    } finally {
      setLoading(false);
    }
  };

  const handleRemind = (entry) => {
    const dueDateStr = new Date(entry.dueDate).toLocaleDateString();
    const reminderMsg = `Fee Reminder — ${SHOP_NAME}\n\nHello ${customer?.name || 'Customer'},\n\nThis is a friendly reminder regarding your installment payment of ${formatPrice(entry.amountDue)} due on ${dueDateStr}.\n\nPlease visit the desk for payment. Thank you!`;
    
    const waLink = generateWhatsAppLink(customerPhone, reminderMsg);
    if (waLink !== '#') {
      window.open(waLink, '_blank');
    } else {
      toast.error('Customer phone number not available.');
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold">Installment Schedule</h2>
        <p className="text-sm text-gray-500 mb-4">
          Customer: {customer?.name || 'Unknown'} | Total: {formatPrice(plan.totalAmount)} | Down Payment: {formatPrice(plan.downPayment)}
        </p>

        <div className="flex flex-col sm:flex-row justify-between items-center bg-gray-50 p-3 rounded mb-4 gap-2">
          <div>
            <p className="text-sm text-gray-500">Monthly Installment</p>
            <p className="text-lg font-bold text-blue-600">{formatPrice(plan.monthlyAmount)}</p>
          </div>
          
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select 
              value={method} 
              onChange={(e) => setMethod(e.target.value)}
              className="border rounded-md p-2 text-sm capitalize"
            >
              <option value="cash">Cash</option>
              <option value="card">Card</option>
              <option value="transfer">Bank Transfer</option>
            </select>

            <button 
              onClick={handlePay} 
              disabled={loading || plan.status === 'completed'}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50 whitespace-nowrap"
            >
              {loading ? 'Processing...' : 'Record Payment'}
            </button>
          </div>
        </div>

        <table className="w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="text-left p-2">Month</th>
              <th className="text-left p-2">Due Date</th>
              <th className="text-left p-2">Amount</th>
              <th className="text-left p-2">Status</th>
              <th className="text-right p-2">Action</th>
            </tr>
          </thead>
          <tbody>
            {plan.schedule && plan.schedule.length > 0 ? (
              plan.schedule.map((entry, index) => (
                <tr key={index} className="border-b">
                  <td className="p-2">Month {index + 1}</td>
                  <td className="p-2">{new Date(entry.dueDate).toLocaleDateString()}</td>
                  <td className="p-2">{formatPrice(entry.amountDue)}</td>
                  <td className="p-2">
                    <span className={`px-2 py-1 rounded text-xs ${
                      entry.status === 'paid' ? 'bg-green-100 text-green-800' : 
                      entry.status === 'overdue' ? 'bg-red-100 text-red-800' : 
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {entry.status}
                    </span>
                  </td>
                  <td className="p-2 text-right">
                    {entry.status !== 'paid' && (
                      <button 
                        onClick={() => handleRemind(entry)}
                        className="text-green-600 hover:text-green-900 font-medium text-xs"
                      >
                        Remind on WhatsApp
                      </button>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="text-center p-4 text-gray-500">
                  No schedule found for this plan.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="flex justify-end mt-4">
          <button onClick={onClose} className="px-4 py-2 bg-gray-200 rounded-md hover:bg-gray-300">Close</button>
        </div>
      </div>
    </div>
  );
};

export default ScheduleTable;