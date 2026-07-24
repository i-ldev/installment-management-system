import api from './api';

const createSale = (data) => api.post('/sales', data);
const updateSale = (id, data) => api.put(`/sales/${id}`, data); // NEW
const getSales = () => api.get('/sales');
const getSaleById = (id) => api.get(`/sales/${id}`);

export default { createSale, updateSale, getSales, getSaleById };