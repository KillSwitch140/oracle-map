import { useMemo } from 'react';
import { companies } from '@/data/companies';
import { useAppStore } from '@/store/useAppStore';
import type { Region, Company } from '@/types';

export function useFilteredCompanies(regionId: Region): Company[] {
  const activeFilters = useAppStore((s) => s.activeFilters);

  return useMemo(() => {
    return companies.filter((c) => {
      if (c.regionId !== regionId) return false;
      if (activeFilters.length === 0) return true;
      return c.hiringCategories.some((cat) => activeFilters.includes(cat));
    });
  }, [regionId, activeFilters]);
}
