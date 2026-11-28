import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_STORE_PROFILE } from '../data/seedData';

const AUTH_KEYS = {
  REGISTERED_USERS: 'rf_registered_users',
  ACTIVE_SESSION: 'rf_active_session',
};

const AuthContext = createContext(null);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      return JSON.parse(raw);
    }
  } catch {
    // Ignore parse/storage errors
  }
  return fallback;
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function getUserStorageKeys(email) {
  const safeEmail = String(email || '').trim().toLowerCase();
  return {
    PRODUCTS: `rf_user_${safeEmail}_products`,
    ORDERS: `rf_user_${safeEmail}_orders`,
    SETTINGS: `rf_user_${safeEmail}_settings`,
  };
}

export function ensureBlankUserWorkspace(email, storeName) {
  const safeEmail = String(email || '').trim().toLowerCase();
  const keys = getUserStorageKeys(safeEmail);

  try {
    if (localStorage.getItem(keys.PRODUCTS) === null) {
      writeJson(keys.PRODUCTS, []);
    }
    if (localStorage.getItem(keys.ORDERS) === null) {
      writeJson(keys.ORDERS, []);
    }
    if (localStorage.getItem(keys.SETTINGS) === null) {
      writeJson(keys.SETTINGS, {
        ...DEFAULT_STORE_PROFILE,
        storeName: (storeName || 'My Retail Store').trim(),
        address: '',
        phone: '',
        gstin: '',
        email: safeEmail,
      });
    }
  } catch {
    // Ignore storage access errors
  }
}

export function isValidEmail(email) {
  return EMAIL_REGEX.test(String(email || '').trim());
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() =>
    readJson(AUTH_KEYS.ACTIVE_SESSION, null)
  );
  const [registeredUsers, setRegisteredUsers] = useState(() =>
    readJson(AUTH_KEYS.REGISTERED_USERS, [])
  );

  // Persist active session
  useEffect(() => {
    try {
      if (currentUser) {
        writeJson(AUTH_KEYS.ACTIVE_SESSION, currentUser);
      } else {
        localStorage.removeItem(AUTH_KEYS.ACTIVE_SESSION);
      }
    } catch {
      // Ignore storage errors
    }
  }, [currentUser]);

  // Persist registered users list
  useEffect(() => {
    writeJson(AUTH_KEYS.REGISTERED_USERS, registeredUsers);
  }, [registeredUsers]);

  const registerWithEmail = useCallback(
    ({ fullName, storeName, email, password }) => {
      const normalizedEmail = String(email || '').trim().toLowerCase();
      const trimmedName = String(fullName || '').trim();
      const trimmedStore = String(storeName || '').trim();

      if (!trimmedName) {
        return { ok: false, error: 'Please enter your full name.' };
      }
      if (!trimmedStore) {
        return { ok: false, error: 'Please enter your store name.' };
      }
      if (!isValidEmail(normalizedEmail)) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      if (!password || password.length < 6) {
        return { ok: false, error: 'Password must be at least 6 characters.' };
      }

      const duplicate = registeredUsers.find(
        (u) => u.email.toLowerCase() === normalizedEmail
      );
      if (duplicate) {
        return {
          ok: false,
          error: 'An account with this email already exists. Please sign in instead.',
        };
      }

      const newUser = {
        id: `usr-${Date.now().toString(36)}`,
        name: trimmedName,
        fullName: trimmedName,
        storeName: trimmedStore,
        email: normalizedEmail,
        password,
        provider: 'email',
        picture: '',
        createdAt: new Date().toISOString(),
      };

      // Initialize completely empty store workspace before setting active session
      ensureBlankUserWorkspace(normalizedEmail, trimmedStore);

      const sessionUser = {
        id: newUser.id,
        name: newUser.name,
        fullName: newUser.fullName,
        storeName: newUser.storeName,
        email: newUser.email,
        provider: newUser.provider,
        picture: newUser.picture,
      };

      setRegisteredUsers((prev) => [...prev, newUser]);
      setCurrentUser(sessionUser);

      return { ok: true, user: sessionUser };
    },
    [registeredUsers]
  );

  const loginWithEmail = useCallback(
    (email, password) => {
      const normalizedEmail = String(email || '').trim().toLowerCase();
      if (!isValidEmail(normalizedEmail)) {
        return { ok: false, error: 'Please enter a valid Gmail or email address.' };
      }
      if (!password) {
        return { ok: false, error: 'Please enter your password.' };
      }

      const found = registeredUsers.find(
        (u) => u.email.toLowerCase() === normalizedEmail
      );
      if (!found) {
        return {
          ok: false,
          error: 'No store account found for this email. Create an account first.',
        };
      }
      if (found.provider === 'google' && !found.password) {
        return {
          ok: false,
          error: 'This account uses Google Sign-In. Click "Continue with Google" below.',
        };
      }
      if (found.password !== password) {
        return { ok: false, error: 'Incorrect password. Please try again.' };
      }

      ensureBlankUserWorkspace(found.email, found.storeName);

      const savedSettings = readJson(
        getUserStorageKeys(found.email).SETTINGS,
        null
      );

      const displayName = found.fullName || found.name || normalizedEmail.split('@')[0];
      const sessionUser = {
        id: found.id,
        name: displayName,
        fullName: displayName,
        storeName: savedSettings?.storeName || found.storeName,
        email: found.email,
        provider: found.provider || 'email',
        picture: found.picture || '',
      };

      setCurrentUser(sessionUser);
      return { ok: true, user: sessionUser };
    },
    [registeredUsers]
  );

  const loginWithGoogle = useCallback(
    (profile) => {
      const normalizedEmail = String(profile?.email || '').trim().toLowerCase();
      if (!isValidEmail(normalizedEmail)) {
        return { ok: false, error: 'Google account did not return a valid email address.' };
      }

      const existingUser = registeredUsers.find(
        (u) => u.email.toLowerCase() === normalizedEmail
      );
      const existingSettings = readJson(
        getUserStorageKeys(normalizedEmail).SETTINGS,
        null
      );
      const isNewUser = !existingUser && !existingSettings;

      const displayName = (
        profile?.name ||
        profile?.fullName ||
        existingUser?.fullName ||
        existingUser?.name ||
        normalizedEmail.split('@')[0]
      ).trim();

      const resolvedStoreName = (
        existingSettings?.storeName ||
        existingUser?.storeName ||
        `${displayName}'s Store`
      ).trim();

      const resolvedPicture = profile?.picture || existingUser?.picture || '';

      // Ensure 100% blank workspace on first-time Google login (products: [], orders: [])
      ensureBlankUserWorkspace(normalizedEmail, resolvedStoreName);

      const userId = existingUser?.id || `usr-${Date.now().toString(36)}`;
      const sessionUser = {
        id: userId,
        name: displayName,
        fullName: displayName,
        storeName: resolvedStoreName,
        email: normalizedEmail,
        picture: resolvedPicture,
        provider: 'google',
      };

      if (!existingUser) {
        setRegisteredUsers((prev) => [
          ...prev,
          {
            ...sessionUser,
            password: '',
            createdAt: new Date().toISOString(),
          },
        ]);
      } else {
        setRegisteredUsers((prev) =>
          prev.map((u) =>
            u.email.toLowerCase() === normalizedEmail
              ? {
                  ...u,
                  name: displayName,
                  fullName: displayName,
                  picture: resolvedPicture || u.picture,
                }
              : u
          )
        );
      }

      setCurrentUser(sessionUser);
      return { ok: true, isNewUser, user: sessionUser };
    },
    [registeredUsers]
  );

  const logout = useCallback(() => {
    setCurrentUser(null);
  }, []);

  const syncUserStoreName = useCallback(
    (nextStoreName) => {
      if (!currentUser) return;
      const trimmed = String(nextStoreName || '').trim();
      if (!trimmed || trimmed === currentUser.storeName) return;

      setCurrentUser((prev) => (prev ? { ...prev, storeName: trimmed } : prev));
      setRegisteredUsers((prev) =>
        prev.map((u) =>
          u.email.toLowerCase() === currentUser.email.toLowerCase()
            ? { ...u, storeName: trimmed }
            : u
        )
      );
    },
    [currentUser]
  );

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        registeredUsers,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        logout,
        syncUserStoreName,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
