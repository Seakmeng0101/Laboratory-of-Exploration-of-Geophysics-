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
    name: 'Groundwater and Hydrogeological Investigation',
    services: [
      'Groundwater Potential Assessment',
      'Aquifer Identification and Characterization',
      'Groundwater-Bearing Formation Investigation',
      'Hydrogeological Mapping',
      'Groundwater Exploration Site Assessment',
      'Well-Site Selection Support',
      'Hydrogeological Data Interpretation and Reporting'
    ],
    revenue: 20,
    accent: 'var(--moss)',
  },
  {
    code: 'Division D',
    name: 'Geological and Environmental Investigation',
    services: [
      'Engineering Geological Mapping',
      'Geological and Structural Mapping',
      'Environmental Site Investigation',
      'Subsurface Contamination Investigation Support',
      'Buried Waste and Landfill Investigation',
      'Geological Hazard and Fracture Zone Assessment',
      'Geological and Environmental Site Characterization'
    ],
    revenue: 15,
    accent: '#3E6B8A',
  },
];

/** Footer details shared by every page */
export const FOOTER_PROPS = {
  address: '#244, Street 26, Khan Pou Senchey, Phnom Penh, Cambodia',
  phone: '088 78905647',
  email: 'soemseakmeng@gmail.com',
  facebookUrl: 'https://facebook.com/yourpage',
  telegramUrl: 'https://t.me/yourpage',
  linkedInUrl: 'https://linkedin.com/company/yourpage',
};