import { useState, useEffect } from 'react';
import productService from '../services/productService';
import stockUnitService from '../services/stockUnitService';
import { useDebounce } from '../hooks/useDebounce';
import { useAuth } from '../context/AuthContext';
import ProductForm from '../components/products/ProductForm';
import StockUnitList from '../components/products/StockUnitList';
import ConfirmModal from '../components/ui/ConfirmModal'; // NEW
import toast from 'react-hot-toast';

const Products = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [stockUnits, setStockUnits] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  
  // View States for Right Panel
  const [view, setView] = useState('details'); // 'details', 'form', 'stock'
  const [editingProduct, setEditingProduct] = useState(null);
  
  // NEW: Delete Modal State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  const debouncedSearch = useDebounce(search, 500);

  const getProductStock = (productId) => {
    return stockUnits.filter(u => {
      const unitProductId = u.productId?._id ? String(u.productId._id) : String(u.productId);
      return unitProductId === String(productId) && u.status === 'in-stock';
    }).length;
  };

  const fetchData = async () => {
    try {
      const [prodRes, stockRes] = await Promise.all([
        productService.getProducts(debouncedSearch),
        stockUnitService.getStockUnits()
      ]);
      setProducts(prodRes.data);
      setStockUnits(stockRes.data);
      
      if (prodRes.data.length > 0 && !selectedProduct) {
        setSelectedProduct(prodRes.data[0]);
      }
    } catch (error) {
      console.error('Error fetching data', error);
    }
  };

  useEffect(() => {
    fetchData();
  }, [debouncedSearch]);

  const handleSelectProduct = (product) => {
    setSelectedProduct(product);
    setView('details'); // Switch back to details when clicking a table row
  };

  const handleAddClick = () => {
    setEditingProduct(null);
    setView('form');
  };

  const handleEditClick = () => {
    setEditingProduct(selectedProduct);
    setView('form');
  };

  const handleFormSave = () => {
    setView('details');
    fetchData();
  };

  const handleFormCancel = () => {
    setView('details');
  };

  // NEW: Open Delete Modal
  const handleDeleteClick = () => {
    setIsDeleteModalOpen(true);
  };

  // NEW: Confirm Delete
  const handleConfirmDelete = async () => {
    try {
      await productService.deleteProduct(selectedProduct._id);
      toast.success('Product deleted');
      setSelectedProduct(null);
      fetchData();
    } catch (error) {
      toast.error('Failed to delete product');
    } finally {
      setIsDeleteModalOpen(false);
    }
  };

  const formatPrice = (val) => `Rs ${(Number(val) || 0).toLocaleString()}`;

  const totalProducts = products.length;
  const totalVariants = products.reduce((sum, p) => sum + p.variants.length, 0);
  const outOfStock = products.filter(p => getProductStock(p._id) === 0).length;
  const lowStock = products.filter(p => {
    const count = getProductStock(p._id);
    return count > 0 && count <= 2;
  }).length;

  const cards = [
    { name: 'Total Products', value: totalProducts, color: 'text-blue-600', bg: 'bg-blue-50' },
    { name: 'Low Stock', value: lowStock, color: 'text-yellow-600', bg: 'bg-yellow-50' },
    { name: 'Out of Stock', value: outOfStock, color: 'text-red-600', bg: 'bg-red-50' },
    { name: 'Total Variants', value: totalVariants, color: 'text-purple-600', bg: 'bg-purple-50' },
  ];

  // Calculate stock for details panel
  const selectedStockCount = selectedProduct ? getProductStock(selectedProduct._id) : 0;
  const specs = selectedProduct?.specifications || {};
  const supplier = selectedProduct?.supplier || {};

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Products Management</h1>
        <button 
          onClick={handleAddClick} 
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 flex items-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
          Add Product
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((stat) => (
          <div key={stat.name} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
            <p className="text-xs font-medium text-gray-500">{stat.name}</p>
            <p className={`text-xl font-bold mt-1 ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Product List Table & Search */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100 bg-gray-50">
            <input 
              type="text" 
              placeholder="Search products..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border rounded-md p-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <table className="w-full text-sm">
            <thead className="bg-white text-left text-gray-500 uppercase tracking-wider border-b border-gray-100">
              <tr>
                <th className="p-4 font-medium">Product Name</th>
                <th className="p-4 font-medium">Brand</th>
                <th className="p-4 font-medium text-center">Variants</th>
                <th className="p-4 font-medium">Base Price</th>
                <th className="p-4 font-medium text-center">Stock</th>
                <th className="p-4 font-medium text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {products.length === 0 ? (
                <tr><td colSpan="6" className="p-8 text-center text-gray-400">No products found.</td></tr>
              ) : (
                products.map((product) => {
                  const inStock = getProductStock(product._id);
                  return (
                    <tr 
                      key={product._id} 
                      onClick={() => handleSelectProduct(product)}
                      className={`cursor-pointer transition-colors ${selectedProduct?._id === product._id && view === 'details' ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
                    >
                      <td className="p-4 font-medium text-gray-800">{product.name}</td>
                      <td className="p-4 text-gray-600">{product.brand}</td>
                      <td className="p-4 text-gray-600 text-center">{product.variants.length}</td>
                      <td className="p-4 text-gray-600">{formatPrice(Math.min(...product.variants.map(v => v.price)))}</td>
                      <td className="p-4 text-gray-800 font-medium text-center">{inStock}</td>
                      <td className="p-4 text-center">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          inStock === 0 ? 'bg-red-50 text-red-700' : 
                          inStock <= 2 ? 'bg-yellow-50 text-yellow-700' : 
                          'bg-green-50 text-green-700'
                        }`}>
                          {inStock === 0 ? 'Out of Stock' : inStock <= 2 ? 'Low Stock' : 'In Stock'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Right: Dynamic Panel (Details / Form / Stock) */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 sticky top-6 max-h-[calc(100vh-150px)] overflow-y-auto">
            
            {/* FORM VIEW */}
            {view === 'form' ? (
              <ProductForm 
                product={editingProduct} 
                onSave={handleFormSave} 
                onClose={handleFormCancel} 
              />
            ) : view === 'stock' && selectedProduct ? (
              <StockUnitList 
                product={selectedProduct} 
                onClose={() => setView('details')} 
              />
            ) : selectedProduct ? (
              <>
                {/* DETAILS VIEW */}
                <div className="flex justify-between items-start mb-4 border-b pb-4">
                  <div>
                    <h3 className="text-lg font-bold text-gray-800">{selectedProduct.name}</h3>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <p className="text-xs text-gray-500">
                        {selectedProduct.brand || 'N/A'} • {selectedProduct.category || 'N/A'} • SKU: {(selectedProduct.brand?.substring(0,3).toUpperCase() || 'PRD')}-{selectedProduct.name?.substring(0,3).toUpperCase()}
                      </p>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                        selectedProduct.condition === 'new' ? 'bg-green-100 text-green-700' : 
                        selectedProduct.condition === 'refurbished' ? 'bg-blue-100 text-blue-700' : 
                        'bg-yellow-100 text-yellow-700'
                      }`}>
                        {selectedProduct.condition || 'New'}
                      </span>
                      {selectedProduct.warranty && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700">
                          {selectedProduct.warranty}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 mb-6">
                  <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Pricing & Inventory Overview</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-gray-500">Price Range</p>
                      <p className="font-bold text-gray-800 mt-1">
                        {formatPrice(Math.min(...selectedProduct.variants.map(v => v.price)))} - {formatPrice(Math.max(...selectedProduct.variants.map(v => v.price)))}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Total Variants</p>
                      <p className="font-bold text-gray-800 mt-1">{selectedProduct.variants.length}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Total Stock</p>
                      <p className="font-bold text-blue-600 mt-1">{selectedStockCount} Units</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Stock Alert</p>
                      {selectedStockCount <= 2 ? (
                        <p className="font-bold text-red-600 mt-1 text-xs flex items-center gap-1">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                          Low Stock Alert
                        </p>
                      ) : (
                        <p className="font-bold text-green-600 mt-1 text-xs flex items-center gap-1">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                          Healthy Stock
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Product Specifications View */}
                {(specs.processor || specs.ram || specs.display || specs.battery) && (
                  <div className="mb-6">
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Specifications</p>
                    <div className="bg-white border border-gray-100 p-3 rounded-lg text-xs space-y-1.5">
                      {specs.processor && <div className="flex justify-between"><span className="text-gray-500">Processor:</span> <span className="font-medium text-gray-800">{specs.processor}</span></div>}
                      {specs.ram && <div className="flex justify-between"><span className="text-gray-500">RAM:</span> <span className="font-medium text-gray-800">{specs.ram}</span></div>}
                      {specs.display && <div className="flex justify-between"><span className="text-gray-500">Display:</span> <span className="font-medium text-gray-800">{specs.display}</span></div>}
                      {specs.battery && <div className="flex justify-between"><span className="text-gray-500">Battery:</span> <span className="font-medium text-gray-800">{specs.battery}</span></div>}
                      {specs.camera && <div className="flex justify-between"><span className="text-gray-500">Camera:</span> <span className="font-medium text-gray-800">{specs.camera}</span></div>}
                      {specs.os && <div className="flex justify-between"><span className="text-gray-500">OS:</span> <span className="font-medium text-gray-800">{specs.os}</span></div>}
                    </div>
                  </div>
                )}

                <div className="mb-6">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Variants Breakdown</p>
                  <div className="space-y-2">
                    {selectedProduct.variants.map((v, i) => {
                      const variantStock = stockUnits.filter(u => {
                        const unitProductId = u.productId?._id ? String(u.productId._id) : String(u.productId);
                        return unitProductId === String(selectedProduct._id) && u.variantIndex === i && u.status === 'in-stock';
                      }).length;
                      
                      return (
                        <div key={i} className="text-sm bg-white border border-gray-100 p-3 rounded-lg flex justify-between items-center">
                          <div>
                            <p className="font-medium text-gray-800">{v.storage} | {v.color}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs text-gray-500">Price: {formatPrice(v.price)}</span>
                              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${variantStock === 0 ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                                {variantStock} in stock
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Supplier Information View (Admin Only) */}
                {user?.role === 'admin' && (supplier.name || supplier.company) && (
                  <div className="mb-6">
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Supplier Information</p>
                    <div className="bg-white border border-gray-100 p-3 rounded-lg text-xs space-y-1.5">
                      {supplier.name && <div className="flex justify-between"><span className="text-gray-500">Name:</span> <span className="font-medium text-gray-800">{supplier.name}</span></div>}
                      {supplier.cnic && <div className="flex justify-between"><span className="text-gray-500">CNIC:</span> <span className="font-medium text-gray-800">{supplier.cnic}</span></div>}
                      {supplier.company && <div className="flex justify-between"><span className="text-gray-500">Company:</span> <span className="font-medium text-gray-800">{supplier.company}</span></div>}
                      {supplier.phone && <div className="flex justify-between"><span className="text-gray-500">Phone:</span> <span className="font-medium text-gray-800">{supplier.phone}</span></div>}
                      {supplier.address && <div className="flex justify-between"><span className="text-gray-500">Address:</span> <span className="font-medium text-gray-800">{supplier.address}</span></div>}
                      {supplier.invoiceNumber && <div className="flex justify-between"><span className="text-gray-500">Invoice #:</span> <span className="font-medium text-gray-800">{supplier.invoiceNumber}</span></div>}
                      {supplier.purchaseDate && <div className="flex justify-between"><span className="text-gray-500">Date:</span> <span className="font-medium text-gray-800">{new Date(supplier.purchaseDate).toLocaleDateString()}</span></div>}
                      {supplier.quantity && <div className="flex justify-between"><span className="text-gray-500">Qty Bought:</span> <span className="font-medium text-gray-800">{supplier.quantity}</span></div>}
                    </div>
                  </div>
                )}

                <div className="space-y-2 pt-2 border-t mt-4">
                  <button onClick={() => setView('stock')} className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 font-medium flex items-center justify-center gap-2 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
                    Manage Stock (IMEI)
                  </button>
                  <button onClick={handleEditClick} className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 font-medium flex items-center justify-center gap-2 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    Edit Product
                  </button>
                  {user?.role === 'admin' && (
                    <button onClick={handleDeleteClick} className="w-full bg-red-50 text-red-600 py-2 rounded-lg hover:bg-red-100 font-medium flex items-center justify-center gap-2 transition-colors">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      Delete Product
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="h-64 flex items-center justify-center">
                <p className="text-gray-400 text-sm">Select a product from the left to view details.</p>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* NEW: Delete Confirmation Modal */}
      <ConfirmModal 
        isOpen={isDeleteModalOpen}
        title="Delete Product"
        message={`Are you sure you want to delete ${selectedProduct?.name || 'this product'}? This action cannot be undone.`}
        onConfirm={handleConfirmDelete}
        onCancel={() => setIsDeleteModalOpen(false)}
      />
    </div>
  );
};

export default Products;