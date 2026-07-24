import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import customerService from '../../services/customerService';

const CustomerForm = ({ customer, onSave, onClose }) => {
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm();

  useEffect(() => {
    if (customer) {
      reset(customer); // Fill form if editing
    } else {
      reset({ name: '', cnic: '', phone: '', address: '' }); // Clear form if adding
    }
  }, [customer, reset]);

  const onSubmit = async (data) => {
    try {
      if (customer) {
        await customerService.updateCustomer(customer._id, data);
      } else {
        await customerService.createCustomer(data);
      }
      onSave(); // Tell parent to refresh table and close modal
    } catch (error) {
      console.error('Failed to save customer', error.response?.data?.message);
      // You could add error state here to show in the UI
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
        <h2 className="text-xl font-bold mb-4">{customer ? 'Edit Customer' : 'Add Customer'}</h2>
        
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Name</label>
            <input
              type="text"
              {...register('name', { required: 'Name is required' })}
              className="mt-1 w-full border rounded-md p-2 focus:ring-2 focus:ring-blue-500"
            />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">CNIC</label>
            <input
              type="text"
              placeholder="12345-1234567-1"
              {...register('cnic', { required: 'CNIC is required', pattern: { value: /^\d{5}-\d{7}-\d{1}$/, message: 'Invalid CNIC format' } })}
              className="mt-1 w-full border rounded-md p-2 focus:ring-2 focus:ring-blue-500"
            />
            {errors.cnic && <p className="text-red-500 text-xs mt-1">{errors.cnic.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Phone</label>
            <input
              type="text"
              {...register('phone', { required: 'Phone is required' })}
              className="mt-1 w-full border rounded-md p-2 focus:ring-2 focus:ring-blue-500"
            />
            {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Address</label>
            <textarea
              {...register('address')}
              className="mt-1 w-full border rounded-md p-2 focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 rounded-md hover:bg-gray-300">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50">
              {isSubmitting ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CustomerForm;