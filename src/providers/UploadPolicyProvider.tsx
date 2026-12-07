"use client";

import React, { createContext, useContext } from "react";
import {
  type CategoryUploadPolicy,
  type UploadPolicyCategory,
  type UploadPolicyMap,
  DEFAULT_UPLOAD_POLICIES,
} from "@/lib/upload-policy";

const UploadPolicyContext = createContext<UploadPolicyMap>(
  DEFAULT_UPLOAD_POLICIES,
);

export function UploadPolicyProvider({
  policies,
  children,
}: {
  policies: UploadPolicyMap;
  children: React.ReactNode;
}) {
  return (
    <UploadPolicyContext.Provider value={policies}>
      {children}
    </UploadPolicyContext.Provider>
  );
}

export function useUploadPolicies(): UploadPolicyMap {
  return useContext(UploadPolicyContext);
}

export function useUploadPolicy(
  category: UploadPolicyCategory,
): CategoryUploadPolicy {
  const policies = useContext(UploadPolicyContext);
  return policies[category] ?? DEFAULT_UPLOAD_POLICIES[category];
}

