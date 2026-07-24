import { useState, useEffect } from 'react';
import customerService from '../services/customerService';
import saleService from '../services/saleService';
import installmentService from '../services/installmentService';
import { useAuth } from '../context/AuthContext';
import CustomerForm from '../components/customers/CustomerForm';
import ConfirmModal from '../components/ui/ConfirmModal';
import toast from 'react-hot-toast';

const Customers = () => {
  const { user } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [sales, setSales] = useState([]); 
  const [summary, setSummary] = useState(null);
  const [activeIds, setActiveIds] = useState([]);
  
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  
  // Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 6; 
  
  // Modals & Selected Customer
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  
  // Delete Modal State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState(null);
  const [deleteBlocked, setDeleteBlocked] = useState(false); 

  const fetchData = async () => {
    try {
      const [custRes, summaryRes, salesRes, instRes] = await Promise.all([
        customerService.getCustomers(search),
        customerService.getCustomerSummary(),
        saleService.getSales(), 
        installmentService.getPlans()
      ]);
      
      setCustomers(custRes.data);
      setSummary(summaryRes.data);
      setSales(salesRes.data); 
      
      const activePlans = instRes.data.filter(p => p.status === 'active');
      const activeSaleIds = activePlans.map(p => p.saleId?._id);
      const activeCustomerIds = salesRes.data
        .filter(s => activeSaleIds.includes(s._id))
        .map(s => s.customerId?._id);
        
      setActiveIds(activeCustomerIds);
      
      if (custRes.data.length > 0 && !selectedCustomer) {
        handleSelectCustomer(custRes.data[0]);
      }
    } catch (error) {
      console.error('Error fetching data', error);
    }
  };

  useEffect(() => {
    fetchData();
  }, [search]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, filterStatus]);

  const handleSelectCustomer = (customer) => {
    setSelectedCustomer(customer);
  };

  const handleEdit = (customer) => {
    setEditingCustomer(customer);
    setIsModalOpen(true);
  };

  const handleDeleteClick = (customer) => {
    const hasSales = sales.some(s => String(s.customerId?._id) === String(customer._id));
    setDeleteBlocked(hasSales);
    setCustomerToDelete(customer);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (deleteBlocked) {
      setIsDeleteModalOpen(false);
      return;
    }

    if (!customerToDelete) return;
    try {
      await customerService.deleteCustomer(customerToDelete._id);
      toast.success('Customer deleted successfully');
      setSelectedCustomer(null);
      fetchData();
    } catch (error) {
      const errMsg = error.response?.data?.message || 'Failed to delete customer.';
      toast.error(errMsg);
    } finally {
      setIsDeleteModalOpen(false);
      setCustomerToDelete(null);
      setDeleteBlocked(false);
    }
  };

  const handleSave = () => {
    setIsModalOpen(false);
    setEditingCustomer(null);
    fetchData();
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingCustomer(null);
  };

  const handleExport = () => {
    if (filteredCustomers.length === 0) {
      toast.error("No customers to export.");
      return;
    }

    const headers = ["Name", "CNIC", "Phone", "Address", "Status"];
    const rows = filteredCustomers.map(c => [
      `"${c.name || ''}"`,
      `"${c.cnic || ''}"`,
      `"${c.phone || ''}"`,
      `"${c.address || ''}"`,
      `"${activeIds.includes(c._id) ? 'Active' : 'Inactive'}"`
    ].join(","));
    
    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "customers_list.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success("Customers exported successfully!");
  };

  const filteredCustomers = customers.filter(c => {
    const isActive = activeIds.includes(c._id);
    if (filterStatus === 'active' && !isActive) return false;
    if (filterStatus === 'inactive' && isActive) return false;
    return true;
  });

  const indexOfLast = currentPage * rowsPerPage;
  const indexOfFirst = indexOfLast - rowsPerPage;
  const currentCustomers = filteredCustomers.slice(indexOfFirst, indexOfLast);
  const totalPages = Math.ceil(filteredCustomers.length / rowsPerPage);

  const formatGrowth = (val) => {
    if (val === null || val === undefined) return '0%';
    const num = Number(val).toFixed(1);
    return num > 0 ? `+${num}%` : `${num}%`;
  };

  // NEW: Calculate Card Metrics LOCALLY for real-time updates based on filters
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const localActiveCount = filteredCustomers.filter(c => activeIds.includes(c._id)).length;
  const localInactiveCount = filteredCustomers.length - localActiveCount;
  const localNewThisMonth = filteredCustomers.filter(c => new Date(c.createdAt) >= startOfMonth).length;

  const cards = [
    { name: 'Total Customers', value: filteredCustomers.length, change: formatGrowth(summary?.totalCustomersGrowth), color: 'text-blue-600', bg: 'bg-blue-50' },
    { name: 'New This Month', value: localNewThisMonth, change: formatGrowth(summary?.newThisMonthGrowth), color: 'text-green-600', bg: 'bg-green-50' },
    { name: 'Active Customers', value: localActiveCount, change: 'Active', color: 'text-purple-600', bg: 'bg-purple-50' },
    { name: 'Inactive Customers', value: localInactiveCount, change: 'Inactive', color: 'text-red-600', bg: 'bg-red-50' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Customers</h1>
        <button 
          onClick={() => { setEditingCustomer(null); setIsModalOpen(true); }}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 flex items-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
          Add Customer
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((stat) => (
          <div key={stat.name} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
            <p className="text-xs font-medium text-gray-500">{stat.name}</p>
            <div className="flex items-center justify-between mt-1">
              <p className={`text-xl font-bold ${stat.color}`}>{stat.value}</p>
              <span className={`text-xs font-semibold ${stat.color}`}>{stat.change}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Customer List & Toolbar */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
          
          <div className="p-4 border-b border-gray-100 bg-gray-50 flex flex-col md:flex-row gap-3 items-center">
            <input 
              type="text" 
              placeholder="Search by name, phone, or CNIC..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 w-full border rounded-md p-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
            <select 
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full md:w-auto border rounded-md p-2 text-sm focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <button 
              onClick={handleExport}
              className="w-full md:w-auto bg-gray-800 text-white px-4 py-2 rounded-md text-sm flex items-center gap-2 hover:bg-gray-700"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              Export
            </button>
          </div>

          <table className="w-full text-sm">
            <thead className="bg-white text-left text-gray-500 uppercase tracking-wider border-b border-gray-100">
              <tr>
                <th className="p-4 font-medium">Customer</th>
                <th className="p-4 font-medium">CNIC</th>
                <th className="p-4 font-medium">Phone</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {currentCustomers.length === 0 ? (
                <tr><td colSpan="5" className="p-8 text-center text-gray-400">No customers found.</td></tr>
              ) : (
                currentCustomers.map((c) => {
                  const isActive = activeIds.includes(c._id);
                  return (
                    <tr 
                      key={c._id} 
                      onClick={() => handleSelectCustomer(c)}
                      className={`cursor-pointer transition-colors ${selectedCustomer?._id === c._id ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
                    >
                      <td className="p-4">
                        <div className="font-medium text-gray-800">{c.name}</div>
                        <div className="text-xs text-gray-500 truncate max-w-[150px]">{c.address || 'N/A'}</div>
                      </td>
                      <td className="p-4 text-gray-600 font-mono text-xs">{c.cnic}</td>
                      <td className="p-4 text-gray-600">{c.phone}</td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                          {isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-2" onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => handleEdit(c)} className="text-indigo-600 hover:text-indigo-800 font-medium text-xs">Edit</button>
                        {user?.role === 'admin' && (
                          <button onClick={() => handleDeleteClick(c)} className="text-red-500 hover:text-red-700 font-medium text-xs">Delete</button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {filteredCustomers.length > 0 && (
            <div className="flex justify-between items-center p-4 border-t border-gray-100 bg-gray-50 mt-auto">
              <span className="text-xs text-gray-500">Total {filteredCustomers.length} customers</span>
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

        {/* Right: Customer Details Panel */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 sticky top-6 max-h-[calc(100vh-150px)] overflow-y-auto">
            {selectedCustomer ? (
              <>
                <div className="flex justify-between items-start mb-4 border-b pb-4">
                  <div>
                    <h3 className="text-lg font-bold text-gray-800">{selectedCustomer.name}</h3>
                    <p className="text-xs text-gray-500 mt-1">
                      {activeIds.includes(selectedCustomer._id) ? 'Active Customer' : 'Inactive Customer'}
                    </p>
                  </div>
                </div>

                <div className="space-y-4 text-sm">
                  <div className="bg-gray-50 p-4 rounded-lg space-y-3">
                    <div>
                      <p className="text-xs text-gray-500">Phone Number</p>
                      <p className="font-medium text-gray-800 mt-1">{selectedCustomer.phone}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">CNIC Number</p>
                      <p className="font-medium text-gray-800 mt-1 font-mono">{selectedCustomer.cnic}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Address</p>
                      <p className="font-medium text-gray-800 mt-1">{selectedCustomer.address || 'N/A'}</p>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t">
                    <button onClick={() => handleEdit(selectedCustomer)} className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 font-medium flex items-center justify-center gap-2 transition-colors">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                      Edit Customer
                    </button>
                    {user?.role === 'admin' && (
                      <button onClick={() => handleDeleteClick(selectedCustomer)} className="w-full bg-red-50 text-red-600 py-2 rounded-lg hover:bg-red-100 font-medium flex items-center justify-center gap-2 transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        Delete Customer
                      </button>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="h-64 flex items-center justify-center"><p className="text-gray-400 text-sm">Select a customer from the left to view details.</p></div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {isModalOpen && (
        <CustomerForm customer={editingCustomer} onSave={handleSave} onClose={handleCloseModal} />
      )}
      
      {/* Dynamic Delete/Alert Modal */}
      <ConfirmModal 
        isOpen={isDeleteModalOpen}
        title={deleteBlocked ? "Deletion Blocked" : "Delete Customer"}
        message={deleteBlocked ? "This customer has existing sales records and cannot be deleted. Please edit their details instead." : "Are you sure you want to delete this customer? This action cannot be undone."}
        onConfirm={handleConfirmDelete}
        onCancel={() => setIsDeleteModalOpen(false)}
        confirmText={deleteBlocked ? "Okay" : "Delete"}
        isDanger={!deleteBlocked} 
      />
    </div>
  );
};

export default Customers;