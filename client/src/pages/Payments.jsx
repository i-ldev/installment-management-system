import { useState, useEffect } from 'react';
import paymentService from '../services/paymentService';
import PaymentForm from '../components/payments/PaymentForm';
import PaymentHistoryTable from '../components/payments/PaymentHistoryTable';

const Payments = () => {
  const [payments, setPayments] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const fetchPayments = async () => {
    try {
      const { data } = await paymentService.getAllPayments();
      setPayments(data);
    } catch (error) {
      console.error('Error fetching payments', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  if (loading) return <div>Loading payments...</div>;

  // Advanced Filtering Logic
  const filteredPayments = payments.filter(payment => {
    const customerName = payment.planId?.saleId?.customerId?.name?.toLowerCase() || '';
    
    // Extract all brands from the items in the sale
    const items = payment.planId?.saleId?.items || [];
    const brands = items.map(item => item.stockUnitId?.productId?.brand?.toLowerCase()).join(' ') || '';
    
    // Check if text matches customer name OR brand name
    const matchesText = search === '' || customerName.includes(search.toLowerCase()) || brands.includes(search.toLowerCase());
    
    // Check if date matches exactly
    let matchesDate = true;
    if (dateFilter) {
      // paymentDate is a timestamp. We convert it to YYYY-MM-DD to compare with the input
      const paymentDateStr = new Date(payment.paymentDate).toISOString().split('T')[0];
      matchesDate = paymentDateStr === dateFilter;
    }

    return matchesText && matchesDate;
  });

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold text-gray-800">Payments Ledger</h1>
        <button
          onClick={() => setIsFormOpen(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
        >
          Record Payment
        </button>
      </div>

      {/* Filters Section */}
      <div className="flex flex-col sm:flex-row gap-4 mb-4">
        <input
          type="text"
          placeholder="Search by customer or brand..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 border rounded-md p-2 focus:ring-2 focus:ring-blue-500"
        />
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="border rounded-md p-2 focus:ring-2 focus:ring-blue-500"
        />
        {(search || dateFilter) && (
          <button 
            onClick={() => { setSearch(''); setDateFilter(''); }}
            className="text-gray-500 hover:text-gray-700 text-sm whitespace-nowrap"
          >
            Clear Filters
          </button>
        )}
      </div>

      <PaymentHistoryTable payments={filteredPayments} />

      {isFormOpen && (
        <PaymentForm 
          onClose={() => setIsFormOpen(false)} 
          onPaymentRecorded={() => {
            setIsFormOpen(false);
            fetchPayments();
          }} 
        />
      )}
    </div>
  );
};

export default Payments;