"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getOfficeContacts,
  createOfficeContact,
  updateOfficeContact,
  deleteOfficeContact,
  type OfficeContactItem,
  type ContactFormData,
} from "@/actions/contacts";

export const CONTACTS_QUERY_KEY = "office-contacts" as const;

export function contactsQueryKey() {
  return [CONTACTS_QUERY_KEY] as const;
}

/**
 * TanStack Query v5 hook for fetching and caching office contacts.
 */
export function useContacts(initialData?: OfficeContactItem[]) {
  return useQuery({
    queryKey: contactsQueryKey(),
    queryFn: () => getOfficeContacts(),
    initialData,
    staleTime: 1000 * 30,
    gcTime: 1000 * 60 * 5,
  });
}

/**
 * TanStack Query mutation: Create a new office contact
 */
export function useCreateContactMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ContactFormData) => createOfficeContact(data),
    onSuccess: (res) => {
      if (res.success && res.contact) {
        const created = res.contact;
        queryClient.setQueryData<OfficeContactItem[]>(
          contactsQueryKey(),
          (prev) => (prev ? [created, ...prev] : [created]),
        );
        queryClient.invalidateQueries({ queryKey: contactsQueryKey() });
      }
    },
  });
}

/**
 * TanStack Query mutation: Update an existing office contact
 */
export function useUpdateContactMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: ContactFormData }) =>
      updateOfficeContact(id, data),
    onSuccess: (res, variables) => {
      if (res.success && res.contact) {
        const updated = res.contact;
        queryClient.setQueryData<OfficeContactItem[]>(
          contactsQueryKey(),
          (prev) =>
            prev
              ? prev.map((item) => (item.id === variables.id ? updated : item))
              : [updated],
        );
        queryClient.invalidateQueries({ queryKey: contactsQueryKey() });
      }
    },
  });
}

/**
 * TanStack Query mutation: Delete an office contact
 */
export function useDeleteContactMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteOfficeContact(id),
    onSuccess: (res, id) => {
      if (res.success) {
        queryClient.setQueryData<OfficeContactItem[]>(
          contactsQueryKey(),
          (prev) => (prev ? prev.filter((item) => item.id !== id) : []),
        );
        queryClient.invalidateQueries({ queryKey: contactsQueryKey() });
      }
    },
  });
}

