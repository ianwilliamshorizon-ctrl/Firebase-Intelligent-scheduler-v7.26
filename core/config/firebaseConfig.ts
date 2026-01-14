
// !!! IMPORTANT !!!
// To enable the separate cloud database, replace the empty strings below 
// with your Firebase project configuration keys from the Firebase Console.
// If these remain empty, the application will fallback to local IndexedDB.

export const firebaseConfig = {
  apiKey: "",             // e.g. "AIzaSy..."
  authDomain: "",         // e.g. "your-app.firebaseapp.com"
  projectId: "",          // e.g. "your-app"
  storageBucket: "",      // e.g. "your-app.appspot.com"
  messagingSenderId: "",  // e.g. "123456789"
  appId: ""               // e.g. "1:1234:web:..."
};

// Collection name in Firestore to store the application data
export const COLLECTION_NAME = 'brookspeed_data';
