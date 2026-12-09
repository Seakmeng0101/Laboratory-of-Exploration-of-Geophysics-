export interface Division {
  code: string;
  name: string;
  services: string[];
  revenue: number;
  accent: string;
}

/** "Ground magnetics" -> "ground-magnetics", "Induced polarization (IP)" -> "induced-polarization-ip" */
export const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

export const serviceUrl = (service: string) => `/services?service=${slugify(service)}`;

export const DIVISIONS: Division[] = [
  {
    code: 'Division A',
    name: 'Mineral Exploration Services',
    services: [
      'Geological​ ​mapping​ Survey​ Planning​and​ Design',
      'Geological and Structural Interpretation',
      'Geophysical Data Analysis and Interpretation',
      'Mineralization and Alteration Zone Investigation',
      'Exploration Target Identification and Delineation',
      'Integrated Geological and Geophysical Interpretation',
      'Technical Reporting and Exploration Recommendations'
    ],
    revenue: 40,
    accent: 'var(--ochre)',
  },
  {
    code: 'Division B',
    name: 'Engineering and Geotechnical Investigation',
    services: [
      'Subsurface Geological Characterization',
      'Bedrock Depth and Weathered Layer Assessment',
      'Geological Structure and Fracture Zone Investigation',
      'Weak Zone,​ and Anomaly Assessment',
      'Foundation and Site Characterization',
      'Geotechnical Site Investigation Support',
      'Subsurface Condition Assessment and Technical Reporting'
    ],
    revenue: 25,
    accent: 'var(--slate)',
  },
  {
    code: 'Division C',
    name: 'Hydrogeological and Environmental Investigations',
    services: [
      'Groundwater Potential Assessment',
      'Aquifer Identification and Characterization',
      'Hydrogeological Mapping and Investigation',
      'Groundwater Exploration and Well-Site Selection',
      'Environmental Site Investigation',
      'Contamination and Landfill Investigation',
      'Geological and Environmental Assessment'

    ],
    revenue: 20,
    accent: 'var(--moss)',
  },
  {
    code: 'Division D',
    name: 'Geospatial and Remote Sensing Services',
    services: [
      'GIS Mapping and Spatial Analysis',
      'Geological and Environmental Mapping',
      'Satellite Image Processing and Interpretation',
      'Terrain and Elevation Analysis'
    ],
    revenue: 15,
    accent: '#3E6B8A',
  },
];

