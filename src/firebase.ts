
import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAVgRQ46Sgm5vhafqhC0WAXwqaKnophVGo",
  authDomain: "mt-cafe.firebaseapp.com",
  projectId: "mt-cafe",
  storageBucket: "mt-cafe.firebasestorage.app",
  messagingSenderId: "580932762497",
  appId: "1:580932762497:web:cdf2f850bc367bd76b8680",
  measurementId: "G-DQP9THXY2C",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Authentication
export const auth = getAuth(app);

// Configure Google provider
export const googleProvider = new GoogleAuthProvider();

googleProvider.setCustomParameters({
  prompt: "select_account",
});

export default app;
