import type { RegionConfig } from '@/types';

export const regions: RegionConfig[] = [
  {
    id: 'downtown',
    label: 'Downtown',
    description: 'Financial district, King West, and the core tech corridor',
    center: [-79.392, 43.650],
    zoom: 14.5,
    bounds: [[-79.4111, 43.6370], [-79.3733, 43.6629]],
    bearing: -16,
  },
  {
    id: 'midtown',
    label: 'Midtown',
    description: 'Yonge & Eglinton hub, enterprise tech and growing startup presence',
    center: [-79.397, 43.674],
    zoom: 14,
    bounds: [[-79.4355, 43.6629], [-79.3590, 43.6841]],
    bearing: -16,
  },
  {
    id: 'west-end',
    label: 'West End',
    description: 'Liberty Village, King West corridor, and west-side creative tech hubs',
    center: [-79.423, 43.650],
    zoom: 14.5,
    bounds: [[-79.4355, 43.6370], [-79.4111, 43.6629]],
    bearing: -16,
  },
  {
    id: 'east-end',
    label: 'East End',
    description: 'Leslieville, Riverside, and emerging east-side ventures',
    center: [-79.351, 43.650],
    zoom: 14,
    bounds: [[-79.3733, 43.6370], [-79.3280, 43.6629]],
    bearing: -16,
  },
  {
    id: 'toronto-islands',
    label: 'Toronto Islands',
    description: 'Remote and hybrid Toronto startups with no fixed office',
    center: [-79.375, 43.620],
    zoom: 13,
    bounds: [[-79.41, 43.610], [-79.34, 43.635]],
  },
];
