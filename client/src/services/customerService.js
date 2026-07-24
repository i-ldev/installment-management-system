import api from './api';

const getCustomers = (search = '') => api.get(`/customers?search=${search}`);
const getCustomerSummary = () => api.get('/customers/summary'); // NEW
const getCustomerById = (id) => api.get(`/customers/${id}`);
const createCustomer = (data) => api.post('/customers', data);
const updateCustomer = (id, data) => api.put(`/customers/${id}`, data);
const deleteCustomer = (id) => api.delete(`/customers/${id}`);

export default { 
  getCustomers, 
  getCustomerSummary, 
  getCustomerById, 
  createCustomer, 
  updateCustomer, 
  deleteCustomer 
};