import { useState, useEffect, useRef } from 'react';
import stockUnitService from '../../services/stockUnitService';
import { Html5Qrcode } from 'html5-qrcode';
import toast from 'react-hot-toast';

const StockUnitList = ({ product, onClose }) => {
  const [stockUnits, setStockUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Single Add Form State
  const [imei1, setImei1] = useState('');
  const [imei2, setImei2] = useState('');
  const [variantIndex, setVariantIndex] = useState(0);
  
  // Bulk Add State
  const [bulkImeis, setBulkImeis] = useState('');
  
  // Edit State
  const [editingId, setEditingId] = useState(null);
  const [editImei1, setEditImei1] = useState('');
  const [editImei2, setEditImei2] = useState('');
  
  // Scanner State
  const [scanningField, setScanningField] = useState(null); 
  const scannerRef = useRef(null);

  // Calculate Limit
  const maxAllowed = product?.supplier?.quantity || 0;
  const currentCount = stockUnits.length;
  const isLimitReached = maxAllowed > 0 && currentCount >= maxAllowed;
  const remaining = maxAllowed - currentCount;

  useEffect(() => {
    fetchStock();
  }, [product]);

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const fetchStock = async () => {
    try {
      const { data } = await stockUnitService.getStockUnits(product._id);
      setStockUnits(data);
    } catch (error) {
      console.error('Error fetching stock', error);
    } finally {
      setLoading(false);
    }
  };

  // FIX: Bulletproof scan function with try/catch to prevent white screen crashes
  const startScan = async (field) => {
    if (scanningField) return; 
    setScanningField(field);
    
    // Wait for DOM to render the div, then start camera
    setTimeout(async () => {
      try {
        const html5QrCode = new Html5Qrcode("imei-reader");
        scannerRef.current = html5QrCode;
        
        await html5QrCode.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 150 } },
          (decodedText) => {
            if (field === 'imei1') setImei1(decodedText);
            if (field === 'imei2') setImei2(decodedText);
            stopScan();
          },
          () => {} 
        );
      } catch (err) {
        console.error("Scanner Error:", err);
        toast.error("Camera access failed or was denied. Please type the IMEI manually.");
        // Clean up state safely so React doesn't crash
        if (scannerRef.current) {
          try {
            scannerRef.current.clear();
          } catch (e) {}
          scannerRef.current = null;
        }
        setScanningField(null);
      }
    }, 100);
  };

  const stopScan = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch (e) {
        console.error("Error stopping scanner:", e);
      } finally {
        scannerRef.current = null;
        setScanningField(null);
      }
    } else {
      setScanningField(null);
    }
  };

  const handleAddSingle = async (e) => {
    e.preventDefault();
    if (!imei1) {
      toast.error("Primary IMEI is required");
      return;
    }
    try {
      await stockUnitService.createStockUnit({ 
        productId: product._id, 
        variantIndex, 
        imei: imei1,
        imei2: imei2 || undefined 
      });
      toast.success('Stock unit added');
      setImei1('');
      setImei2('');
      fetchStock();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add IMEI');
    }
  };

  const handleBulkAdd = async (e) => {
    e.preventDefault();
    const lines = bulkImeis.split('\n').filter(line => line.trim() !== '');
    
    const payload = lines.map(line => {
      const parts = line.split(',').map(p => p.trim());
      return {
        productId: product._id,
        variantIndex,
        imei: parts[0],
        imei2: parts[1] || undefined
      };
    });

    if (payload.length === 0) return;

    try {
      await stockUnitService.bulkCreateStockUnits(payload);
      toast.success('Bulk IMEIs added');
      setBulkImeis('');
      fetchStock();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add bulk IMEIs');
    }
  };

  const handleEditClick = (unit) => {
    setEditingId(unit._id);
    setEditImei1(unit.imei);
    setEditImei2(unit.imei2 || '');
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditImei1('');
    setEditImei2('');
  };

  const handleSaveEdit = async (id) => {
    try {
      await stockUnitService.updateStockUnit(id, { 
        imei: editImei1, 
        imei2: editImei2 
      });
      toast.success('IMEI updated successfully');
      handleCancelEdit();
      fetchStock();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update IMEI');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this stock unit?')) {
      try {
        await stockUnitService.deleteStockUnit(id);
        fetchStock();
        toast.success('Stock unit deleted');
      } catch (error) {
        toast.error('Failed to delete');
      }
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex justify-between items-center mb-4 border-b pb-4">
        <div>
          <h3 className="text-lg font-bold text-gray-800">Manage Stock</h3>
          <p className="text-xs text-gray-500">{product.name} ({product.brand})</p>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
      </div>

      {/* Limit Progress Bar */}
      {maxAllowed > 0 && (
        <div className={`mb-4 p-3 rounded-lg border ${isLimitReached ? 'bg-green-50 border-green-200' : 'bg-blue-50 border-blue-200'}`}>
          <div className="flex justify-between text-xs font-medium mb-1">
            <span className={isLimitReached ? 'text-green-700' : 'text-blue-700'}>
              {isLimitReached ? '✓ All Units Added' : `${remaining} Slots Remaining`}
            </span>
            <span className="text-gray-600">{currentCount} / {maxAllowed} Added</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-1.5">
            <div 
              className={`h-1.5 rounded-full transition-all ${isLimitReached ? 'bg-green-500' : 'bg-blue-500'}`} 
              style={{ width: `${(currentCount / maxAllowed) * 100}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* Scanner Camera Container */}
      {scanningField && (
        <div className="mb-4 p-4 bg-gray-900 rounded-lg relative">
          <div id="imei-reader" className="w-full rounded-lg overflow-hidden"></div>
          <button 
            onClick={stopScan} 
            className="absolute top-2 right-2 bg-red-600 text-white px-3 py-1 rounded text-sm z-10"
          >
            Cancel Scan
          </button>
          <p className="text-white text-xs text-center mt-2">Scanning for {scanningField.toUpperCase()}...</p>
        </div>
      )}

      <div className="flex-1 overflow-y-auto pr-2 space-y-6">
        
        {/* Limit Reached Warning */}
        {isLimitReached ? (
          <div className="text-center py-8 bg-gray-50 rounded-lg">
            <p className="text-green-600 font-semibold mb-2">Inventory Complete</p>
            <p className="text-xs text-gray-500">You have added all {maxAllowed} units purchased from the supplier.</p>
          </div>
        ) : (
          <>
            {/* Single Add Form */}
            <div>
              <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Add Single Unit</h4>
              <form onSubmit={handleAddSingle} className="space-y-3 bg-gray-50 p-3 rounded-lg border border-gray-100">
                <select 
                  value={variantIndex} 
                  onChange={(e) => setVariantIndex(Number(e.target.value))} 
                  className="w-full border rounded-md p-2 text-sm bg-white"
                >
                  {product.variants.map((v, i) => (
                    <option key={i} value={i}>{v.storage} | {v.color}</option>
                  ))}
                </select>

                <div>
                  <label className="text-[10px] font-medium text-gray-600 uppercase">Primary IMEI *</label>
                  <div className="flex gap-2 mt-0.5">
                    <input 
                      type="text" 
                      value={imei1} 
                      onChange={(e) => setImei1(e.target.value)} 
                      className="flex-1 border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" 
                      required
                    />
                    <button 
                      type="button" 
                      onClick={() => scanningField ? stopScan() : startScan('imei1')} 
                      className={`p-2 rounded-md text-white ${scanningField === 'imei1' ? 'bg-red-600' : 'bg-gray-800'}`}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-medium text-gray-600 uppercase">Secondary IMEI (Optional)</label>
                  <div className="flex gap-2 mt-0.5">
                    <input 
                      type="text" 
                      value={imei2} 
                      onChange={(e) => setImei2(e.target.value)} 
                      className="flex-1 border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" 
                    />
                    <button 
                      type="button" 
                      onClick={() => scanningField ? stopScan() : startScan('imei2')} 
                      className={`p-2 rounded-md text-white ${scanningField === 'imei2' ? 'bg-red-600' : 'bg-gray-800'}`}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </button>
                  </div>
                </div>

                <button type="submit" className="w-full bg-green-600 text-white py-2 rounded-md hover:bg-green-700 text-sm font-medium">
                  Add to Inventory
                </button>
              </form>
            </div>

            {/* Bulk Add Form */}
            <details className="group">
              <summary className="cursor-pointer text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 group-open:rotate-90 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                Bulk Add (Shipment)
              </summary>
              <form onSubmit={handleBulkAdd} className="mt-2 space-y-2 bg-blue-50 p-3 rounded-lg border border-blue-100">
                <textarea 
                  placeholder="Format: IMEI1,IMEI2 (one per line)&#10;356938035643809,356938035643810&#10;356938035643811"
                  value={bulkImeis}
                  onChange={(e) => setBulkImeis(e.target.value)}
                  className="w-full border rounded p-2 text-xs h-24 font-mono bg-white"
                  required
                />
                <button type="submit" className="w-full bg-blue-600 text-white px-3 py-2 rounded text-sm hover:bg-blue-700">
                  Add All to Stock
                </button>
              </form>
            </details>
          </>
        )}

        {/* Existing Stock Table */}
        <div>
          <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Current Inventory ({stockUnits.length})</h4>
          {loading ? <p className="text-gray-400 text-sm">Loading...</p> : (
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="text-left p-2">IMEI 1</th>
                    <th className="text-left p-2">IMEI 2</th>
                    <th className="text-left p-2">Variant</th>
                    <th className="text-right p-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {stockUnits.length === 0 ? (
                    <tr><td colSpan="4" className="text-center p-4 text-gray-400">No stock units added yet.</td></tr>
                  ) : (
                    stockUnits.map(unit => (
                      <tr key={unit._id} className="border-t hover:bg-gray-50">
                        {editingId === unit._id ? (
                          <>
                            <td className="p-1">
                              <input 
                                type="text" 
                                value={editImei1} 
                                onChange={(e) => setEditImei1(e.target.value)} 
                                className="w-full border rounded p-1 text-xs font-mono bg-white"
                              />
                            </td>
                            <td className="p-1">
                              <input 
                                type="text" 
                                value={editImei2} 
                                onChange={(e) => setEditImei2(e.target.value)} 
                                className="w-full border rounded p-1 text-xs font-mono bg-white"
                              />
                            </td>
                            <td className="p-2 text-gray-600">{product.variants[unit.variantIndex]?.storage}</td>
                            <td className="p-1 text-right space-x-1">
                              <button onClick={() => handleSaveEdit(unit._id)} className="text-green-600 hover:text-green-800 font-medium">Save</button>
                              <button onClick={handleCancelEdit} className="text-gray-500 hover:text-gray-700 font-medium">Cancel</button>
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="p-2 font-mono text-gray-800">{unit.imei}</td>
                            <td className="p-2 font-mono text-gray-500">{unit.imei2 || '-'}</td>
                            <td className="p-2 text-gray-600">{product.variants[unit.variantIndex]?.storage}</td>
                            <td className="p-2 text-right space-x-2">
                              {unit.status === 'in-stock' && (
                                <>
                                  <button onClick={() => handleEditClick(unit)} className="text-indigo-600 hover:text-indigo-800 font-medium">Edit</button>
                                  <button onClick={() => handleDelete(unit._id)} className="text-red-500 hover:text-red-700 font-medium">Delete</button>
                                </>
                              )}
                            </td>
                          </>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StockUnitList;