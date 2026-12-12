import type { Database as GeneratedDatabase, Json } from "./types";
import type {
  FestivalOfferRow,
  FestivalOfferInsert,
  FestivalOfferUpdate,
} from "@/types/app";

// Local migrations that have not yet been included in the generated schema snapshot.
// Keep these contracts in sync with 20261021095000_repair_catalog_contract.sql.
export type ImeiCheckSettings = { id: boolean; enabled: boolean; service_id: number; service_label: string; daily_limit: number; terms_confirmed: boolean; updated_at: string };
export type ImeiCheckRecord = { id: string; user_id: string; request_key: string; fingerprint: string; last_four: string; service_id: number; service_label: string; status: string; report: Json | null; consent_at: string; created_at: string; updated_at: string };

type SeoFields = {
  seo_title: string | null;
  seo_description: string | null;
  seo_keywords: string | null;
};
type CatalogTable =
  | "repair_categories"
  | "repair_devices"
  | "repair_guides"
  | "repair_tools"
  | "repair_parts";
type GeneratedTables = GeneratedDatabase["public"]["Tables"];
type UnlockInquiryFields = {
  request_key: string | null;
  request_payload: Json | null;
  product_id: string | null;
  ownership_confirmed_at: string | null;
  data_consent_at: string | null;
  operator_notes: string | null;
};
export type UnlockInquiry = GeneratedTables["unlock_requests"]["Row"] & UnlockInquiryFields;
type WithSeo<T extends CatalogTable> = {
  Row: GeneratedTables[T]["Row"] & SeoFields;
  Insert: GeneratedTables[T]["Insert"] & Partial<SeoFields>;
  Update: GeneratedTables[T]["Update"] & Partial<SeoFields>;
  Relationships: GeneratedTables[T]["Relationships"];
};

export type RepairDiagnosticGuide = {
  id: string;
  symptom_id: string;
  title: string;
  severity: "low" | "medium" | "high";
  cost_range: string | null;
  symptom_description: string;
  solution_description: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};
type DiagnosticInsert = Omit<
  RepairDiagnosticGuide,
  "id" | "created_at" | "updated_at" | "is_active" | "cost_range"
> &
  Partial<
    Pick<
      RepairDiagnosticGuide,
      "id" | "created_at" | "updated_at" | "is_active" | "cost_range"
    >
  >;

export type EmiFields = {
  min_price: number;
  max_price: number | null;
  down_payment_pct: number;
  notes: string | null;
  terms_verified: boolean;
};
export type EmiApplication = {
  id: string;
  user_id: string;
  plan_id: string;
  customer_name: string;
  phone: string;
  device_name: string;
  price: number;
  down_payment: number;
  monthly_estimate: number;
  total_estimate: number;
  plan_snapshot: Json;
  consent_at: string;
  status: string;
  created_at: string;
};
export type Database = Omit<GeneratedDatabase, "public"> & {
  public: Omit<GeneratedDatabase["public"], "Tables" | "Functions"> & {
    Functions: GeneratedDatabase["public"]["Functions"] & {
      get_marketplace_storefronts: {
        Args: { p_seed?: string; p_limit?: number };
        Returns: Json;
      };
      configure_imei_checks: {
        Args: { p_enabled: boolean; p_service_id: number; p_service_label: string; p_daily_limit: number; p_terms_confirmed: boolean };
        Returns: ImeiCheckSettings;
      };
      get_eligible_repair_stores: {
        Args: Record<PropertyKey, never>;
        Returns: { id: string; name: string; package_slug: string }[];
      };
      submit_unlock_inquiry: {
        Args: {
          p_request_key: string;
          p_brand: string;
          p_model: string;
          p_service_type: string;
          p_customer_name: string;
          p_customer_phone: string;
          p_ownership_confirmed: boolean;
          p_data_consent: boolean;
          p_notes?: string;
          p_product_id?: string;
        };
        Returns: UnlockInquiry;
      };
      assign_unlock_inquiry: {
        Args: { p_request_id: string; p_store_id: string };
        Returns: UnlockInquiry;
      };

      submit_emi_application: {
        Args: {
          p_id: string;
          p_plan_id: string;
          p_name: string;
          p_phone: string;
          p_device: string;
          p_price: number;
          p_down_payment: number;
          p_consent: boolean;
        };
        Returns: string;
      };
      track_festival_offer_impression: {
        Args: {
          p_offer_id: string;
          p_user_id?: string;
          p_session_id?: string;
          p_page_url?: string;
          p_placement?: string;
        };
        Returns: undefined;
      };
      track_festival_offer_click: {
        Args: {
          p_offer_id: string;
          p_user_id?: string;
          p_session_id?: string;
          p_page_url?: string;
          p_placement?: string;
          p_link_url?: string;
        };
        Returns: Json;
      };
      // 20261021100000_sell_intake_integrity.sql
      submit_sell_phone_lead: {
        Args: { p_submission_key: string; p_details: Json };
        Returns: string;
      };
    };
    Tables: Omit<GeneratedTables, CatalogTable | "emi_plans" | "unlock_requests" | "products" | "catalog_products" | "stores" | "repair_categories" | "repair_devices" | "repair_guides" | "repair_tools" | "repair_parts"> & {
      [T in CatalogTable]: WithSeo<T>;
    } & {
      products: {
        Row: GeneratedTables["products"]["Row"] & {video_url: string | null; seo_title: string | null; seo_description: string | null; seo_keywords: string | null};
        Insert: GeneratedTables["products"]["Insert"] & {video_url?: string | null; seo_title?: string | null; seo_description?: string | null; seo_keywords?: string | null};
        Update: GeneratedTables["products"]["Update"] & {video_url?: string | null; seo_title?: string | null; seo_description?: string | null; seo_keywords?: string | null};
        Relationships: GeneratedTables["products"]["Relationships"];
      };
      catalog_products: {
        Row: GeneratedTables["catalog_products"]["Row"] & {official_price: number | null; market_price: number | null; seo_title: string | null; seo_description: string | null; seo_keywords: string | null};
        Insert: GeneratedTables["catalog_products"]["Insert"] & {official_price?: number | null; market_price?: number | null; seo_title?: string | null; seo_description?: string | null; seo_keywords?: string | null};
        Update: GeneratedTables["catalog_products"]["Update"] & {official_price?: number | null; market_price?: number | null; seo_title?: string | null; seo_description?: string | null; seo_keywords?: string | null};
        Relationships: GeneratedTables["catalog_products"]["Relationships"];
      };
      stores: {
        Row: GeneratedTables["stores"]["Row"] & {reference_only: boolean | null; seo_title: string | null; seo_description: string | null; seo_keywords: string | null; canonical_url: string | null};
        Insert: GeneratedTables["stores"]["Insert"] & {reference_only?: boolean | null; seo_title?: string | null; seo_description?: string | null; seo_keywords?: string | null; canonical_url?: string | null};
        Update: GeneratedTables["stores"]["Update"] & {reference_only?: boolean | null; seo_title?: string | null; seo_description?: string | null; seo_keywords?: string | null; canonical_url?: string | null};
        Relationships: GeneratedTables["stores"]["Relationships"];
      };
      unlock_requests: {
        Row: UnlockInquiry;
        Insert: never;
        Update: never;
        Relationships: GeneratedTables["unlock_requests"]["Relationships"];
      };
      emi_plans: {
        Row: GeneratedTables["emi_plans"]["Row"] & EmiFields;
        Insert: GeneratedTables["emi_plans"]["Insert"] & Partial<EmiFields>;
        Update: GeneratedTables["emi_plans"]["Update"] & Partial<EmiFields>;
        Relationships: [];
      };
      imei_check_settings: { Row: ImeiCheckSettings; Insert: never; Update: never; Relationships: [] };
      imei_check_reports: { Row: ImeiCheckRecord; Insert: never; Update: never; Relationships: [] };
      emi_applications: {
        Row: EmiApplication;
        Insert: never;
        Update: { status?: string };
        Relationships: [];
      };
      festival_offers: {
        Row: FestivalOfferRow;
        Insert: FestivalOfferInsert;
        Update: FestivalOfferUpdate;
        Relationships: [];
      };
      repair_diagnostic_guides: {
        Row: RepairDiagnosticGuide;
        Insert: DiagnosticInsert;
        Update: Partial<RepairDiagnosticGuide>;
        Relationships: [];
      };
    };
  };
};

export type Row<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
