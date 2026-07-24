import api from './api';

const getStockUnits = (productId = '') => {
  const url = productId ? `/stockunits?productId=${productId}` : '/stockunits';
  return api.get(url);
};

const createStockUnit = (data) => api.post('/stockunits', data);
const bulkCreateStockUnits = (dataArray) => api.post('/stockunits/bulk', dataArray);
const updateStockUnit = (id, data) => api.put(`/stockunits/${id}`, data); // NEW
const deleteStockUnit = (id) => api.delete(`/stockunits/${id}`);

export default { 
  getStockUnits, 
  createStockUnit, 
  bulkCreateStockUnits, 
  updateStockUnit, 
  deleteStockUnit 
};