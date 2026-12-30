import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? '',
  authDomain: 'meal-prep-8e372.firebaseapp.com',
  projectId: 'meal-prep-8e372',
  storageBucket: 'meal-prep-8e372.firebasestorage.app',
  messagingSenderId: '476308634181',
  appId: '1:476308634181:web:cf01fbe1b56c065e48c12c',
  measurementId: 'G-KZCBS8KD51',
};

export const firebaseConfigured = config.apiKey.length > 0;
export const firebaseApp = getApps().length ? getApp() : initializeApp(config);
export const auth = getAuth(firebaseApp);
export const firestore = getFirestore(firebaseApp);
