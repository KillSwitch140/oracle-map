export function formatRegionLabel(region: string): string {
  return region.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
