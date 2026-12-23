export type BikeCategory =
  | 'XC'
  | 'Trail'
  | 'Enduro'
  | 'Downhill'
  | 'Full Suspension'
  | 'Hardtail'
  | 'E-MTB';

export type FrameMaterial = 'Carbon' | 'Aluminum' | 'Titanium';

export type WheelSize = '29"' | '27.5"' | 'MX (29/27.5)';

export type BikeSize = 'S' | 'M' | 'L' | 'XL';

export type BikeArchetype = 'xc' | 'trail' | 'enduro' | 'dh' | 'hardtail' | 'emtb';

export type BikePartId =
  | 'frame'
  | 'fork'
  | 'shock'
  | 'wheels'
  | 'drivetrain'
  | 'brakes'
  | 'cockpit'
  | 'saddle';

export interface ColorOption {
  id: string;
  name: string;
  hex: string;
  accentHex: string;
  finish: 'matte' | 'satin' | 'brushed' | 'gloss';
  metalness: number;
  roughness: number;
}

export interface BikeSpec {
  frame: string;
  fork: string;
  rearShock: string;
  drivetrain: string;
  brakes: string;
  wheels: string;
  tires: string;
  cockpit: string;
  seatpost: string;
  weightKg: number;
  batteryWh?: number;
  motorNm?: number;
}

export interface BikeGeometry {
  headTubeAngle: number;
  seatTubeAngle: number;
  reachMm: number;
  stackMm: number;
  wheelbaseMm: number;
  chainstayMm: number;
  bbDropMm: number;
}

export interface BikePartInfo {
  id: BikePartId;
  label: string;
  spec: string;
  detail: string;
}

export interface Bike {
  id: string;
  slug: string;
  brand: string;
  model: string;
  tagline: string;
  description: string;
  price: number;
  categories: BikeCategory[];
  primaryCategory: Exclude<BikeCategory, 'Full Suspension'>;
  archetype: BikeArchetype;
  frameMaterial: FrameMaterial;
  frontTravelMm: number;
  rearTravelMm: number;
  wheelSize: WheelSize;
  rating: number;
  reviewCount: number;
  releaseYear: number;
  popularity: number;
  inStock: boolean;
  leadTime: string;
  image?: string;
  colors: ColorOption[];
  sizes: BikeSize[];
  specs: BikeSpec;
  geometry: BikeGeometry;
  parts: BikePartInfo[];
}

export interface CartItem {
  bikeId: string;
  colorId: string;
  size: BikeSize;
  quantity: number;
}

export type PageRoute =
  | { page: 'home' }
  | { page: 'catalog'; category?: BikeCategory | 'All' }
  | { page: 'product'; slug: string }
  | { page: 'categories' }
  | { page: 'about' }
  | { page: 'technology' }
  | { page: 'favorites' }
  | { page: 'cart' }
  | { page: 'auth'; mode?: 'signin' | 'signup' | 'forgot' | 'reset' }
  | { page: 'account' }
  | { page: 'admin' }
  | { page: 'contact' }
  | { page: 'faq' };

export interface FilterState {
  search: string;
  category: BikeCategory | 'All';
  brand: string;
  material: FrameMaterial | 'All';
  maxPrice: number;
  sort: 'popularity' | 'price-asc' | 'price-desc' | 'newest';
  view: 'grid' | 'list';
}

export interface AuthServiceStatus {
  firebaseConfigured: boolean;
  cloudSqlConfigured: boolean;
  provider: string;
  requiredEnvVars: string[];
}

export type OrderStatus = 'new' | 'confirmed' | 'shipped' | 'cancelled';
export type WebhookDeliveryStatus = 'pending' | 'sent' | 'failed' | 'unconfigured';

export interface OrderLineItem {
  bikeId: string;
  model: string;
  colorName: string;
  size: BikeSize;
  quantity: number;
  unitPrice: number;
}

export interface OrderRecord {
  id: string;
  orderRef: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingCountry: string;
  notes: string;
  items: OrderLineItem[];
  subtotal: number;
  shipping: number;
  total: number;
  status: OrderStatus;
  webhookStatus: WebhookDeliveryStatus;
  webhookStatusCode: number;
  webhookMessage: string;
  createdAt?: { seconds: number; nanoseconds: number } | null;
  updatedAt?: { seconds: number; nanoseconds: number } | null;
}

export interface WebhookSettings {
  webhookUrl: string;
  enabled: boolean;
  authHeaderName: string;
  authHeaderValue: string;
  lastTestStatus: 'never' | 'sent' | 'failed';
  lastTestCode: number;
  lastTestMessage: string;
  updatedAt?: { seconds: number; nanoseconds: number } | null;
  updatedBy?: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone: string;
  defaultAddress: string;
  defaultCity: string;
  defaultCountry: string;
}
