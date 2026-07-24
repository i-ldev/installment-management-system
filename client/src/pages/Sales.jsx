import { useState, useEffect, useMemo, useRef } from 'react'; // Added useRef
import saleService from '../services/saleService';
import reportService from '../services/reportService';
import paymentService from '../services/paymentService';
import SaleForm from '../components/sales/SaleForm';
import toast from 'react-hot-toast';

// Helper function to determine priority and status for sorting/highlighting
const getSaleStatus = (sale) => {
  if (sale.saleType === 'cash' || sale.plan?.status === 'completed') {
    return { priority: 4, status: 'completed', days: 0, text: sale.saleType === 'cash' ? 'Paid' : 'Completed' };
  }
  
  if (sale.plan && sale.plan.schedule) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const unpaidEntry = sale.plan.schedule.find(e => e.status !== 'paid');
    if (unpaidEntry) {
      const dueDate = new Date(unpaidEntry.dueDate);
      dueDate.setHours(0, 0, 0, 0);
      const diffTime = dueDate - today;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays < 0) {
        return { priority: 1, status: 'overdue', days: Math.abs(diffDays), text: `Overdue (${Math.abs(diffDays)}d)` };
      } else if (diffDays <= 3) { // Near overdue (e.g., due in 3 days or less)
        return { priority: 2, status: 'upcoming', days: diffDays, text: `Due in ${diffDays}d` };
      } else {
        return { priority: 3, status: 'normal', days: diffDays, text: 'Installment' };
      }
    }
  }
  return { priority: 3, status: 'normal', days: 0, text: 'Installment' };
};

const Sales = () => {
  const [sales, setSales] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedSale, setSelectedSale] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [view, setView] = useState('details'); 
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterMonth, setFilterMonth] = useState('');
  
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 6;
  
  const [showPayForm, setShowPayForm] = useState(false);
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState('cash');
  const [selectedMonthIndex, setSelectedMonthIndex] = useState(0);

  // NEW: Ref to track the latest fetch request and prevent race conditions
  const fetchIdRef = useRef(null);

  const fetchSales = async () => {
    try {
      const salesRes = await saleService.getSales();
      setSales(salesRes.data);
      if (salesRes.data.length > 0 && !selectedSale) {
        handleSelectSale(salesRes.data[0]._id, salesRes.data[0]); 
      }
    } catch (error) {
      console.error('Error fetching sales', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const summaryRes = await reportService.getSalesSummary(filterMonth);
        setSummary(summaryRes.data);
      } catch (error) {
        console.error('Error fetching summary', error);
      }
    };
    fetchSummary();
  }, [filterMonth]);

  useEffect(() => {
    fetchSales();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterType, filterMonth]);

  // FIX: Optimistic UI + Race Condition Prevention
  const handleSelectSale = async (id, basicSaleData = null) => {
    // 1. INSTANTLY update the UI with the basic data we already have
    if (basicSaleData) {
      setSelectedSale({ sale: basicSaleData, plan: basicSaleData.plan, payments: [] });
      setView('details'); 
      setShowPayForm(false);
    }

    // 2. Track this request ID. If another sale is clicked, this ID changes.
    fetchIdRef.current = id;

    // 3. Fetch heavy detailed data in the background
    try {
      const res = await saleService.getSaleById(id);
      
      // FIX: If the user clicked another sale while we were waiting, ignore this response.
      if (fetchIdRef.current !== id) return;

      setSelectedSale(res.data);
      
      if (res.data.plan && res.data.plan.schedule.length > 0) {
        const firstUnpaid = res.data.plan.schedule.findIndex(e => e.status !== 'paid');
        const indexToPay = firstUnpaid !== -1 ? firstUnpaid : 0;
        setSelectedMonthIndex(indexToPay);
        
        const entry = res.data.plan.schedule[indexToPay];
        const owedForThisMonth = entry.amountDue - (entry.paidAmount || 0);
        setAmount(owedForThisMonth > 0 ? owedForThisMonth : 0);
      }
    } catch (error) {
      if (fetchIdRef.current === id) {
        toast.error('Failed to load sale details');
      }
    }
  };

  const handleAddClick = () => {
    setSelectedSale(null);
    setView('form');
  };
  
  const handleEditClick = () => setView('form');
  const handleFormSave = () => { setView('details'); fetchSales(); };
  const handleFormCancel = () => setView('details');

  const handleScheduleMonthChange = (index) => {
    setSelectedMonthIndex(index);
    const entry = selectedSale.plan.schedule[index];
    const owedForThisMonth = entry.amountDue - (entry.paidAmount || 0);
    setAmount(owedForThisMonth > 0 ? owedForThisMonth : 0);
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!selectedSale || !selectedSale.plan) return;
    try {
      await paymentService.recordPayment({
        planId: selectedSale.plan._id,
        amountPaid: Number(amount),
        method,
        scheduleIndex: selectedMonthIndex
      });
      toast.success('Payment recorded successfully!');
      handleSelectSale(selectedSale.sale._id, selectedSale.sale); 
      fetchSales(); 
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to record payment');
    }
  };

  const formatPrice = (val) => `Rs ${(Number(val) || 0).toLocaleString()}`;
  const formatGrowth = (val) => {
    if (val === null || val === undefined) return '0%';
    const num = Number(val).toFixed(1);
    return num > 0 ? `+${num}%` : `${num}%`;
  };

  const generateInvoiceNo = (sale) => {
    if (!sale) return '';
    const year = new Date(sale.saleDate).getFullYear();
    const shortId = sale._id.substring(0, 6).toUpperCase();
    return `INV-${year}-${shortId}`;
  };

  // PERFORMANCE FIX: useMemo prevents filtering/sorting on every render
  const sortedFilteredSales = useMemo(() => {
    let filtered = sales.filter(sale => {
      const custName = sale.customerId?.name || 'Unknown Customer';
      const custPhone = sale.customerId?.phone || '';
      
      const nameMatch = custName.toLowerCase().includes(searchTerm.toLowerCase());
      const phoneMatch = custPhone.includes(searchTerm);
      const matchesSearch = nameMatch || phoneMatch;
      
      const matchesType = filterType === 'all' || sale.saleType === filterType;
      
      let matchesMonth = true;
      if (filterMonth) {
        const saleDate = new Date(sale.saleDate);
        const saleMonthStr = `${saleDate.getFullYear()}-${String(saleDate.getMonth() + 1).padStart(2, '0')}`;
        matchesMonth = saleMonthStr === filterMonth;
      }

      return matchesSearch && matchesType && matchesMonth;
    });

    // Sort by Priority (Overdue > Upcoming > Normal > Completed)
    return filtered.sort((a, b) => {
      const sa = getSaleStatus(a);
      const sb = getSaleStatus(b);
      if (sa.priority !== sb.priority) return sa.priority - sb.priority;
      if (sa.priority === 1) return sb.days - sa.days; // Overdue: more days = higher
      if (sa.priority === 2) return sa.days - sb.days; // Upcoming: sooner = higher
      return 0;
    });
  }, [sales, searchTerm, filterType, filterMonth]);

  if (loading) return <div className="p-8">Loading Sales Center...</div>;

  const cards = [
    { name: 'Total Sales', value: formatPrice(summary?.totalSales), change: formatGrowth(summary?.totalSalesGrowth), color: 'text-blue-600', bg: 'bg-blue-50' },
    { name: 'Cash Sales', value: formatPrice(summary?.cashSales), change: formatGrowth(summary?.cashSalesGrowth), color: 'text-green-600', bg: 'bg-green-50' },
    { name: 'Installment Sales', value: formatPrice(summary?.installmentSales), change: formatGrowth(summary?.installmentSalesGrowth), color: 'text-purple-600', bg: 'bg-purple-50' },
    { name: 'Customers (This Period)', value: summary?.totalCustomers || 0, change: formatGrowth(summary?.totalCustomersGrowth), color: 'text-indigo-600', bg: 'bg-indigo-50' },
  ];

  const indexOfLastSale = currentPage * rowsPerPage;
  const indexOfFirstSale = indexOfLastSale - rowsPerPage;
  const currentSales = sortedFilteredSales.slice(indexOfFirstSale, indexOfLastSale);
  const totalPages = Math.ceil(sortedFilteredSales.length / rowsPerPage);

  const availableMonths = [...new Set(sales.map(s => {
    const d = new Date(s.saleDate);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }))].sort().reverse().map(monthStr => {
    const [year, month] = monthStr.split('-');
    const dateObj = new Date(year, month - 1, 1);
    return { value: monthStr, label: dateObj.toLocaleDateString('default', { month: 'long', year: 'numeric' }) };
  });

  const nextPayment = selectedSale?.plan && selectedSale.plan.status === 'active' 
    ? selectedSale.plan.schedule.find(e => e.status !== 'paid') 
    : null;

  const totalPaid = selectedSale?.plan ? (selectedSale.plan.totalAmount - selectedSale.plan.remainingBalance) : (selectedSale?.sale?.totalAmount || 0);
  const guarantor = selectedSale?.plan?.guarantor || {};

  // NEW: Safeguard logic to prevent overpaying the entire plan
  const planRemainingBalance = selectedSale?.plan?.remainingBalance || 0;
  const isOverpaying = Number(amount) > planRemainingBalance;
  const isInvalidAmount = Number(amount) <= 0;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Sales Center</h1>
        <button onClick={handleAddClick} className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
          New Sale
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((stat) => (
          <div key={stat.name} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
            <p className="text-xs font-medium text-gray-500">{stat.name}</p>
            <p className="text-xl font-bold text-gray-800 mt-1">{stat.value}</p>
            <p className={`text-xs mt-1 font-semibold ${stat.color}`}>{stat.change} {filterMonth ? 'vs prev month' : 'this month'}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
          <div className="p-4 border-b border-gray-100 bg-gray-50 flex flex-col md:flex-row gap-3 items-center">
            <input type="text" placeholder="Search name or phone..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="flex-1 w-full border rounded-md p-2 text-sm focus:ring-2 focus:ring-blue-500" />
            <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="w-full md:w-auto border rounded-md p-2 text-sm focus:ring-2 focus:ring-blue-500 bg-white">
              <option value="all">All Types</option>
              <option value="cash">Cash</option>
              <option value="installment">Installment</option>
            </select>
            <div className="relative w-full md:w-auto">
              <span className="absolute inset-y-0 left-0 flex items-center pl-2 pointer-events-none">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              </span>
              <select value={filterMonth} onChange={(e) => setFilterMonth(e.target.value)} className="appearance-none w-full md:w-auto border rounded-md pl-8 pr-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 bg-white">
                <option value="">All Months</option>
                {availableMonths.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>
            </div>
            {(searchTerm || filterType !== 'all' || filterMonth) && (
              <button onClick={() => { setSearchTerm(''); setFilterType('all'); setFilterMonth(''); }} className="text-gray-500 hover:text-gray-700 text-sm font-medium px-2 whitespace-nowrap">Clear</button>
            )}
          </div>

          <table className="w-full text-sm">
            <thead className="bg-white text-left text-gray-500 uppercase tracking-wider border-b border-gray-100">
              <tr>
                <th className="p-4 font-medium">Customer Info</th>
                <th className="p-4 font-medium">Transaction Type</th>
                <th className="p-4 font-medium">Total Amount</th>
                <th className="p-4 font-medium">Payment Status</th>
                <th className="p-4 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {currentSales.length === 0 ? (
                <tr><td colSpan="5" className="p-8 text-center text-gray-400">No sales found matching your filters.</td></tr>
              ) : (
                currentSales.map((sale) => {
                  const statusInfo = getSaleStatus(sale);
                  
                  // FIX: Removed transition-colors to make highlight snap instantly
                  let rowClass = 'hover:bg-gray-50';
                  if (statusInfo.status === 'overdue') rowClass = 'bg-red-50 hover:bg-red-100';
                  if (statusInfo.status === 'upcoming') rowClass = 'bg-amber-50 hover:bg-amber-100';
                  if (statusInfo.status === 'completed') rowClass = 'bg-green-50 hover:bg-green-100';

                  let badgeClass = 'bg-blue-50 text-blue-700';
                  if (statusInfo.status === 'overdue') badgeClass = 'bg-red-100 text-red-700';
                  if (statusInfo.status === 'upcoming') badgeClass = 'bg-amber-100 text-amber-700';
                  if (statusInfo.status === 'completed') badgeClass = 'bg-green-100 text-green-700';

                  return (
                    <tr key={sale._id} onClick={() => handleSelectSale(sale._id, sale)} className={`cursor-pointer ${selectedSale?.sale?._id === sale._id && view === 'details' ? 'bg-blue-100' : rowClass}`}>
                      <td className="p-4">
                        <div className="font-medium text-gray-800 flex items-center gap-2">
                          {sale.customerId?.name || 'Unknown Customer'}
                          {sale.customerId?.isDeleted && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 text-red-600 border border-red-100">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                              Deleted
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-gray-500">{sale.customerId?.phone || 'N/A'}</div>
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${sale.saleType === 'cash' ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'}`}>{sale.saleType}</span>
                      </td>
                      <td className="p-4 text-gray-600">{formatPrice(sale.totalAmount)}</td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${badgeClass}`}>
                          {statusInfo.text}
                        </span>
                      </td>
                      <td className="p-4 text-gray-400">{new Date(sale.saleDate).toLocaleDateString()}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {sortedFilteredSales.length > 0 && (
            <div className="flex justify-between items-center p-4 border-t border-gray-100 bg-gray-50 mt-auto">
              <span className="text-xs text-gray-500">Showing {indexOfFirstSale + 1} to {Math.min(indexOfLastSale, sortedFilteredSales.length)} of {sortedFilteredSales.length} sales</span>
              <div className="flex gap-1">
                <button onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))} disabled={currentPage === 1} className="px-3 py-1 text-xs border rounded-md hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed">Prev</button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(num => (
                  <button key={num} onClick={() => setCurrentPage(num)} className={`px-3 py-1 text-xs border rounded-md ${currentPage === num ? 'bg-blue-600 text-white border-blue-600' : 'hover:bg-white'}`}>{num}</button>
                ))}
                <button onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))} disabled={currentPage === totalPages} className="px-3 py-1 text-xs border rounded-md hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed">Next</button>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-1">
          <div id="printable-sale" className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 sticky top-6 max-h-[calc(100vh-150px)] overflow-y-auto">
            
            {view === 'form' ? (
              <SaleForm existingSale={selectedSale?.sale} existingPlan={selectedSale?.plan} onSave={handleFormSave} onClose={handleFormCancel} />
            ) : selectedSale && selectedSale.sale ? (
              <>
                <div className="flex justify-between items-center mb-4 border-b pb-4 no-print">
                  <h3 className="text-lg font-bold text-gray-800">Sale Details</h3>
                  <button onClick={handleEditClick} className="text-indigo-600 hover:text-indigo-800 text-sm font-medium flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    Edit Sale
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${selectedSale.sale.saleType === 'cash' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{selectedSale.sale.saleType}</span>
                    <span className="text-xs text-gray-500 font-mono font-bold">{generateInvoiceNo(selectedSale.sale)}</span>
                  </div>

                  <div className="bg-gray-50 p-4 rounded-lg space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-gray-500">Date:</span><span className="font-medium text-gray-800">{new Date(selectedSale.sale.saleDate).toLocaleDateString()}</span></div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Customer:</span>
                      <span className="font-medium text-gray-800 flex items-center gap-1">
                        {selectedSale.sale.customerId?.name || 'Unknown'}
                        {selectedSale.sale.customerId?.isDeleted && (
                          <span className="text-red-500 text-xs font-normal">(Deleted)</span>
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between"><span className="text-gray-500">Phone:</span><span className="font-medium text-gray-800">{selectedSale.sale.customerId?.phone || 'N/A'}</span></div>
                    <div className="flex justify-between"><span className="text-gray-500">Total Amount:</span><span className="font-bold text-blue-600">{formatPrice(selectedSale.sale.totalAmount)}</span></div>
                    {selectedSale.plan && (
                      <>
                        <div className="flex justify-between border-t pt-2 mt-2"><span className="text-gray-500">Paid Amount:</span><span className="font-medium text-green-600">{formatPrice(totalPaid)}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Remaining:</span><span className="font-bold text-red-600">{formatPrice(selectedSale.plan.remainingBalance)}</span></div>
                      </>
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-bold text-gray-500 uppercase mb-2">Items Purchased</p>
                    {selectedSale.sale.items.map((item, i) => {
                      const product = item.stockUnitId?.productId;
                      const variant = product?.variants?.[item.stockUnitId?.variantIndex];
                      return (
                        <div key={i} className="text-sm bg-white border border-gray-100 p-3 rounded mb-2">
                          <div className="flex justify-between font-medium text-gray-800">
                            <span>{product?.name || 'Unknown Product'}</span>
                            <span className="text-gray-500">{formatPrice(item.unitPrice)}</span>
                          </div>
                          <div className="text-xs text-gray-500 mt-1 flex gap-2">
                            <span>Brand: {product?.brand || 'N/A'}</span>
                            <span>Model: {variant?.storage || 'N/A'}</span>
                            <span>Color: {variant?.color || 'N/A'}</span>
                          </div>
                          <div className="text-xs text-gray-500 mt-1">IMEI: <span className="font-mono">{item.stockUnitId?.imei || 'N/A'}</span></div>
                        </div>
                      );
                    })}
                  </div>

                  {selectedSale.plan && (guarantor.name || guarantor.phone) && (
                    <div className="no-print">
                      <p className="text-xs font-bold text-gray-500 uppercase mb-2">Guarantor Information</p>
                      <div className="bg-white border border-gray-100 p-3 rounded-lg text-xs space-y-1.5">
                        {guarantor.name && <div className="flex justify-between"><span className="text-gray-500">Name:</span> <span className="font-medium text-gray-800">{guarantor.name}</span></div>}
                        {guarantor.cnic && <div className="flex justify-between"><span className="text-gray-500">CNIC:</span> <span className="font-medium text-gray-800">{guarantor.cnic}</span></div>}
                        {guarantor.phone && <div className="flex justify-between"><span className="text-gray-500">Phone:</span> <span className="font-medium text-gray-800">{guarantor.phone}</span></div>}
                        {guarantor.address && <div className="flex justify-between"><span className="text-gray-500">Address:</span> <span className="font-medium text-gray-800">{guarantor.address}</span></div>}
                      </div>
                    </div>
                  )}

                  {selectedSale.plan ? (
                    nextPayment ? (
                      <div className="bg-blue-50 p-3 rounded-lg text-center border border-blue-100">
                        <p className="text-xs text-blue-600 font-semibold uppercase">Next Payment Due</p>
                        <p className="text-lg font-bold text-blue-700 mt-1">{formatPrice(nextPayment.amountDue - nextPayment.paidAmount)}</p>
                        <p className="text-xs text-gray-500 mt-1">Due on {new Date(nextPayment.dueDate).toLocaleDateString()}</p>
                      </div>
                    ) : (
                      <div className="bg-green-50 p-3 rounded-lg text-center border border-green-100"><p className="text-sm font-bold text-green-700">✓ Installment Completed</p></div>
                    )
                  ) : null}

                  <div className="space-y-2 pt-2 no-print">
                    {selectedSale.plan && selectedSale.plan.status !== 'completed' && (
                      <>
                        {!showPayForm ? (
                          <button onClick={() => setShowPayForm(true)} className="w-full bg-green-600 text-white py-2 rounded-md hover:bg-green-700 font-medium">Record Payment</button>
                        ) : (
                          <form onSubmit={handleRecordPayment} className="space-y-2 bg-gray-50 p-3 rounded-lg border border-gray-200">
                            <select value={selectedMonthIndex} onChange={(e) => handleScheduleMonthChange(Number(e.target.value))} className="w-full border rounded p-2 text-sm">
                              {selectedSale.plan.schedule.map((entry, index) => (
                                <option key={index} value={index} disabled={entry.status === 'paid'}>Month {index + 1} {entry.status === 'paid' ? '(Paid)' : `(- ${formatPrice(entry.amountDue - entry.paidAmount)})`}</option>
                              ))}
                            </select>
                            <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" className="w-full border rounded p-2 text-sm" required />
                            <select value={method} onChange={(e) => setMethod(e.target.value)} className="w-full border rounded p-2 text-sm">
                              <option value="cash">Cash</option><option value="card">Card</option><option value="transfer">Transfer</option>
                            </select>
                            
                            {/* NEW: Overpayment Validation Warning */}
                            {isOverpaying && (
                              <p className="text-red-500 text-xs">Amount exceeds total remaining balance (Rs {planRemainingBalance.toLocaleString()}).</p>
                            )}

                            <div className="flex gap-2">
                              <button type="button" onClick={() => setShowPayForm(false)} className="flex-1 bg-gray-200 py-2 rounded text-sm">Cancel</button>
                              {/* NEW: Disable button if amount is invalid or exceeds remaining balance */}
                              <button 
                                type="submit" 
                                disabled={isOverpaying || isInvalidAmount} 
                                className="flex-1 bg-green-600 text-white py-2 rounded text-sm hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                Save
                              </button>
                            </div>
                          </form>
                        )}
                      </>
                    )}
                    <button onClick={() => window.print()} className="w-full bg-gray-100 text-gray-700 py-2 rounded-md hover:bg-gray-200 font-medium text-sm">Print Invoice</button>
                  </div>

                  {selectedSale.plan && (
                    <div className="border-t pt-4 mt-4">
                      <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Monthly Schedule & Due Dates</h4>
                      <div className="border rounded-lg overflow-hidden">
                        <table className="w-full text-xs">
                          <thead className="bg-gray-100"><tr><th className="text-left p-2">Month</th><th className="text-left p-2">Due Date</th><th className="text-right p-2">Due</th><th className="text-right p-2">Paid</th><th className="text-center p-2">Status</th></tr></thead>
                          <tbody>
                            {selectedSale.plan.schedule.map((entry, index) => (
                              <tr key={index} className="border-t">
                                <td className="p-2 font-medium text-gray-700">M{index + 1}</td>
                                <td className="p-2 text-gray-600">{new Date(entry.dueDate).toLocaleDateString()}</td>
                                <td className="p-2 text-right text-gray-600">{formatPrice(entry.amountDue)}</td>
                                <td className="p-2 text-right font-medium text-green-600">{formatPrice(entry.paidAmount)}</td>
                                <td className="p-2 text-center"><span className={`px-2 py-1 rounded text-xs ${entry.status === 'paid' ? 'bg-green-100 text-green-800' : entry.status === 'overdue' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>{entry.status}</span></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="h-64 flex items-center justify-center"><p className="text-gray-400 text-sm">Select a sale from the left to view details.</p></div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sales;