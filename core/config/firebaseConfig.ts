
// Production configuration - REPLACE with your actual Firebase project details
const prodConfig = {
    apiKey: "your_api_key",
    authDomain: "your_auth_domain",
    projectId: "your_project_id",
    storageBucket: "your_storage_bucket",
    messagingSenderId: "your_messaging_sender_id",
    appId: "your_app_id"
};

// Development configuration using demo values for local emulator
const devConfig = {
    apiKey: "demo-key",
    authDomain: "demo-brookspeed.firebaseapp.com",
    projectId: "brookspeed-local", // A valid project ID format is important for the SDK
    storageBucket: "demo-brookspeed.appspot.com",
    messagingSenderId: "1234567890",
    appId: "1:1234567890:web:abcdef1234567890"
};

// Conditionally export the correct configuration based on the environment
export const firebaseConfig = import.meta.env.PROD ? prodConfig : devConfig;

// Use a different collection name for production and development
export const COLLECTION_NAME = import.meta.env.PROD ? "brooks_users" : "brooks_speed_test";

