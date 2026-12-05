"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setActivePropertyId, setUnauthorizedHandler } from "@/lib/api-client";

export interface AccessibleProperty {
  id: string;
  name: string;
  code: string;
}

interface PropertyContextValue {
  properties: AccessibleProperty[];
  propertyId: string | null;
  activeProperty: AccessibleProperty | null;
  userRole: string;
  setPropertyId: (id: string) => void;
}

const PropertyContext = createContext<PropertyContextValue | null>(null);

const STORAGE_KEY = "roomkeep_property_id";

export function useProperty() {
  const ctx = useContext(PropertyContext);
  if (!ctx) {
    throw new Error("useProperty must be used within AppProviders.");
  }
  return ctx;
}

interface AppProvidersProps {
  children: ReactNode;
  properties: AccessibleProperty[];
  userRole?: string;
}

export function AppProviders({ children, properties, userRole = "STAFF" }: AppProvidersProps) {
  const router = useRouter();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
          },
        },
      })
  );

  const [propertyId, setPropertyIdState] = useState<string | null>(() => {
    if (properties.length === 0) {
      return null;
    }
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && properties.some((p) => p.id === saved)) {
        return saved;
      }
    }
    return properties[0].id;
  });

  useEffect(() => {
    setUnauthorizedHandler(() => router.replace("/login"));
    return () => setUnauthorizedHandler(null);
  }, [router]);

  useEffect(() => {
    setActivePropertyId(propertyId);
  }, [propertyId]);

  // Keep api-client synchronized during initial render too.
  if (propertyId) {
    setActivePropertyId(propertyId);
  }

  const setPropertyId = useCallback(
    (nextId: string) => {
      if (!properties.some((p) => p.id === nextId)) {
        return;
      }
      setPropertyIdState(nextId);
      setActivePropertyId(nextId);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(STORAGE_KEY, nextId);
      }
      void queryClient.invalidateQueries();
    },
    [properties, queryClient]
  );

  const activeProperty = properties.find((p) => p.id === propertyId) ?? null;

  return (
    <QueryClientProvider client={queryClient}>
      <PropertyContext.Provider
        value={{
          properties,
          propertyId,
          activeProperty,
          userRole,
          setPropertyId,
        }}
      >
        {children}
      </PropertyContext.Provider>
    </QueryClientProvider>
  );
}
