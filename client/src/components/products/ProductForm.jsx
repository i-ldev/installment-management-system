import { useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import productService from '../../services/productService';
import { useAuth } from '../../context/AuthContext';

const ProductForm = ({ product, onSave, onClose }) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const { register, control, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { 
      condition: 'new',
      warranty: '',
      variants: [{ color: '', storage: '', price: 0, costPrice: 0 }],
      supplier: { name: '', cnic: '', company: '', phone: '', address: '', purchaseDate: '', quantity: 1, invoiceNumber: '' },
      specifications: { processor: '', ram: '', display: '', battery: '', camera: '', os: '' }
    }
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'variants' });

  useEffect(() => {
    if (product) {
      reset(product);
    } else {
      reset({ 
        condition: 'new',
        warranty: '',
        variants: [{ color: '', storage: '', price: 0, costPrice: 0 }],
        supplier: { name: '', cnic: '', company: '', phone: '', address: '', purchaseDate: '', quantity: 1, invoiceNumber: '' },
        specifications: { processor: '', ram: '', display: '', battery: '', camera: '', os: '' }
      });
    }
  }, [product, reset]);

  const onSubmit = async (data) => {
    try {
      if (product) {
        await productService.updateProduct(product._id, data);
      } else {
        await productService.createProduct(data);
      }
      onSave();
    } catch (error) {
      console.error('Failed to save product', error);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex justify-between items-center mb-5 border-b pb-4">
        <h3 className="text-lg font-bold text-gray-800">{product ? 'Edit Product' : 'Add Product'}</h3>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 flex-1 overflow-y-auto pr-2">
        
        {/* Basic Information */}
        <div>
          <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Basic Information</h4>
          <div className="grid grid-cols-1 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-600">Product Name</label>
              <input 
                type="text" 
                {...register('name', { required: 'Required' })} 
                className="mt-1 w-full border border-gray-200 rounded-md p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition" 
              />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-600">Brand</label>
                <input 
                  type="text" 
                  {...register('brand')} 
                  className="mt-1 w-full border border-gray-200 rounded-md p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition" 
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">Category</label>
                <input 
                  type="text" 
                  {...register('category')} 
                  className="mt-1 w-full border border-gray-200 rounded-md p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition" 
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-600">Condition</label>
                <select 
                  {...register('condition', { required: 'Required' })} 
                  className="mt-1 w-full border border-gray-200 rounded-md p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white transition"
                >
                  <option value="new">New</option>
                  <option value="refurbished">Refurbished</option>
                  <option value="used">Used</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">Warranty</label>
                <input 
                  type="text" 
                  placeholder="e.g., 1 Year Official" 
                  {...register('warranty')} 
                  className="mt-1 w-full border border-gray-200 rounded-md p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition" 
                />
              </div>
            </div>
          </div>
        </div>

        {/* Variants & Pricing */}
        <div>
          <div className="flex justify-between items-center mb-3">
            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Variants & Pricing</h4>
            <button 
              type="button" 
              onClick={() => append({ color: '', storage: '', price: 0, costPrice: 0 })} 
              className="text-xs bg-blue-50 text-blue-600 px-2.5 py-1 rounded-md hover:bg-blue-100 font-medium flex items-center gap-1 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
              </svg>
              Add Variant
            </button>
          </div>

          <div className="space-y-3">
            {fields.map((field, index) => (
              <div key={field.id} className="grid grid-cols-1 gap-2 bg-gray-50 p-3 rounded-lg border border-gray-100">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-medium text-gray-600 uppercase">Color</label>
                    <input 
                      type="text" 
                      {...register(`variants.${index}.color`, { required: 'Required' })} 
                      className="mt-0.5 w-full border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" 
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-gray-600 uppercase">Storage</label>
                    <input 
                      type="text" 
                      {...register(`variants.${index}.storage`, { required: 'Required' })} 
                      className="mt-0.5 w-full border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" 
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-medium text-gray-600 uppercase">Selling Price (Rs)</label>
                    <input 
                      type="number" 
                      step="0.01" 
                      {...register(`variants.${index}.price`, { required: 'Required', min: 0 })} 
                      className="mt-0.5 w-full border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" 
                    />
                  </div>
                  
                  {/* Purchase Price - Admin Only */}
                  {isAdmin ? (
                    <div>
                      <label className="text-[10px] font-medium text-gray-600 uppercase">Purchase Price (Rs)</label>
                      <input 
                        type="number" 
                        step="0.01" 
                        {...register(`variants.${index}.costPrice`, { required: 'Required', min: 0 })} 
                        className="mt-0.5 w-full border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-yellow-50" 
                      />
                    </div>
                  ) : (
                    <div className="flex items-center justify-center text-[10px] text-gray-400 italic border border-dashed border-gray-200 rounded-md mt-4">
                      Cost hidden
                    </div>
                  )}
                </div>
                {fields.length > 1 && (
                  <button 
                    type="button" 
                    onClick={() => remove(index)} 
                    className="text-red-500 hover:text-red-700 text-xs font-medium flex items-center gap-1 mt-1"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Remove Variant
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Product Specifications */}
        <div>
          <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Product Specifications</h4>
          <div className="grid grid-cols-2 gap-3 bg-gray-50 p-3 rounded-lg border border-gray-100">
            <div>
              <label className="text-[10px] font-medium text-gray-600 uppercase">Processor (CPU)</label>
              <input type="text" {...register('specifications.processor')} className="mt-0.5 w-full border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" />
            </div>
            <div>
              <label className="text-[10px] font-medium text-gray-600 uppercase">RAM</label>
              <input type="text" {...register('specifications.ram')} className="mt-0.5 w-full border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" />
            </div>
            <div>
              <label className="text-[10px] font-medium text-gray-600 uppercase">Display</label>
              <input type="text" {...register('specifications.display')} className="mt-0.5 w-full border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" />
            </div>
            <div>
              <label className="text-[10px] font-medium text-gray-600 uppercase">Battery</label>
              <input type="text" {...register('specifications.battery')} className="mt-0.5 w-full border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" />
            </div>
            <div>
              <label className="text-[10px] font-medium text-gray-600 uppercase">Camera</label>
              <input type="text" {...register('specifications.camera')} className="mt-0.5 w-full border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" />
            </div>
            <div>
              <label className="text-[10px] font-medium text-gray-600 uppercase">OS</label>
              <input type="text" {...register('specifications.os')} className="mt-0.5 w-full border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" />
            </div>
          </div>
        </div>

        {/* Supplier Information - Admin Only */}
        {isAdmin && (
          <div>
            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Supplier Information</h4>
            <div className="grid grid-cols-2 gap-3 bg-gray-50 p-3 rounded-lg border border-gray-100">
              <div>
                <label className="text-[10px] font-medium text-gray-600 uppercase">Supplier Name</label>
                <input type="text" {...register('supplier.name')} className="mt-0.5 w-full border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" />
              </div>
              <div>
                <label className="text-[10px] font-medium text-gray-600 uppercase">CNIC</label>
                <input type="text" placeholder="35202-1234567-1" {...register('supplier.cnic')} className="mt-0.5 w-full border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" />
              </div>
              <div>
                <label className="text-[10px] font-medium text-gray-600 uppercase">Company</label>
                <input type="text" {...register('supplier.company')} className="mt-0.5 w-full border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" />
              </div>
              <div>
                <label className="text-[10px] font-medium text-gray-600 uppercase">Phone</label>
                <input type="text" {...register('supplier.phone')} className="mt-0.5 w-full border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" />
              </div>
              <div className="col-span-2">
                <label className="text-[10px] font-medium text-gray-600 uppercase">Address</label>
                <input type="text" {...register('supplier.address')} className="mt-0.5 w-full border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" />
              </div>
              <div>
                <label className="text-[10px] font-medium text-gray-600 uppercase">Purchase Date</label>
                <input type="date" {...register('supplier.purchaseDate')} className="mt-0.5 w-full border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" />
              </div>
              <div>
                <label className="text-[10px] font-medium text-gray-600 uppercase">Quantity Bought</label>
                <input type="number" min="1" {...register('supplier.quantity')} className="mt-0.5 w-full border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" />
              </div>
              <div className="col-span-2">
                <label className="text-[10px] font-medium text-gray-600 uppercase">Invoice/Bill #</label>
                <input type="text" {...register('supplier.invoiceNumber')} className="mt-0.5 w-full border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-blue-500 bg-white" />
              </div>
            </div>
          </div>
        )}
      </form>

      {/* Sticky Footer Actions inside the panel */}
      <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 mt-4">
        <button 
          type="button" 
          onClick={onClose} 
          className="px-4 py-2 bg-gray-100 rounded-md hover:bg-gray-200 text-gray-700 font-medium text-sm transition-colors"
        >
          Cancel
        </button>
        <button 
          type="submit" 
          onClick={handleSubmit(onSubmit)}
          disabled={isSubmitting} 
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium text-sm disabled:opacity-50 transition-colors"
        >
          {isSubmitting ? 'Saving...' : 'Save Product'}
        </button>
      </div>
    </div>
  );
};

export default ProductForm;