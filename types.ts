
export interface User {
  email: string;
  name: string;
  role: 'user' | 'medowner';
  medicalToken?: string; // Unique token for shop owners
}

export enum UserRole {
  USER = 'user',
  MEDOWNER = 'medowner'
}

export enum ViewState {
  LANDING = 'LANDING',
  LOGIN = 'LOGIN',
  REGISTER = 'REGISTER',
  DASHBOARD = 'DASHBOARD',
  EXPLORE = 'EXPLORE',
  FEATURES = 'FEATURES',
  SCANNER = 'SCANNER',
  BODY_EXPLORER = 'BODY_EXPLORER',
  MEDICINE_CABINET = 'MEDICINE_CABINET',
  SALES_TERMINAL = 'SALES_TERMINAL',
  TRANSACTION_HISTORY = 'TRANSACTION_HISTORY',
  FORECASTING = 'FORECASTING',
  PROCUREMENT = 'PROCUREMENT',
  SEASONAL_STRATEGY = 'SEASONAL_STRATEGY'
}

export interface AnatomySystem {
  id: string;
  name: string;
  description: string;
  iconName: string;
  prompt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export interface LocationAnalysisResult {
  locationName: string;
  description: string;
  healthRisks: string[];
  recommendedMedicines: string[];
  localFacilities: { name: string; type: string }[];
  manufacturing: {
    overview: string;
    local_production: string[];
    major_imports: string[];
  };
  disease_distribution: {
    name: string;
    percentage: number;
    color: string;
  }[];
  access_stats: {
    label: string;
    percentage: number;
  }[];
}

export interface CityHealthSnapshot {
  cityName: string;
  country: string;
  healthScore: number;
  topDiseases: string[];
  medicalAdvancements: string[];
}

export interface MapPoint {
  lat: number;
  lng: number;
  name: string;
  kind: 'analysis_point' | 'facility';
  type?: string;
}

export interface Facility {
  name: string;
  type: string;
  distance?: string;
  lat: number;
  lng: number;
}

export interface MedicalData {
  category: 'ANATOMY' | 'MEDICINE' | 'CONDITION';
  integrity_score: number;
  status: string;
  biometrics: { label: string; value: string; unit: string }[];
  description: string;
  primary_section_title: string;
  primary_list: { name: string; details: string }[];
  secondary_section_title: string;
  secondary_list: { name: string; type: string; purpose: string }[];
  faqs: { question: string; answer: string }[];
  related_topics: string[];
  youtube_queries: string[];
}

export interface MedicineAnalysis {
  name: string;
  type: string;
  usage: string;
  mechanism_of_action: string;
  warnings: string[];
  youtube_queries: string[];
}

export interface MedicineItem {
  id: string;
  medicine_name: string;
  generic_name: string;
  brand: string;
  category: string;
  dosage_form: string;
  strength: string;
  batch_no: string;
  quantity: number;
  price: number;
  discount_percent: number;
  final_price: number;
  expiry_date: string;
  is_fast_moving: boolean;
  prescription_required: boolean;
  reorder_level: number;
  owner_token: string;
  created_at: string;
}

export interface SaleRecord {
  id?: string;
  sale_id: string;
  medicine_name: string;
  batch_no: string;
  quantity_sold: number;
  unit_price: number;
  discount_percent: number;
  final_price: number;
  sale_date: string;
  payment_mode: string;
  customer_type: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  owner_token: string;
}

export interface PriceAlert {
  medicine_name: string;
  trend: 'UP' | 'DOWN';
  probability: number;
  suggested_action: string;
  estimated_hike_percent: number;
}

export interface ReorderItem {
    id?: string;
    medicine_name: string;
    requested_qty: number;
    unit_price: number;
    total_estimate: number;
    status: 'PENDING' | 'ORDERED' | 'RECEIVED' | 'CANCELLED';
    urgency: 'NORMAL' | 'CRITICAL';
    owner_token: string;
    created_at?: string;
}

export interface SeasonalInsight {
  category: string;
  peak_month: string;
  peak_week: string;
  surge_percentage: number;
  recommended_stock_multiplier: number;
  reason: string;
}

export interface ForecastResult {
  intelligence_briefing: string;
  demand_curve: { period: string; actual: number; predicted: number }[];
  profit_optimization: { label: string; predicted_roi: number }[];
  top_recommendations: {
    name: string;
    action: string;
    projected_demand_growth: number;
    confidence: number;
    reason: string;
    reorder_qty?: number;
    is_seasonal?: boolean;
  }[];
  price_alerts?: PriceAlert[];
  seasonal_insights?: SeasonalInsight[];
}
