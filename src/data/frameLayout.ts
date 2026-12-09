export interface FramePlacement {
  id: string;
  location: 'outer-wall' | 'center-wall' | 'hallway';
  wall: 'north' | 'south' | 'east' | 'west';
  position: [number, number, number];
  rotation: [number, number, number];
  width: number;
  height: number;
  videoSrc?: string;
  videoRotation?: number;
  imageSrc?: string;
  title?: string;
  subtitle?: string;
  description?: string;
  appUrl?: string;
}

export const MUSEUM_FRAME_LAYOUT: FramePlacement[] = [
  // ==================== OUTER NORTH WALL (Z = -20, facing +Z, flanking garden portal) ====================
  {
    id: 'north-1',
    location: 'outer-wall',
    wall: 'north',
    position: [-4.1, 1.98, -20],
    rotation: [0, 0, 0],
    width: 2.4,
    height: 1.35,
    imageSrc: '/screenshots/marin-alpha.png',
    title: 'MARIN',
    subtitle: 'Luxury Nautical & Maritime Platform',
    description:
      'Minimalist maritime web experience featuring high-performance luxury yacht portfolios, responsive interaction, and architectural styling.',
    appUrl: 'https://marin-alpha.vercel.app/',
  },
  {
    id: 'north-3',
    location: 'outer-wall',
    wall: 'north',
    position: [4.1, 1.98, -20],
    rotation: [0, 0, 0],
    width: 2.4,
    height: 1.35,
    imageSrc: '/screenshots/melova-menue.png',
    title: 'Melova Menu',
    subtitle: 'Gourmet Gastronomy & Café Catalog',
    description:
      'Contemporary digital restaurant catalog with category filtering, instant pricing, and rich culinary imagery.',
    appUrl: 'https://melova-menue.vercel.app/',
  },

  // ==================== OUTER SOUTH WALL (Z = -0.175, facing -Z) ====================
  {
    id: 'south-left-1',
    location: 'outer-wall',
    wall: 'south',
    position: [-4.1, 1.98, -0.175],
    rotation: [0, Math.PI, 0],
    width: 2.4,
    height: 1.35,
    imageSrc: '/screenshots/ah-shop.png',
    title: 'AH Shop',
    subtitle: 'Urban Luxury Streetwear & Apparel',
    description:
      'Curated urban luxury e-commerce storefront showcasing refined streetwear essentials, editorial lookbooks, and modern apparel collections.',
    appUrl: 'https://ah-shop.vercel.app/',
  },
  {
    id: 'south-right-1',
    location: 'outer-wall',
    wall: 'south',
    position: [4.1, 1.98, -0.175],
    rotation: [0, Math.PI, 0],
    width: 2.4,
    height: 1.35,
    imageSrc: '/screenshots/delizia-menue.png',
    title: 'Delizia Menu',
    subtitle: 'Artisanal Patisserie & Dining',
    description:
      'Elegant digital menu application for handcrafted Italian desserts, specialty roasts, and culinary creations.',
    appUrl: 'https://delizia-menue.vercel.app/',
  },

  // ==================== OUTER WEST WALL (X = -7, facing +X) ====================
  {
    id: 'north-2',
    location: 'outer-wall',
    wall: 'west',
    position: [-7, 1.98, -2.4],
    rotation: [0, Math.PI / 2, 0],
    width: 2.4,
    height: 1.35,
    imageSrc: '/screenshots/mo3adali.png',
    title: 'Mo3adali',
    subtitle: 'Academic GPA & Average Calculator',
    description:
      'Intuitive academic calculator engineered for university and secondary students to compute weighted averages, module credits, and honors tracking.',
    appUrl: 'https://mo3adali.vercel.app/',
  },
  {
    id: 'west-1',
    location: 'outer-wall',
    wall: 'west',
    position: [-7, 1.98, -6.0],
    rotation: [0, Math.PI / 2, 0],
    width: 2.4,
    height: 1.35,
    imageSrc: '/screenshots/evrest-sec.png',
    title: 'Everest Secretory',
    subtitle: 'Administrative Suite & CRM Dashboard',
    description:
      'Executive dashboard for administrative dispatch, institutional management, student admissions, and financial oversight.',
    appUrl: 'https://evrest-sec.vercel.app/',
  },
  {
    id: 'west-2',
    location: 'outer-wall',
    wall: 'west',
    position: [-7, 2.02, -10.0],
    rotation: [0, Math.PI / 2, 0],
    width: 2.72,
    height: 1.53,
    imageSrc: '/screenshots/everest-academy-smoky.png',
    title: 'Everest Academy',
    subtitle: 'Professional Education & Certification',
    description:
      'Educational academy portal highlighting certified training tracks, modern classroom facilities, and enrollment schedules.',
    appUrl: 'https://everest-academy-smoky.vercel.app/',
  },
  {
    id: 'west-3',
    location: 'outer-wall',
    wall: 'west',
    position: [-7, 1.98, -15.8],
    rotation: [0, Math.PI / 2, 0],
    width: 2.4,
    height: 1.35,
    imageSrc: '/screenshots/chefbenzaza.png',
    title: 'École Chef Benzaza',
    subtitle: 'Culinary Arts & Masterclasses',
    description:
      'Premier culinary institute portal in Mostaganem offering diploma programs in pastry, baking, and international cooking.',
    appUrl: 'https://chefbenzaza.vercel.app/',
  },

  // ==================== OUTER EAST WALL (X = +7, facing -X) ====================
  {
    id: 'east-1',
    location: 'outer-wall',
    wall: 'east',
    position: [7, 1.98, -4.2],
    rotation: [0, -Math.PI / 2, 0],
    width: 2.4,
    height: 1.35,
    imageSrc: '/screenshots/dz-pos.png',
    title: 'DZ-POS',
    subtitle: 'Modern Point-of-Sale & Inventory',
    description:
      'Commercial retail POS software featuring instant barcode scanning, multi-tier stock control, and fiscal transaction reporting.',
    appUrl: 'https://dz-pos.vercel.app/',
  },
  {
    id: 'east-2',
    location: 'outer-wall',
    wall: 'east',
    position: [7, 2.02, -10.0],
    rotation: [0, -Math.PI / 2, 0],
    width: 2.72,
    height: 1.53,
    imageSrc: '/screenshots/mosta-games-club.png',
    title: 'Mosta Games Club',
    subtitle: 'Esports Arena & Community Hub',
    description:
      'Gaming club hub providing tournament registration, PC station reservations, leaderboards, and gaming events in Mostaganem.',
    appUrl: 'https://mosta-games-club.vercel.app/',
  },
  {
    id: 'east-3',
    location: 'outer-wall',
    wall: 'east',
    position: [7, 1.98, -15.8],
    rotation: [0, -Math.PI / 2, 0],
    width: 2.4,
    height: 1.35,
    imageSrc: '/screenshots/samy-sec.png',
    title: 'Samy Sec',
    subtitle: 'Secretarial & Administrative Suite',
    description:
      'Streamlined secretarial workflow software managing corporate documentation, client appointments, and operational dispatch.',
    appUrl: 'https://samy-sec.vercel.app/',
  },

  // ==================== CENTRAL WALL: SOUTH FACE (Z = -9, facing entrance door +Z) ====================
  {
    id: 'center-south-video',
    location: 'center-wall',
    wall: 'south',
    position: [0, 1.58, -9],
    rotation: [0, 0, 0],
    width: 4.16,
    height: 2.34,
    imageSrc: '/screenshots/ivi-shop.png',
    title: 'IVI Shop',
    subtitle: 'Outdoor Sports & Running Apparel',
    description:
      'E-commerce showcase for athletic performance gear, ergonomic outdoor sportswear, trail footwear, and activewear collections.',
    appUrl: 'https://ivi-shop.vercel.app/',
  },

  // ==================== CENTRAL WALL: NORTH FACE (Z = -11, facing -Z) ====================
  {
    id: 'center-north-1',
    location: 'center-wall',
    wall: 'north',
    position: [-1.75, 1.62, -11],
    rotation: [0, Math.PI, 0],
    width: 2.24,
    height: 1.26,
    imageSrc: '/screenshots/mrc-community.png',
    title: 'Mosta Run Club',
    subtitle: 'Athletic Running Community',
    description:
      'Community running club platform organizing weekly social runs, training schedules, marathon preparation, and club news.',
    appUrl: 'https://mrc-community.vercel.app/',
  },
  {
    id: 'center-north-2',
    location: 'center-wall',
    wall: 'north',
    position: [1.75, 1.62, -11],
    rotation: [0, Math.PI, 0],
    width: 2.24,
    height: 1.26,
    imageSrc: '/screenshots/vehi-world.png',
    title: 'Vehi World',
    subtitle: 'Automotive Marketplace & Dealership',
    description:
      'Online marketplace for automotive trading, verified vehicle inspections, dealer inquiries, and financing comparisons.',
    appUrl: 'https://vehi-world.vercel.app/',
  },

  // ==================== CENTRAL WALL: WEST FACE (X = -3.5, facing -X) ====================
  {
    id: 'center-west-1',
    location: 'center-wall',
    wall: 'west',
    position: [-3.5, 1.65, -10],
    rotation: [0, -Math.PI / 2, 0],
    width: 1.68,
    height: 0.945,
    imageSrc: '/screenshots/lawn-care-ruby.png',
    title: 'Verdant Lawn Care',
    subtitle: 'Premium Landscape & Turf Architecture',
    description:
      'Luxury landscaping service platform featuring residential property designs, seasonal treatment plans, and estimate bookings.',
    appUrl: 'https://lawn-care-ruby.vercel.app/',
  },

  // ==================== CENTRAL WALL: EAST FACE (X = +3.5, facing +X) ====================
  {
    id: 'center-east-1',
    location: 'center-wall',
    wall: 'east',
    position: [3.5, 1.65, -10],
    rotation: [0, Math.PI / 2, 0],
    width: 1.68,
    height: 0.945,
    imageSrc: '/screenshots/ecole-nadjah.png',
    title: 'École Nadjah',
    subtitle: 'Private Educational Institute',
    description:
      'Official web portal for École Nadjah in Mostaganem showcasing pedagogical excellence, faculty profiles, and student life.',
    appUrl: 'https://www.ecole-nadjah.com/',
  },

  // ==================== HALLWAY BACK WALL (Z = 8.48, facing -Z toward entrance) ====================
  {
    id: 'hallway-back-portrait',
    location: 'hallway',
    wall: 'south',
    position: [0, 1.88, 8.48],
    rotation: [0, Math.PI, 0],
    width: 1.52,
    height: 1.95,
    imageSrc: '/ab3.png',
    title: 'Abderrahmane Zaiti',
    subtitle: 'Creator & Software Engineer',
    description:
      "Welcome to Abdou's 3D Portfolio Gallery. Explore the curated collection of full-stack platforms, design systems, and web applications.",
  },
];
