"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { auth, db } from "@/lib/firebase";
import {
  onAuthStateChanged,
  User,
  signOut as firebaseSignOut,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { toast } from "sonner";

interface ComdsData {
  units: string[];
  role: "comd" | "admin";
  status: "pending" | "approved" | "rejected" | "new" | "none";
  requestedAt?: Date;
  displayName?: string;   // ← ADD
  rank?: string;          // ← ADD
  phone?: string;         // ← ADD
  unit?: string;          // ← ADD
} 

interface AuthContextType {
  user: User | null;
  comds: ComdsData | null;
  loading: boolean;
  refreshComds: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  comds: null,
  loading: true,
  refreshComds: async () => {},
  signOut: async () => {},
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [comds, setComds] = useState<ComdsData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchComds = async (uid: string) => {
    try {
      const ref = doc(db, "comds", uid);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data();
        setComds({
          units: data.units || [],
          role: data.role || "comd",
          status: data.status || "none",
          requestedAt: data.requestedAt?.toDate?.() || undefined,
        });
      } else {
        setComds(null);
      }
    } catch (err) {
      console.error(err)
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "string"
          ? err
          : "Failed to fetch user info"
      toast.error(message)
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        await fetchComds(u.uid);
      } else {
        setComds(null);
      }
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const refreshComds = async () => {
  if (!user) {
    setComds(null)
    return
  }
  try {
    const ref = doc(db, "comds", user.uid)
    const snap = await getDoc(ref)
    if (snap.exists()) {
      const data = snap.data()
      setComds({
        units: data.units || [],
        role: data.role || "comd",
        status: data.status || "none",
        displayName: data.displayName || "",
        rank: data.rank || "",
        phone: data.phone || "",
        unit: data.unit || "",
        requestedAt: data.requestedAt?.toDate?.() || undefined,
      })
    } else {
      setComds(null)
    }
  } catch (err) {
    console.error("Failed to refresh comds:", err)
    toast.error("Failed to refresh profile.")
  }
}

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
      setUser(null);
      setComds(null);
      toast.success("Logged out successfully");
    } catch (err) {
      console.error(err)
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "string"
          ? err
          : "Failed to sign out"
      toast.error(message)
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, comds, loading, refreshComds, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
