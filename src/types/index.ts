export type HiringCategory =
  | 'Engineering'
  | 'Product'
  | 'Design'
  | 'AI/ML'
  | 'Sales'
  | 'Data'
  | 'Security'
  | 'Operations'
  | 'Marketing';

export type Region =
  | 'downtown'
  | 'midtown'
  | 'west-end'
  | 'east-end'
  | 'toronto-islands';

export interface RegionConfig {
  id: Region;
  label: string;
  description: string;
  center: [number, number]; // [lng, lat]
  zoom: number;
  bounds?: [[number, number], [number, number]]; // [[sw_lng, sw_lat], [ne_lng, ne_lat]]
  bearing?: number; // clockwise rotation from north, degrees (default 0)
  pitch?: number;   // camera tilt toward horizon, degrees (default 0)
}

export interface OpenRole {
  title: string;
  category: HiringCategory;
  locationType?: 'Remote' | 'Hybrid' | 'Onsite';
  url?: string;
}

export interface Company {
  id: string;
  name: string;
  regionId: Region;
  industry: string;
  hiringCategories: HiringCategory[];
  openRoles: OpenRole[];
  openRolesCount: number;
  shortSummary: string;
  lat: number;
  lng: number;
  locationLabel: string;
  mapsUrl?: string;
  sourceUrls: string[];
  lastCheckedAt: string;
}
