import api from './api';

const getPlans = () => api.get('/installments');

export default { getPlans };