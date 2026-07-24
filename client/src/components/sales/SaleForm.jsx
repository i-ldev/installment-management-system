import { useState, useEffect } from 'react';
import customerService from '../../services/customerService';
import stockUnitService from '../../services/stockUnitService';
import saleService from '../../services/saleService';
import toast from 'react-hot-toast';

const SaleForm = ({ existingSale, existingPlan, onSave, onClose }) => {
  const [customers, setCustomers] = useState([]);
  const [stockUnits, setStockUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [customerId, setCustomerId] = useState('');
  const [selectedStockIds, setSelectedStockIds] = useState([]);
  const [saleType, setSaleType] = useState('cash');
  const [discount, setDiscount] = useState(0);
  const [tax, setTax] = useState(0);
  
  const [downPayment, setDownPayment] = useState(0);
  const [durationMonths, setDurationMonths] = useState(3);
  const [guarantor, setGuarantor] = useState({ name: '', cnic: '', phone: '', address: '' });

  const [itemSearch, setItemSearch] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [custRes, stockRes] = await Promise.all([
          customerService.getCustomers(),
          stockUnitService.getStockUnits()
        ]);
        
        let customerList = custRes.data || [];
        
        // FIX: If editing a sale, ensure the assigned customer (even if soft-deleted) is in the dropdown
        if (existingSale && existingSale.customerId) {
          const currentCustId = existingSale.customerId._id || existingSale.customerId;
          if (currentCustId && !customerList.find(c => c._id === currentCustId)) {
            customerList.push(existingSale.customerId); // Add them back to the list so they show up in the dropdown
          }
        }
        
        setCustomers(customerList);
        
        if (existingSale) {
          // Editing Mode: Pre-fill all data
          const currentItems = existingSale.items.map(i => i.stockUnitId);
          const availableStock = (stockRes.data || []).filter(u => u.status === 'in-stock' || currentItems.some(ci => ci._id === u._id));
          setStockUnits(availableStock);
          
          setCustomerId(existingSale.customerId?._id || '');
          setSelectedStockIds(currentItems.map(i => i._id));
          setSaleType(existingSale.saleType);
          setDiscount(existingSale.discount || 0);
          setTax(existingSale.tax || 0);

          if (existingPlan) {
            setDownPayment(existingPlan.downPayment || 0);
            setDurationMonths(existingPlan.durationMonths || 3);
            setGuarantor(existingPlan.guarantor || { name: '', cnic: '', phone: '', address: '' });
          }
        } else {
          setStockUnits((stockRes.data || []).filter(u => u.status === 'in-stock'));
        }
      } catch (error) {
        console.error('Error fetching form data', error);
        toast.error('Failed to load form data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [existingSale, existingPlan]);

  const getUnitPrice = (unit) => {
    if (unit && unit.productId && unit.productId.variants && unit.productId.variants[unit.variantIndex]) {
      return unit.productId.variants[unit.variantIndex].price || 0;
    }
    const existingItem = existingSale?.items.find(i => i.stockUnitId?._id === unit._id);
    return existingItem?.unitPrice || 0;
  };

  const subtotal = selectedStockIds.reduce((sum, stockId) => {
    const unit = stockUnits.find(u => u._id === stockId);
    return sum + getUnitPrice(unit);
  }, 0);
  
  const totalAmount = subtotal - (Number(discount) || 0) + (Number(tax) || 0);

  const handleStockSelection = (stockId) => {
    setSelectedStockIds(prev => 
      prev.includes(stockId) ? prev.filter(id => id !== stockId) : [...prev, stockId]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customerId || selectedStockIds.length === 0) {
      toast.error('Please select a customer and at least one item.');
      return;
    }

    const payload = {
      customerId,
      saleType,
      discount: Number(discount) || 0,
      tax: Number(tax) || 0,
      items: selectedStockIds.map(stockId => {
        const unit = stockUnits.find(u => u._id === stockId);
        return { stockUnitId: stockId, unitPrice: getUnitPrice(unit) };
      }),
    };

    if (saleType === 'installment') {
      payload.downPayment = Number(downPayment) || 0;
      payload.durationMonths = Number(durationMonths);
      payload.guarantor = guarantor;
    }

    try {
      if (existingSale) {
        await saleService.updateSale(existingSale._id, payload);
        toast.success('Sale updated successfully!');
      } else {
        await saleService.createSale(payload);
        toast.success('Sale processed successfully!');
      }
      onSave();
    } catch (error) {
      console.error('Failed to save sale', error.response?.data);
      const msg = error.response?.data?.message || 'Failed to save sale';
      toast.error(msg);
    }
  };

  const filteredStock = stockUnits.filter(unit => {
    const name = unit.productId?.name?.toLowerCase() || '';
    const imei = unit.imei?.toLowerCase() || '';
    return name.includes(itemSearch.toLowerCase()) || imei.includes(itemSearch.toLowerCase());
  });

  if (loading) return <div className="p-8 text-center text-gray-500">Loading Form Data...</div>;

  return (
    <div className="flex flex-col h-full">
      <div className="flex justify-between items-center mb-5 border-b pb-4">
        <h3 className="text-lg font-bold text-gray-800">{existingSale ? 'Edit Sale' : 'New Sale'}</h3>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 flex-1 overflow-y-auto pr-2">
        
        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Customer</label>
            <select 
              value={customerId} 
              onChange={(e) => setCustomerId(e.target.value)} 
              required 
              className="mt-1 w-full border border-gray-200 rounded-md p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
            >
              <option value="">Select Customer...</option>
              {(customers || []).map(c => (
                <option key={c._id} value={c._id}>
                  {c.name} - {c.phone} {c.isDeleted ? '(Deleted)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Select Items</label>
            <input 
              type="text" 
              placeholder="Search by phone name or IMEI..." 
              value={itemSearch}
              onChange={(e) => setItemSearch(e.target.value)}
              className="mt-1 w-full border border-gray-200 rounded-md p-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white mb-2"
            />

            <div className="border border-gray-200 rounded-md p-3 h-40 overflow-y-auto bg-gray-50">
              {filteredStock.length === 0 ? (
                <p className="text-gray-500 text-sm text-center mt-8">No stock matches your search.</p>
              ) : (
                filteredStock.map(unit => (
                  <div key={unit._id} className="flex items-center mb-2 p-1 hover:bg-white rounded transition-colors">
                    <input 
                      type="checkbox" 
                      id={unit._id} 
                      checked={selectedStockIds.includes(unit._id)} 
                      onChange={() => handleStockSelection(unit._id)}
                      className="mr-3 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor={unit._id} className="text-sm text-gray-700 cursor-pointer">
                      {unit.productId?.name || 'Unknown Product'} 
                      <span className="text-gray-400 ml-1">({unit.productId?.variants?.[unit.variantIndex]?.storage || 'N/A'})</span>
                      <br />
                      <span className="text-xs text-gray-500 font-mono">IMEI: {unit.imei} - Rs {getUnitPrice(unit).toLocaleString()}</span>
                    </label>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="flex gap-3 bg-gray-100 p-1 rounded-lg">
          <button type="button" onClick={() => setSaleType('cash')} className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${saleType === 'cash' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500'}`}>Cash Sale</button>
          <button type="button" onClick={() => setSaleType('installment')} className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${saleType === 'installment' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500'}`}>Installment</button>
        </div>

        <div className="grid grid-cols-3 gap-4 items-end">
          <div>
            <label className="text-xs font-medium text-gray-600">Discount (Rs)</label>
            <input type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} className="mt-1 w-full border border-gray-200 rounded-md p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-600">Tax (Rs)</label>
            <input type="number" min="0" value={tax} onChange={(e) => setTax(e.target.value)} className="mt-1 w-full border border-gray-200 rounded-md p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
          </div>
          <div className="bg-blue-50 p-2.5 rounded-md text-center">
            <p className="text-xs text-blue-600 font-medium">Final Total</p>
            <p className="text-lg font-bold text-blue-700">Rs {totalAmount.toLocaleString()}</p>
          </div>
        </div>

        {saleType === 'installment' && (
          <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 space-y-4">
            <h3 className="text-sm font-bold text-blue-800 uppercase tracking-wider">Installment Details</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-gray-600">Down Payment (Rs)</label>
                <input type="number" min="0" value={downPayment} onChange={(e) => setDownPayment(e.target.value)} required className="mt-1 w-full border border-gray-200 rounded-md p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">Duration (Months)</label>
                <input type="number" min="1" max="24" value={durationMonths} onChange={(e) => setDurationMonths(e.target.value)} required className="mt-1 w-full border border-gray-200 rounded-md p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white" />
              </div>
            </div>
            <div className="border-t border-blue-200 pt-3">
              <h4 className="text-xs font-bold text-gray-600 uppercase mb-2">Guarantor Info</h4>
              <div className="grid grid-cols-2 gap-3">
                <input type="text" placeholder="Guarantor Name" value={guarantor.name} onChange={(e) => setGuarantor({...guarantor, name: e.target.value})} className="border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" required />
                <input type="text" placeholder="Guarantor CNIC" value={guarantor.cnic} onChange={(e) => setGuarantor({...guarantor, cnic: e.target.value})} className="border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" required />
                <input type="text" placeholder="Guarantor Phone" value={guarantor.phone} onChange={(e) => setGuarantor({...guarantor, phone: e.target.value})} className="border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" required />
                <input type="text" placeholder="Guarantor Address" value={guarantor.address} onChange={(e) => setGuarantor({...guarantor, address: e.target.value})} className="border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" required />
              </div>
            </div>
          </div>
        )}
      </form>

      <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 mt-4">
        <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-100 rounded-md hover:bg-gray-200 text-gray-700 font-medium text-sm transition-colors">Cancel</button>
        <button type="submit" onClick={handleSubmit} className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 font-medium text-sm disabled:opacity-50 transition-colors">
          {existingSale ? 'Update Sale' : 'Process Sale'}
        </button>
      </div>
    </div>
  );
};

export default SaleForm;