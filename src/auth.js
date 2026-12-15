
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  signOut,
  updateProfile
} from "firebase/auth";

import { auth, googleProvider } from "./firebase";

// Create account
export async function signUp(email, password, name) {
  const result = await createUserWithEmailAndPassword(
    auth,
    email,
    password
  );

  await updateProfile(result.user, {
    displayName: name
  });

  return result.user;
}

// Email and password login
export async function login(email, password) {
  const result = await signInWithEmailAndPassword(
    auth,
    email,
    password
  );

  return result.user;
}

// Google login
export async function loginWithGoogle() {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

// Password reset
export async function resetPassword(email) {
  return sendPasswordResetEmail(auth, email);
}

// Logout
export async function logout() {
  return signOut(auth);
}
