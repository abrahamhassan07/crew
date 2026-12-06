export type AppRole = "admin" | "staff";
/** How GST is rounded on a document: per line (since 2026-11-23) or once on the total (older documents). */
export type GstRounding = "line" | "invoice";
export type Skill = "cleaning" | "gardening" | "both";
export type JobStatus = "scheduled" | "in_progress" | "completed" | "cancelled";
export type Recurrence = "none" | "weekly" | "fortnightly" | "every3weeks" | "every4weeks" | "monthly";
export type CareProvider = "AYS" | "GIHC" | "Aurora Home Care";

export type Profile = {
  user_id: string;
  role: AppRole;
  staff_id: string | null;
  org_id: string;
  created_at: string;
};

export type Organization = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  abn: string | null;
  gst_registered: boolean;
  payment_details: string | null;
  quote_email_subject: string | null;
  quote_email_body: string | null;
  invoice_email_subject: string | null;
  invoice_email_body: string | null;
  reminders_enabled: boolean;
  staff_notifications_enabled: boolean;
  reminder_email_subject: string | null;
  reminder_email_body: string | null;
  review_requests_enabled: boolean;
  review_link: string | null;
  review_email_subject: string | null;
  review_email_body: string | null;
  logo_path: string | null;
  invoice_prefix: string;
  invoice_next_number: number | null;
  invoice_number_digits: number;
  invoice_reference_template: string;
  default_service_id: string | null;
  default_start_time: string; // HH:MM:SS
  ai_auditor_enabled: boolean;
  ai_voice_quote_enabled: boolean;
  ai_voice_invoice_enabled: boolean;
  staff_drafts_enabled: boolean;
  plan: string | null;
  team_size: string | null;
  billing_interval: "month" | "year" | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  subscription_status: string | null;
  current_period_end: string | null;
  trial_ends_at: string;
  billing_exempt: boolean;
  created_at: string;
};

export type JobRole = "Owner" | "Admin" | "Manager" | "Crew Leader" | "Staff";

export type Staff = {
  id: string;
  user_id: string | null;
  name: string;
  phone: string | null;
  email: string;
  skill: Skill;
  color_hue: number;
  active: boolean;
  crew_id: string | null;
  job_role: JobRole;
  digest_sent_for: string | null;
  availability: boolean[];
  usual_hours: string;
  org_id: string;
  created_at: string;
};

export type Job = {
  id: string;
  num: string;
  client_name: string;
  address: string;
  job_type: Skill;
  job_date: string | null; // YYYY-MM-DD, null = unscheduled
  start_time: string | null; // HH:MM:SS, null = unscheduled
  duration_minutes: number;
  assigned_staff_id: string | null;
  status: JobStatus;
  price: number | null;
  notes: string;
  recurrence: Recurrence;
  series_id: string | null;
  created_at: string;
  updated_at: string;
  client_id: string | null;
  property_id: string | null;
  crew_id: string | null;
  service_id: string | null;
  title: string;
  quote_id: string | null;
  checklist: { t: string; done: boolean }[];
  org_id: string;
  reminder_sent_for: string | null;
  review_requested_at: string | null;
};

/** A phone app sign-in (see migration 0032). Server-only table. */
export type AppSession = {
  id: string;
  user_id: string;
  org_id: string;
  session_id: string;
  device: string;
  created_at: string;
  last_seen_at: string;
  revoked_at: string | null;
  mfa_verified: boolean;
};

export type PushToken = {
  id: string;
  user_id: string;
  org_id: string;
  app_session_id: string;
  token: string;
  platform: "ios" | "android";
  created_at: string;
  updated_at: string;
};

export type ClientStatus = "Lead" | "Active" | "Inactive" | "Archived";

export type Client = {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  job_type: Skill;
  care_provider: CareProvider | null;
  case_manager: string | null;
  hours_allocated: number | null;
  company: string | null;
  status: ClientStatus;
  tags: string[];
  lead_source: string | null;
  review_requested_at: string | null;
  xero_contact_id: string | null;
  ph_customer_id: string | null;
  org_id: string;
  created_at: string;
  updated_at: string;
};

export type Property = {
  id: string;
  client_id: string;
  street: string;
  line2: string;
  suburb: string;
  state: string;
  postcode: string;
  country: string;
  org_id: string;
  created_at: string;
};

export type ClientContact = {
  id: string;
  client_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  role: string;
  org_id: string;
  created_at: string;
};

export type ClientNote = {
  id: string;
  client_id: string;
  text: string;
  staff_id: string | null;
  org_id: string;
  created_at: string;
};

export type Crew = {
  id: string;
  name: string;
  color_hex: string;
  tint_hex: string;
  lead_staff_id: string | null;
  org_id: string;
  created_at: string;
};

export type PricingType = "Fixed" | "Hourly" | "Per m2" | "Per load";
export type ServiceCategory = "Gardening" | "Cleaning" | "Other";

export type RequestStatus = "New" | "Contacted" | "Quoted" | "Converted" | "Closed";

export type GstMode = "inclusive" | "exclusive" | "none";
export type QuoteStatus = "Draft" | "Sent" | "Approved" | "Declined" | "Expired" | "Cancelled";

export type QuoteItem = {
  id: string;
  quote_id: string;
  service_id: string | null;
  service_name: string;
  description: string;
  qty: number;
  unit_price: number;
  sort_order: number;
  org_id: string;
};

export type Quote = {
  id: string;
  num: string;
  client_id: string;
  property_id: string | null;
  quote_date: string;
  expiry_date: string;
  mode: GstMode;
  gst_rounding: GstRounding;
  status: QuoteStatus;
  message: string;
  service_notes: string;
  request_id: string | null;
  job_id: string | null;
  created_by: string | null;
  ai_generated: boolean;
  approval_status: "pending" | "approved" | null;
  approved_by: string | null;
  approved_at: string | null;
  org_id: string;
  created_at: string;
  updated_at: string;
};

export type InvoiceStatus = "Draft" | "Sent" | "Partially Paid" | "Paid" | "Overdue" | "Voided";

export type InvoiceItem = {
  id: string;
  invoice_id: string;
  service_id: string | null;
  service_name: string;
  description: string;
  qty: number;
  unit_price: number;
  sort_order: number;
  org_id: string;
};

export type Payment = {
  id: string;
  invoice_id: string;
  amount: number;
  paid_date: string;
  method: string;
  reference: string;
  xero_payment_id: string | null;
  ph_payment_id: string | null;
  source: "app" | "xero" | "phaccounts";
  org_id: string;
  created_at: string;
};

export type Invoice = {
  id: string;
  num: string;
  client_id: string;
  property_id: string | null;
  job_id: string | null;
  issue_date: string;
  due_date: string;
  mode: GstMode;
  gst_rounding: GstRounding;
  status: InvoiceStatus;
  notes: string;
  service_notes: string;
  reference: string | null;
  first_sent_at: string | null;
  created_by: string | null;
  ai_generated: boolean;
  approval_status: "pending" | "approved" | null;
  approved_by: string | null;
  approved_at: string | null;
  xero_invoice_id: string | null;
  xero_synced_at: string | null;
  xero_error: string | null;
  ph_invoice_id: string | null;
  ph_synced_at: string | null;
  ph_sync_hash: string | null;
  ph_error: string | null;
  org_id: string;
  created_at: string;
  updated_at: string;
};

export type XeroConnection = {
  org_id: string;
  connection_id: string;
  tenant_id: string;
  tenant_name: string;
  access_token: string;
  refresh_token: string;
  expires_at: string;
  sales_account_code: string;
  auto_sync: boolean;
  scopes: string[];
  bank_account_id: string | null;
  bank_account_name: string | null;
  connected_by: string | null;
  created_at: string;
  updated_at: string;
};

export type PhAccountsConnection = {
  org_id: string;
  ph_org_id: string;
  ph_org_name: string;
  access_token: string;
  refresh_token: string;
  expires_at: string;
  refreshing_until: string | null;
  scopes: string[];
  can_issue_invoices: boolean;
  revenue_account_id: string | null;
  revenue_account_name: string | null;
  gst_tax_code_id: string | null;
  gst_tax_code_name: string | null;
  bank_account_id: string | null;
  bank_account_name: string | null;
  auto_sync: boolean;
  connected_by: string | null;
  created_at: string;
  updated_at: string;
};

export type EmailLog = {
  id: string;
  org_id: string;
  user_id: string | null;
  kind: "quote" | "invoice" | "reminder" | "staff" | "review" | "audit";
  created_at: string;
};

export type PlatformAudit = {
  id: string;
  actor_email: string;
  action: string;
  target_type: string;
  target_id: string | null;
  target_label: string | null;
  details: Record<string, unknown>;
  created_at: string;
};

export type AiFeature = "auditor_summary" | "voice_quote" | "voice_invoice";

export type AiRequest = {
  id: string;
  org_id: string;
  user_id: string | null;
  feature: AiFeature;
  provider: string;
  model: string;
  status: "ok" | "error" | "blocked";
  audio_seconds: number | null;
  input_tokens: number | null;
  output_tokens: number | null;
  cost_usd_est: number | null;
  detail: string | null;
  created_at: string;
};

export type ServiceFrequency = "weekly" | "fortnightly" | "monthly" | "custom";

export type RecurringService = {
  id: string;
  org_id: string;
  client_id: string;
  title: string;
  job_type: string;
  frequency: ServiceFrequency;
  interval_days: number | null;
  anchor_date: string;
  paused_until: string | null;
  active: boolean;
  series_id: string | null;
  created_at: string;
  updated_at: string;
};

export type AuditStatus = "overdue" | "not_scheduled" | "upcoming" | "on_track" | "needs_review";

export type ServiceAudit = {
  id: string;
  org_id: string;
  period_key: string | null;
  trigger: "scheduled" | "manual";
  as_of: string;
  totals: Record<string, number>;
  summary: string | null;
  summary_source: "ai" | "plain" | null;
  created_by: string | null;
  created_at: string;
};

export type ServiceAuditItem = {
  id: string;
  audit_id: string;
  org_id: string;
  client_id: string | null;
  client_name: string;
  service_title: string;
  frequency: string;
  interval_days: number | null;
  last_completed: string | null;
  next_expected: string | null;
  next_scheduled: string | null;
  days_overdue: number;
  status: AuditStatus;
  reason: string;
};

export type JobPhoto = {
  id: string;
  job_id: string;
  org_id: string;
  kind: "before" | "after" | "general";
  storage_path: string;
  expires_at: string;
  preserved: boolean;
  uploaded_by: string | null;
  size_bytes: number | null;
  width: number | null;
  height: number | null;
  quote_id: string | null;
  invoice_id: string | null;
  created_at: string;
};

export type PhotoGalleryLink = {
  id: string;
  org_id: string;
  job_id: string;
  token_hash: string;
  created_by: string | null;
  expires_at: string;
  revoked_at: string | null;
  created_at: string;
};

export type FeedbackKind = "bug" | "idea" | "question";
export type FeedbackStatus = "new" | "in_progress" | "done" | "wont_fix";

export type Feedback = {
  id: string;
  org_id: string;
  user_id: string;
  user_email: string;
  user_name: string;
  kind: FeedbackKind;
  title: string;
  message: string;
  page: string;
  user_agent: string;
  status: FeedbackStatus;
  created_at: string;
  updated_at: string;
};

export type ServiceRequest = {
  id: string;
  num: string;
  client_id: string | null;
  name: string;
  phone: string | null;
  email: string | null;
  service_id: string | null;
  street: string;
  suburb: string;
  state: string;
  postcode: string;
  status: RequestStatus;
  preferred_date: string | null;
  description: string;
  source: string;
  org_id: string;
  received_at: string;
};

export type Service = {
  id: string;
  name: string;
  description: string;
  price: number;
  pricing_type: PricingType;
  duration_minutes: number;
  default_crew_id: string | null;
  category: ServiceCategory | null;
  active: boolean;
  org_id: string;
  created_at: string;
};

export type EquipmentStatus = "In service" | "Needs service" | "Out of service";

export type Equipment = {
  id: string;
  name: string;
  model: string;
  serial: string;
  crew_id: string | null;
  status: EquipmentStatus;
  next_service_date: string | null;
  org_id: string;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      organizations: {
        Row: Organization;
        Insert: Partial<Organization> & Pick<Organization, "name">;
        Update: Partial<Organization>;
        Relationships: [];
      };
      staff: {
        Row: Staff;
        Insert: Partial<Staff> & Pick<Staff, "name" | "email" | "org_id">;
        Update: Partial<Staff>;
        Relationships: [];
      };
      profiles: {
        Row: Profile;
        Insert: Partial<Profile> & Pick<Profile, "user_id" | "org_id">;
        Update: Partial<Profile>;
        Relationships: [];
      };
      jobs: {
        Row: Job;
        Insert: Partial<Job> & Pick<Job, "client_name" | "address" | "job_date" | "start_time" | "org_id">;
        Update: Partial<Job>;
        Relationships: [];
      };
      app_sessions: {
        Row: AppSession;
        Insert: Partial<AppSession> & Pick<AppSession, "user_id" | "org_id" | "session_id">;
        Update: Partial<AppSession>;
        Relationships: [];
      };
      auth_attempts: {
        Row: { id: number; kind: "signin_failed" | "signup"; key: string; created_at: string };
        Insert: { kind: "signin_failed" | "signup"; key: string; created_at?: string };
        Update: Partial<{ kind: "signin_failed" | "signup"; key: string; created_at: string }>;
        Relationships: [];
      };
      push_tokens: {
        Row: PushToken;
        Insert: Partial<PushToken> & Pick<PushToken, "user_id" | "org_id" | "app_session_id" | "token" | "platform">;
        Update: Partial<PushToken>;
        Relationships: [];
      };
      clients: {
        Row: Client;
        Insert: Partial<Client> & Pick<Client, "name" | "org_id">;
        Update: Partial<Client>;
        Relationships: [];
      };
      properties: {
        Row: Property;
        Insert: Partial<Property> & Pick<Property, "client_id" | "org_id">;
        Update: Partial<Property>;
        Relationships: [];
      };
      client_contacts: {
        Row: ClientContact;
        Insert: Partial<ClientContact> & Pick<ClientContact, "client_id" | "name" | "org_id">;
        Update: Partial<ClientContact>;
        Relationships: [];
      };
      client_notes: {
        Row: ClientNote;
        Insert: Partial<ClientNote> & Pick<ClientNote, "client_id" | "text" | "org_id">;
        Update: Partial<ClientNote>;
        Relationships: [];
      };
      crews: {
        Row: Crew;
        Insert: Partial<Crew> & Pick<Crew, "name" | "org_id">;
        Update: Partial<Crew>;
        Relationships: [];
      };
      services: {
        Row: Service;
        Insert: Partial<Service> & Pick<Service, "name" | "org_id">;
        Update: Partial<Service>;
        Relationships: [];
      };
      requests: {
        Row: ServiceRequest;
        Insert: Partial<ServiceRequest> & Pick<ServiceRequest, "num" | "name" | "org_id">;
        Update: Partial<ServiceRequest>;
        Relationships: [];
      };
      quotes: {
        Row: Quote;
        Insert: Partial<Quote> & Pick<Quote, "num" | "client_id" | "org_id">;
        Update: Partial<Quote>;
        Relationships: [];
      };
      quote_items: {
        Row: QuoteItem;
        Insert: Partial<QuoteItem> & Pick<QuoteItem, "quote_id" | "org_id">;
        Update: Partial<QuoteItem>;
        Relationships: [];
      };
      invoices: {
        Row: Invoice;
        Insert: Partial<Invoice> & Pick<Invoice, "num" | "client_id" | "org_id">;
        Update: Partial<Invoice>;
        Relationships: [];
      };
      xero_connections: {
        Row: XeroConnection;
        Insert: Partial<XeroConnection> & Pick<XeroConnection, "org_id" | "connection_id" | "tenant_id" | "access_token" | "refresh_token" | "expires_at">;
        Update: Partial<XeroConnection>;
        Relationships: [];
      };
      ph_accounts_connections: {
        Row: PhAccountsConnection;
        Insert: Partial<PhAccountsConnection> & Pick<PhAccountsConnection, "org_id" | "ph_org_id" | "access_token" | "refresh_token" | "expires_at">;
        Update: Partial<PhAccountsConnection>;
        Relationships: [];
      };
      invoice_items: {
        Row: InvoiceItem;
        Insert: Partial<InvoiceItem> & Pick<InvoiceItem, "invoice_id" | "org_id">;
        Update: Partial<InvoiceItem>;
        Relationships: [];
      };
      payments: {
        Row: Payment;
        Insert: Partial<Payment> & Pick<Payment, "invoice_id" | "amount" | "org_id">;
        Update: Partial<Payment>;
        Relationships: [];
      };
      equipment: {
        Row: Equipment;
        Insert: Partial<Equipment> & Pick<Equipment, "name" | "org_id">;
        Update: Partial<Equipment>;
        Relationships: [];
      };
      ai_requests: {
        Row: AiRequest;
        Insert: Partial<AiRequest> & Pick<AiRequest, "org_id" | "feature" | "status">;
        Update: Partial<AiRequest>;
        Relationships: [];
      };
      recurring_services: {
        Row: RecurringService;
        Insert: Partial<RecurringService> & Pick<RecurringService, "org_id" | "client_id" | "frequency" | "anchor_date">;
        Update: Partial<RecurringService>;
        Relationships: [];
      };
      service_audits: {
        Row: ServiceAudit;
        Insert: Partial<ServiceAudit> & Pick<ServiceAudit, "org_id" | "trigger" | "as_of">;
        Update: Partial<ServiceAudit>;
        Relationships: [];
      };
      service_audit_items: {
        Row: ServiceAuditItem;
        Insert: Partial<ServiceAuditItem> & Pick<ServiceAuditItem, "audit_id" | "org_id" | "client_name" | "status">;
        Update: Partial<ServiceAuditItem>;
        Relationships: [];
      };
      job_photos: {
        Row: JobPhoto;
        Insert: Partial<JobPhoto> & Pick<JobPhoto, "job_id" | "org_id" | "kind" | "storage_path">;
        Update: Partial<JobPhoto>;
        Relationships: [];
      };
      photo_gallery_links: {
        Row: PhotoGalleryLink;
        Insert: Partial<PhotoGalleryLink> & Pick<PhotoGalleryLink, "org_id" | "job_id" | "token_hash" | "expires_at">;
        Update: Partial<PhotoGalleryLink>;
        Relationships: [];
      };
      photo_cleanup_runs: {
        Row: { id: string; run_at: string; photos_deleted: number; files_failed: number; bytes_freed: number; detail: string | null };
        Insert: { photos_deleted?: number; files_failed?: number; bytes_freed?: number; detail?: string | null };
        Update: Partial<{ photos_deleted: number; files_failed: number; bytes_freed: number; detail: string | null }>;
        Relationships: [];
      };
      platform_audit: {
        Row: PlatformAudit;
        Insert: Partial<PlatformAudit> & Pick<PlatformAudit, "actor_email" | "action" | "target_type">;
        Update: Partial<PlatformAudit>;
        Relationships: [];
      };
      email_log: {
        Row: EmailLog;
        Insert: Partial<EmailLog> & Pick<EmailLog, "org_id" | "user_id" | "kind">;
        Update: Partial<EmailLog>;
        Relationships: [];
      };
      feedback: {
        Row: Feedback;
        Insert: Partial<Feedback> & Pick<Feedback, "org_id" | "user_id" | "title">;
        Update: Partial<Feedback>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
