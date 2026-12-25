import { auth, googleProvider, db } from '../firebase';
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail,
  deleteUser,
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import { doc, getDoc, setDoc, collection, query, limit, getDocs } from 'firebase/firestore';
import { User, UserRole, UserStatus } from '../types';

const buildDefaultAvatar = (seed: string) =>
  `https://ui-avatars.com/api/?name=${encodeURIComponent(seed || 'User')}&background=random`;

export const getAuthErrorMessage = (err: any): string => {
  const code = err?.code || err?.message || '';
  switch (code) {
    case 'auth/email-not-verified':
      return 'Debes verificar tu correo electrónico antes de entrar.';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Contraseña o correo incorrectos.';
    case 'auth/email-already-in-use':
      return 'El correo ya está registrado. ¿Iniciar sesión?';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/invalid-email':
      return 'El formato del correo electrónico no es válido.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos fallidos. Espera unos minutos e inténtalo de nuevo.';
    case 'auth/popup-blocked':
      return 'El navegador bloqueó la ventana de Google. Permite las ventanas emergentes e inténtalo de nuevo.';
    case 'auth/unauthorized-domain':
      return `Este dominio (${window.location.hostname}) no está autorizado en Firebase Authentication. Añádelo en Authorized domains en la consola de Firebase.`;
    case 'auth/network-request-failed':
      return 'Error de red. Verifica tu conexión a internet.';
    case 'auth/api-key-not-valid.-please-pass-a-valid-api-key.':
    case 'auth/invalid-api-key':
      return 'Error de configuración de Firebase: API Key inválida.';
    case 'auth/operation-not-allowed':
      return 'Este método de inicio de sesión no está habilitado en Firebase Authentication.';
    case 'auth/account-exists-with-different-credential':
      return 'Ya existe una cuenta con este correo usando otro método de acceso.';
    case 'auth/user-disabled':
      return 'Esta cuenta ha sido deshabilitada por el administrador.';
    default:
      if (typeof code === 'string' && code.includes('api-key-not-valid')) {
        return 'Error de configuración de Firebase: API Key inválida.';
      }
      return err?.message || 'Error de autenticación. Inténtalo de nuevo.';
  }
};

export const authService = {
  onAuthStateChange(callback: (firebaseUser: FirebaseUser | null) => void) {
    return onAuthStateChanged(auth, callback);
  },

  async _determineInitialRole(): Promise<{ role: UserRole; status: UserStatus }> {
    try {
      const usersRef = collection(db, 'users');
      const q = query(usersRef, limit(2));
      const snapshot = await getDocs(q);
      if (snapshot.size < 2) {
        return { role: UserRole.ADMIN, status: UserStatus.ACTIVE };
      }
    } catch (e) {
      console.warn('Error checking user count for admin assignment', e);
    }
    return { role: UserRole.FAMILIA, status: UserStatus.ACTIVE };
  },

  // Helper to format Firebase User to App User safely (works even if Firestore rules block profile read)
  async _mapFirebaseUser(firebaseUser: FirebaseUser): Promise<User> {
    try {
      const userDocRef = doc(db, 'users', firebaseUser.uid);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists()) {
        const data = userDoc.data() as Partial<User>;
        if (firebaseUser.emailVerified && !data.emailVerified) {
          try {
            await setDoc(userDocRef, { emailVerified: true }, { merge: true });
            data.emailVerified = true;
          } catch (syncErr) {
            console.warn('Could not sync emailVerified to Firestore', syncErr);
          }
        }
        return {
          id: firebaseUser.uid,
          name: data.name || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Miembro Familiar',
          email: data.email || firebaseUser.email || '',
          role: data.role || UserRole.VISITANTE,
          status: data.status || UserStatus.ACTIVE,
          avatar: data.avatar || firebaseUser.photoURL || buildDefaultAvatar(data.name || firebaseUser.displayName || 'User'),
          newsletterSubscribed: data.newsletterSubscribed ?? false,
          emailVerified: Boolean(firebaseUser.emailVerified || data.emailVerified)
        };
      }
    } catch (e) {
      console.warn('Firestore profile fetch failed. Using basic Auth data.', e);
    }

    const displayName = firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Miembro Familiar';
    return {
      id: firebaseUser.uid,
      name: displayName,
      email: firebaseUser.email || '',
      role: UserRole.FAMILIA,
      status: UserStatus.ACTIVE,
      avatar: firebaseUser.photoURL || buildDefaultAvatar(displayName),
      newsletterSubscribed: false,
      emailVerified: firebaseUser.emailVerified
    };
  },

  async resolveSessionUser(firebaseUser: FirebaseUser): Promise<User | null> {
    const userDocRef = doc(db, 'users', firebaseUser.uid);
    let userData: Partial<User> | null = null;

    try {
      const userDoc = await getDoc(userDocRef);
      if (userDoc.exists()) {
        userData = userDoc.data() as Partial<User>;
      }
    } catch (e) {
      console.warn('Could not fetch Firestore profile on session restore:', e);
    }

    const isGoogleProvider = firebaseUser.providerData.some((p) => p.providerId === 'google.com');
    const isVerified = isGoogleProvider || firebaseUser.emailVerified || Boolean(userData?.emailVerified);

    if (!isVerified) {
      return null;
    }

    if (userData) {
      if (firebaseUser.emailVerified && !userData.emailVerified) {
        try {
          await setDoc(userDocRef, { emailVerified: true }, { merge: true });
          userData.emailVerified = true;
        } catch (syncErr) {
          console.warn('Could not sync emailVerified:', syncErr);
        }
      }
      const mapped: User = {
        id: firebaseUser.uid,
        name: userData.name || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Miembro Familiar',
        email: userData.email || firebaseUser.email || '',
        role: userData.role || UserRole.VISITANTE,
        status: userData.status || UserStatus.ACTIVE,
        avatar: userData.avatar || firebaseUser.photoURL || buildDefaultAvatar(userData.name || firebaseUser.displayName || 'User'),
        newsletterSubscribed: userData.newsletterSubscribed ?? false,
        emailVerified: true
      };
      if (mapped.status === UserStatus.SUSPENDED || mapped.status === UserStatus.PENDING) {
        return null;
      }
      return mapped;
    }

    return await this._mapFirebaseUser(firebaseUser);
  },

  async loginWithGoogle(): Promise<User> {
    const result = await signInWithPopup(auth, googleProvider);
    const firebaseUser = result.user;

    try {
      const userDocRef = doc(db, 'users', firebaseUser.uid);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists()) {
        const data = userDoc.data() as Partial<User>;
        if (firebaseUser.emailVerified && !data.emailVerified) {
          try {
            await setDoc(userDocRef, { emailVerified: true }, { merge: true });
            data.emailVerified = true;
          } catch (syncErr) {
            console.warn('Could not sync emailVerified on Google login:', syncErr);
          }
        }
        return {
          id: firebaseUser.uid,
          name: data.name || firebaseUser.displayName || 'Miembro Familiar',
          email: data.email || firebaseUser.email || '',
          role: data.role || UserRole.FAMILIA,
          status: data.status || UserStatus.ACTIVE,
          avatar: data.avatar || firebaseUser.photoURL || buildDefaultAvatar(data.name || firebaseUser.displayName || 'User'),
          newsletterSubscribed: data.newsletterSubscribed ?? true,
          emailVerified: true
        };
      }

      const { role: finalRole, status: finalStatus } = await this._determineInitialRole();
      const displayName = firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Miembro Familiar';
      const newUser: User = {
        id: firebaseUser.uid,
        name: displayName,
        email: firebaseUser.email || '',
        role: finalRole,
        status: finalStatus,
        avatar: firebaseUser.photoURL || buildDefaultAvatar(displayName),
        newsletterSubscribed: true,
        emailVerified: firebaseUser.emailVerified
      };

      try {
        await setDoc(userDocRef, newUser);
      } catch (writeErr) {
        console.warn('Could not create Firestore profile for Google user:', writeErr);
      }
      return newUser;
    } catch (dbErr) {
      console.warn('Firestore error during Google login, falling back to Auth profile:', dbErr);
      return await this._mapFirebaseUser(firebaseUser);
    }
  },

  async loginWithEmail(email: string, password: string): Promise<User> {
    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    const firebaseUser = result.user;

    const userDocRef = doc(db, 'users', firebaseUser.uid);
    let userData: Partial<User> | null = null;

    try {
      const userDoc = await getDoc(userDocRef);
      if (userDoc.exists()) {
        userData = userDoc.data() as Partial<User>;
      }
    } catch (dbErr) {
      console.warn('Could not fetch Firestore profile during email login:', dbErr);
    }

    // Allow access if Firebase Auth says verified OR Firestore says verified (Admin override)
    const isVerified = firebaseUser.emailVerified || Boolean(userData?.emailVerified);

    if (!isVerified) {
      await firebaseSignOut(auth);
      throw new Error('auth/email-not-verified');
    }

    if (firebaseUser.emailVerified && userData && !userData.emailVerified) {
      try {
        await setDoc(userDocRef, { emailVerified: true }, { merge: true });
        userData.emailVerified = true;
      } catch (syncErr) {
        console.warn('Could not sync emailVerified:', syncErr);
      }
    }

    if (userData) {
      return {
        id: firebaseUser.uid,
        name: userData.name || firebaseUser.displayName || email.split('@')[0],
        email: userData.email || firebaseUser.email || email,
        role: userData.role || UserRole.FAMILIA,
        status: userData.status || UserStatus.ACTIVE,
        avatar: userData.avatar || firebaseUser.photoURL || buildDefaultAvatar(userData.name || email),
        newsletterSubscribed: userData.newsletterSubscribed ?? true,
        emailVerified: true
      };
    }

    const displayName = firebaseUser.displayName || email.split('@')[0];
    const newUser: User = {
      id: firebaseUser.uid,
      name: displayName,
      email: firebaseUser.email || email,
      role: UserRole.FAMILIA,
      status: UserStatus.ACTIVE,
      avatar: firebaseUser.photoURL || buildDefaultAvatar(displayName),
      newsletterSubscribed: true,
      emailVerified: firebaseUser.emailVerified
    };

    try {
      await setDoc(userDocRef, newUser);
    } catch (writeErr) {
      console.warn('Could not save Firestore profile during email login:', writeErr);
    }
    return newUser;
  },

  async register(name: string, email: string, password: string, role: UserRole, avatarUrl?: string): Promise<void> {
    const trimmedEmail = email.trim();
    const trimmedName = name.trim();
    const result = await createUserWithEmailAndPassword(auth, trimmedEmail, password);

    const finalAvatar = avatarUrl || buildDefaultAvatar(trimmedName);

    if (auth.currentUser) {
      try {
        await updateProfile(auth.currentUser, {
          displayName: trimmedName,
          photoURL: finalAvatar
        });
      } catch (profileErr) {
        console.warn('Failed to update Auth profile:', profileErr);
      }
    }

    // Determine role (first users become active Admins; self-selected Admin becomes Pending)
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
      console.warn('Error checking user count for admin assignment', e);
    }

    const newUser: User = {
      id: result.user.uid,
      name: trimmedName,
      email: trimmedEmail,
      role: finalRole,
      status: finalStatus,
      avatar: finalAvatar,
      newsletterSubscribed: true,
      emailVerified: false
    };

    try {
      await setDoc(doc(db, 'users', result.user.uid), newUser);
    } catch (dbError) {
      console.warn('Could not save user profile to Firestore.', dbError);
    }

    try {
      await sendEmailVerification(result.user);
    } catch (emailError) {
      console.error('Failed to send verification email:', emailError);
    }

    // Sign out immediately so they can't access the app until verified
    await firebaseSignOut(auth);
  },

  async resendVerificationEmail(email: string, password: string): Promise<void> {
    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    try {
      if (!result.user.emailVerified) {
        await sendEmailVerification(result.user);
      }
    } finally {
      await firebaseSignOut(auth);
    }
  },

  async resetPassword(email: string): Promise<void> {
    await sendPasswordResetEmail(auth, email.trim());
  },

  async updateCurrentUserProfile(updates: { displayName?: string; photoURL?: string }): Promise<void> {
    if (!auth.currentUser) return;
    await updateProfile(auth.currentUser, updates);
  },

  async deleteAccount(): Promise<void> {
    const user = auth.currentUser;
    if (!user) return;
    await deleteUser(user);
  },

  async logout(): Promise<void> {
    await firebaseSignOut(auth);
  }
};
