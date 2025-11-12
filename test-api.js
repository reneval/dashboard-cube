// Simple test script to verify API functionality
import 'dotenv/config';

console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('JWT_SECRET:', process.env.JWT_SECRET ? 'Set' : 'Not set');
console.log('Development mode:', process.env.NODE_ENV === 'development');

