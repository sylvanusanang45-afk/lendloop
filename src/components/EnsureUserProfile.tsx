
"use client";

import { useEffect } from "react";
import { useAuth } from "@clerk/nextjs";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";

export default function EnsureUserProfile() {
  const { isLoaded, isSignedIn } = useAuth();

  const ensureCurrentUser = useMutation(
    api.users.ensureCurrentUser
  );

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;

    ensureCurrentUser({}).catch((error) => {
      console.error("Failed to create user profile:", error);
    });
  }, [isLoaded, isSignedIn, ensureCurrentUser]);

  return null;
}
