'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { parentApi, ChildSummaryItem } from '../../lib/api/parent.api';

interface ParentContextType {
  children: ChildSummaryItem[];
  selectedChildId: number | null;
  selectedChild: ChildSummaryItem | null;
  setSelectedChildId: (id: number) => void;
  isLoading: boolean;
  error: string | null;
  refreshChildren: () => Promise<void>;
}

const ParentContext = createContext<ParentContextType | undefined>(undefined);

export function ParentProvider({ children: reactChildren }: { children: React.ReactNode }) {
  const [childrenList, setChildrenList] = useState<ChildSummaryItem[]>([]);
  const [selectedChildId, setSelectedChildIdState] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshChildren = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await parentApi.getChildren();
      setChildrenList(list);

      // Check if previously selected child is stored in sessionStorage
      const savedId = typeof window !== 'undefined' ? sessionStorage.getItem('mmes_parent_selected_child') : null;
      const validSaved = savedId ? list.find(c => c.id === Number(savedId)) : null;

      if (validSaved) {
        setSelectedChildIdState(validSaved.id);
      } else if (list.length > 0) {
        setSelectedChildIdState(list[0].id);
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('mmes_parent_selected_child', String(list[0].id));
        }
      }
    } catch (err: unknown) {
      console.error('Failed to load parent children:', err);
      setError(err instanceof Error ? err.message : 'Failed to load linked children.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshChildren();
  }, [refreshChildren]);

  const setSelectedChildId = (id: number) => {
    setSelectedChildIdState(id);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('mmes_parent_selected_child', String(id));
    }
  };

  const selectedChild = childrenList.find(c => c.id === selectedChildId) || (childrenList.length > 0 ? childrenList[0] : null);

  return (
    <ParentContext.Provider
      value={{
        children: childrenList,
        selectedChildId: selectedChild?.id ?? null,
        selectedChild,
        setSelectedChildId,
        isLoading,
        error,
        refreshChildren,
      }}
    >
      {reactChildren}
    </ParentContext.Provider>
  );
}

export function useParent(): ParentContextType {
  const context = useContext(ParentContext);
  if (!context) {
    throw new Error('useParent must be used within a ParentProvider');
  }
  return context;
}

