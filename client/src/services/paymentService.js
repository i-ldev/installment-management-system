import api from './api';

const recordPayment = (data) => api.post('/payments', data);
const getPaymentsByPlan = (planId) => api.get(`/payments/${planId}`);
const getAllPayments = () => api.get('/payments'); // NEW

export default { recordPayment, getPaymentsByPlan, getAllPayments };