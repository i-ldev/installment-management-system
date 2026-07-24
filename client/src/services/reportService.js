import api from './api';

const getDashboardSummary = () => api.get('/reports/summary');
const getRecentActivity = () => api.get('/reports/recent-activity');
const getMonthlySales = () => api.get('/reports/monthly-sales');
const getOverdueList = () => api.get('/reports/overdue-list');
const getDashboardFocus = () => api.get('/reports/dashboard-focus');
const getCustomerFocus = (customerId) => api.get(`/reports/customer-focus/${customerId}`);
// FIX: Pass the month parameter to the backend
const getSalesSummary = (month = '') => api.get(`/reports/sales-summary?month=${month}`);

export default { 
  getDashboardSummary, 
  getRecentActivity, 
  getMonthlySales, 
  getOverdueList, 
  getDashboardFocus,
  getCustomerFocus,
  getSalesSummary 
};