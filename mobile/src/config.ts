// For a physical phone, use the computer's Wi-Fi IPv4 address.
// Override at build time with EXPO_PUBLIC_API_URL when the backend is deployed.
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://192.168.1.86:4005';
