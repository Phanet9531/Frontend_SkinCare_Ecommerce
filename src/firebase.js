import { getApp, getApps, initializeApp } from 'firebase/app'

// Firebase web identifiers are public. Database credentials stay in Laravel.
const firebaseConfig = {
  apiKey: 'AIzaSyBeFY7wc3OTYM09xJvv1uWLRuz8yy13PJA',
  authDomain: 'skin-care-b0b04.firebaseapp.com',
  projectId: 'skin-care-b0b04',
  storageBucket: 'skin-care-b0b04.firebasestorage.app',
  messagingSenderId: '579415475512',
  appId: '1:579415475512:web:7815eda59533a50f36edcd',
  measurementId: 'G-PPK9RNLE3B',
}

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig)

// Load the read-only catalog client on demand. Checkout and account data stay in Laravel.
export async function getCatalogDatabase() {
  const { getFirestore } = await import('firebase/firestore/lite')
  return getFirestore(app)
}

async function startAnalytics() {
  const { getAnalytics, isSupported } = await import('firebase/analytics')
  if (await isSupported()) getAnalytics(app)
}

if (import.meta.env?.VITE_ENABLE_ANALYTICS === 'true') {
  startAnalytics().catch(() => console.warn('Firebase Analytics is unavailable.'))
}
