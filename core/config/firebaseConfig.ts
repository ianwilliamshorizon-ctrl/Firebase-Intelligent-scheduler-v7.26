
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, setDoc, deleteDoc, collection, getDocs, onSnapshot, Firestore, connectFirestoreEmulator } from 'firebase/firestore';

// Firebase configuration using Vite environment variables
export const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Check if the Vite environment variables for emulators is set to true
const useEmulators = import.meta.env.VITE_USE_EMULATORS === 'true';

if (!firebaseConfig.projectId) {
    throw new Error('VITE_FIREBASE_PROJECT_ID is not set in your .env file. Please copy .env.example to .env.local and set the values.');
}

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Connect to emulators if useEmulators is true
if (useEmulators) {
    console.log('Connecting to Firestore emulator');
    connectFirestoreEmulator(db, 'localhost', 8080);
}


// Define the collection name, now updated for UAT
export const COLLECTION_NAME = 'brooks_scheduling_app_uat';

// --- Firestore Utility Functions ---

export const setItem = async (key: string, data: any): Promise<void> => {
    if (!db) {
        console.error("Firestore is not initialized");
        return;
    }
    try {
        await setDoc(doc(db, COLLECTION_NAME, key), data, { merge: true });
    } catch (error) {
        console.error(`Error setting item with key ${key}:`, error);
        throw error;
    }
};

export const getItem = async (key: string): Promise<any> => {
     if (!db) {
        console.error("Firestore is not initialized");
        return null;
    }
    try {
        const docRef = doc(db, COLLECTION_NAME, key);
        const docSnap = await getDoc(docRef);
        return docSnap.exists() ? docSnap.data() : null;
    } catch (error) {
        console.error(`Error getting item with key ${key}:`, error);
        throw error;
    }
};
