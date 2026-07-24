import api from './api';

const getProducts = (search = '') => api.get(`/products?search=${search}`);
const getProductById = (id) => api.get(`/products/${id}`);
const createProduct = (data) => api.post('/products', data);
const updateProduct = (id, data) => api.put(`/products/${id}`, data);
const deleteProduct = (id) => api.delete(`/products/${id}`);

export default { getProducts, getProductById, createProduct, updateProduct, deleteProduct };