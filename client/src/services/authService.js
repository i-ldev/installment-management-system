import api from './api';

const registerStaff = (data) => api.post('/auth/register', data);
const getUsers = () => api.get('/auth/users');
const updateUser = (id, data) => api.put(`/auth/users/${id}`, data); // MUST BE HERE
const deleteUser = (id) => api.delete(`/auth/users/${id}`); // MUST BE HERE

export default { registerStaff, getUsers, updateUser, deleteUser }; // MUST BE EXPORTED