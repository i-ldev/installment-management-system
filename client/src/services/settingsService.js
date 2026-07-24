import api from './api';

const getSettings = () => api.get('/settings');
const updateSettings = (data) => api.put('/settings', data);

export default { getSettings, updateSettings };