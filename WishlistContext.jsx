"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useAuth } from "./AuthContext";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const [wishlistIds, setWishlistIds] = useState([]);

  const refreshWishlistIds = useCallback(async () => {
    if (!user || user.role !== "customer") {
      setWishlistIds([]);
      return;
    }
    try {
      const res = await apiFetch("/api/wishlist/ids", { auth: true });
      setWishlistIds(res.data || []);
    } catch {
      setWishlistIds([]);
    }
  }, [user?.id, user?.role]);

  useEffect(() => {
    refreshWishlistIds();
  }, [refreshWishlistIds]);

  const isWishlisted = useCallback(
    (packageId) => wishlistIds.includes(String(packageId)),
    [wishlistIds]
  );

  const toggleWishlist = async (packageId) => {
    if (!user) {
      toast.info("Please sign in as a customer to save packages to your wishlist.");
      return false;
    }
    if (user.role !== "customer") {
      toast.info("Wishlist is available for Customer accounts.");
      return false;
    }

    const idStr = String(packageId);
    const wasSaved = wishlistIds.includes(idStr);
    // Optimistic update
    setWishlistIds((prev) => (wasSaved ? prev.filter((x) => x !== idStr) : [...prev, idStr]));

    try {
      const res = await apiFetch("/api/wishlist/toggle", {
        method: "POST",
        auth: true,
        body: { packageId: idStr },
      });
      toast.success(res.message);
      return res.saved;
    } catch (err) {
      // Revert on failure
      setWishlistIds((prev) => (wasSaved ? [...prev, idStr] : prev.filter((x) => x !== idStr)));
      toast.error(err.message || "Could not update wishlist.");
      return wasSaved;
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        isWishlisted,
        toggleWishlist,
        refreshWishlistIds,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used inside WishlistProvider");
  return ctx;
}
