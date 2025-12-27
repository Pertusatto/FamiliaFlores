
import { auth, googleProvider, db } from '../firebase';
import { signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut as firebaseSignOut, updateProfile, sendEmailVerification, sendPasswordResetEmail, deleteUser, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, collection, query, limit, getDocs } from 'firebase/firestore';
import { User, UserRole, UserStatus } from '../types';

export const authService = {
  
  // Helper to format Firebase User to App User
  async _mapFirebaseUser(firebaseUser: any): Promise<User> {
    try {
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        const userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
            return { id: firebaseUser.uid, ...userDoc.data() } as User;
        }
    } catch (e) {
        console.warn("Firestore profile fetch failed (Database might not exist yet). Using basic Auth data.", e);
    }

    // Return basic user if doc doesn't exist or DB connection fails
    return {
        id: firebaseUser.uid,
        name: firebaseUser.displayName || 'Miembro Familiar',
        email: firebaseUser.email || '',
        role: UserRole.VISITANTE, // Default safety role
        status: UserStatus.ACTIVE, // Allow access so they aren't stuck
        avatar: firebaseUser.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(firebaseUser.displayName || 'User')}&background=random`,
        newsletterSubscribed: false,
        emailVerified: firebaseUser.emailVerified
    };
  },

  async loginWithGoogle(): Promise<User> {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;

      // Check if user exists in Firestore
      const userDocRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists()) {
        const data = userDoc.data() as User;
        // Sync google verification if changed
        if (user.emailVerified && !data.emailVerified) {
             await setDoc(userDocRef, { emailVerified: true }, { merge: true });
             data.emailVerified = true;
        }
        return { id: user.uid, ...data };
      }

      // New User: Determine Role
      let finalRole = UserRole.FAMILIA; // Default for Google Users
      let finalStatus = UserStatus.ACTIVE;

      try {
          const usersRef = collection(db, 'users');
          const q = query(usersRef, limit(2));
          const snapshot = await getDocs(q);
          
          // If less than 2 users exist (meaning 0 or 1 before this one), make this one an ADMIN
          if (snapshot.size < 2) {
              finalRole = UserRole.ADMIN;
          }
      } catch (e) {
          console.warn("Error checking user count for admin assignment", e);
      }

      const newUser: User = {
        id: user.uid,
        name: user.displayName || 'Miembro Familiar',
        email: user.email || '',
        role: finalRole,
        status: finalStatus,
        avatar: user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.displayName || 'User')}&background=random`,
        newsletterSubscribed: true,
        emailVerified: user.emailVerified
      };

      await setDoc(userDocRef, newUser);
      return newUser;

    } catch (error) {
      console.error("Google Login Error", error);
      throw error;
    }
  },

  async loginWithEmail(email: string, password: string): Promise<User> {
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      
      // Fetch Firestore Profile to check for admin override
      const userDocRef = doc(db, 'users', result.user.uid);
      const userDoc = await getDoc(userDocRef);
      const userData = userDoc.exists() ? userDoc.data() as User : null;

      // Logic: Allow access if Firebase says verified OR Firestore says verified (Admin override)
      const isVerified = result.user.emailVerified || (userData && userData.emailVerified);

      if (!isVerified) {
          await firebaseSignOut(auth);
          throw new Error('auth/email-not-verified');
      }

      // Sync verified status to DB if it became verified via Firebase but wasn't in DB
      if (result.user.emailVerified && userData && !userData.emailVerified) {
          await setDoc(userDocRef, { emailVerified: true }, { merge: true });
      }

      if (userData) {
          return { id: result.user.uid, ...userData };
      } else {
          // Requirement: If user is registered but not in DB, add them.
          const newUser: User = {
              id: result.user.uid,
              name: result.user.displayName || email.split('@')[0],
              email: result.user.email || email,
              role: UserRole.FAMILIA,
              status: UserStatus.ACTIVE,
              avatar: result.user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(result.user.displayName || email)}&background=random`,
              newsletterSubscribed: true,
              emailVerified: result.user.emailVerified
          };
          await setDoc(userDocRef, newUser);
          return newUser;
      }
    } catch (error) {
      console.error("Email Login Error", error);
      throw error;
    }
  },

  async register(name: string, email: string, password: string, role: UserRole, avatarUrl?: string): Promise<void> {
    try {
      // 1. Create Auth User
      const result = await createUserWithEmailAndPassword(auth, email, password);
      
      // 2. Update display name in Auth
      if(auth.currentUser) {
          await updateProfile(auth.currentUser, { 
              displayName: name,
              photoURL: avatarUrl 
          });
      }

      // 3. Determine Role (First users become Admins)
      let finalRole = role;
      let finalStatus = role === UserRole.ADMIN ? UserStatus.PENDING : UserStatus.ACTIVE;

      try {
          const usersRef = collection(db, 'users');
          const q = query(usersRef, limit(2));
          const snapshot = await getDocs(q);
          
          if (snapshot.size < 2) {
              finalRole = UserRole.ADMIN;
              finalStatus = UserStatus.ACTIVE; 
          }
      } catch (e) {
          console.warn("Error checking user count for admin assignment", e);
      }

      // 4. Create Firestore User Document
      const newUser: User = {
        id: result.user.uid,
        name: name,
        email: email,
        role: finalRole, 
        status: finalStatus,
        avatar: avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`,
        newsletterSubscribed: true,
        emailVerified: false // Explicitly false on creation until verified
      };
      
      try {
        await setDoc(doc(db, 'users', result.user.uid), newUser);
      } catch (dbError) {
          console.warn("Could not save user profile to Firestore (Database might not exist).", dbError);
      }

      // 5. Send Verification Email
      // We wrap this in a separate try/catch so registration doesn't 'fail' if email sending fails
      try {
          await sendEmailVerification(result.user);
      } catch (emailError) {
          console.error("Failed to send verification email:", emailError);
          // We continue, user will have to click "Resend" on login if they didn't get it.
      }

      // 6. Sign out immediately so they can't access the app until verified
      await firebaseSignOut(auth);
      
    } catch (error) {
      console.error("Registration Error", error);
      throw error;
    }
  },

  async resendVerificationEmail(email: string, password: string): Promise<void> {
      // To resend, we temporarily sign in to get the user object, send, then sign out.
      // This is necessary because sendEmailVerification requires a signed-in user object.
      try {
          const result = await signInWithEmailAndPassword(auth, email, password);
          if(!result.user.emailVerified) {
              await sendEmailVerification(result.user);
          }
          await firebaseSignOut(auth);
      } catch (e) {
          console.error("Error resending verification", e);
          throw e;
      }
  },

  async resetPassword(email: string): Promise<void> {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (error) {
      console.error("Reset Password Error", error);
      throw error;
    }
  },

  async deleteAccount(): Promise<void> {
      try {
          const user = auth.currentUser;
          if (user) {
              await deleteUser(user);
          }
      } catch (error) {
          console.error("Error deleting auth account", error);
          throw error;
      }
  },

  async logout(): Promise<void> {
    await firebaseSignOut(auth);
  }
};
