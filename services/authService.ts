import { auth, googleProvider, db } from '../firebase';
import { signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut as firebaseSignOut, updateProfile } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { User, UserRole, UserStatus } from '../types';

export const authService = {
  
  // Helper to format Firebase User to App User
  async _mapFirebaseUser(firebaseUser: any): Promise<User> {
    const userDocRef = doc(db, 'users', firebaseUser.uid);
    const userDoc = await getDoc(userDocRef);

    if (userDoc.exists()) {
      return { id: firebaseUser.uid, ...userDoc.data() } as User;
    } else {
      // Create basic user doc if it doesn't exist (e.g. first Google login)
      const newUser: User = {
        id: firebaseUser.uid,
        name: firebaseUser.displayName || 'Miembro Familiar',
        email: firebaseUser.email || '',
        role: UserRole.VISITANTE, // Default role until approved
        status: UserStatus.PENDING,
        avatar: firebaseUser.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(firebaseUser.displayName || 'User')}&background=random`,
        newsletterSubscribed: false
      };
      await setDoc(userDocRef, newUser);
      return newUser;
    }
  },

  async loginWithGoogle(): Promise<User> {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return await this._mapFirebaseUser(result.user);
    } catch (error) {
      console.error("Google Login Error", error);
      throw error;
    }
  },

  async loginWithEmail(email: string, password: string): Promise<User> {
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      return await this._mapFirebaseUser(result.user);
    } catch (error) {
      console.error("Email Login Error", error);
      throw error;
    }
  },

  async register(name: string, email: string, password: string): Promise<User> {
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      
      // Update display name in Auth
      if(auth.currentUser) {
          await updateProfile(auth.currentUser, { displayName: name });
      }

      // Create Custom User Document
      const newUser: User = {
        id: result.user.uid,
        name: name,
        email: email,
        role: UserRole.FAMILIA, // Or PENDING based on policy
        status: UserStatus.PENDING,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`,
        newsletterSubscribed: true
      };
      
      await setDoc(doc(db, 'users', result.user.uid), newUser);
      return newUser;
    } catch (error) {
      console.error("Registration Error", error);
      throw error;
    }
  },

  async logout(): Promise<void> {
    await firebaseSignOut(auth);
  }
};