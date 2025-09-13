import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Your computer's local IP address and the port your FastAPI backend is running on.
// If your IP address changes, you will need to update this value.
const API_BASE_URL = 'http://192.168.31.110:8000';

// ================================================================
// 1. AXIOS INSTANCE
// This creates a reusable instance of Axios with a base URL.
// ================================================================
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ================================================================
// 2. TOKEN MANAGEMENT
// These functions handle storing and retrieving the user's token.
// ================================================================
export const saveToken = async (token: string): Promise<void> => {
  try {
    await AsyncStorage.setItem('userToken', token);
  } catch (error) {
    console.error('Failed to save the token to storage', error);
    throw error;
  }
};

export const loadToken = async (): Promise<string | null> => {
  try {
    const token = await AsyncStorage.getItem('userToken');
    return token;
  } catch (error) {
    console.error('Failed to load the token from storage', error);
    return null;
  }
};

export const removeToken = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem('userToken');
  } catch (error) {
    console.error('Failed to remove the token from storage', error);
    throw error;
  }
};

// ================================================================
// 3. API REQUESTS
// These functions wrap the axios calls for your specific endpoints.
// ================================================================

// This function handles user login and saves the token.
export const loginUser = async (loginData: any) => {
  try {
    const response = await api.post('/login', loginData);
    if (response.data && response.data.token) {
      await saveToken(response.data.token);
    }
    return response.data;
  } catch (error) {
    console.error('Login failed', error);
    throw error; // Re-throw the error for the component to handle
  }
};

// This function handles user registration.
export const registerUser = async (registerData: any) => {
  try {
    const response = await api.post('/register', registerData);
    return response.data;
  } catch (error) {
    console.error('Registration failed', error);
    throw error;
  }
};

// This function is for making API calls that require a token.
export const authenticatedRequest = async (method: string, url: string, data?: any) => {
  try {
    const token = await loadToken();
    if (!token) {
      throw new Error('No authentication token found');
    }

    const config = {
      method,
      url,
      data,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    };

    const response = await api.request(config);
    return response.data;
  } catch (error) {
    console.error('Authenticated request failed', error);
    throw error;
  }
};

// ================================================================
// 4. EXAMPLE USAGE (for a protected endpoint)
// You would use this function in a component to fetch data that requires a token.
// ================================================================
export const fetchProtectedData = async () => {
  return authenticatedRequest('get', '/protected_data');
};
