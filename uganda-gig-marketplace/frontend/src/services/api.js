import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api/v1';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  registerWorker: (data) => api.post('/auth/register/worker', data),
  registerClient: (data) => api.post('/auth/register/client', data),
  verifyPhone: (data) => api.post('/auth/verify-phone', data),
  resendOTP: (data) => api.post('/auth/resend-otp', data)
};

// Jobs API
export const jobsAPI = {
  createJob: (data) => api.post('/jobs', data),
  getJobs: (params) => api.get('/jobs', { params }),
  getMatchedWorkers: (jobId, params) => 
    api.get(`/jobs/${jobId}/matches`, { params }),
  applyToJob: (jobId, data) => api.post(`/jobs/${jobId}/apply`, data)
};

// Ratings API
export const ratingsAPI = {
  submitRating: (jobId, data) => api.post(`/jobs/${jobId}/rating`, data),
  getWorkerRatings: (workerId, params) => 
    api.get(`/workers/${workerId}/ratings`, { params }),
  respondToReview: (reviewId, data) => 
    api.post(`/reviews/${reviewId}/respond`, data),
  markHelpful: (reviewId) => api.post(`/reviews/${reviewId}/helpful`)
};

export default api;
