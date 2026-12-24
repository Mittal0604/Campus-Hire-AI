import api from './api';

export const createOrder = async () => {
  const response = await api.post('/payments/create-order');
  return response.data;
};

export const verifyPayment = async (payload) => {
  const response = await api.post('/payments/verify', payload);
  return response.data;
};
