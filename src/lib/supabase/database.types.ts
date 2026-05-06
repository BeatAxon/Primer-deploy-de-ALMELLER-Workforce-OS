export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type OrgRole = "owner" | "admin" | "hr_manager" | "manager" | "employee"
export type PlatformRole = "platform_super_admin"
export type PlatformStatus = "active" | "suspended"
export type AccessScope = "company" | "department" | "team" | "assigned" | "self"
export type PermissionKey =
  | "employees.read"
  | "employees.create"
  | "employees.update"
  | "employees.delete"
  | "payroll.read"
  | "payroll.export"
  | "attendance.read"
  | "attendance.team_read"
  | "attendance.manage"
  | "leave_requests.approve"
  | "tasks.assign"
  | "announcements.create"
  | "meetings.manage"
  | "activity.read"
  | "activity.team_read"
  | "settings.manage"
  | "documents.manage"
export type EmploymentStatus = "active" | "on_leave" | "suspended" | "terminated"
export type AttendanceStatus = "present" | "late" | "absent" | "on_leave" | "remote"
export type LeaveStatus = "pending" | "approved" | "rejected" | "cancelled"
export type LeaveType = "vacation" | "sick" | "personal" | "remote" | "unpaid" | "other"
export type AnnouncementAudience = "all" | "department" | "managers" | "custom"
export type AnnouncementPriority = "normal" | "high" | "urgent"
export type MeetingProvider = "internal" | "google" | "microsoft"
export type RsvpResponse = "pending" | "accepted" | "declined" | "tentative"
export type ActivityStatus = "active" | "idle" | "on_break" | "offline"
export type DevicePlatform = "windows" | "macos" | "linux" | "ios" | "android" | "web" | "unknown"
export type ConversationType = "direct" | "group" | "department"
export type ConversationParticipantRole = "owner" | "member"
export type MessageKind = "text" | "system"
export type ContractType = "full_time" | "part_time" | "contractor" | "intern"
export type PayrollRegime = "employee" | "contractor_invoice"
export type PayrollPeriodStatus = "draft" | "approved" | "exported"
export type TaskPriority = "low" | "medium" | "high" | "urgent"
export type TaskStatus = "todo" | "in_progress" | "blocked" | "done" | "cancelled"
export type TaskActivityType = "created" | "status_changed" | "reassigned" | "commented"
export type CalendarEventType = "internal" | "organization" | "reminder" | "deadline" | "holiday"
export type CalendarSourceProvider = "internal" | "google" | "microsoft"
export type MaritalStatus = "single" | "married" | "divorced" | "widowed" | "domestic_partnership" | "other"
export type WorkModality = "onsite" | "remote" | "hybrid" | "field"
export type PaymentMethod = "bank_transfer" | "cash" | "check" | "other"
export type EmployeeDocumentType =
  | "employment_contract"
  | "addendum"
  | "annex"
  | "personal_document"
  | "certificate"
  | "hr_file"
  | "other"
export type EcuadorContractType =
  | "indefinite"
  | "part_time_permanent"
  | "productive"
  | "tourism_cultural_creative"
  | "entrepreneurship"
  | "young_worker"
  | "special_emergent"
  | "specific_work"
  | "specific_service_business_line"
  | "task"
  | "piecework"
  | "seasonal"
  | "eventual"
  | "occasional"
  | "apprenticeship"
  | "domestic_service"
  | "artisan_operator"
  | "professional_services_invoice"
export type ToolCategory =
  | "coding"
  | "docs"
  | "meeting"
  | "email"
  | "crm"
  | "design"
  | "support"
  | "finance"
  | "generic"
  | "offline"

type Nullable<T> = T | null

export type Database = {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string
          name: string
          slug: Nullable<string>
          domain: Nullable<string>
          plan: "trial" | "pro" | "enterprise"
          created_at: string
          updated_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["organizations"]["Row"], "id" | "slug" | "domain" | "plan" | "created_at" | "updated_at">> & {
          name: string
        }
        Update: Partial<Database["public"]["Tables"]["organizations"]["Row"]>
        Relationships: []
      }
      platform_users: {
        Row: {
          profile_id: string
          platform_role: PlatformRole
          status: PlatformStatus
          notes: Nullable<string>
          created_at: string
          updated_at: string
        }
        Insert: {
          profile_id: string
          platform_role?: PlatformRole
          status?: PlatformStatus
          notes?: Nullable<string>
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["platform_users"]["Row"]>
        Relationships: []
      }
      platform_organization_access: {
        Row: {
          profile_id: string
          organization_id: string
          access_level: "read" | "admin"
          created_at: string
        }
        Insert: {
          profile_id: string
          organization_id: string
          access_level?: "read" | "admin"
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["platform_organization_access"]["Row"]>
        Relationships: []
      }
      permissions: {
        Row: {
          key: PermissionKey
          module: string
          action: string
          description: string
          created_at: string
        }
        Insert: {
          key: PermissionKey
          module: string
          action: string
          description: string
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["permissions"]["Row"]>
        Relationships: []
      }
      role_permissions: {
        Row: {
          organization_id: string
          role: OrgRole
          permission_key: PermissionKey
          allowed: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          organization_id: string
          role: OrgRole
          permission_key: PermissionKey
          allowed?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["role_permissions"]["Row"]>
        Relationships: []
      }
      user_permission_overrides: {
        Row: {
          organization_id: string
          profile_id: string
          permission_key: PermissionKey
          allowed: boolean
          reason: Nullable<string>
          created_by: Nullable<string>
          created_at: string
          updated_at: string
        }
        Insert: {
          organization_id: string
          profile_id: string
          permission_key: PermissionKey
          allowed: boolean
          reason?: Nullable<string>
          created_by?: Nullable<string>
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["user_permission_overrides"]["Row"]>
        Relationships: []
      }
      manager_scopes: {
        Row: {
          id: string
          organization_id: string
          manager_id: string
          scope_type: "department" | "team" | "assigned_person"
          department_id: Nullable<string>
          target_profile_id: Nullable<string>
          created_by: Nullable<string>
          created_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          manager_id: string
          scope_type: "department" | "team" | "assigned_person"
          department_id?: Nullable<string>
          target_profile_id?: Nullable<string>
          created_by?: Nullable<string>
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["manager_scopes"]["Row"]>
        Relationships: []
      }
      organization_modules: {
        Row: {
          organization_id: string
          module_key: string
          enabled: boolean
          updated_by: Nullable<string>
          updated_at: string
        }
        Insert: {
          organization_id: string
          module_key: string
          enabled?: boolean
          updated_by?: Nullable<string>
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["organization_modules"]["Row"]>
        Relationships: []
      }
      audit_logs: {
        Row: {
          id: string
          organization_id: Nullable<string>
          actor_id: Nullable<string>
          action: string
          target_table: Nullable<string>
          target_id: Nullable<string>
          metadata: Json
          ip_address: Nullable<string>
          user_agent: Nullable<string>
          created_at: string
        }
        Insert: {
          id?: string
          organization_id?: Nullable<string>
          actor_id?: Nullable<string>
          action: string
          target_table?: Nullable<string>
          target_id?: Nullable<string>
          metadata?: Json
          ip_address?: Nullable<string>
          user_agent?: Nullable<string>
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["audit_logs"]["Row"]>
        Relationships: []
      }
      profiles: {
        Row: {
          id: string
          email: string
          first_name: Nullable<string>
          last_name: Nullable<string>
          avatar_url: Nullable<string>
          current_organization_id: Nullable<string>
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          first_name?: Nullable<string>
          last_name?: Nullable<string>
          avatar_url?: Nullable<string>
          current_organization_id?: Nullable<string>
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["profiles"]["Row"]>
        Relationships: []
      }
      departments: {
        Row: {
          id: string
          organization_id: string
          name: string
          parent_id: Nullable<string>
          manager_id: Nullable<string>
          created_at: string
          updated_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["departments"]["Row"], "id" | "parent_id" | "manager_id" | "created_at" | "updated_at">> & {
          organization_id: string
          name: string
        }
        Update: Partial<Database["public"]["Tables"]["departments"]["Row"]>
        Relationships: []
      }
      organization_users: {
        Row: {
          organization_id: string
          profile_id: string
          role: OrgRole
          department_id: Nullable<string>
          manager_id: Nullable<string>
          job_title: Nullable<string>
          employment_status: EmploymentStatus
          access_scope: AccessScope
          hire_date: Nullable<string>
          terminated_at: Nullable<string>
          created_at: string
          updated_at: string
        }
        Insert: {
          organization_id: string
          profile_id: string
          role: OrgRole
          department_id?: Nullable<string>
          manager_id?: Nullable<string>
          job_title?: Nullable<string>
          employment_status?: EmploymentStatus
          access_scope?: AccessScope
          hire_date?: Nullable<string>
          terminated_at?: Nullable<string>
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["organization_users"]["Row"]>
        Relationships: []
      }
      employee_details: {
        Row: {
          organization_id: string
          profile_id: string
          identity_document: Nullable<string>
          personal_phone: Nullable<string>
          emergency_phone: Nullable<string>
          personal_email: Nullable<string>
          address: Nullable<string>
          birth_date: Nullable<string>
          nationality: Nullable<string>
          marital_status: Nullable<MaritalStatus>
          emergency_contact_name: Nullable<string>
          emergency_contact_relationship: Nullable<string>
          work_modality: WorkModality
          payment_method: Nullable<PaymentMethod>
          bank_name: Nullable<string>
          bank_account_number: Nullable<string>
          created_at: string
          updated_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["employee_details"]["Row"], "identity_document" | "personal_phone" | "emergency_phone" | "personal_email" | "address" | "birth_date" | "nationality" | "marital_status" | "emergency_contact_name" | "emergency_contact_relationship" | "work_modality" | "payment_method" | "bank_name" | "bank_account_number" | "created_at" | "updated_at">> & {
          organization_id: string
          profile_id: string
        }
        Update: Partial<Database["public"]["Tables"]["employee_details"]["Row"]>
        Relationships: []
      }
      employee_hr_private: {
        Row: {
          organization_id: string
          profile_id: string
          hr_observations: Nullable<string>
          created_at: string
          updated_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["employee_hr_private"]["Row"], "hr_observations" | "created_at" | "updated_at">> & {
          organization_id: string
          profile_id: string
        }
        Update: Partial<Database["public"]["Tables"]["employee_hr_private"]["Row"]>
        Relationships: []
      }
      employee_documents: {
        Row: {
          id: string
          organization_id: string
          profile_id: string
          document_type: EmployeeDocumentType
          name: string
          document_date: string
          valid_from: Nullable<string>
          valid_until: Nullable<string>
          notes: Nullable<string>
          bucket_id: string
          storage_path: string
          file_name: string
          mime_type: Nullable<string>
          file_size: Nullable<number>
          uploaded_by: string
          created_at: string
          updated_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["employee_documents"]["Row"], "id" | "document_date" | "valid_from" | "valid_until" | "notes" | "bucket_id" | "mime_type" | "file_size" | "created_at" | "updated_at">> & {
          organization_id: string
          profile_id: string
          document_type: EmployeeDocumentType
          name: string
          storage_path: string
          file_name: string
          uploaded_by: string
        }
        Update: Partial<Database["public"]["Tables"]["employee_documents"]["Row"]>
        Relationships: []
      }
      attendance_logs: {
        Row: {
          id: string
          organization_id: string
          profile_id: string
          work_date: string
          scheduled_start_at: Nullable<string>
          scheduled_end_at: Nullable<string>
          clock_in: Nullable<string>
          clock_out: Nullable<string>
          break_started_at: Nullable<string>
          break_minutes: number
          status: AttendanceStatus
          total_hours: Nullable<number>
          active_minutes: Nullable<number>
          idle_minutes: Nullable<number>
          late_minutes: Nullable<number>
          missing_clock_out: Nullable<boolean>
          source: "web" | "mobile" | "kiosk" | "integration"
          created_at: string
          updated_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["attendance_logs"]["Row"], "id" | "scheduled_start_at" | "scheduled_end_at" | "clock_in" | "clock_out" | "break_started_at" | "break_minutes" | "status" | "total_hours" | "active_minutes" | "idle_minutes" | "late_minutes" | "missing_clock_out" | "source" | "created_at" | "updated_at">> & {
          organization_id: string
          profile_id: string
          work_date: string
        }
        Update: Partial<Database["public"]["Tables"]["attendance_logs"]["Row"]>
        Relationships: []
      }
      leave_requests: {
        Row: {
          id: string
          organization_id: string
          profile_id: string
          type: LeaveType
          start_date: string
          end_date: string
          status: LeaveStatus
          approver_id: Nullable<string>
          reason: Nullable<string>
          decision_note: Nullable<string>
          decided_at: Nullable<string>
          created_at: string
          updated_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["leave_requests"]["Row"], "id" | "status" | "approver_id" | "reason" | "decision_note" | "decided_at" | "created_at" | "updated_at">> & {
          organization_id: string
          profile_id: string
          type: LeaveType
          start_date: string
          end_date: string
        }
        Update: Partial<Database["public"]["Tables"]["leave_requests"]["Row"]>
        Relationships: []
      }
      announcements: {
        Row: {
          id: string
          organization_id: string
          author_id: string
          title: string
          body: string
          audience: AnnouncementAudience
          department_id: Nullable<string>
          priority: AnnouncementPriority
          pinned: boolean
          published_at: string
          created_at: string
          updated_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["announcements"]["Row"], "id" | "audience" | "department_id" | "priority" | "pinned" | "published_at" | "created_at" | "updated_at">> & {
          organization_id: string
          author_id: string
          title: string
          body: string
        }
        Update: Partial<Database["public"]["Tables"]["announcements"]["Row"]>
        Relationships: []
      }
      meetings: {
        Row: {
          id: string
          organization_id: string
          organizer_id: string
          title: string
          description: Nullable<string>
          starts_at: string
          ends_at: string
          location: Nullable<string>
          external_event_url: Nullable<string>
          provider: Nullable<MeetingProvider>
          created_at: string
          updated_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["meetings"]["Row"], "id" | "description" | "location" | "external_event_url" | "provider" | "created_at" | "updated_at">> & {
          organization_id: string
          organizer_id: string
          title: string
          starts_at: string
          ends_at: string
        }
        Update: Partial<Database["public"]["Tables"]["meetings"]["Row"]>
        Relationships: []
      }
      meeting_participants: {
        Row: {
          meeting_id: string
          profile_id: string
          response: RsvpResponse
        }
        Insert: {
          meeting_id: string
          profile_id: string
          response?: RsvpResponse
        }
        Update: Partial<Database["public"]["Tables"]["meeting_participants"]["Row"]>
        Relationships: []
      }
      activity_snapshots: {
        Row: {
          id: string
          organization_id: string
          profile_id: string
          captured_at: string
          status: ActivityStatus
          focus_score: Nullable<number>
          tool_category: Nullable<ToolCategory>
          source_client: "web" | "desktop_companion" | "mobile" | "integration"
          captured_by_agent_version: Nullable<string>
          consent_version: string
          window_minutes: number
          device_id: Nullable<string>
          heartbeat_id: Nullable<string>
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["activity_snapshots"]["Row"], "id" | "captured_at" | "focus_score" | "tool_category" | "source_client" | "captured_by_agent_version" | "consent_version" | "window_minutes" | "device_id" | "heartbeat_id">> & {
          organization_id: string
          profile_id: string
          status: ActivityStatus
        }
        Update: Partial<Database["public"]["Tables"]["activity_snapshots"]["Row"]>
        Relationships: []
      }
      devices: {
        Row: {
          id: string
          organization_id: string
          device_fingerprint_hash: string
          display_name: string
          platform: DevicePlatform
          agent_version: Nullable<string>
          status: ActivityStatus
          last_seen_at: Nullable<string>
          last_heartbeat_id: Nullable<string>
          registered_by: Nullable<string>
          created_at: string
          updated_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["devices"]["Row"], "id" | "platform" | "agent_version" | "status" | "last_seen_at" | "last_heartbeat_id" | "registered_by" | "created_at" | "updated_at">> & {
          organization_id: string
          device_fingerprint_hash: string
          display_name: string
        }
        Update: Partial<Database["public"]["Tables"]["devices"]["Row"]>
        Relationships: []
      }
      device_assignments: {
        Row: {
          id: string
          organization_id: string
          device_id: string
          profile_id: string
          assigned_by: Nullable<string>
          assigned_at: string
          revoked_at: Nullable<string>
          is_primary: boolean
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["device_assignments"]["Row"], "id" | "assigned_by" | "assigned_at" | "revoked_at" | "is_primary">> & {
          organization_id: string
          device_id: string
          profile_id: string
        }
        Update: Partial<Database["public"]["Tables"]["device_assignments"]["Row"]>
        Relationships: []
      }
      device_heartbeats: {
        Row: {
          id: string
          organization_id: string
          device_id: string
          profile_id: string
          received_at: string
          captured_at: string
          status: ActivityStatus
          focus_score: Nullable<number>
          tool_category: Nullable<ToolCategory>
          active_seconds: number
          idle_seconds: number
          collaboration_seconds: number
          focus_seconds: number
          source_client: "web" | "desktop_companion" | "mobile" | "integration"
          agent_version: Nullable<string>
          consent_version: string
          metadata: Json
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["device_heartbeats"]["Row"], "id" | "received_at" | "captured_at" | "focus_score" | "tool_category" | "active_seconds" | "idle_seconds" | "collaboration_seconds" | "focus_seconds" | "source_client" | "agent_version" | "consent_version" | "metadata">> & {
          organization_id: string
          device_id: string
          profile_id: string
          status: ActivityStatus
        }
        Update: Partial<Database["public"]["Tables"]["device_heartbeats"]["Row"]>
        Relationships: []
      }
      activity_sessions: {
        Row: {
          id: string
          organization_id: string
          profile_id: string
          device_id: Nullable<string>
          started_at: string
          ended_at: Nullable<string>
          status: ActivityStatus
          tool_category: Nullable<ToolCategory>
          active_seconds: number
          idle_seconds: number
          focus_seconds: number
          collaboration_seconds: number
          heartbeat_count: number
          created_at: string
          updated_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["activity_sessions"]["Row"], "id" | "device_id" | "ended_at" | "tool_category" | "active_seconds" | "idle_seconds" | "focus_seconds" | "collaboration_seconds" | "heartbeat_count" | "created_at" | "updated_at">> & {
          organization_id: string
          profile_id: string
          started_at: string
          status: ActivityStatus
        }
        Update: Partial<Database["public"]["Tables"]["activity_sessions"]["Row"]>
        Relationships: []
      }
      activity_consents: {
        Row: {
          organization_id: string
          profile_id: string
          consented: boolean
          consent_version: string
          consented_at: Nullable<string>
          revoked_at: Nullable<string>
          disclosure: string
          created_at: string
          updated_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["activity_consents"]["Row"], "consented" | "consent_version" | "consented_at" | "revoked_at" | "disclosure" | "created_at" | "updated_at">> & {
          organization_id: string
          profile_id: string
        }
        Update: Partial<Database["public"]["Tables"]["activity_consents"]["Row"]>
        Relationships: []
      }
      conversations: {
        Row: {
          id: string
          organization_id: string
          type: ConversationType
          title: Nullable<string>
          created_by: string
          latest_message_at: Nullable<string>
          created_at: string
          updated_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["conversations"]["Row"], "id" | "type" | "title" | "latest_message_at" | "created_at" | "updated_at">> & {
          organization_id: string
          created_by: string
        }
        Update: Partial<Database["public"]["Tables"]["conversations"]["Row"]>
        Relationships: []
      }
      conversation_participants: {
        Row: {
          conversation_id: string
          organization_id: string
          profile_id: string
          role: ConversationParticipantRole
          last_read_at: Nullable<string>
          joined_at: string
        }
        Insert: {
          conversation_id: string
          organization_id: string
          profile_id: string
          role?: ConversationParticipantRole
          last_read_at?: Nullable<string>
          joined_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["conversation_participants"]["Row"]>
        Relationships: []
      }
      messages: {
        Row: {
          id: string
          conversation_id: string
          organization_id: string
          sender_id: string
          body: string
          kind: MessageKind
          created_at: string
          updated_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["messages"]["Row"], "id" | "kind" | "created_at" | "updated_at">> & {
          conversation_id: string
          organization_id: string
          sender_id: string
          body: string
        }
        Update: Partial<Database["public"]["Tables"]["messages"]["Row"]>
        Relationships: []
      }
      ecuador_contract_types: {
        Row: {
          code: EcuadorContractType
          label: string
          category: "labor" | "sector" | "services"
          default_probation_days: Nullable<number>
          requires_end_date: boolean
          active: boolean
          created_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["ecuador_contract_types"]["Row"], "category" | "default_probation_days" | "requires_end_date" | "active" | "created_at">> & {
          code: EcuadorContractType
          label: string
        }
        Update: Partial<Database["public"]["Tables"]["ecuador_contract_types"]["Row"]>
        Relationships: []
      }
      employee_compensation: {
        Row: {
          organization_id: string
          profile_id: string
          base_salary_monthly: number
          contract_type: ContractType
          weekly_hours: number
          currency: string
          fixed_bonus: number
          fixed_discount: number
          effective_from: string
          notes: Nullable<string>
          payroll_regime: PayrollRegime
          iess_applicable: boolean
          income_tax_withholding: number
          contractor_tax_withholding: number
          accrues_thirteenth: boolean
          accrues_fourteenth: boolean
          reserve_fund_monthly: boolean
          ecuador_contract_type: EcuadorContractType
          contract_starts_on: Nullable<string>
          contract_ends_on: Nullable<string>
          probation_enabled: boolean
          probation_ends_on: Nullable<string>
          supervisor_alert_days_before: number
          probation_alert_days_before: number
          created_at: string
          updated_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["employee_compensation"]["Row"], "base_salary_monthly" | "contract_type" | "weekly_hours" | "currency" | "fixed_bonus" | "fixed_discount" | "effective_from" | "notes" | "payroll_regime" | "iess_applicable" | "income_tax_withholding" | "contractor_tax_withholding" | "accrues_thirteenth" | "accrues_fourteenth" | "reserve_fund_monthly" | "ecuador_contract_type" | "contract_starts_on" | "contract_ends_on" | "probation_enabled" | "probation_ends_on" | "supervisor_alert_days_before" | "probation_alert_days_before" | "created_at" | "updated_at">> & {
          organization_id: string
          profile_id: string
        }
        Update: Partial<Database["public"]["Tables"]["employee_compensation"]["Row"]>
        Relationships: []
      }
      overtime_rules: {
        Row: {
          organization_id: string
          standard_weekly_hours: number
          supplementary_multiplier: number
          extraordinary_multiplier: number
          supplementary_monthly_cap_hours: number
          iess_employee_rate: number
          iess_employer_rate: number
          unified_basic_salary: number
          created_at: string
          updated_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["overtime_rules"]["Row"], "standard_weekly_hours" | "supplementary_multiplier" | "extraordinary_multiplier" | "supplementary_monthly_cap_hours" | "iess_employee_rate" | "iess_employer_rate" | "unified_basic_salary" | "created_at" | "updated_at">> & {
          organization_id: string
        }
        Update: Partial<Database["public"]["Tables"]["overtime_rules"]["Row"]>
        Relationships: []
      }
      payroll_periods: {
        Row: {
          id: string
          organization_id: string
          period_month: string
          status: PayrollPeriodStatus
          created_by: Nullable<string>
          approved_by: Nullable<string>
          approved_at: Nullable<string>
          created_at: string
          updated_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["payroll_periods"]["Row"], "id" | "status" | "created_by" | "approved_by" | "approved_at" | "created_at" | "updated_at">> & {
          organization_id: string
          period_month: string
        }
        Update: Partial<Database["public"]["Tables"]["payroll_periods"]["Row"]>
        Relationships: []
      }
      payroll_entries: {
        Row: {
          id: string
          organization_id: string
          period_id: string
          profile_id: string
          base_salary_monthly: number
          prorated_base_salary: number
          expected_hours: number
          worked_hours: number
          overtime_hours: number
          supplementary_overtime_hours: number
          extraordinary_overtime_hours: number
          overtime_amount: number
          iess_base: number
          employee_iess_contribution: number
          employer_iess_contribution: number
          thirteenth_accrual: number
          fourteenth_accrual: number
          reserve_fund_amount: number
          income_tax_withholding: number
          contractor_tax_withholding: number
          fixed_bonus: number
          fixed_discount: number
          net_total: number
          calculation_snapshot: Json
          created_at: string
          updated_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["payroll_entries"]["Row"], "id" | "base_salary_monthly" | "prorated_base_salary" | "expected_hours" | "worked_hours" | "overtime_hours" | "supplementary_overtime_hours" | "extraordinary_overtime_hours" | "overtime_amount" | "iess_base" | "employee_iess_contribution" | "employer_iess_contribution" | "thirteenth_accrual" | "fourteenth_accrual" | "reserve_fund_amount" | "income_tax_withholding" | "contractor_tax_withholding" | "fixed_bonus" | "fixed_discount" | "net_total" | "calculation_snapshot" | "created_at" | "updated_at">> & {
          organization_id: string
          period_id: string
          profile_id: string
        }
        Update: Partial<Database["public"]["Tables"]["payroll_entries"]["Row"]>
        Relationships: []
      }
      payroll_certificate_access: {
        Row: {
          organization_id: string
          profile_id: string
          certificate_type: "internal_iess_contribution" | "payroll_summary"
          granted_by: Nullable<string>
          granted_at: string
        }
        Insert: {
          organization_id: string
          profile_id: string
          certificate_type?: "internal_iess_contribution" | "payroll_summary"
          granted_by?: Nullable<string>
          granted_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["payroll_certificate_access"]["Row"]>
        Relationships: []
      }
      tasks: {
        Row: {
          id: string
          organization_id: string
          title: string
          description: Nullable<string>
          priority: TaskPriority
          status: TaskStatus
          assigned_to: string
          assigned_by: string
          due_date: Nullable<string>
          completed_at: Nullable<string>
          created_at: string
          updated_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["tasks"]["Row"], "id" | "description" | "priority" | "status" | "due_date" | "completed_at" | "created_at" | "updated_at">> & {
          organization_id: string
          title: string
          assigned_to: string
          assigned_by: string
        }
        Update: Partial<Database["public"]["Tables"]["tasks"]["Row"]>
        Relationships: []
      }
      task_activity: {
        Row: {
          id: string
          organization_id: string
          task_id: string
          actor_id: string
          event_type: TaskActivityType
          metadata: Json
          created_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["task_activity"]["Row"], "id" | "metadata" | "created_at">> & {
          organization_id: string
          task_id: string
          actor_id: string
          event_type: TaskActivityType
        }
        Update: Partial<Database["public"]["Tables"]["task_activity"]["Row"]>
        Relationships: []
      }
      calendar_events: {
        Row: {
          id: string
          organization_id: string
          title: string
          description: Nullable<string>
          event_type: CalendarEventType
          starts_at: string
          ends_at: string
          all_day: boolean
          location: Nullable<string>
          source_provider: Nullable<CalendarSourceProvider>
          external_event_id: Nullable<string>
          created_by: string
          created_at: string
          updated_at: string
        }
        Insert: Partial<Pick<Database["public"]["Tables"]["calendar_events"]["Row"], "id" | "description" | "event_type" | "all_day" | "location" | "source_provider" | "external_event_id" | "created_at" | "updated_at">> & {
          organization_id: string
          title: string
          starts_at: string
          ends_at: string
          created_by: string
        }
        Update: Partial<Database["public"]["Tables"]["calendar_events"]["Row"]>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      admin_reset_demo_users: {
        Args: { emails: string[] }
        Returns: number
      }
      auth_org_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      auth_role: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      auth_has_role: {
        Args: { roles: string[] }
        Returns: boolean
      }
      auth_is_conversation_participant: {
        Args: { conversation: string }
        Returns: boolean
      }
      create_direct_conversation: {
        Args: { other_profile: string; initial_body?: string | null }
        Returns: string
      }
      auth_can_manage_payroll: {
        Args: { target_org: string }
        Returns: boolean
      }
      auth_can_view_payroll_profile: {
        Args: { target_org: string; target_profile: string }
        Returns: boolean
      }
      auth_can_view_task: {
        Args: { target_org: string; target_assigned_to: string; target_assigned_by: string }
        Returns: boolean
      }
      auth_can_assign_task: {
        Args: { target_org: string; target_assigned_to: string }
        Returns: boolean
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
