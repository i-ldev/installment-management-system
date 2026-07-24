import api from './api';

const getLogs = () => api.get('/audit-logs');

export default { getLogs };