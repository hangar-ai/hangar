/* ═══════════════════════════════════════════════════════════════
   HangarAI Enterprise Admin Console: hangarai.dev/account#organization

   Provides:
     - Enterprise OIDC SSO sign-in discovery (work email or org slug)
     - Invite preview & acceptance flow (?invite=<token>, sessionStorage)
     - Organization switcher, Create Organization modal, and RBAC-aware
       6-view Enterprise Admin Console:
         1. Overview
         2. Members & Seats (with Devices drawer, Invite modal, Invites & Requests)
         3. Security & Policies (Zero-Cloud, services, agents, permissions,
            worktree, min version, Verified Domains DNS TXT, OIDC SSO)
         4. Credits & Billing (Seats adjuster, 0-credit vs Pooled switcher,
            pool balance, default cap, org credit packs, org PAYG, Stripe
            Customer Portal or Invoice contract summary)
         5. Usage (Seat activity, spend by feature & member, synced stats)
         6. Audit Log (Filters, pagination, Export CSV & Export JSON)

   Strict XSS safety: everything is rendered with DOM nodes and textContent;
   zero untrusted HTML is ever interpolated.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var INVITE_KEY = 'hangar.invite';
  var AGENTS = [
    { id: 'claude', name: 'Claude Code' },
    { id: 'codex', name: 'Codex' },
    { id: 'opencode', name: 'OpenCode' },
    { id: 'antigravity', name: 'Antigravity' },
    { id: 'harness', name: 'Hangar Harness' }
  ];

  var SSO_PRESETS = [
    { id: 'okta', label: 'Okta', placeholder: 'https://your-domain.okta.com/oauth2/default', scopes: 'openid email profile' },
    { id: 'entra', label: 'Microsoft Entra ID', placeholder: 'https://login.microsoftonline.com/<tenant-id>/v2.0', scopes: 'openid email profile' },
    { id: 'google', label: 'Google Workspace', placeholder: 'https://accounts.google.com', scopes: 'openid email profile' },
    { id: 'custom', label: 'Custom OIDC', placeholder: 'https://idp.example.com', scopes: 'openid email profile' }
  ];

  var AUDIT_ACTIONS = [
    'org.created', 'org.updated', 'org.deleted', 'org.ownership_transferred',
    'member.updated', 'member.seat_assigned', 'member.seat_revoked', 'member.removed', 'member.device_revoked',
    'invite.created', 'invite.revoked', 'invite.accepted',
    'join_request.created', 'join_request.approved', 'join_request.declined',
    'policy.updated', 'domain.added', 'domain.verified', 'domain.updated', 'domain.deleted',
    'sso.updated', 'sso.deleted', 'seat.limit_changed', 'billing.mode_changed'
  ];

  var SERVICE_TOGGLES = [
    { key: 'allow_cloud_builds', paid: true },
    { key: 'allow_hosted_nodes', paid: true },
    { key: 'allow_dictation', paid: true },
    { key: 'allow_images', paid: true },
    { key: 'allow_share_links', paid: true },
    { key: 'allow_mobile_relay', paid: false },
    { key: 'allow_stats_sync', paid: false }
  ];

  /* ── 1. strings (EN / FR) ──────────────────────────────────── */

  var STR = {
    en: {
      nav_org: 'Organization',
      nav_org_short: 'Org',
      page_organization: 'Manage your Enterprise organization, seats, policies, billing and audit trail.',
      plan_enterprise: 'HangarAI Enterprise',
      plan_enterprise_open: 'Open Organization console',
      plan_enterprise_seat: 'Managed by {org} · {role}',
      plan_enterprise_sw: 'Software only · 0 credits',
      plan_enterprise_pooled: 'Team credit pool',

      /* SSO Sign-In */
      sso_or: 'or',
      sso_button: 'Sign in with Enterprise SSO',
      sso_label: 'Work email or organization slug',
      sso_placeholder: 'ada@acme.com or acme',
      sso_continue: 'Continue with SSO',
      sso_hint: 'We look up your organization’s OIDC provider and redirect you there.',
      sso_not_found: 'No Enterprise SSO provider is enabled for that email domain or organization.',
      sso_enter: 'Enter your work email or organization slug.',

      /* Invite acceptance */
      inv_eyebrow: 'Organization invitation',
      inv_join_title: 'Join {org}',
      inv_req_title: 'Request to join {org}',
      inv_signedout_hint: 'Sign in below to accept this invitation.',
      inv_role_badge: 'Role: {role}',
      inv_seat_yes: 'Enterprise seat included',
      inv_seat_no: 'Seatless access',
      inv_approval_yes: 'Requires admin approval',
      inv_email_restricted: 'Restricted to invited email',
      inv_expires: 'Expires {date}',
      inv_note_label: 'Message to organization admins (optional)',
      inv_note_ph: 'Team or project context…',
      inv_accept_btn: 'Join {org}',
      inv_request_btn: 'Request to join {org}',
      inv_dismiss: 'Dismiss',
      inv_joined_toast: 'You joined {org}.',
      inv_requested_toast: 'Join request sent to {org} admins.',
      inv_requested_done: 'Your request to join {org} is pending admin approval.',
      inv_invalid: 'This invitation link is invalid, expired, or has been revoked.',

      /* Org navigation & empty state */
      ent_switch_label: 'Organization',
      ent_create_btn: 'Create organization',
      ent_empty_title: 'No organization yet',
      ent_empty_lede: 'Create an Enterprise organization to manage developer seats, enforce signed IT policies, configure OIDC SSO, and share billing.',
      ent_empty_f1_t: '0-credit or pooled cloud',
      ent_empty_f1_d: 'Run pure desktop software with zero cloud spend, or share a team credit pool with per-member caps.',
      ent_empty_f2_t: 'Cryptographically signed policies',
      ent_empty_f2_d: 'Control allowed agents, worker permissions, worktree isolation, and Zero-Cloud local mode.',
      ent_empty_f3_t: 'SSO, domains & audit trail',
      ent_empty_f3_d: 'OIDC with Okta, Entra ID or Google Workspace, DNS domain verification, and CSV/JSON audit export.',
      ent_buy_cta: 'Explore Enterprise pricing',

      /* Roles & statuses */
      role_owner: 'Owner',
      role_admin: 'Admin',
      role_billing: 'Billing',
      role_member: 'Member',
      org_st_active: 'Active',
      org_st_past_due: 'Past due',
      org_st_suspended: 'Suspended',
      org_st_canceled: 'Canceled',
      mem_st_active: 'Active',
      mem_st_suspended: 'Suspended',

      /* Sub-views */
      sub_overview: 'Overview',
      sub_members: 'Members & Seats',
      sub_security: 'Security & Policies',
      sub_billing: 'Credits & Billing',
      sub_usage: 'Usage',
      sub_audit: 'Audit Log',

      /* Member read-only view */
      ent_member_title: 'Your organization membership',
      ent_member_seat_on: 'Enterprise seat assigned',
      ent_member_seat_off: 'No seat assigned',
      ent_member_seat_hint: 'Your desktop receives signed Enterprise policies and entitlements from {org}.',
      ent_member_noseat_hint: 'You are a member of {org} without an assigned seat. Ask an admin if you need one.',
      ent_leave_org: 'Leave organization',
      ent_leave_confirm_t: 'Leave {org}?',
      ent_leave_confirm_d: 'You will lose access to this organization and any assigned Enterprise seat. Computers and phones signed in with its SSO are signed out; your account stays yours.',
      ent_leave_only_way: '{org}’s SSO is the only way into your account. Add another one under Account first, then you can leave.',
      ent_sso_gate_t: '{org} is managed through its own sign-in',
      ent_sso_gate_d: 'You came in another way. Sign in with the organization’s SSO to see its members and settings.',
      ent_sso_gate_btn: 'Sign in with {org}’s SSO',
      ent_left_toast: 'You left {org}.',
      ent_active_policies: 'Active organization policies',
      ent_policy_version: 'Signed Ed25519 · Policy v{v}',

      /* Overview */
      ov_seats_title: 'Seat utilization',
      ov_seats_count: '{used} / {limit} seats assigned',
      ov_seats_avail: '{n} seats available',
      ov_seats_full: 'All seats assigned',
      ov_seats_none: 'No paid seats yet — upgrade in Credits & Billing',
      ov_inactive_14: '{n} inactive 14d+',
      ov_inactive_30: '{n} inactive 30d+',
      ov_plan_title: 'Plan & Credits mode',
      ov_mode_sw: 'Software only · 0 credits',
      ov_mode_sw_desc: 'Desktop software & governance only. All paid HangarAI Cloud credit services are blocked server-side.',
      ov_mode_pooled: 'Team credit pool',
      ov_mode_pooled_desc: 'Shared monthly allowance across seated members with optional per-member caps.',
      ov_pool_left: '{left} of {total} monthly credits remaining',
      ov_pool_purchased: '+ {n} purchased credits',
      ov_posture_title: 'Security posture',
      ov_pill_zc_on: 'Zero-Cloud strict local',
      ov_pill_zc_off: 'Cloud features policy-controlled',
      ov_pill_sso_enforced: 'SSO enforced',
      ov_pill_sso_on: 'SSO enabled',
      ov_pill_sso_off: 'SSO not configured',
      ov_pill_domains: '{n} verified domain(s)',
      ov_pill_worktree: 'Worktree required',
      ov_pill_askonly: 'Ask-only workers',
      ov_quick_title: 'Quick actions',
      ov_act_invite: 'Invite member',
      ov_act_sso: 'Configure SSO',
      ov_act_seats: 'Adjust seats',
      ov_act_audit: 'View audit log',
      ov_settings_title: 'Organization settings',
      ov_name: 'Organization name',
      ov_slug: 'Organization slug',
      ov_billing_email: 'Billing email',
      ov_po_number: 'PO / contract reference',
      ov_save_org: 'Save changes',
      ov_saved_org: 'Organization updated.',
      ov_danger_title: 'Ownership & deletion',
      ov_danger_desc: 'Transfer ownership to another active member or permanently delete this organization and revoke all seats.',
      ov_transfer_btn: 'Transfer ownership',
      ov_delete_btn: 'Delete organization',

      /* Members & Seats */
      mem_title: 'Members & Seats',
      mem_remaining: '{left} of {limit} seats remaining',
      mem_search_ph: 'Search name or email…',
      mem_filter_all: 'All roles',
      mem_invite_btn: 'Invite member',
      mem_col_member: 'Member',
      mem_col_role: 'Role',
      mem_col_seat: 'Seat',
      mem_col_cap: 'Monthly cap',
      mem_col_seen: 'Last active',
      mem_col_actions: 'Actions',
      mem_you: 'You',
      mem_cap_default: 'Default ({n})',
      mem_cap_none: 'Uncapped',
      mem_cap_save: 'Set',
      mem_cap_clear: 'Clear',
      mem_devices_btn: 'Devices ({n})',
      mem_remove_btn: 'Remove',
      mem_suspend_btn: 'Suspend',
      mem_unsuspend_btn: 'Restore',
      mem_never_seen: 'Never',
      mem_empty: 'No members match this filter.',
      mem_seat_assigned_toast: 'Seat assigned to {name}.',
      mem_seat_revoked_toast: 'Seat unassigned from {name}.',
      mem_role_toast: '{name} is now {role}.',
      mem_cap_toast: 'Monthly credit cap updated for {name}.',
      mem_removed_toast: '{name} removed from organization.',
      mem_remove_confirm_t: 'Remove {name}?',
      mem_remove_confirm_d: 'Their seat and access to {org} end now, and what they opened with its SSO is signed out. Their account stays theirs.',

      /* Member Devices drawer */
      dev_drawer_title: '{name}’s devices',
      dev_drawer_sub: 'Remote IT sign-out revokes the machine token immediately.',
      dev_empty: 'No computer signed in with the organization’s SSO. The ones this person signed in another way are theirs: they don’t show here.',
      dev_signout_btn: 'Sign out remotely',
      dev_revoked: 'Signed out {when}',
      dev_auth_sso: 'SSO',
      dev_signout_confirm_t: 'Sign out {device} remotely?',
      dev_signout_confirm_d: 'HangarAI on this device will immediately lose access and ask {name} to sign in again.',
      dev_revoked_toast: '{device} was signed out remotely.',

      /* Invite modal & lists */
      inv_modal_title: 'Invite to {org}',
      inv_kind_email: 'Email invite',
      inv_kind_link: 'Reusable team link',
      inv_email_label: 'Work email address',
      inv_email_ph: 'colleague@acme.com',
      inv_role_label: 'Role',
      inv_assign_seat: 'Assign an Enterprise seat upon joining',
      inv_req_approval: 'Require admin approval before joining',
      inv_max_uses: 'Maximum uses (blank for unlimited)',
      inv_expiry_days: 'Expires in (days, 1–90)',
      inv_create_btn: 'Create invitation',
      inv_created_title: 'Invitation link ready',
      inv_created_hint: 'Share this link — the token is shown only once.',
      inv_copy: 'Copy link',
      inv_copied: 'Invite link copied.',
      inv_pending_title: 'Pending invitations',
      inv_pending_empty: 'No active invitations.',
      inv_reusable_label: 'Team invite link',
      inv_uses: '{uses} / {max} uses',
      inv_uses_unlim: '{uses} uses',
      inv_revoke: 'Revoke',
      inv_revoked_toast: 'Invitation revoked.',
      req_title: 'Pending join requests',
      req_empty: 'No pending join requests.',
      req_approve: 'Approve',
      req_decline: 'Decline',
      req_approved_toast: '{name} approved and added.',
      req_declined_toast: 'Request from {name} declined.',

      /* Security & Policies */
      pol_title: 'Cloud & desktop policies',
      pol_lede: 'Embedded inside every member’s Ed25519-signed plan proof and enforced both server-side and in the desktop app.',
      pol_zero_cloud: 'Zero-Cloud / Strict Local Mode',
      pol_zero_cloud_desc: 'Master kill-switch: disables all HangarAI Cloud services, hosted compute, relay, and stats sync at once.',
      pol_services_title: 'Individual HangarAI Cloud services',
      pol_srv_allow_cloud_builds: 'Cloud Builds',
      pol_srv_allow_cloud_builds_d: 'Remote CPU/GPU build and check runners (requires pooled credits).',
      pol_srv_allow_hosted_nodes: 'Hosted Nodes',
      pol_srv_allow_hosted_nodes_d: 'Always-on cloud workspaces while computers are off (requires pooled credits).',
      pol_srv_allow_dictation: 'Dictation',
      pol_srv_allow_dictation_d: 'Hosted voice transcription (requires pooled credits).',
      pol_srv_allow_images: 'Image Generation',
      pol_srv_allow_images_d: 'Hosted image generation and editing for agents (requires pooled credits).',
      pol_srv_allow_share_links: 'Share Links',
      pol_srv_allow_share_links_d: 'Public preview links hosted on hangarai.dev (requires pooled credits).',
      pol_srv_allow_mobile_relay: 'Mobile Relay',
      pol_srv_allow_mobile_relay_d: 'Encrypted relay for Hangar Mobile companion.',
      pol_srv_allow_stats_sync: 'Stats Sync',
      pol_srv_allow_stats_sync_d: 'Sync coding session metrics across devices and team usage view.',
      pol_agents_title: 'Allowed AI agents',
      pol_agents_desc: 'Restrict which local coding agents members can launch in HangarAI. Leave all checked to allow every agent.',
      pol_agents_all: 'All agents permitted',
      pol_agents_some: '{n} of {all} agents permitted',
      pol_perm_title: 'Worker permission cap',
      pol_perm_desc: 'Maximum autonomy level permitted for coding agent workers on desktop.',
      pol_perm_unrestricted: 'Unrestricted',
      pol_perm_ask_only: 'Ask only — block bypass',
      pol_worktree: 'Require worktree isolation',
      pol_worktree_desc: 'Require every worker to run inside an isolated git worktree rather than editing main directly.',
      pol_min_ver: 'Minimum desktop app version',
      pol_min_ver_ph: 'e.g. 3.1.0 (optional)',
      pol_min_ver_hint: 'Semantic version (MAJOR.MINOR.PATCH). Leave blank for no minimum.',
      pol_save: 'Save & sign policy',
      pol_saved: 'Policy updated and pushed to connected desktops (v{v}).',
      pol_unsaved: 'Unsaved policy changes',

      /* Verified Domains */
      dom_title: 'Verified domains',
      dom_lede: 'Prove that your email domains are yours with a DNS TXT record. SSO opens only to their addresses, and people can join the team by themselves.',
      dom_add_ph: 'acme.com',
      dom_add_btn: 'Add domain',
      dom_empty: 'No domains added yet.',
      dom_verified: 'Verified',
      dom_pending: 'Pending DNS verification',
      dom_txt_host: 'TXT host',
      dom_txt_val: 'TXT value',
      dom_verify_btn: 'Verify DNS',
      dom_remove_btn: 'Remove',
      dom_auto_join: 'Auto-join',
      dom_auto_seat: 'Auto-assign seat',
      dom_require_sso: 'Require SSO',
      dom_added_toast: 'Domain {domain} added. Publish the TXT record and click Verify DNS.',
      dom_verified_toast: '{domain} verified.',
      dom_verify_fail: 'DNS TXT record not found yet for {domain}. Propagation can take a few minutes.',
      dom_updated_toast: 'Domain settings updated.',
      dom_deleted_toast: '{domain} removed.',
      dom_copied_toast: 'Copied to clipboard.',
      dom_remove_confirm_t: 'Remove {domain}?',
      dom_remove_confirm_d: 'SSO will no longer open to its addresses, and the people who signed in with one are signed out. They find the same account once the domain is verified again.',

      /* SSO (OIDC) */
      sso_title: 'Single Sign-On (OIDC)',
      sso_lede: 'Authenticate members via your corporate identity provider on both web and desktop.',
      sso_address: 'Redirect address',
      sso_address_hint: 'Register this address at your provider (it may say “redirect URI”). It is your organization’s own, and stays the same if its name or slug changes.',
      sso_address_copied: 'Address copied.',
      sso_preset: 'Provider preset',
      sso_issuer: 'Issuer URL (HTTPS)',
      sso_client_id: 'Client ID',
      sso_client_secret: 'Client Secret',
      sso_secret_keep: 'Leave blank to keep the currently sealed secret.',
      sso_secret_again: 'The issuer or the client ID changed: enter the client secret again. The one we keep was for the previous provider.',
      sso_issuer_change: 'Changing it signs out everyone who came in with this SSO.',
      sso_domain_first: 'Verify a domain first. SSO opens only to addresses of a domain your organization has proved is its own.',
      sso_domain_none: 'Nobody can sign in with this SSO: no domain of the organization is verified.',
      sso_domain_add: 'Add a domain',
      sso_domain_finish: 'Finish verifying {domain}',
      sso_remove_confirm_t: 'Remove SSO?',
      sso_remove_confirm_d: 'Everyone who signed in with it is signed out. Those who have no other way in won’t reach their account until you set SSO up again; nothing of theirs is deleted.',
      sso_scopes: 'Scopes',
      sso_enable: 'Enable SSO',
      sso_enable_d: 'Allow members to sign in using this OIDC provider.',
      sso_enforce: 'Enforce SSO',
      sso_enforce_d: 'Require SSO authentication for all Enterprise seats (blocks sessions opened any other way).',
      sso_jit: 'JIT Provisioning',
      sso_jit_d: 'Automatically add users authenticated by this IdP as organization members.',
      sso_jit_seat: 'JIT Auto-seat',
      sso_jit_seat_d: 'Automatically assign an available Enterprise seat on JIT sign-in.',
      sso_test_btn: 'Test connection',
      sso_save_btn: 'Save SSO configuration',
      sso_remove_btn: 'Disable & remove SSO',
      sso_saved_toast: 'SSO configuration saved.',
      sso_removed_toast: 'SSO configuration removed.',
      sso_test_ok: 'OIDC discovery & JWKS succeeded',
      sso_test_fail: 'OIDC connection test failed',

      /* Credits & Billing */
      bill_seats_title: 'Enterprise seats',
      bill_seats_lede: 'Minimum 3 seats for self-serve plans. Stripe prorates seat additions and removals automatically.',
      bill_seats_invoice: 'Managed via Invoice contract — contact enterprise@hangarai.dev to adjust seats.',
      bill_seats_btn: 'Update seats (Stripe prorated)',
      bill_seats_updated: 'Seat limit updated to {n}.',
      bill_seats_per: '{price} / seat / month',
      bill_seats_total: '{price} / month estimated',
      bill_mode_title: 'Credits mode',
      bill_mode_lede: 'Switch between zero-credit software governance and a shared team credit pool.',
      bill_mode_sw_price: '€18 / seat / mo (€14.40 yearly)',
      bill_mode_pool_price: '€32 / seat / mo (€25.60 yearly)',
      bill_mode_current: 'Current mode',
      bill_mode_switch_sw: 'Switch to Software only',
      bill_mode_switch_pool: 'Switch to Team credit pool',
      bill_mode_start_sw: 'Start Software only',
      bill_mode_start_pool: 'Start with Team credit pool',
      bill_mode_updated: 'Organization credits mode updated.',
      bill_pool_title: 'Shared credit pool',
      bill_pool_allowance: 'Monthly pool allowance',
      bill_pool_purchased: 'Purchased org packs',
      bill_default_cap: 'Default monthly credit cap per member',
      bill_default_cap_ph: 'Uncapped (blank)',
      bill_default_cap_hint: 'Applied to every member unless overridden individually in Members & Seats.',
      bill_save_cap: 'Save default cap',
      bill_cap_saved: 'Default member credit cap updated.',
      bill_packs_title: 'Buy organization credit packs',
      bill_packs_fine: 'Shared across all seated members; never expire.',
      bill_payg_title: 'Organization pay as you go',
      bill_payg_lede: 'Keep cloud features running if the shared pool runs out, up to a monthly cap.',
      bill_portal_title: 'Invoices & payment method',
      bill_portal_desc: 'Manage payment cards, EU VAT IDs, billing details and download past Stripe invoices.',
      bill_portal_btn: 'Manage invoices & payment method',
      bill_contract_title: 'Invoice contract',
      bill_contract_desc: 'Your organization is billed directly by invoice rather than self-serve Stripe.',
      bill_contract_email: 'Billing contact',
      bill_contract_po: 'PO / Reference',
      bill_contract_seats: 'Contracted seats',
      bill_contract_mode: 'Plan mode',
      bill_contract_expiry: 'Renewal / Expiry',
      bill_contract_contact: 'Contact enterprise billing',

      /* Usage */
      use_seats_assigned: 'Assigned seats',
      use_active_14: 'Active (14d)',
      use_inactive_14: 'Inactive 14d+',
      use_inactive_30: 'Inactive 30d+',
      use_by_feature: 'Credit spend by feature',
      use_by_member: 'Credit spend by member',
      use_no_spend: 'No credits spent in the current period.',
      use_sw_note: 'This organization is in Software-only mode (0 credits).',
      use_coding_title: 'Aggregated team coding stats',
      use_coding_sub: 'Synced desktop metrics for the current period ({start} – {end}).',
      use_col_member: 'Member',
      use_col_sessions: 'Sessions',
      use_col_hours: 'Active time',
      use_col_tokens: 'Tokens (in / out)',
      use_col_cost: 'Est. API cost',
      use_col_credits: 'Pool credits',
      use_empty: 'No synced usage recorded for this period yet.',

      /* Audit Log */
      aud_title: 'Audit log',
      aud_lede: 'Immutable record of every administrative, membership, policy, SSO and billing event.',
      aud_all_actions: 'All actions',
      aud_since: 'From',
      aud_until: 'To',
      aud_apply: 'Filter',
      aud_export_csv: 'Export CSV',
      aud_export_json: 'Export JSON',
      aud_col_time: 'Timestamp',
      aud_col_actor: 'Actor',
      aud_col_action: 'Action',
      aud_col_target: 'Target',
      aud_col_detail: 'Details',
      aud_empty: 'No audit entries match these filters.',
      aud_more: 'Load more entries',
      aud_exported: 'Audit log exported ({format}).',

      /* Modals: Create / Transfer / Delete */
      cr_title: 'Create an organization',
      cr_desc: 'Start with a free workspace container, then add paid Enterprise seats whenever your team is ready.',
      cr_slug_hint: 'Lowercase letters, digits and hyphens (3–48 chars). Optional.',
      cr_submit: 'Create organization',
      cr_created: 'Organization {name} created.',
      tr_title: 'Transfer organization ownership',
      tr_desc: 'Select another active member to become the new Owner of {org}. Your role will become Admin.',
      tr_select: 'New owner',
      tr_none: 'Add another active member first before transferring ownership.',
      tr_confirm: 'Transfer ownership',
      tr_done: 'Ownership transferred.',
      del_title: 'Delete {org}?',
      del_desc: 'This immediately revokes the organization pool license and all assigned Enterprise seats. Type the organization slug ({slug}) to confirm.',
      del_placeholder: 'Type {slug} to confirm',
      del_confirm: 'Delete permanently',
      del_done: 'Organization deleted.',

      /* Enterprise Errors */
      err_forbidden: 'Your organization role does not allow this action.',
      err_org_policy_blocked: 'Blocked by organization security policy.',
      err_org_software_only: 'This organization is on Software-only (0 credits) mode.',
      err_org_seats_full: 'All purchased seats are already assigned. Increase your seat limit first.',
      err_org_sso_required: 'This organization requires signing in via Enterprise SSO.',
      err_org_credit_cap_reached: 'Monthly organization credit cap reached.',
      err_wrong_state: 'This action cannot be completed in the current state (e.g., last owner or existing seat elsewhere).',
      err_conflict: 'That slug or domain is already taken.',
      err_not_found: 'That resource was not found.',
      close: 'Close',
      save: 'Save',
      copy: 'Copy'
    },
    fr: {
      nav_org: 'Organisation',
      nav_org_short: 'Org',
      page_organization: 'Gère ton organisation Enterprise, tes sièges, politiques, facturation et journal d’audit.',
      plan_enterprise: 'HangarAI Enterprise',
      plan_enterprise_open: 'Ouvrir la console Organisation',
      plan_enterprise_seat: 'Géré par {org} · {role}',
      plan_enterprise_sw: 'Logiciel seul · 0 crédit',
      plan_enterprise_pooled: 'Cagnotte de crédits d’équipe',

      /* SSO Sign-In */
      sso_or: 'ou',
      sso_button: 'Se connecter avec le SSO Enterprise',
      sso_label: 'E-mail professionnel ou identifiant d’organisation',
      sso_placeholder: 'ada@acme.com ou acme',
      sso_continue: 'Continuer avec le SSO',
      sso_hint: 'Nous recherchons le fournisseur OIDC de ton organisation puis nous t’y redirigeons.',
      sso_not_found: 'Aucun fournisseur SSO Enterprise n’est activé pour ce domaine ou cette organisation.',
      sso_enter: 'Saisis ton e-mail professionnel ou le slug de ton organisation.',

      /* Invite acceptance */
      inv_eyebrow: 'Invitation d’organisation',
      inv_join_title: 'Rejoindre {org}',
      inv_req_title: 'Demander à rejoindre {org}',
      inv_signedout_hint: 'Connecte-toi ci-dessous pour accepter cette invitation.',
      inv_role_badge: 'Rôle : {role}',
      inv_seat_yes: 'Siège Enterprise inclus',
      inv_seat_no: 'Accès sans siège',
      inv_approval_yes: 'Validation par un admin requise',
      inv_email_restricted: 'Réservée à l’e-mail invité',
      inv_expires: 'Expire le {date}',
      inv_note_label: 'Message aux administrateurs (facultatif)',
      inv_note_ph: 'Équipe ou contexte projet…',
      inv_accept_btn: 'Rejoindre {org}',
      inv_request_btn: 'Demander à rejoindre {org}',
      inv_dismiss: 'Ignorer',
      inv_joined_toast: 'Tu as rejoint {org}.',
      inv_requested_toast: 'Demande d’adhésion envoyée aux admins de {org}.',
      inv_requested_done: 'Ta demande pour rejoindre {org} est en attente de validation.',
      inv_invalid: 'Ce lien d’invitation est invalide, expiré ou révoqué.',

      /* Org navigation & empty state */
      ent_switch_label: 'Organisation',
      ent_create_btn: 'Créer une organisation',
      ent_empty_title: 'Aucune organisation pour l’instant',
      ent_empty_lede: 'Crée une organisation Enterprise pour gérer les sièges développeurs, appliquer des politiques signées, activer le SSO OIDC et centraliser la facturation.',
      ent_empty_f1_t: '0 crédit ou cagnotte partagée',
      ent_empty_f1_d: 'Déploie uniquement le logiciel local sans dépense cloud, ou partage une cagnotte avec plafonds par membre.',
      ent_empty_f2_t: 'Politiques signées cryptographiquement',
      ent_empty_f2_d: 'Contrôle les agents autorisés, les permissions, les worktrees isolés et le mode Zero-Cloud.',
      ent_empty_f3_t: 'SSO, domaines & journal d’audit',
      ent_empty_f3_d: 'OIDC (Okta, Entra ID, Google Workspace), vérification DNS TXT et export CSV/JSON.',
      ent_buy_cta: 'Voir les tarifs Enterprise',

      /* Roles & statuses */
      role_owner: 'Propriétaire',
      role_admin: 'Admin',
      role_billing: 'Facturation',
      role_member: 'Membre',
      org_st_active: 'Active',
      org_st_past_due: 'Paiement en retard',
      org_st_suspended: 'Suspendue',
      org_st_canceled: 'Résiliée',
      mem_st_active: 'Actif',
      mem_st_suspended: 'Suspendu',

      /* Sub-views */
      sub_overview: 'Vue d’ensemble',
      sub_members: 'Membres & Sièges',
      sub_security: 'Sécurité & Politiques',
      sub_billing: 'Crédits & Facturation',
      sub_usage: 'Usage',
      sub_audit: 'Journal d’audit',

      /* Member read-only view */
      ent_member_title: 'Ton appartenance à l’organisation',
      ent_member_seat_on: 'Siège Enterprise attribué',
      ent_member_seat_off: 'Aucun siège attribué',
      ent_member_seat_hint: 'Ton app desktop reçoit les politiques signées et droits Enterprise de {org}.',
      ent_member_noseat_hint: 'Tu es membre de {org} sans siège attribué. Demande à un admin si tu en as besoin.',
      ent_leave_org: 'Quitter l’organisation',
      ent_leave_confirm_t: 'Quitter {org} ?',
      ent_leave_confirm_d: 'Tu perdras l’accès à cette organisation et ton éventuel siège Enterprise. Les ordinateurs et téléphones connectés avec son SSO sont déconnectés ; ton compte reste à toi.',
      ent_leave_only_way: 'Le SSO de {org} est la seule entrée de ton compte. Ajoutes-en une autre dans Compte, puis tu pourras partir.',
      ent_sso_gate_t: '{org} se gère avec sa propre connexion',
      ent_sso_gate_d: 'Tu es entré autrement. Connecte-toi avec le SSO de l’organisation pour voir ses membres et ses réglages.',
      ent_sso_gate_btn: 'Se connecter avec le SSO de {org}',
      ent_left_toast: 'Tu as quitté {org}.',
      ent_active_policies: 'Politiques actives de l’organisation',
      ent_policy_version: 'Signé Ed25519 · Politique v{v}',

      /* Overview */
      ov_seats_title: 'Utilisation des sièges',
      ov_seats_count: '{used} / {limit} sièges attribués',
      ov_seats_avail: '{n} sièges disponibles',
      ov_seats_full: 'Tous les sièges sont attribués',
      ov_seats_none: 'Aucun siège payé — active une offre dans Crédits & Facturation',
      ov_inactive_14: '{n} inactifs 14 j+',
      ov_inactive_30: '{n} inactifs 30 j+',
      ov_plan_title: 'Offre & mode de crédits',
      ov_mode_sw: 'Logiciel seul · 0 crédit',
      ov_mode_sw_desc: 'Logiciel desktop et gouvernance uniquement. Les services Cloud payants sont bloqués côté serveur.',
      ov_mode_pooled: 'Cagnotte de crédits d’équipe',
      ov_mode_pooled_desc: 'Allocation mensuelle partagée entre membres avec plafonds mensuels optionnels.',
      ov_pool_left: '{left} sur {total} crédits mensuels restants',
      ov_pool_purchased: '+ {n} crédits achetés',
      ov_posture_title: 'Posture sécurité',
      ov_pill_zc_on: 'Zero-Cloud local strict',
      ov_pill_zc_off: 'Services cloud filtrés par politique',
      ov_pill_sso_enforced: 'SSO imposé',
      ov_pill_sso_on: 'SSO activé',
      ov_pill_sso_off: 'SSO non configuré',
      ov_pill_domains: '{n} domaine(s) vérifié(s)',
      ov_pill_worktree: 'Worktree obligatoire',
      ov_pill_askonly: 'Workers sur validation',
      ov_quick_title: 'Actions rapides',
      ov_act_invite: 'Inviter un membre',
      ov_act_sso: 'Configurer le SSO',
      ov_act_seats: 'Ajuster les sièges',
      ov_act_audit: 'Voir le journal d’audit',
      ov_settings_title: 'Paramètres de l’organisation',
      ov_name: 'Nom de l’organisation',
      ov_slug: 'Identifiant (slug)',
      ov_billing_email: 'E-mail de facturation',
      ov_po_number: 'Référence bon de commande (PO)',
      ov_save_org: 'Enregistrer',
      ov_saved_org: 'Organisation mise à jour.',
      ov_danger_title: 'Propriété & suppression',
      ov_danger_desc: 'Transfère la propriété à un autre membre actif ou supprime définitivement cette organisation.',
      ov_transfer_btn: 'Transférer la propriété',
      ov_delete_btn: 'Supprimer l’organisation',

      /* Members & Seats */
      mem_title: 'Membres & Sièges',
      mem_remaining: '{left} sur {limit} sièges restants',
      mem_search_ph: 'Rechercher nom ou e-mail…',
      mem_filter_all: 'Tous les rôles',
      mem_invite_btn: 'Inviter un membre',
      mem_col_member: 'Membre',
      mem_col_role: 'Rôle',
      mem_col_seat: 'Siège',
      mem_col_cap: 'Plafond mensuel',
      mem_col_seen: 'Dernière activité',
      mem_col_actions: 'Actions',
      mem_you: 'Toi',
      mem_cap_default: 'Défaut ({n})',
      mem_cap_none: 'Illimité',
      mem_cap_save: 'OK',
      mem_cap_clear: 'Effacer',
      mem_devices_btn: 'Appareils ({n})',
      mem_remove_btn: 'Retirer',
      mem_suspend_btn: 'Suspendre',
      mem_unsuspend_btn: 'Réactiver',
      mem_never_seen: 'Jamais',
      mem_empty: 'Aucun membre ne correspond à ce filtre.',
      mem_seat_assigned_toast: 'Siège attribué à {name}.',
      mem_seat_revoked_toast: 'Siège retiré à {name}.',
      mem_role_toast: '{name} est maintenant {role}.',
      mem_cap_toast: 'Plafond mensuel mis à jour pour {name}.',
      mem_removed_toast: '{name} retiré de l’organisation.',
      mem_remove_confirm_t: 'Retirer {name} ?',
      mem_remove_confirm_d: 'Son siège et son accès à {org} s’arrêtent maintenant, et ce qui a été ouvert avec son SSO est déconnecté. Son compte lui reste.',

      /* Member Devices drawer */
      dev_drawer_title: 'Appareils de {name}',
      dev_drawer_sub: 'La déconnexion à distance révoque immédiatement le jeton de la machine.',
      dev_empty: 'Aucun ordinateur connecté avec le SSO de l’organisation. Ceux que cette personne a connectés autrement sont à elle : ils ne s’affichent pas ici.',
      dev_signout_btn: 'Déconnecter à distance',
      dev_revoked: 'Déconnecté {when}',
      dev_auth_sso: 'SSO',
      dev_signout_confirm_t: 'Déconnecter {device} à distance ?',
      dev_signout_confirm_d: 'HangarAI sur cet appareil perdra immédiatement l’accès et demandera à {name} de se reconnecter.',
      dev_revoked_toast: '{device} a été déconnecté à distance.',

      /* Invite modal & lists */
      inv_modal_title: 'Inviter dans {org}',
      inv_kind_email: 'Invitation par e-mail',
      inv_kind_link: 'Lien d’équipe réutilisable',
      inv_email_label: 'Adresse e-mail professionnelle',
      inv_email_ph: 'collegue@acme.com',
      inv_role_label: 'Rôle',
      inv_assign_seat: 'Attribuer un siège Enterprise à l’arrivée',
      inv_req_approval: 'Exiger la validation d’un admin',
      inv_max_uses: 'Utilisations max (vide = illimité)',
      inv_expiry_days: 'Expiration (jours, 1–90)',
      inv_create_btn: 'Créer l’invitation',
      inv_created_title: 'Lien d’invitation prêt',
      inv_created_hint: 'Partage ce lien — le jeton n’est affiché qu’une seule fois.',
      inv_copy: 'Copier le lien',
      inv_copied: 'Lien d’invitation copié.',
      inv_pending_title: 'Invitations en attente',
      inv_pending_empty: 'Aucune invitation active.',
      inv_reusable_label: 'Lien d’équipe',
      inv_uses: '{uses} / {max} utilisations',
      inv_uses_unlim: '{uses} utilisations',
      inv_revoke: 'Révoquer',
      inv_revoked_toast: 'Invitation révoquée.',
      req_title: 'Demandes d’adhésion en attente',
      req_empty: 'Aucune demande en attente.',
      req_approve: 'Approuver',
      req_decline: 'Refuser',
      req_approved_toast: '{name} approuvé et ajouté.',
      req_declined_toast: 'Demande de {name} refusée.',

      /* Security & Policies */
      pol_title: 'Politiques Cloud & desktop',
      pol_lede: 'Signées Ed25519 dans le jeton de chaque membre et appliquées côté serveur comme dans l’app desktop.',
      pol_zero_cloud: 'Mode Zero-Cloud / Local strict',
      pol_zero_cloud_desc: 'Interrupteur maître : désactive d’un coup tous les services HangarAI Cloud, le relais et la synchro stats.',
      pol_services_title: 'Services HangarAI Cloud individuels',
      pol_srv_allow_cloud_builds: 'Cloud Builds',
      pol_srv_allow_cloud_builds_d: 'Machines distantes CPU/GPU pour builds et checks (cagnotte requise).',
      pol_srv_allow_hosted_nodes: 'Nœuds hébergés',
      pol_srv_allow_hosted_nodes_d: 'Workspaces cloud actifs ordinateur éteint (cagnotte requise).',
      pol_srv_allow_dictation: 'Dictée',
      pol_srv_allow_dictation_d: 'Transcription vocale hébergée (cagnotte requise).',
      pol_srv_allow_images: 'Génération d’images',
      pol_srv_allow_images_d: 'Génération et édition d’images pour agents (cagnotte requise).',
      pol_srv_allow_share_links: 'Liens de partage',
      pol_srv_allow_share_links_d: 'Aperçus partagés sur hangarai.dev (cagnotte requise).',
      pol_srv_allow_mobile_relay: 'Relais Mobile',
      pol_srv_allow_mobile_relay_d: 'Relais chiffré pour le compagnon Hangar Mobile.',
      pol_srv_allow_stats_sync: 'Synchro des stats',
      pol_srv_allow_stats_sync_d: 'Synchronise les métriques de session entre appareils et vue Usage.',
      pol_agents_title: 'Agents IA autorisés',
      pol_agents_desc: 'Choisis quels agents locaux les membres peuvent lancer dans HangarAI. Laisse tout coché pour tout autoriser.',
      pol_agents_all: 'Tous les agents autorisés',
      pol_agents_some: '{n} agents sur {all} autorisés',
      pol_perm_title: 'Plafond de permissions des workers',
      pol_perm_desc: 'Niveau d’autonomie maximal autorisé pour les workers sur desktop.',
      pol_perm_unrestricted: 'Sans restriction',
      pol_perm_ask_only: 'Demander — bloquer le bypass',
      pol_worktree: 'Exiger l’isolation par worktree',
      pol_worktree_desc: 'Impose à chaque worker de travailler dans un worktree git isolé.',
      pol_min_ver: 'Version minimale de l’app desktop',
      pol_min_ver_ph: 'ex. 3.1.0 (facultatif)',
      pol_min_ver_hint: 'Version sémantique (MAJEUR.MINEUR.CORRECTIF). Vide = aucun minimum.',
      pol_save: 'Enregistrer & signer la politique',
      pol_saved: 'Politique mise à jour et poussée vers les desktops connectés (v{v}).',
      pol_unsaved: 'Modifications non enregistrées',

      /* Verified Domains */
      dom_title: 'Domaines vérifiés',
      dom_lede: 'Prouve que tes domaines e-mail sont à toi avec un enregistrement DNS TXT. Le SSO ne s’ouvre qu’à leurs adresses, et les gens peuvent rejoindre l’équipe tout seuls.',
      dom_add_ph: 'acme.com',
      dom_add_btn: 'Ajouter',
      dom_empty: 'Aucun domaine ajouté pour l’instant.',
      dom_verified: 'Vérifié',
      dom_pending: 'En attente de vérification DNS',
      dom_txt_host: 'Hôte TXT',
      dom_txt_val: 'Valeur TXT',
      dom_verify_btn: 'Vérifier le DNS',
      dom_remove_btn: 'Supprimer',
      dom_auto_join: 'Rejoindre auto',
      dom_auto_seat: 'Siège auto',
      dom_require_sso: 'Imposer le SSO',
      dom_added_toast: 'Domaine {domain} ajouté. Publie l’enregistrement TXT puis clique sur Vérifier le DNS.',
      dom_verified_toast: '{domain} vérifié.',
      dom_verify_fail: 'Enregistrement DNS TXT introuvable pour {domain}. La propagation peut prendre quelques minutes.',
      dom_updated_toast: 'Réglages du domaine mis à jour.',
      dom_deleted_toast: '{domain} supprimé.',
      dom_copied_toast: 'Copié dans le presse-papiers.',
      dom_remove_confirm_t: 'Supprimer {domain} ?',
      dom_remove_confirm_d: 'Le SSO ne s’ouvrira plus à ses adresses, et ceux qui sont entrés avec l’une d’elles sont déconnectés. Ils retrouvent le même compte une fois le domaine vérifié à nouveau.',

      /* SSO (OIDC) */
      sso_title: 'Authentification unique (OIDC)',
      sso_lede: 'Authentifie tes membres via ton fournisseur d’identité d’entreprise sur le web et le desktop.',
      sso_address: 'Adresse de retour',
      sso_address_hint: 'Enregistre cette adresse chez ton fournisseur (il peut dire « URI de redirection »). Elle est propre à ton organisation, et reste la même si son nom ou son slug change.',
      sso_address_copied: 'Adresse copiée.',
      sso_preset: 'Modèle de fournisseur',
      sso_issuer: 'URL de l’émetteur (HTTPS)',
      sso_client_id: 'Client ID',
      sso_client_secret: 'Client Secret',
      sso_secret_keep: 'Laisse vide pour conserver le secret chiffré actuel.',
      sso_secret_again: 'L’émetteur ou le client ID a changé : saisis à nouveau le client secret. Celui que l’on garde était pour le fournisseur précédent.',
      sso_issuer_change: 'La changer déconnecte tous ceux qui sont entrés avec ce SSO.',
      sso_domain_first: 'Vérifie d’abord un domaine. Le SSO ne s’ouvre qu’aux adresses d’un domaine que ton organisation a prouvé être le sien.',
      sso_domain_none: 'Personne ne peut se connecter avec ce SSO : aucun domaine de l’organisation n’est vérifié.',
      sso_domain_add: 'Ajouter un domaine',
      sso_domain_finish: 'Finir de vérifier {domain}',
      sso_remove_confirm_t: 'Supprimer le SSO ?',
      sso_remove_confirm_d: 'Tous ceux qui sont entrés avec sont déconnectés. Ceux qui n’ont pas d’autre entrée n’atteindront plus leur compte tant que tu n’as pas remis un SSO ; rien de ce qu’ils ont n’est supprimé.',
      sso_scopes: 'Scopes',
      sso_enable: 'Activer le SSO',
      sso_enable_d: 'Autorise les membres à se connecter via ce fournisseur OIDC.',
      sso_enforce: 'Imposer le SSO',
      sso_enforce_d: 'Exige une session SSO pour tous les sièges Enterprise (bloque les sessions ouvertes autrement).',
      sso_jit: 'Provisioning JIT',
      sso_jit_d: 'Ajoute automatiquement les utilisateurs authentifiés par cet IdP à l’organisation.',
      sso_jit_seat: 'Siège automatique JIT',
      sso_jit_seat_d: 'Attribue automatiquement un siège disponible lors d’une connexion JIT.',
      sso_test_btn: 'Tester la connexion',
      sso_save_btn: 'Enregistrer le SSO',
      sso_remove_btn: 'Désactiver et supprimer',
      sso_saved_toast: 'Configuration SSO enregistrée.',
      sso_removed_toast: 'Configuration SSO supprimée.',
      sso_test_ok: 'Découverte OIDC & JWKS réussie',
      sso_test_fail: 'Échec du test de connexion OIDC',

      /* Credits & Billing */
      bill_seats_title: 'Sièges Enterprise',
      bill_seats_lede: 'Minimum 3 sièges en libre-service. Stripe calcule les ajouts et retraits au prorata.',
      bill_seats_invoice: 'Géré par contrat sur facture — écris à enterprise@hangarai.dev pour ajuster les sièges.',
      bill_seats_btn: 'Mettre à jour (prorata Stripe)',
      bill_seats_updated: 'Limite de sièges mise à jour à {n}.',
      bill_seats_per: '{price} / siège / mois',
      bill_seats_total: '{price} / mois estimé',
      bill_mode_title: 'Mode de crédits',
      bill_mode_lede: 'Bascule entre gouvernance logicielle 0 crédit et cagnotte de crédits partagée.',
      bill_mode_sw_price: '18 € / siège / mois (14,40 € annuel)',
      bill_mode_pool_price: '32 € / siège / mois (25,60 € annuel)',
      bill_mode_current: 'Mode actuel',
      bill_mode_switch_sw: 'Passer en Logiciel seul',
      bill_mode_switch_pool: 'Passer en Cagnotte d’équipe',
      bill_mode_start_sw: 'Démarrer Logiciel seul',
      bill_mode_start_pool: 'Démarrer avec Cagnotte',
      bill_mode_updated: 'Mode de crédits mis à jour.',
      bill_pool_title: 'Cagnotte de crédits partagée',
      bill_pool_allowance: 'Allocation mensuelle de la cagnotte',
      bill_pool_purchased: 'Recharges achetées',
      bill_default_cap: 'Plafond mensuel par défaut par membre',
      bill_default_cap_ph: 'Illimité (vide)',
      bill_default_cap_hint: 'Appliqué à chaque membre sauf plafond individuel défini dans Membres & Sièges.',
      bill_save_cap: 'Enregistrer le plafond',
      bill_cap_saved: 'Plafond mensuel par défaut mis à jour.',
      bill_packs_title: 'Acheter des recharges d’organisation',
      bill_packs_fine: 'Partagées entre tous les membres équipés ; n’expirent jamais.',
      bill_payg_title: 'Paiement à l’usage de l’organisation',
      bill_payg_lede: 'Continue les fonctions cloud si la cagnotte est épuisée, jusqu’à un plafond mensuel.',
      bill_portal_title: 'Factures & moyen de paiement',
      bill_portal_desc: 'Gère la carte, le numéro de TVA intracommunautaire et télécharge les factures Stripe.',
      bill_portal_btn: 'Gérer factures & moyen de paiement',
      bill_contract_title: 'Contrat sur facture',
      bill_contract_desc: 'Ton organisation est facturée directement par facture annuelle/contrat plutôt que via Stripe libre-service.',
      bill_contract_email: 'Contact facturation',
      bill_contract_po: 'Bon de commande / Réf.',
      bill_contract_seats: 'Sièges souscrits',
      bill_contract_mode: 'Mode d’offre',
      bill_contract_expiry: 'Renouvellement / Fin',
      bill_contract_contact: 'Contacter la facturation Enterprise',

      /* Usage */
      use_seats_assigned: 'Sièges attribués',
      use_active_14: 'Actifs (14 j)',
      use_inactive_14: 'Inactifs 14 j+',
      use_inactive_30: 'Inactifs 30 j+',
      use_by_feature: 'Dépenses de crédits par service',
      use_by_member: 'Dépenses de crédits par membre',
      use_no_spend: 'Aucun crédit dépensé sur la période en cours.',
      use_sw_note: 'Cette organisation est en mode Logiciel seul (0 crédit).',
      use_coding_title: 'Statistiques de code agrégées de l’équipe',
      use_coding_sub: 'Métriques desktop synchronisées sur la période ({start} – {end}).',
      use_col_member: 'Membre',
      use_col_sessions: 'Sessions',
      use_col_hours: 'Temps actif',
      use_col_tokens: 'Tokens (entrée / sortie)',
      use_col_cost: 'Coût API est.',
      use_col_credits: 'Crédits cagnotte',
      use_empty: 'Aucune statistique synchronisée sur cette période.',

      /* Audit Log */
      aud_title: 'Journal d’audit',
      aud_lede: 'Trace immuable de chaque action d’administration, membre, politique, SSO et facturation.',
      aud_all_actions: 'Toutes les actions',
      aud_since: 'Du',
      aud_until: 'Au',
      aud_apply: 'Filtrer',
      aud_export_csv: 'Exporter CSV',
      aud_export_json: 'Exporter JSON',
      aud_col_time: 'Horodatage',
      aud_col_actor: 'Acteur',
      aud_col_action: 'Action',
      aud_col_target: 'Cible',
      aud_col_detail: 'Détails',
      aud_empty: 'Aucune entrée ne correspond à ces filtres.',
      aud_more: 'Charger plus d’entrées',
      aud_exported: 'Journal d’audit exporté ({format}).',

      /* Modals */
      cr_title: 'Créer une organisation',
      cr_desc: 'Commence avec un espace organisationnel gratuit, puis ajoute des sièges Enterprise quand ton équipe est prête.',
      cr_slug_hint: 'Lettres minuscules, chiffres et tirets (3–48 car.). Facultatif.',
      cr_submit: 'Créer l’organisation',
      cr_created: 'Organisation {name} créée.',
      tr_title: 'Transférer la propriété',
      tr_desc: 'Choisis un autre membre actif pour devenir le nouveau Propriétaire de {org}. Tu deviendras Admin.',
      tr_select: 'Nouveau propriétaire',
      tr_none: 'Ajoute d’abord un autre membre actif avant de transférer la propriété.',
      tr_confirm: 'Transférer la propriété',
      tr_done: 'Propriété transférée.',
      del_title: 'Supprimer {org} ?',
      del_desc: 'Cette action révoque immédiatement la licence de cagnotte et tous les sièges Enterprise attribués. Saisis le slug ({slug}) pour confirmer.',
      del_placeholder: 'Saisir {slug} pour confirmer',
      del_confirm: 'Supprimer définitivement',
      del_done: 'Organisation supprimée.',

      /* Enterprise Errors */
      err_forbidden: 'Ton rôle dans l’organisation ne permet pas cette action.',
      err_org_policy_blocked: 'Bloqué par la politique de sécurité de l’organisation.',
      err_org_software_only: 'Cette organisation est en mode Logiciel seul (0 crédit).',
      err_org_seats_full: 'Tous les sièges achetés sont déjà attribués. Augmente d’abord la limite de sièges.',
      err_org_sso_required: 'Cette organisation impose une connexion via le SSO Enterprise.',
      err_org_credit_cap_reached: 'Plafond mensuel de crédits atteint.',
      err_wrong_state: 'Action impossible dans l’état actuel (ex. dernier propriétaire ou siège actif ailleurs).',
      err_conflict: 'Cet identifiant ou ce domaine est déjà utilisé.',
      err_not_found: 'Ressource introuvable.',
      close: 'Fermer',
      save: 'Enregistrer',
      copy: 'Copier'
    }
  };

  /* ── 2. Enterprise API client wrapper ──────────────────────── */

  function makeClient(baseApi) {
    if (baseApi && baseApi.mock && baseApi.enterprise) {
      return baseApi.enterprise;
    }
    var A = window.HangarAccount;
    var base = (baseApi && baseApi.server) || (A && A.server ? A.server() : 'https://account.hangarai.dev');

    function q(v) { return encodeURIComponent(v); }

    function call(method, path, body, anonymous) {
      var init = {
        method: method,
        mode: 'cors',
        credentials: anonymous ? 'omit' : 'include',
        cache: 'no-store',
        headers: {}
      };
      if (body !== undefined) {
        init.headers['Content-Type'] = 'application/json';
        init.body = JSON.stringify(body);
      }
      return fetch(base + path, init).then(function (res) {
        if (res.status === 204) return null;
        return res.json().then(null, function () { return null; }).then(function (data) {
          if (res.ok) return data;
          throw new A.ApiError(res.status, data && data.error, res.headers.get('Retry-After'));
        });
      }, function () {
        throw new A.ApiError(0, 'network');
      });
    }

    function queryStr(obj) {
      var parts = [];
      Object.keys(obj || {}).forEach(function (k) {
        var v = obj[k];
        if (v !== null && v !== undefined && v !== '') parts.push(q(k) + '=' + q(v));
      });
      return parts.length ? '?' + parts.join('&') : '';
    }

    return {
      server: base,
      ssoDiscover: function (input) {
        var trimmed = String(input || '').trim();
        var param = trimmed.indexOf('@') >= 0 ? 'email=' + q(trimmed.toLowerCase()) : 'org=' + q(trimmed.toLowerCase());
        return call('GET', '/v1/auth/sso/discover?' + param, undefined, true);
      },
      invitePreview: function (token) {
        return call('GET', '/v1/invites/' + q(token), undefined, true);
      },
      inviteAccept: function (token, note) {
        var body = note && String(note).trim() ? { note: String(note).trim() } : {};
        return call('POST', '/v1/invites/' + q(token) + '/accept', body);
      },
      listOrgs: function () { return call('GET', '/v1/orgs'); },
      createOrg: function (body) { return call('POST', '/v1/orgs', body); },
      getOrg: function (id) { return call('GET', '/v1/orgs/' + q(id)); },
      updateOrg: function (id, body) { return call('PATCH', '/v1/orgs/' + q(id), body); },
      deleteOrg: function (id) { return call('DELETE', '/v1/orgs/' + q(id)); },
      transferOwnership: function (id, newOwnerId) {
        return call('POST', '/v1/orgs/' + q(id) + '/transfer-ownership', { new_owner_account_id: newOwnerId });
      },
      listMembers: function (id) { return call('GET', '/v1/orgs/' + q(id) + '/members'); },
      updateMember: function (id, accId, body) { return call('PATCH', '/v1/orgs/' + q(id) + '/members/' + q(accId), body); },
      removeMember: function (id, accId) { return call('DELETE', '/v1/orgs/' + q(id) + '/members/' + q(accId)); },
      listMemberDevices: function (id, accId) { return call('GET', '/v1/orgs/' + q(id) + '/members/' + q(accId) + '/devices'); },
      revokeMemberDevice: function (id, accId, devId) {
        return call('DELETE', '/v1/orgs/' + q(id) + '/members/' + q(accId) + '/devices/' + q(devId));
      },
      listInvites: function (id) { return call('GET', '/v1/orgs/' + q(id) + '/invites'); },
      createInvite: function (id, body) { return call('POST', '/v1/orgs/' + q(id) + '/invites', body); },
      revokeInvite: function (id, invId) { return call('DELETE', '/v1/orgs/' + q(id) + '/invites/' + q(invId)); },
      listRequests: function (id) { return call('GET', '/v1/orgs/' + q(id) + '/requests'); },
      approveRequest: function (id, reqId, body) { return call('POST', '/v1/orgs/' + q(id) + '/requests/' + q(reqId) + '/approve', body || {}); },
      declineRequest: function (id, reqId) { return call('POST', '/v1/orgs/' + q(id) + '/requests/' + q(reqId) + '/decline', {}); },
      getPolicy: function (id) { return call('GET', '/v1/orgs/' + q(id) + '/policy'); },
      putPolicy: function (id, body) { return call('PUT', '/v1/orgs/' + q(id) + '/policy', body); },
      listDomains: function (id) { return call('GET', '/v1/orgs/' + q(id) + '/domains'); },
      addDomain: function (id, domain) { return call('POST', '/v1/orgs/' + q(id) + '/domains', { domain: domain }); },
      verifyDomain: function (id, domId) { return call('POST', '/v1/orgs/' + q(id) + '/domains/' + q(domId) + '/verify', {}); },
      updateDomain: function (id, domId, body) { return call('PATCH', '/v1/orgs/' + q(id) + '/domains/' + q(domId), body); },
      deleteDomain: function (id, domId) { return call('DELETE', '/v1/orgs/' + q(id) + '/domains/' + q(domId)); },
      getSso: function (id) { return call('GET', '/v1/orgs/' + q(id) + '/sso'); },
      putSso: function (id, body) { return call('PUT', '/v1/orgs/' + q(id) + '/sso', body); },
      deleteSso: function (id) { return call('DELETE', '/v1/orgs/' + q(id) + '/sso'); },
      testSso: function (id, body) { return call('POST', '/v1/orgs/' + q(id) + '/sso/test', body || {}); },
      updateBillingSeats: function (id, quantity) {
        return call('POST', '/v1/orgs/' + q(id) + '/billing/seats', { quantity: quantity, seat_limit: quantity });
      },
      updateBillingMode: function (id, mode) {
        return call('POST', '/v1/orgs/' + q(id) + '/billing/mode', { credits_mode: mode });
      },
      orgBillingPortal: function (orgId) {
        return call('POST', '/v1/billing/portal', { org_id: orgId });
      },
      orgCheckout: function (body) {
        return call('POST', '/v1/billing/checkout', A.withReferral(body));
      },
      setOrgPayg: function (orgId, body) {
        return call('PUT', '/v1/portal/payg', Object.assign({}, body, { org_id: orgId }));
      },
      getUsage: function (id) { return call('GET', '/v1/orgs/' + q(id) + '/usage'); },
      listAudit: function (id, params) { return call('GET', '/v1/orgs/' + q(id) + '/audit' + queryStr(params)); },
      exportAudit: function (id, params) {
        var path = '/v1/orgs/' + q(id) + '/audit/export' + queryStr(params);
        return fetch(base + path, { method: 'GET', mode: 'cors', credentials: 'include', cache: 'no-store' }).then(function (res) {
          if (!res.ok) {
            return res.json().then(null, function () { return null; }).then(function (d) {
              throw new A.ApiError(res.status, d && d.error);
            });
          }
          var cd = res.headers.get('Content-Disposition') || '';
          var m = /filename="([^"]+)"/.exec(cd);
          var fmt = (params && params.format) || 'json';
          return res.blob().then(function (blob) {
            return { blob: blob, filename: m ? m[1] : 'audit-org.' + fmt };
          });
        }, function () {
          throw new A.ApiError(0, 'network');
        });
      }
    };
  }

  /* ── 3. Module factory ─────────────────────────────────────── */

  function create(ctx) {
    var h = ctx.h;
    var t = ctx.t;
    var A = window.HangarAccount;

    var E = {
      /* SSO sign-in form state */
      ssoOpen: false,
      ssoInput: '',
      ssoBusy: false,
      ssoError: null,

      /* Invite acceptance state */
      inviteToken: null,
      invitePreview: null,
      inviteLoading: false,
      inviteError: null,
      inviteNote: '',
      inviteBusy: false,
      inviteRequestedOrg: null,

      /* Organization list & active org */
      orgs: null,         // OrgSummary[]
      selectedOrgId: null,
      org: null,          // Full Organization
      subtab: 'overview', // overview | members | security | billing | usage | audit
      loading: false,
      error: null,
      flash: null,
      busy: {},

      /* Overview org settings form */
      orgForm: null,

      /* Members & seats */
      members: null,
      memberSearch: '',
      memberRoleFilter: 'all',
      capDrafts: {},
      invites: null,
      requests: null,
      devicesDrawer: null, // { member, devices, loading, error }

      /* Modals */
      modal: null,        // null | 'invite' | 'create' | 'transfer' | 'delete'
      inviteForm: null,
      createdInviteLink: null,
      createForm: { name: '', slug: '', billing_email: '', po_number: '' },
      transferTarget: '',
      deleteConfirmSlug: '',

      /* Security & Policies */
      policyDraft: null,
      policyDirty: false,
      domains: null,
      domainInput: '',
      domainError: null,
      ssoConfig: undefined, // undefined = not loaded, null = none, object = OrgSsoSummary
      ssoForm: null,
      ssoTestResult: null,

      /* Billing */
      seatDraft: null,
      defaultCapDraft: '',
      orgPaygCustom: false,
      orgPaygError: null,

      /* Usage */
      usage: null,
      usageLoading: false,

      /* Audit */
      audit: { entries: [], next: null, loading: false, action: '', since: '', until: '', loaded: false }
    };

    function entApi() {
      return makeClient(ctx.api());
    }

    function copyText(text) {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
      }
      return legacyCopy(text);
    }

    function legacyCopy(text) {
      return new Promise(function (resolve, reject) {
        var area = h('textarea', { 'aria-hidden': 'true', readonly: true, style: 'position:fixed;top:-100px;opacity:0' });
        area.value = text;
        document.body.appendChild(area);
        area.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        area.remove();
        if (ok) resolve(); else reject(new Error('copy'));
      });
    }

    function downloadBlob(blob, filename) {
      var url = URL.createObjectURL(blob);
      var a = h('a', { href: url, download: filename, style: 'display:none' });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    }

    function roleLabel(role) {
      return t('role_' + role);
    }

    function isOwner(org) { return org && org.my_role === 'owner'; }
    function isAdmin(org) { return org && (org.my_role === 'owner' || org.my_role === 'admin'); }
    function isBilling(org) { return org && org.my_role === 'billing'; }
    function canBilling(org) { return org && (org.my_role === 'owner' || org.my_role === 'billing'); }
    function canUsage(org) { return org && (org.my_role === 'owner' || org.my_role === 'admin' || org.my_role === 'billing'); }

    function allowedSubtabs(org) {
      if (!org) return [];
      if (org.my_role === 'member') return [];
      if (org.my_role === 'billing') return ['overview', 'billing', 'usage'];
      if (org.my_role === 'admin') return ['overview', 'members', 'security', 'usage', 'audit'];
      return ['overview', 'members', 'security', 'billing', 'usage', 'audit'];
    }

    function formatTokens(n) {
      n = Number(n) || 0;
      if (n >= 1000000) return ctx.num(Math.round(n / 100000) / 10) + 'M';
      if (n >= 1000) return ctx.num(Math.round(n / 100) / 10) + 'k';
      return ctx.num(n);
    }

    function formatHours(secs) {
      var hVal = (Number(secs) || 0) / 3600;
      if (hVal < 1) return Math.max(1, Math.round((Number(secs) || 0) / 60)) + ' min';
      return ctx.num(Math.round(hVal * 10) / 10) + ' h';
    }

    function formatUsd(micros) {
      var dollars = (Number(micros) || 0) / 1000000;
      return ctx.nbsp(new Intl.NumberFormat(ctx.lang(), { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(dollars));
    }

    function formatEurCents(cents) {
      var whole = Math.round(cents) % 100 === 0;
      return ctx.nbsp(new Intl.NumberFormat(ctx.lang(), {
        style: 'currency', currency: 'EUR',
        minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2
      }).format(Math.round(cents) / 100));
    }

    function dateTime(ms) {
      return new Intl.DateTimeFormat(ctx.lang(), {
        day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
      }).format(new Date(ms));
    }

    // An organization that requires its own sign-in: the page offers it.
    function noted(err) {
      if (err && err.code === 'org_sso_required' && E.org) E.needsSso = E.org.id;
    }

    function handleErr(err, targetFlash) {
      if (ctx.gone && ctx.gone(err)) return;
      noted(err);
      if (E.org && E.needsSso === E.org.id) {
        E.flash = null;
        ctx.render();
        return;
      }
      var msg = t(ctx.errorKey(err));
      if (targetFlash) {
        E.flash = msg;
      } else {
        ctx.toast(msg);
      }
      ctx.render();
    }

    /* ── SSO Sign-In ─────────────────────────────────────────── */

    function startSsoSignIn(ev) {
      if (ev) ev.preventDefault();
      var val = String(E.ssoInput || '').trim();
      if (!val) {
        E.ssoError = t('sso_enter');
        ctx.render();
        return;
      }
      E.ssoBusy = true;
      E.ssoError = null;
      ctx.render();
      var apiClient = entApi();
      apiClient.ssoDiscover(val).then(function (info) {
        if (!info || !info.sso_available || !info.start_url) {
          E.ssoBusy = false;
          E.ssoError = t('sso_not_found');
          ctx.render();
          return;
        }
        return A.pkce().then(function (p) {
          if (ctx.savePendingSignIn) ctx.savePendingSignIn(p);
          var rawUrl = info.start_url;
          var target;
          if (/^https?:\/\//.test(rawUrl)) {
            target = new URL(rawUrl);
          } else {
            var base = apiClient.server || (ctx.api() && ctx.api().server) || location.origin;
            target = new URL(rawUrl, base);
          }
          target.searchParams.set('client', 'web');
          target.searchParams.set('state', p.state);
          target.searchParams.set('challenge', p.challenge);
          if (ctx.api() && ctx.api().mock && typeof ctx.api().ssoMockUrl === 'function') {
            location.assign(ctx.api().ssoMockUrl(p.state, p.challenge, info.org_slug));
            return;
          }
          location.assign(target.toString());
        });
      }, function (err) {
        E.ssoBusy = false;
        E.ssoError = err && err.status === 404 ? t('sso_not_found') : t(ctx.errorKey(err));
        ctx.render();
      });
    }

    function ssoSignInView() {
      var busy = E.ssoBusy;
      return [
        !E.ssoOpen
          ? ctx.button(t('sso_button'), {
            quiet: true, block: true, onclick: function () {
              E.ssoOpen = true;
              E.ssoError = null;
              ctx.focus('#sso-input');
              ctx.render();
            }
          })
          : h('div.sso-box',
            h('form.sso-box__form', { novalidate: true, onsubmit: startSsoSignIn },
              h('label.sso-box__label', { 'for': 'sso-input' }, t('sso_label')),
              h('div.sso-box__row',
                h('input.sso-box__input#sso-input', {
                  type: 'text', autocomplete: 'email', spellcheck: 'false',
                  placeholder: t('sso_placeholder'),
                  value: E.ssoInput,
                  oninput: function (ev) { E.ssoInput = ev.target.value; }
                }),
                ctx.button(t('sso_continue'), { primary: true, submit: true, busy: busy })
              ),
              E.ssoError ? h('p.sso-box__error', { role: 'alert' }, E.ssoError) : h('p.sso-box__hint', t('sso_hint'))
            ))
      ];
    }

    /* ── Invite flow (?invite=<token>) ───────────────────────── */

    function readStoredInvite() {
      try { return sessionStorage.getItem(INVITE_KEY) || null; } catch (e) { return null; }
    }

    function storeInvite(token) {
      try {
        if (token) sessionStorage.setItem(INVITE_KEY, token);
        else sessionStorage.removeItem(INVITE_KEY);
      } catch (e) { /* storage unavailable */ }
    }

    function initInviteFromUrl() {
      var params = new URLSearchParams(location.search);
      var urlToken = params.get('invite');
      if (urlToken) {
        storeInvite(urlToken);
        if (ctx.cleanUrl) ctx.cleanUrl(['invite']);
      }
      var token = urlToken || readStoredInvite();
      if (!token) return;
      E.inviteToken = token;
      E.inviteLoading = true;
      E.inviteError = null;
      ctx.render();
      entApi().invitePreview(token).then(function (preview) {
        E.invitePreview = preview;
        E.inviteLoading = false;
        ctx.render();
      }, function () {
        E.inviteLoading = false;
        E.invitePreview = null;
        E.inviteError = t('inv_invalid');
        storeInvite(null);
        ctx.render();
      });
    }

    function dismissInvite() {
      E.inviteToken = null;
      E.invitePreview = null;
      E.inviteError = null;
      E.inviteRequestedOrg = null;
      E.inviteNote = '';
      storeInvite(null);
      ctx.render();
    }

    function acceptInvite() {
      if (!E.inviteToken || E.inviteBusy) return;
      E.inviteBusy = true;
      E.inviteError = null;
      ctx.render();
      entApi().inviteAccept(E.inviteToken, E.inviteNote).then(function (res) {
        E.inviteBusy = false;
        storeInvite(null);
        E.inviteToken = null;
        var orgName = (E.invitePreview && E.invitePreview.org_name) || (res && res.organization && res.organization.name) || '';
        if (res && res.outcome === 'requested') {
          E.inviteRequestedOrg = orgName;
          E.invitePreview = null;
          ctx.toast(t('inv_requested_toast', { org: orgName }));
          ctx.render();
          return;
        }
        E.invitePreview = null;
        ctx.toast(t('inv_joined_toast', { org: orgName }));
        var joinedId = res && res.organization && res.organization.id;
        if (joinedId) E.selectedOrgId = joinedId;
        ctx.reload().then(function () {
          if (ctx.openOrgTab) ctx.openOrgTab();
          load({ fresh: true });
        });
      }, function (err) {
        E.inviteBusy = false;
        if (ctx.gone && ctx.gone(err)) return;
        E.inviteError = t(ctx.errorKey(err));
        ctx.render();
      });
    }

    function inviteCardView(signedIn) {
      if (E.inviteRequestedOrg) {
        return h('div.invite-card' + (signedIn ? '.invite-card--page' : ''), { role: 'status' },
          h('div.invite-card__head',
            h('div',
              h('p.invite-card__eyebrow', t('inv_eyebrow')),
              h('h2.invite-card__title', E.inviteRequestedOrg)
            ),
            ctx.button(t('close'), { small: true, quiet: true, onclick: dismissInvite })
          ),
          h('p.invite-card__text', t('inv_requested_done', { org: E.inviteRequestedOrg }))
        );
      }
      if (!E.inviteToken && !E.inviteError) return null;
      if (E.inviteLoading) {
        return h('div.invite-card' + (signedIn ? '.invite-card--page' : ''),
          h('p.signin__wait', h('span.spinner', { 'aria-hidden': 'true' }), t('loading'))
        );
      }
      if (E.inviteError && !E.invitePreview) {
        return h('div.notice.notice--warn' + (signedIn ? '.invite-card--page' : ''), { role: 'alert' },
          h('p', E.inviteError),
          ctx.button(t('inv_dismiss'), { small: true, quiet: true, onclick: dismissInvite })
        );
      }
      var p = E.invitePreview;
      if (!p) return null;
      return h('section.invite-card' + (signedIn ? '.invite-card--page' : ''), { 'aria-label': t('inv_eyebrow') },
        h('div.invite-card__head',
          h('div',
            h('p.invite-card__eyebrow', t('inv_eyebrow')),
            h('h2.invite-card__title', t(p.require_approval ? 'inv_req_title' : 'inv_join_title', { org: p.org_name })),
            h('div.invite-card__meta',
              h('span.chip', t('inv_role_badge', { role: roleLabel(p.role) })),
              h('span.pill.' + (p.seat_assigned ? 'pill--ok' : 'pill--muted'), t(p.seat_assigned ? 'inv_seat_yes' : 'inv_seat_no')),
              p.require_approval ? h('span.pill.pill--waiting', t('inv_approval_yes')) : null,
              p.email_restricted ? h('span.chip', t('inv_email_restricted')) : null,
              p.expires_at ? h('span.chip', t('inv_expires', { date: ctx.shortDate(p.expires_at) })) : null
            )
          ),
          ctx.button(t('inv_dismiss'), { small: true, quiet: true, onclick: dismissInvite })
        ),
        !signedIn
          ? h('p.invite-card__text', t('inv_signedout_hint'))
          : [
            p.require_approval ? h('div.invite-card__note',
              h('label', { 'for': 'invite-note-input' }, t('inv_note_label')),
              h('input#invite-note-input', {
                type: 'text', maxlength: 500, placeholder: t('inv_note_ph'),
                value: E.inviteNote, oninput: function (ev) { E.inviteNote = ev.target.value; }
              })
            ) : null,
            E.inviteError ? h('p.sso-box__error', { role: 'alert' }, E.inviteError) : null,
            h('div.invite-card__acts',
              ctx.button(t(p.require_approval ? 'inv_request_btn' : 'inv_accept_btn', { org: p.org_name }), {
                primary: true, busy: E.inviteBusy, onclick: acceptInvite
              }),
              ctx.button(t('inv_dismiss'), { quiet: true, onclick: dismissInvite })
            )
          ]
      );
    }

    /* ── Data loading ────────────────────────────────────────── */

    function syncDraftsFromOrg(org) {
      if (!org) return;
      E.orgForm = {
        name: org.name || '',
        slug: org.slug || '',
        billing_email: org.billing_email || '',
        po_number: org.po_number || ''
      };
      E.policyDraft = Object.assign({
        zero_cloud: false,
        allow_cloud_builds: true,
        allow_hosted_nodes: true,
        allow_dictation: true,
        allow_images: true,
        allow_share_links: true,
        allow_mobile_relay: true,
        allow_stats_sync: true,
        allowed_agents: null,
        max_worker_permission: 'unrestricted',
        require_worktree: false,
        min_app_version: null,
        policy_version: 1
      }, org.policy || {});
      E.policyDirty = false;
      E.seatDraft = Math.max(3, org.seat_limit || 3);
      E.defaultCapDraft = org.default_member_credit_cap !== null && org.default_member_credit_cap !== undefined
        ? String(org.default_member_credit_cap) : '';
      if (org.sso) {
        E.ssoConfig = org.sso;
        syncSsoForm(org.sso);
      }
    }

    function syncSsoForm(s) {
      E.ssoForm = {
        preset: detectPreset(s && s.issuer),
        issuer: (s && s.issuer) || '',
        client_id: (s && s.client_id) || '',
        client_secret: '',
        scopes: (s && s.scopes) || 'openid email profile',
        enabled: !!(s && s.enabled),
        enforced: !!(s && s.enforced),
        jit_provisioning: !!(s && s.jit_provisioning),
        jit_assign_seat: !!(s && s.jit_assign_seat)
      };
    }

    function detectPreset(issuer) {
      var s = String(issuer || '').toLowerCase();
      if (s.indexOf('okta.com') >= 0) return 'okta';
      if (s.indexOf('microsoftonline.com') >= 0) return 'entra';
      if (s.indexOf('accounts.google.com') >= 0) return 'google';
      return 'custom';
    }

    function load(opts) {
      opts = opts || {};
      if (E.loading && !opts.fresh) return Promise.resolve();
      E.loading = true;
      E.error = null;
      E.flash = null;
      if (!opts.quiet) ctx.render();
      return entApi().listOrgs().then(function (res) {
        E.orgs = (res && res.organizations) || [];
        if (!E.orgs.length) {
          E.org = null;
          E.selectedOrgId = null;
          E.loading = false;
          ctx.render();
          return;
        }
        var exists = E.selectedOrgId && E.orgs.some(function (o) { return o.id === E.selectedOrgId; });
        if (!exists) {
          var activeOrgId = ctx.state.summary && ctx.state.summary.active_org && ctx.state.summary.active_org.org_id;
          E.selectedOrgId = (activeOrgId && E.orgs.some(function (o) { return o.id === activeOrgId; }))
            ? activeOrgId : E.orgs[0].id;
        }
        return loadOrgDetails(E.selectedOrgId, opts);
      }, function (err) {
        E.loading = false;
        if (ctx.gone && ctx.gone(err)) return;
        E.error = t(ctx.errorKey(err));
        ctx.render();
      });
    }

    function loadOrgDetails(orgId, opts) {
      opts = opts || {};
      E.loading = true;
      E.error = null;
      if (!opts.quiet) ctx.render();
      return entApi().getOrg(orgId).then(function (org) {
        E.org = org;
        E.loading = false;
        syncDraftsFromOrg(org);
        var tabs = allowedSubtabs(org);
        if (tabs.length && tabs.indexOf(E.subtab) < 0) E.subtab = tabs[0];
        ctx.render();
        return loadSubtabData(E.subtab, { fresh: true });
      }, function (err) {
        E.loading = false;
        if (ctx.gone && ctx.gone(err)) return;
        E.error = t(ctx.errorKey(err));
        ctx.render();
      });
    }

    function loadSubtabData(tab, opts) {
      var org = E.org;
      if (!org) return Promise.resolve();
      var id = org.id;
      var api = entApi();
      opts = opts || {};

      if (tab === 'overview') {
        var tasks = [];
        if (canUsage(org)) {
          tasks.push(api.getUsage(id).then(function (u) { E.usage = u; }, noted));
        }
        if (isAdmin(org)) {
          tasks.push(api.listDomains(id).then(function (r) {
            E.domains = Array.isArray(r) ? r : (r && r.domains) || [];
          }, noted));
          tasks.push(api.listRequests(id).then(function (r) {
            E.requests = (r && r.requests) || [];
          }, noted));
        }
        return Promise.all(tasks).then(function () { ctx.render(); });
      }

      if (tab === 'members' && isAdmin(org)) {
        return Promise.all([
          api.listMembers(id).then(function (r) {
            E.members = (r && r.members) || [];
            if (r && typeof r.seat_limit === 'number') org.seat_limit = r.seat_limit;
            if (r && typeof r.seats_used === 'number') org.seats_used = r.seats_used;
          }),
          api.listInvites(id).then(function (r) { E.invites = (r && r.invites) || []; }, function () { E.invites = []; }),
          api.listRequests(id).then(function (r) { E.requests = (r && r.requests) || []; }, function () { E.requests = []; })
        ]).then(function () { ctx.render(); }, function (err) { handleErr(err, true); });
      }

      if (tab === 'security' && isAdmin(org)) {
        return Promise.all([
          api.listDomains(id).then(function (r) {
            E.domains = Array.isArray(r) ? r : (r && r.domains) || [];
          }, function (err) { noted(err); E.domains = []; }),
          api.getSso(id).then(function (s) {
            var cfg = (s && s.sso) ? s.sso : s;
            E.ssoConfig = cfg || null;
            syncSsoForm(cfg);
          }, function () {
            E.ssoConfig = org.sso || null;
            syncSsoForm(org.sso);
          })
        ]).then(function () { ctx.render(); });
      }

      if (tab === 'billing' && canBilling(org)) {
        if (canUsage(org)) {
          return api.getUsage(id).then(function (u) { E.usage = u; ctx.render(); }, function (err) { noted(err); ctx.render(); });
        }
        return Promise.resolve();
      }

      if (tab === 'usage' && canUsage(org)) {
        E.usageLoading = true;
        ctx.render();
        return api.getUsage(id).then(function (u) {
          E.usage = u;
          E.usageLoading = false;
          ctx.render();
        }, function (err) {
          E.usageLoading = false;
          handleErr(err, true);
        });
      }

      if (tab === 'audit' && isAdmin(org)) {
        return loadAudit(true);
      }

      return Promise.resolve();
    }

    function selectOrg(orgId) {
      if (orgId === E.selectedOrgId) return;
      E.selectedOrgId = orgId;
      E.needsSso = null;
      E.ssoSecretError = null;
      E.org = null;
      E.members = null;
      E.invites = null;
      E.requests = null;
      E.domains = null;
      E.ssoConfig = undefined;
      E.ssoForm = null;
      E.ssoTestResult = null;
      E.usage = null;
      E.audit = { entries: [], next: null, loading: false, action: '', since: '', until: '', loaded: false };
      E.flash = null;
      loadOrgDetails(orgId);
    }

    function setSubtab(tab) {
      if (tab === E.subtab) return;
      E.subtab = tab;
      E.flash = null;
      ctx.render();
      loadSubtabData(tab);
    }

    /* ── Mutations ───────────────────────────────────────────── */

    function saveOrgSettings(ev) {
      ev.preventDefault();
      var org = E.org;
      if (!org || E.busy.orgSave) return;
      var body = {};
      if (isAdmin(org)) {
        var name = String(E.orgForm.name || '').trim();
        var slug = String(E.orgForm.slug || '').trim().toLowerCase();
        if (name && name !== org.name) body.name = name;
        if (slug && slug !== org.slug) body.slug = slug;
      }
      var be = String(E.orgForm.billing_email || '').trim();
      var po = String(E.orgForm.po_number || '').trim();
      body.billing_email = be || null;
      body.po_number = po || null;
      E.busy.orgSave = true;
      E.flash = null;
      ctx.render();
      entApi().updateOrg(org.id, body).then(function (updated) {
        delete E.busy.orgSave;
        E.org = updated;
        syncDraftsFromOrg(updated);
        E.orgs = (E.orgs || []).map(function (o) {
          return o.id === updated.id ? Object.assign({}, o, { name: updated.name, slug: updated.slug }) : o;
        });
        ctx.toast(t('ov_saved_org'));
        ctx.render();
      }, function (err) {
        delete E.busy.orgSave;
        handleErr(err, true);
      });
    }

    function createOrgSubmit(ev) {
      ev.preventDefault();
      var name = String(E.createForm.name || '').trim();
      if (!name || E.busy.createOrg) return;
      var body = { name: name };
      if (String(E.createForm.slug || '').trim()) body.slug = String(E.createForm.slug).trim().toLowerCase();
      if (String(E.createForm.billing_email || '').trim()) body.billing_email = String(E.createForm.billing_email).trim();
      if (String(E.createForm.po_number || '').trim()) body.po_number = String(E.createForm.po_number).trim();
      E.busy.createOrg = true;
      E.flash = null;
      ctx.render();
      entApi().createOrg(body).then(function (created) {
        delete E.busy.createOrg;
        E.modal = null;
        E.createForm = { name: '', slug: '', billing_email: '', po_number: '' };
        E.selectedOrgId = created.id;
        ctx.toast(t('cr_created', { name: created.name }));
        load({ fresh: true });
      }, function (err) {
        delete E.busy.createOrg;
        handleErr(err, true);
      });
    }

    function transferOwnershipSubmit(ev) {
      ev.preventDefault();
      var org = E.org;
      if (!org || !E.transferTarget || E.busy.transfer) return;
      E.busy.transfer = true;
      E.flash = null;
      ctx.render();
      entApi().transferOwnership(org.id, E.transferTarget).then(function (updated) {
        delete E.busy.transfer;
        E.modal = null;
        E.org = updated;
        syncDraftsFromOrg(updated);
        ctx.toast(t('tr_done'));
        load({ fresh: true });
      }, function (err) {
        delete E.busy.transfer;
        handleErr(err, true);
      });
    }

    function deleteOrgSubmit(ev) {
      ev.preventDefault();
      var org = E.org;
      if (!org || E.deleteConfirmSlug !== org.slug || E.busy.deleteOrg) return;
      E.busy.deleteOrg = true;
      E.flash = null;
      ctx.render();
      entApi().deleteOrg(org.id).then(function () {
        delete E.busy.deleteOrg;
        E.modal = null;
        E.deleteConfirmSlug = '';
        E.selectedOrgId = null;
        ctx.toast(t('del_done'));
        ctx.reload().then(function () { load({ fresh: true }); });
      }, function (err) {
        delete E.busy.deleteOrg;
        handleErr(err, true);
      });
    }

    function leaveOrgSelf() {
      var org = E.org;
      var me = ctx.state.summary && ctx.state.summary.account;
      if (!org || !me) return;
      var ways = ctx.state.summary.sign_ins || [];
      if (ways.length && ways.every(function (w) { return w.provider === 'oidc:' + org.id; })) {
        E.flash = t('ent_leave_only_way', { org: org.name });
        ctx.render();
        return;
      }
      ctx.dialog({
        title: t('ent_leave_confirm_t', { org: org.name }),
        text: t('ent_leave_confirm_d'),
        confirm: t('ent_leave_org'),
        cancel: t('cancel'),
        danger: true
      }).then(function (yes) {
        if (!yes) return;
        E.busy.leave = true;
        ctx.render();
        entApi().removeMember(org.id, me.id).then(function () {
          delete E.busy.leave;
          ctx.toast(t('ent_left_toast', { org: org.name }));
          E.selectedOrgId = null;
          ctx.reload().then(function () { load({ fresh: true }); });
        }, function (err) {
          delete E.busy.leave;
          handleErr(err, true);
        });
      });
    }

    /* Members mutations */
    function updateMemberField(m, patch, toastMsg) {
      var key = 'mem:' + m.account_id;
      if (E.busy[key]) return;
      E.busy[key] = true;
      E.flash = null;
      ctx.render();
      entApi().updateMember(E.org.id, m.account_id, patch).then(function (updated) {
        delete E.busy[key];
        E.members = (E.members || []).map(function (x) { return x.account_id === m.account_id ? updated : x; });
        if (typeof patch.seat_assigned === 'boolean') {
          E.org.seats_used = (E.members || []).filter(function (x) { return x.status === 'active' && x.seat_assigned; }).length;
        }
        ctx.toast(toastMsg);
        ctx.render();
      }, function (err) {
        delete E.busy[key];
        handleErr(err, true);
      });
    }

    function removeMemberAction(m) {
      ctx.dialog({
        title: t('mem_remove_confirm_t', { name: m.display_name }),
        text: t('mem_remove_confirm_d', { org: E.org.name }),
        confirm: t('mem_remove_btn'),
        cancel: t('cancel'),
        danger: true
      }).then(function (yes) {
        if (!yes) return;
        var key = 'mem:' + m.account_id;
        E.busy[key] = true;
        ctx.render();
        entApi().removeMember(E.org.id, m.account_id).then(function () {
          delete E.busy[key];
          E.members = (E.members || []).filter(function (x) { return x.account_id !== m.account_id; });
          E.org.seats_used = (E.members || []).filter(function (x) { return x.status === 'active' && x.seat_assigned; }).length;
          E.org.member_count = E.members.length;
          ctx.toast(t('mem_removed_toast', { name: m.display_name }));
          ctx.render();
        }, function (err) {
          delete E.busy[key];
          handleErr(err, true);
        });
      });
    }

    function openDevicesDrawer(m) {
      E.devicesDrawer = { member: m, devices: [], loading: true, error: null };
      ctx.render();
      entApi().listMemberDevices(E.org.id, m.account_id).then(function (res) {
        if (!E.devicesDrawer || E.devicesDrawer.member.account_id !== m.account_id) return;
        E.devicesDrawer.devices = (res && res.devices) || [];
        E.devicesDrawer.loading = false;
        ctx.render();
      }, function (err) {
        if (!E.devicesDrawer) return;
        E.devicesDrawer.loading = false;
        E.devicesDrawer.error = t(ctx.errorKey(err));
        ctx.render();
      });
    }

    function revokeDeviceAction(member, dev) {
      ctx.dialog({
        title: t('dev_signout_confirm_t', { device: dev.name }),
        text: t('dev_signout_confirm_d', { name: member.display_name }),
        confirm: t('dev_signout_btn'),
        cancel: t('cancel'),
        danger: true
      }).then(function (yes) {
        if (!yes) return;
        var key = 'dev:' + dev.id;
        E.busy[key] = true;
        ctx.render();
        entApi().revokeMemberDevice(E.org.id, member.account_id, dev.id).then(function () {
          delete E.busy[key];
          if (E.devicesDrawer) {
            E.devicesDrawer.devices = E.devicesDrawer.devices.map(function (d) {
              return d.id === dev.id ? Object.assign({}, d, { revoked_at: Date.now() }) : d;
            });
          }
          ctx.toast(t('dev_revoked_toast', { device: dev.name }));
          ctx.render();
        }, function (err) {
          delete E.busy[key];
          handleErr(err, false);
        });
      });
    }

    /* Invites & Requests mutations */
    function openInviteModal() {
      E.createdInviteLink = null;
      E.inviteForm = {
        kind: 'email', // 'email' | 'link'
        email: '',
        role: 'member',
        seat_assigned: (E.org.seats_used || 0) < (E.org.seat_limit || 0),
        require_approval: false,
        max_uses: '',
        expires_in_days: '7'
      };
      E.modal = 'invite';
      E.flash = null;
      ctx.render();
    }

    function createInviteSubmit(ev) {
      ev.preventDefault();
      if (E.busy.createInvite) return;
      var f = E.inviteForm;
      var body = {
        role: f.role,
        seat_assigned: !!f.seat_assigned,
        require_approval: !!f.require_approval,
        expires_in_days: Math.min(90, Math.max(1, parseInt(f.expires_in_days, 10) || 7))
      };
      if (f.kind === 'email') {
        var email = String(f.email || '').trim().toLowerCase();
        if (!email || email.indexOf('@') < 1) {
          E.flash = t('err_bad_request');
          ctx.render();
          return;
        }
        body.email = email;
      } else {
        var max = parseInt(f.max_uses, 10);
        if (max > 0) body.max_uses = max;
      }
      E.busy.createInvite = true;
      E.flash = null;
      ctx.render();
      entApi().createInvite(E.org.id, body).then(function (res) {
        delete E.busy.createInvite;
        if (res && res.invite) E.invites = [res.invite].concat(E.invites || []);
        var baseHref = location.origin + location.pathname;
        var extra = (ctx.api() && ctx.api().mock) ? '&mock=enterprise' : '';
        E.createdInviteLink = baseHref + '?invite=' + encodeURIComponent(res.token) + extra;
        ctx.render();
      }, function (err) {
        delete E.busy.createInvite;
        handleErr(err, true);
      });
    }

    function revokeInviteAction(inv) {
      var key = 'inv:' + inv.id;
      E.busy[key] = true;
      ctx.render();
      entApi().revokeInvite(E.org.id, inv.id).then(function () {
        delete E.busy[key];
        E.invites = (E.invites || []).filter(function (x) { return x.id !== inv.id; });
        ctx.toast(t('inv_revoked_toast'));
        ctx.render();
      }, function (err) {
        delete E.busy[key];
        handleErr(err, true);
      });
    }

    function decideRequestAction(req, approve) {
      var key = 'req:' + req.id;
      E.busy[key] = true;
      E.flash = null;
      ctx.render();
      var promise = approve
        ? entApi().approveRequest(E.org.id, req.id, { role: req.requested_role, seat_assigned: req.requested_seat })
        : entApi().declineRequest(E.org.id, req.id);
      promise.then(function () {
        delete E.busy[key];
        E.requests = (E.requests || []).filter(function (x) { return x.id !== req.id; });
        ctx.toast(t(approve ? 'req_approved_toast' : 'req_declined_toast', { name: req.display_name }));
        if (approve) return loadSubtabData('members', { fresh: true });
        ctx.render();
      }, function (err) {
        delete E.busy[key];
        handleErr(err, true);
      });
    }

    /* Policy mutations */
    function savePolicyAction(ev) {
      if (ev) ev.preventDefault();
      if (!E.policyDraft || E.busy.policy) return;
      var p = E.policyDraft;
      var body = {
        zero_cloud: !!p.zero_cloud,
        allow_cloud_builds: !!p.allow_cloud_builds,
        allow_hosted_nodes: !!p.allow_hosted_nodes,
        allow_dictation: !!p.allow_dictation,
        allow_images: !!p.allow_images,
        allow_share_links: !!p.allow_share_links,
        allow_mobile_relay: !!p.allow_mobile_relay,
        allow_stats_sync: !!p.allow_stats_sync,
        allowed_agents: p.allowed_agents === null ? null : p.allowed_agents.slice(),
        agents_shown: AGENTS.map(function (a) { return a.id; }),
        max_worker_permission: p.max_worker_permission || 'unrestricted',
        require_worktree: !!p.require_worktree,
        min_app_version: p.min_app_version && String(p.min_app_version).trim() ? String(p.min_app_version).trim() : null
      };
      E.busy.policy = true;
      E.flash = null;
      ctx.render();
      entApi().putPolicy(E.org.id, body).then(function (saved) {
        delete E.busy.policy;
        E.org.policy = saved;
        E.policyDraft = Object.assign({}, saved);
        E.policyDirty = false;
        ctx.toast(t('pol_saved', { v: saved.policy_version }));
        ctx.render();
      }, function (err) {
        delete E.busy.policy;
        handleErr(err, true);
      });
    }

    /* Domains mutations */
    function addDomainSubmit(ev) {
      ev.preventDefault();
      var dom = String(E.domainInput || '').trim().toLowerCase();
      if (!dom || E.busy.addDomain) return;
      E.busy.addDomain = true;
      E.domainError = null;
      ctx.render();
      entApi().addDomain(E.org.id, dom).then(function (res) {
        delete E.busy.addDomain;
        var added = (res && res.domain && typeof res.domain === 'object') ? res.domain : res;
        E.domains = [added].concat(E.domains || []);
        E.domainInput = '';
        ctx.toast(t('dom_added_toast', { domain: added.domain || dom }));
        ctx.render();
      }, function (err) {
        delete E.busy.addDomain;
        if (ctx.gone && ctx.gone(err)) return;
        E.domainError = t(ctx.errorKey(err));
        ctx.render();
      });
    }

    function verifyDomainAction(d) {
      var key = 'domv:' + d.id;
      E.busy[key] = true;
      E.domainError = null;
      ctx.render();
      entApi().verifyDomain(E.org.id, d.id).then(function (res) {
        delete E.busy[key];
        var updated = (res && res.domain && typeof res.domain === 'object') ? res.domain : res;
        if (updated && updated.verified_at) {
          E.domains = (E.domains || []).map(function (x) { return x.id === d.id ? updated : x; });
          ctx.toast(t('dom_verified_toast', { domain: d.domain }));
        } else {
          E.domainError = t('dom_verify_fail', { domain: d.domain });
        }
        ctx.render();
      }, function (err) {
        delete E.busy[key];
        if (ctx.gone && ctx.gone(err)) return;
        E.domainError = t('dom_verify_fail', { domain: d.domain });
        ctx.render();
      });
    }

    function patchDomainToggle(d, field, value) {
      var key = 'domp:' + d.id;
      E.busy[key] = true;
      ctx.render();
      var body = {};
      body[field] = value;
      if (field === 'auto_join_seat') body.auto_assign_seat = value;
      entApi().updateDomain(E.org.id, d.id, body).then(function (res) {
        delete E.busy[key];
        var updated = (res && res.domain && typeof res.domain === 'object') ? res.domain : res;
        E.domains = (E.domains || []).map(function (x) { return x.id === d.id ? Object.assign({}, x, updated) : x; });
        ctx.toast(t('dom_updated_toast'));
        ctx.render();
      }, function (err) {
        delete E.busy[key];
        handleErr(err, true);
      });
    }

    function deleteDomainAction(d) {
      // Who came in by it is signed out: said before, when somebody can be.
      if (!d.verified_at || !(E.ssoConfig && E.ssoConfig.enabled)) return deleteDomain(d);
      ctx.dialog({
        title: t('dom_remove_confirm_t', { domain: d.domain }), text: t('dom_remove_confirm_d'),
        confirm: t('dom_remove_btn'), cancel: t('cancel'), danger: true
      }).then(function (yes) { if (yes) deleteDomain(d); });
    }

    function deleteDomain(d) {
      var key = 'domd:' + d.id;
      E.busy[key] = true;
      ctx.render();
      entApi().deleteDomain(E.org.id, d.id).then(function () {
        delete E.busy[key];
        E.domains = (E.domains || []).filter(function (x) { return x.id !== d.id; });
        ctx.toast(t('dom_deleted_toast', { domain: d.domain }));
        ctx.render();
      }, function (err) {
        delete E.busy[key];
        handleErr(err, true);
      });
    }

    /* SSO mutations */
    function saveSsoSubmit(ev) {
      ev.preventDefault();
      if (!E.ssoForm || E.busy.ssoSave) return;
      var f = E.ssoForm;
      var issuer = String(f.issuer || '').trim();
      var clientId = String(f.client_id || '').trim();
      if (!issuer || !clientId) {
        E.flash = t('err_bad_request');
        ctx.render();
        return;
      }
      var body = {
        issuer: issuer,
        issuer_url: issuer,
        client_id: clientId,
        scopes: String(f.scopes || 'openid email profile').trim(),
        enabled: !!f.enabled,
        enforced: !!f.enforced,
        jit_provisioning: !!f.jit_provisioning,
        jit_assign_seat: !!f.jit_assign_seat
      };
      if (String(f.client_secret || '').trim()) body.client_secret = String(f.client_secret).trim();
      // A secret is for the provider it was given for: another one asks for its own.
      var kept = E.ssoConfig;
      var moved = kept && (issuer.replace(/\/+$/, '') !== String(kept.issuer || '') || clientId !== kept.client_id);
      E.ssoSecretError = null;
      if (moved && !body.client_secret && kept.has_client_secret !== false) {
        E.ssoSecretError = t('sso_secret_again');
        ctx.focus('#sso-secret');
        ctx.render();
        return;
      }
      E.busy.ssoSave = true;
      E.flash = null;
      ctx.render();
      entApi().putSso(E.org.id, body).then(function (res) {
        delete E.busy.ssoSave;
        var saved = (res && res.sso) ? res.sso : res;
        E.ssoConfig = saved;
        E.org.sso = saved;
        syncSsoForm(saved);
        ctx.toast(t('sso_saved_toast'));
        ctx.render();
      }, function (err) {
        delete E.busy.ssoSave;
        if (err && err.code === 'wrong_state') {
          E.flash = t('sso_domain_first');
          loadSubtabData('security', { fresh: true });
          return;
        }
        handleErr(err, true);
      });
    }

    function testSsoAction() {
      if (!E.ssoForm || E.busy.ssoTest) return;
      var issuer = String(E.ssoForm.issuer || '').trim();
      E.busy.ssoTest = true;
      E.ssoTestResult = null;
      ctx.render();
      entApi().testSso(E.org.id, issuer ? { issuer: issuer, issuer_url: issuer } : {}).then(function (res) {
        delete E.busy.ssoTest;
        E.ssoTestResult = Object.assign({ ok: true }, res || {});
        ctx.render();
      }, function (err) {
        delete E.busy.ssoTest;
        if (ctx.gone && ctx.gone(err)) return;
        E.ssoTestResult = { ok: false, error: t(ctx.errorKey(err)) };
        ctx.render();
      });
    }

    function deleteSsoAction() {
      ctx.dialog({
        title: t('sso_remove_confirm_t'), text: t('sso_remove_confirm_d'),
        confirm: t('sso_remove_btn'), cancel: t('cancel'), danger: true
      }).then(function (yes) { if (yes) deleteSso(); });
    }

    function deleteSso() {
      E.busy.ssoDel = true;
      ctx.render();
      entApi().deleteSso(E.org.id).then(function () {
        delete E.busy.ssoDel;
        E.ssoConfig = null;
        E.org.sso = null;
        E.ssoTestResult = null;
        syncSsoForm(null);
        ctx.toast(t('sso_removed_toast'));
        ctx.render();
      }, function (err) {
        delete E.busy.ssoDel;
        handleErr(err, true);
      });
    }

    /* Billing mutations */
    function updateSeatsAction() {
      var org = E.org;
      var qty = parseInt(E.seatDraft, 10);
      if (!org || !(qty >= Math.max(3, org.seats_used || 0)) || E.busy.seats) return;
      if (org.seat_limit === 0) {
        var prod = org.credits_mode === 'pooled' ? 'enterprise_cloud_monthly' : 'enterprise_software_monthly';
        return startOrgCheckout({ product: prod, quantity: qty, org_id: org.id, 'return': 'account' });
      }
      E.busy.seats = true;
      E.flash = null;
      ctx.render();
      entApi().updateBillingSeats(org.id, qty).then(function (res) {
        delete E.busy.seats;
        if (res && typeof res.seat_limit === 'number') org.seat_limit = res.seat_limit;
        else org.seat_limit = qty;
        E.seatDraft = org.seat_limit;
        ctx.toast(t('bill_seats_updated', { n: ctx.num(org.seat_limit) }));
        ctx.render();
      }, function (err) {
        delete E.busy.seats;
        handleErr(err, true);
      });
    }

    function switchCreditsModeAction(targetMode) {
      var org = E.org;
      if (!org || E.busy.mode) return;
      if (org.seat_limit === 0) {
        var prod = targetMode === 'pooled' ? 'enterprise_cloud_monthly' : 'enterprise_software_monthly';
        return startOrgCheckout({ product: prod, quantity: Math.max(3, E.seatDraft || 5), org_id: org.id, 'return': 'account' });
      }
      if (org.credits_mode === targetMode) return;
      E.busy.mode = true;
      E.flash = null;
      ctx.render();
      entApi().updateBillingMode(org.id, targetMode).then(function (res) {
        delete E.busy.mode;
        org.credits_mode = (res && res.credits_mode) || targetMode;
        ctx.toast(t('bill_mode_updated'));
        loadOrgDetails(org.id, { quiet: true });
      }, function (err) {
        delete E.busy.mode;
        handleErr(err, true);
      });
    }

    function saveDefaultCapAction(ev) {
      ev.preventDefault();
      var org = E.org;
      if (!org || E.busy.defaultCap) return;
      var raw = String(E.defaultCapDraft || '').trim();
      var val = raw === '' ? null : Number(raw);
      if (val !== null && (isNaN(val) || val < 0)) {
        E.flash = t('err_bad_request');
        ctx.render();
        return;
      }
      E.busy.defaultCap = true;
      E.flash = null;
      ctx.render();
      entApi().updateOrg(org.id, { default_member_credit_cap: val }).then(function (updated) {
        delete E.busy.defaultCap;
        E.org = updated;
        syncDraftsFromOrg(updated);
        ctx.toast(t('bill_cap_saved'));
        ctx.render();
      }, function (err) {
        delete E.busy.defaultCap;
        handleErr(err, true);
      });
    }

    function startOrgCheckout(body) {
      var key = 'checkout:' + body.product;
      if (E.busy[key]) return;
      E.busy[key] = true;
      E.flash = null;
      ctx.render();
      entApi().orgCheckout(body).then(function (res) {
        delete E.busy[key];
        ctx.render();
        ctx.go(res.url);
      }, function (err) {
        delete E.busy[key];
        handleErr(err, true);
      });
    }

    function openOrgBillingPortal() {
      if (!E.org || E.busy.orgPortal) return;
      E.busy.orgPortal = true;
      E.flash = null;
      ctx.render();
      entApi().orgBillingPortal(E.org.id).then(function (res) {
        delete E.busy.orgPortal;
        ctx.render();
        ctx.go(res.url);
      }, function (err) {
        delete E.busy.orgPortal;
        handleErr(err, true);
      });
    }

    function setOrgPaygAction(body, toastKey) {
      if (!E.org || E.busy.orgPayg) return;
      E.busy.orgPayg = true;
      E.orgPaygError = null;
      ctx.render();
      entApi().setOrgPayg(E.org.id, body).then(function (res) {
        delete E.busy.orgPayg;
        if (E.org && res && res.payg) E.org.payg = res.payg;
        E.orgPaygCustom = false;
        ctx.toast(t(toastKey, { limit: res && res.payg && res.payg.limit ? formatEurCents(res.payg.limit.amount) : '' }));
        ctx.render();
      }, function (err) {
        delete E.busy.orgPayg;
        if (err && err.code === 'payg_checkout_needed') {
          return startOrgCheckout({ product: 'payg', org_id: E.org.id, payg_limit: body.limit, 'return': 'account' });
        }
        if (ctx.gone && ctx.gone(err)) return;
        E.orgPaygError = t(ctx.errorKey(err));
        ctx.render();
      });
    }

    /* Audit Log */
    function auditFilterParams(beforeId) {
      var q = { limit: 50 };
      if (beforeId) q.before_id = beforeId;
      if (E.audit.action) q.action = E.audit.action;
      if (E.audit.since) {
        var s = Date.parse(E.audit.since + 'T00:00:00Z');
        if (!isNaN(s)) q.since = s;
      }
      if (E.audit.until) {
        var u = Date.parse(E.audit.until + 'T23:59:59.999Z');
        if (!isNaN(u)) q.until = u;
      }
      return q;
    }

    function loadAudit(fresh) {
      if (!E.org || E.audit.loading) return Promise.resolve();
      if (fresh) {
        E.audit.entries = [];
        E.audit.next = null;
      }
      E.audit.loading = true;
      ctx.render();
      return entApi().listAudit(E.org.id, auditFilterParams(fresh ? null : E.audit.next)).then(function (res) {
        E.audit.entries = E.audit.entries.concat((res && res.entries) || []);
        E.audit.next = (res && res.next_before_id) || null;
        E.audit.loading = false;
        E.audit.loaded = true;
        ctx.render();
      }, function (err) {
        E.audit.loading = false;
        handleErr(err, true);
      });
    }

    function exportAuditAction(format) {
      if (!E.org || E.busy['exp:' + format]) return;
      E.busy['exp:' + format] = true;
      ctx.render();
      var q = auditFilterParams(null);
      delete q.limit;
      q.format = format;
      entApi().exportAudit(E.org.id, q).then(function (res) {
        delete E.busy['exp:' + format];
        downloadBlob(res.blob, res.filename);
        ctx.toast(t('aud_exported', { format: format.toUpperCase() }));
        ctx.render();
      }, function (err) {
        delete E.busy['exp:' + format];
        handleErr(err, true);
      });
    }

    /* ── 4. Sub-view renderers ───────────────────────────────── */

    function toggleSwitch(id, checked, busy, disabled, ariaLabel, onclick) {
      return h('button.switch', {
        id: id || null,
        type: 'button',
        role: 'switch',
        'aria-checked': String(!!checked),
        'aria-label': ariaLabel || null,
        'aria-busy': busy ? 'true' : null,
        disabled: disabled ? true : null,
        onclick: (busy || disabled) ? null : onclick
      }, h('i'));
    }

    function orgStatusPill(status) {
      var tone = status === 'active' ? 'ok' : status === 'past_due' ? 'waiting' : 'danger';
      return h('span.pill.pill--' + tone, t('org_st_' + (status || 'active')));
    }

    /* Top header bar with Org switcher & Create CTA */
    function topBar(org) {
      var orgs = E.orgs || [];
      return h('div.ent-bar',
        h('div.ent-bar__left',
          h('span.ent-org-mark', { 'aria-hidden': 'true' }, ctx.initialsOf(org.name)),
          h('div.ent-org-id',
            h('div.ent-org-id__row',
              orgs.length > 1
                ? h('div.ent-switcher',
                  h('label.sr-only', { 'for': 'ent-org-select' }, t('ent_switch_label')),
                  h('select#ent-org-select', {
                    onchange: function (ev) { selectOrg(ev.target.value); }
                  }, orgs.map(function (o) {
                    return h('option', { value: o.id, selected: o.id === org.id ? true : null }, o.name + ' (' + roleLabel(o.role) + ')');
                  }))
                )
                : h('h2.ent-org-id__name', org.name),
              orgStatusPill(org.status),
              h('span.chip', roleLabel(org.my_role))
            ),
            h('p.ent-org-id__slug', '@' + org.slug)
          )
        ),
        h('div.ent-bar__right',
          ctx.button(t('ent_create_btn'), {
            small: true, onclick: function () { E.modal = 'create'; E.flash = null; ctx.render(); }
          })
        )
      );
    }

    /* Sub-navigation rail */
    function subNav(org) {
      var tabs = allowedSubtabs(org);
      if (!tabs.length) return null;
      var pendingReqs = (E.requests || []).filter(function (r) { return r.status === 'pending'; }).length;
      return h('div.ent-subnav', { role: 'tablist', 'aria-label': t('nav_org') },
        tabs.map(function (id) {
          return h('button.ent-subnav__btn', {
            type: 'button',
            role: 'tab',
            'aria-selected': String(E.subtab === id),
            onclick: function () { setSubtab(id); }
          },
            t('sub_' + id),
            id === 'members' && pendingReqs > 0 ? h('span.ent-subnav__badge', String(pendingReqs)) : null
          );
        })
      );
    }

    /* Member-only read-only view */
    function memberReadOnlyView(org) {
      var p = org.policy || {};
      return h('div.ent-grid',
        h('section.panel',
          h('div.panel__head',
            h('h3.panel__title', t('ent_member_title')),
            h('span.pill.' + (org.my_seat_assigned ? 'pill--ok' : 'pill--muted'),
              t(org.my_seat_assigned ? 'ent_member_seat_on' : 'ent_member_seat_off'))
          ),
          h('p.panel__fine', t(org.my_seat_assigned ? 'ent_member_seat_hint' : 'ent_member_noseat_hint', { org: org.name })),
          h('div.ent-pills',
            h('span.chip', org.credits_mode === 'pooled' ? t('plan_enterprise_pooled') : t('plan_enterprise_sw')),
            p.zero_cloud ? h('span.pill.pill--yours', t('ov_pill_zc_on')) : null,
            org.sso && org.sso.enforced ? h('span.pill.pill--ok', t('ov_pill_sso_enforced')) : null
          ),
          h('div.ent-quick',
            ctx.button(t('ent_leave_org'), { small: true, cls: 'btn--quiet', busy: E.busy.leave, onclick: leaveOrgSelf })
          )
        ),
        readOnlyPoliciesCard(org)
      );
    }

    function readOnlyPoliciesCard(org) {
      var p = org.policy || {};
      var agents = p.allowed_agents === null || p.allowed_agents === undefined
        ? t('pol_agents_all')
        : p.allowed_agents.map(function (id) {
          var found = AGENTS.filter(function (a) { return a.id === id; })[0];
          return found ? found.name : id;
        }).join(', ');
      return h('section.panel',
        h('div.panel__head',
          h('h3.panel__title', t('ent_active_policies')),
          h('span.panel__aside', t('ent_policy_version', { v: p.policy_version || 1 }))
        ),
        h('div.ent-list',
          h('div.ent-row',
            h('div.ent-row__text', h('p.ent-row__title', t('pol_zero_cloud'))),
            h('span.pill.' + (p.zero_cloud ? 'pill--yours' : 'pill--muted'), p.zero_cloud ? 'ON' : 'OFF')
          ),
          h('div.ent-row',
            h('div.ent-row__text', h('p.ent-row__title', t('pol_agents_title'))),
            h('span.panel__aside', agents || '—')
          ),
          h('div.ent-row',
            h('div.ent-row__text', h('p.ent-row__title', t('pol_perm_title'))),
            h('span.chip', p.max_worker_permission === 'ask_only' ? t('pol_perm_ask_only') : t('pol_perm_unrestricted'))
          ),
          h('div.ent-row',
            h('div.ent-row__text', h('p.ent-row__title', t('pol_worktree'))),
            h('span.pill.' + (p.require_worktree ? 'pill--ok' : 'pill--muted'), p.require_worktree ? 'ON' : 'OFF')
          ),
          p.min_app_version ? h('div.ent-row',
            h('div.ent-row__text', h('p.ent-row__title', t('pol_min_ver'))),
            h('code', '≥ ' + p.min_app_version)
          ) : null
        )
      );
    }

    /* 1. Overview sub-view */
    function viewOverview(org) {
      var used = org.seats_used || 0;
      var limit = org.seat_limit || 0;
      var pct = limit > 0 ? Math.min(100, Math.round(used / limit * 100)) : 0;
      var u = E.usage;
      var in14 = (u && u.inactive_seats_14d) || 0;
      var in30 = (u && u.inactive_seats_30d) || 0;
      var p = org.policy || {};
      var verifiedDomains = (E.domains || []).filter(function (d) { return !!d.verified_at; }).length;
      var ssoPill = org.sso && org.sso.enabled
        ? h('span.pill.pill--ok', t(org.sso.enforced ? 'ov_pill_sso_enforced' : 'ov_pill_sso_on'))
        : h('span.pill.pill--muted', t('ov_pill_sso_off'));

      var meterTone = pct >= 100 ? ' ent-meter--danger' : pct >= 85 ? ' ent-meter--warn' : '';
      var f = E.orgForm || { name: org.name, slug: org.slug, billing_email: org.billing_email || '', po_number: org.po_number || '' };

      return h('div.ent-grid',
        /* Seat utilization card */
        h('section.panel',
          h('div.panel__head',
            h('h3.panel__title', t('ov_seats_title')),
            h('span.panel__aside', t('ov_seats_count', { used: ctx.num(used), limit: ctx.num(limit) }))
          ),
          h('p.ent-kpi__value', { style: 'margin-top:12px' }, ctx.num(used) + ' / ' + ctx.num(limit)),
          h('div.ent-meter' + meterTone, { 'aria-hidden': 'true' }, h('i', { style: 'width:' + pct + '%' })),
          h('div.ent-pills',
            limit === 0
              ? h('span.pill.pill--waiting', t('ov_seats_none'))
              : used >= limit
                ? h('span.pill.pill--danger', t('ov_seats_full'))
                : h('span.pill.pill--ok', t('ov_seats_avail', { n: ctx.num(limit - used) })),
            in14 > 0 ? h('span.pill.pill--waiting', t('ov_inactive_14', { n: ctx.num(in14) })) : null,
            in30 > 0 ? h('span.pill.pill--danger', t('ov_inactive_30', { n: ctx.num(in30) })) : null
          )
        ),

        /* Plan & Credits mode card */
        h('section.panel',
          h('div.panel__head',
            h('h3.panel__title', t('ov_plan_title')),
            h('span.chip', org.billing_mode === 'invoice' ? t('bill_contract_title') : 'Stripe')
          ),
          h('p.ent-kpi__value', { style: 'margin-top:12px;font-size:22px' },
            t(org.credits_mode === 'pooled' ? 'ov_mode_pooled' : 'ov_mode_sw')),
          h('p.ent-kpi__sub', { style: 'margin-top:6px' },
            t(org.credits_mode === 'pooled' ? 'ov_mode_pooled_desc' : 'ov_mode_sw_desc')),
          org.credits_mode === 'pooled' && u ? h('div.ent-pills',
            h('span.pill.pill--ok', t('ov_pool_left', { left: ctx.num(u.pool_allowance_left), total: ctx.num(u.pool_allowance_total) })),
            u.pool_purchased_left > 0 ? h('span.chip', t('ov_pool_purchased', { n: ctx.num(u.pool_purchased_left) })) : null
          ) : null
        ),

        /* Security posture & Quick actions */
        h('section.panel.ent-span-2',
          h('div.panel__head',
            h('h3.panel__title', t('ov_posture_title')),
            h('span.panel__aside', t('ent_policy_version', { v: p.policy_version || 1 }))
          ),
          h('div.ent-pills',
            h('span.pill.' + (p.zero_cloud ? 'pill--yours' : 'pill--muted'), t(p.zero_cloud ? 'ov_pill_zc_on' : 'ov_pill_zc_off')),
            ssoPill,
            isAdmin(org) ? h('span.pill.' + (verifiedDomains > 0 ? 'pill--ok' : 'pill--muted'), t('ov_pill_domains', { n: ctx.num(verifiedDomains) })) : null,
            p.require_worktree ? h('span.pill.pill--ok', t('ov_pill_worktree')) : null,
            p.max_worker_permission === 'ask_only' ? h('span.pill.pill--waiting', t('ov_pill_askonly')) : null
          ),
          h('div.ent-quick',
            isAdmin(org) ? ctx.button(t('ov_act_invite'), { primary: true, small: true, onclick: function () { setSubtab('members'); openInviteModal(); } }) : null,
            isAdmin(org) ? ctx.button(t('ov_act_sso'), { small: true, onclick: function () { setSubtab('security'); } }) : null,
            canBilling(org) ? ctx.button(t('ov_act_seats'), { small: true, onclick: function () { setSubtab('billing'); } }) : null,
            isAdmin(org) ? ctx.button(t('ov_act_audit'), { small: true, onclick: function () { setSubtab('audit'); } }) : null
          )
        ),

        /* Organization settings (Admin/Billing/Owner) */
        h('section.panel.ent-span-2',
          h('div.panel__head', h('h3.panel__title', t('ov_settings_title'))),
          h('form.ent-form', { onsubmit: saveOrgSettings },
            h('div.ent-fields',
              h('div.ent-field',
                h('label', { 'for': 'ov-org-name' }, t('ov_name')),
                h('input#ov-org-name', {
                  type: 'text', maxlength: 80, value: f.name, disabled: !isAdmin(org) ? true : null,
                  oninput: function (ev) { f.name = ev.target.value; }
                })
              ),
              h('div.ent-field',
                h('label', { 'for': 'ov-org-slug' }, t('ov_slug')),
                h('input#ov-org-slug', {
                  type: 'text', maxlength: 48, value: f.slug, disabled: !isAdmin(org) ? true : null,
                  oninput: function (ev) { f.slug = ev.target.value; }
                })
              ),
              h('div.ent-field',
                h('label', { 'for': 'ov-org-bemail' }, t('ov_billing_email')),
                h('input#ov-org-bemail', {
                  type: 'email', maxlength: 254, value: f.billing_email, placeholder: 'billing@acme.com',
                  oninput: function (ev) { f.billing_email = ev.target.value; }
                })
              ),
              h('div.ent-field',
                h('label', { 'for': 'ov-org-po' }, t('ov_po_number')),
                h('input#ov-org-po', {
                  type: 'text', maxlength: 80, value: f.po_number, placeholder: 'PO-2026-0042',
                  oninput: function (ev) { f.po_number = ev.target.value; }
                })
              )
            ),
            h('div.ent-form__acts',
              ctx.button(t('ov_save_org'), { primary: true, small: true, submit: true, busy: E.busy.orgSave })
            )
          )
        ),

        /* Owner Danger Zone */
        isOwner(org) ? h('section.panel.ent-danger.ent-span-2',
          h('div.panel__head', h('h3.panel__title', t('ov_danger_title'))),
          h('p.panel__fine', { style: 'margin-top:8px' }, t('ov_danger_desc')),
          h('div.ent-quick',
            ctx.button(t('ov_transfer_btn'), {
              small: true, onclick: function () {
                E.modal = 'transfer';
                E.flash = null;
                E.transferTarget = '';
                if (!E.members) entApi().listMembers(org.id).then(function (r) { E.members = (r && r.members) || []; ctx.render(); });
                ctx.render();
              }
            }),
            ctx.button(t('ov_delete_btn'), {
              small: true, cls: 'btn--danger', onclick: function () {
                E.modal = 'delete';
                E.flash = null;
                E.deleteConfirmSlug = '';
                ctx.render();
              }
            })
          )
        ) : null
      );
    }

    /* 2. Members & Seats sub-view */
    function viewMembers(org) {
      var list = E.members || [];
      var q = String(E.memberSearch || '').trim().toLowerCase();
      var rf = E.memberRoleFilter;
      var filtered = list.filter(function (m) {
        if (rf !== 'all' && m.role !== rf) return false;
        if (q) {
          var hay = ((m.display_name || '') + ' ' + (m.email || '')).toLowerCase();
          if (hay.indexOf(q) < 0) return false;
        }
        return true;
      });
      var me = ctx.state.summary && ctx.state.summary.account;
      var remaining = Math.max(0, (org.seat_limit || 0) - (org.seats_used || 0));
      var ownerCount = list.filter(function (m) { return m.role === 'owner' && m.status === 'active'; }).length;
      var pooled = org.credits_mode === 'pooled';
      var activeInvites = (E.invites || []).filter(function (i) { return !i.revoked_at; });
      var pendingReqs = (E.requests || []).filter(function (r) { return r.status === 'pending'; });

      return h('div.acct-stack',
        /* Members table panel */
        h('section.panel',
          h('div.panel__head',
            h('h3.panel__title', t('mem_title') + ' · ' + ctx.num(list.length)),
            h('span.panel__aside', t('mem_remaining', { left: ctx.num(remaining), limit: ctx.num(org.seat_limit || 0) }))
          ),
          h('div.ent-toolbar',
            h('div.ent-toolbar__filters',
              h('input.ent-search#ent-mem-search', {
                type: 'text', placeholder: t('mem_search_ph'), value: E.memberSearch,
                oninput: function (ev) { E.memberSearch = ev.target.value; ctx.render(); }
              }),
              h('select.ent-select#ent-mem-role', {
                onchange: function (ev) { E.memberRoleFilter = ev.target.value; ctx.render(); }
              },
                h('option', { value: 'all', selected: rf === 'all' ? true : null }, t('mem_filter_all')),
                ['owner', 'admin', 'billing', 'member'].map(function (r) {
                  return h('option', { value: r, selected: rf === r ? true : null }, roleLabel(r));
                })
              )
            ),
            ctx.button(t('mem_invite_btn'), { primary: true, small: true, onclick: openInviteModal })
          ),
          !E.members
            ? h('div.ledger-wait', h('span.spinner', { 'aria-hidden': 'true' }))
            : !filtered.length
              ? h('p.ledger-empty', t('mem_empty'))
              : h('div.ent-table-wrap',
                h('table.ent-table',
                  h('thead', h('tr',
                    h('th', t('mem_col_member')),
                    h('th', t('mem_col_role')),
                    h('th', t('mem_col_seat')),
                    pooled ? h('th', t('mem_col_cap')) : null,
                    h('th', t('mem_col_seen')),
                    h('th.num', t('mem_col_actions'))
                  )),
                  h('tbody', filtered.map(function (m) {
                    var isSelf = me && m.account_id === me.id;
                    var isTargetOwner = m.role === 'owner';
                    var lockedByAdmin = !isOwner(org) && isTargetOwner;
                    var isLastOwner = isTargetOwner && ownerCount <= 1;
                    var busy = !!E.busy['mem:' + m.account_id];
                    var capVal = E.capDrafts[m.account_id] !== undefined
                      ? E.capDrafts[m.account_id]
                      : (m.monthly_credit_cap !== null && m.monthly_credit_cap !== undefined ? String(m.monthly_credit_cap) : '');
                    var avatar = m.avatar_url && /^https:\/\//.test(m.avatar_url)
                      ? h('img.avatar', { src: m.avatar_url, alt: '', width: 34, height: 34, referrerpolicy: 'no-referrer' })
                      : h('span.avatar.avatar--initials', { 'aria-hidden': 'true' }, ctx.initialsOf(m.display_name || m.email));

                    return h('tr',
                      h('td', h('div.ent-member',
                        avatar,
                        h('div',
                          h('p.ent-member__name',
                            m.display_name || m.email || m.account_id,
                            isSelf ? h('span.chip', t('mem_you')) : null,
                            m.status === 'suspended' ? h('span.pill.pill--danger', t('mem_st_suspended')) : null
                          ),
                          m.email ? h('p.ent-member__email', m.email) : null
                        )
                      )),
                      h('td',
                        h('select.ent-select.ent-select--sm', {
                          disabled: (busy || lockedByAdmin || isLastOwner) ? true : null,
                          'aria-label': t('mem_col_role'),
                          onchange: function (ev) {
                            var nextRole = ev.target.value;
                            updateMemberField(m, { role: nextRole }, t('mem_role_toast', { name: m.display_name, role: roleLabel(nextRole) }));
                          }
                        }, ['owner', 'admin', 'billing', 'member'].map(function (r) {
                          if (!isOwner(org) && r === 'owner' && m.role !== 'owner') return null;
                          return h('option', { value: r, selected: m.role === r ? true : null }, roleLabel(r));
                        }))
                      ),
                      h('td',
                        toggleSwitch(null, m.seat_assigned, busy, lockedByAdmin || m.status !== 'active',
                          t('mem_col_seat') + ' ' + (m.display_name || ''),
                          function () {
                            var next = !m.seat_assigned;
                            updateMemberField(m, { seat_assigned: next },
                              t(next ? 'mem_seat_assigned_toast' : 'mem_seat_revoked_toast', { name: m.display_name }));
                          }
                        )
                      ),
                      pooled ? h('td',
                        h('form.ent-cap-form', {
                          onsubmit: function (ev) {
                            ev.preventDefault();
                            var raw = String(capVal).trim();
                            var val = raw === '' ? null : Number(raw);
                            if (val !== null && (isNaN(val) || val < 0)) return;
                            delete E.capDrafts[m.account_id];
                            updateMemberField(m, { monthly_credit_cap: val }, t('mem_cap_toast', { name: m.display_name }));
                          }
                        },
                          h('input.ent-cap-input', {
                            type: 'number', min: 0, step: 100,
                            disabled: (busy || lockedByAdmin) ? true : null,
                            placeholder: org.default_member_credit_cap ? t('mem_cap_default', { n: ctx.num(org.default_member_credit_cap) }) : t('mem_cap_none'),
                            value: capVal,
                            oninput: function (ev) { E.capDrafts[m.account_id] = ev.target.value; }
                          }),
                          !lockedByAdmin ? ctx.button(t('mem_cap_save'), { small: true, submit: true, busy: busy }) : null
                        )
                      ) : null,
                      h('td', m.last_seen_at ? ctx.ago(m.last_seen_at) : t('mem_never_seen')),
                      h('td.num', h('div.ent-acts',
                        ctx.button(t('mem_devices_btn', { n: ctx.num(m.device_count || 0) }), {
                          small: true, onclick: function () { openDevicesDrawer(m); }
                        }),
                        !lockedByAdmin && !isLastOwner && !isSelf ? ctx.button(t('mem_remove_btn'), {
                          small: true, quiet: true, onclick: function () { removeMemberAction(m); }
                        }) : null
                      ))
                    );
                  }))
                )
              )
        ),

        /* Pending Join Requests */
        h('section.panel',
          h('div.panel__head',
            h('h3.panel__title', t('req_title') + (pendingReqs.length ? ' · ' + ctx.num(pendingReqs.length) : ''))
          ),
          !pendingReqs.length
            ? h('p.ledger-empty', t('req_empty'))
            : h('div.ent-list', pendingReqs.map(function (req) {
              var busy = !!E.busy['req:' + req.id];
              return h('div.ent-row',
                h('div.ent-row__text',
                  h('p.ent-row__title', req.display_name, req.email ? ' · ' + req.email : ''),
                  h('p.ent-row__desc', [
                    t('inv_role_badge', { role: roleLabel(req.requested_role) }),
                    t(req.requested_seat ? 'inv_seat_yes' : 'inv_seat_no'),
                    req.note ? '“' + req.note + '”' : null,
                    ctx.ago(req.created_at)
                  ].filter(Boolean).join(' · '))
                ),
                h('div.ent-acts',
                  ctx.button(t('req_approve'), { primary: true, small: true, busy: busy, onclick: function () { decideRequestAction(req, true); } }),
                  ctx.button(t('req_decline'), { small: true, quiet: true, busy: busy, onclick: function () { decideRequestAction(req, false); } })
                )
              );
            }))
        ),

        /* Pending Invites */
        h('section.panel',
          h('div.panel__head',
            h('h3.panel__title', t('inv_pending_title') + (activeInvites.length ? ' · ' + ctx.num(activeInvites.length) : ''))
          ),
          !activeInvites.length
            ? h('p.ledger-empty', t('inv_pending_empty'))
            : h('div.ent-list', activeInvites.map(function (inv) {
              var busy = !!E.busy['inv:' + inv.id];
              var usesText = inv.max_uses
                ? t('inv_uses', { uses: ctx.num(inv.uses || 0), max: ctx.num(inv.max_uses) })
                : t('inv_uses_unlim', { uses: ctx.num(inv.uses || 0) });
              return h('div.ent-row',
                h('div.ent-row__text',
                  h('p.ent-row__title', inv.email || t('inv_reusable_label')),
                  h('p.ent-row__desc', [
                    roleLabel(inv.role),
                    t(inv.seat_assigned ? 'inv_seat_yes' : 'inv_seat_no'),
                    inv.require_approval ? t('inv_approval_yes') : null,
                    !inv.email ? usesText : null,
                    t('inv_expires', { date: ctx.shortDate(inv.expires_at) })
                  ].filter(Boolean).join(' · '))
                ),
                ctx.button(t('inv_revoke'), { small: true, quiet: true, busy: busy, onclick: function () { revokeInviteAction(inv); } })
              );
            }))
        )
      );
    }

    /* 3. Security & Policies sub-view */
    function viewSecurity(org) {
      var p = E.policyDraft || org.policy || {};
      var zc = !!p.zero_cloud;
      var allowed = p.allowed_agents; // null = all, or string[]
      var allowedCount = allowed === null || allowed === undefined ? AGENTS.length : allowed.length;
      var domains = E.domains || [];
      var proven = domains.some(function (d) { return !!d.verified_at; });
      var sf = E.ssoForm || {
        preset: 'okta', issuer: '', client_id: '', client_secret: '',
        scopes: 'openid email profile', enabled: false, enforced: false, jit_provisioning: true, jit_assign_seat: false
      };
      var presetMeta = SSO_PRESETS.filter(function (x) { return x.id === sf.preset; })[0] || SSO_PRESETS[3];

      function markPolicy(patch) {
        Object.assign(E.policyDraft, patch);
        E.policyDirty = true;
        ctx.render();
      }

      function toggleAgent(agentId) {
        var cur = p.allowed_agents === null || p.allowed_agents === undefined
          ? AGENTS.map(function (a) { return a.id; })
          : p.allowed_agents.slice();
        var idx = cur.indexOf(agentId);
        if (idx >= 0) cur.splice(idx, 1);
        else cur.push(agentId);
        if (cur.length === AGENTS.length) cur = null;
        markPolicy({ allowed_agents: cur });
      }

      return h('div.acct-stack',
        /* Signed Policy Panel */
        h('section.panel',
          h('div.panel__head',
            h('h3.panel__title', t('pol_title')),
            h('span.panel__aside', t('ent_policy_version', { v: p.policy_version || 1 }))
          ),
          h('p.panel__fine', { style: 'margin-top:6px' }, t('pol_lede')),

          /* Zero-Cloud + individual cloud services */
          h('div.ent-list',
            h('div.ent-row.ent-row--hero',
              h('div.ent-row__text',
                h('p.ent-row__title', t('pol_zero_cloud')),
                h('p.ent-row__desc', t('pol_zero_cloud_desc'))
              ),
              toggleSwitch('pol-zero-cloud', zc, false, false, t('pol_zero_cloud'), function () {
                markPolicy({ zero_cloud: !zc });
              })
            ),
            SERVICE_TOGGLES.map(function (srv) {
              var on = !zc && !!p[srv.key];
              return h('div.ent-row' + (zc ? '.ent-row--disabled' : ''),
                h('div.ent-row__text',
                  h('p.ent-row__title', t('pol_srv_' + srv.key)),
                  h('p.ent-row__desc', t('pol_srv_' + srv.key + '_d'))
                ),
                toggleSwitch('pol-' + srv.key, on, false, zc, t('pol_srv_' + srv.key), function () {
                  var patch = {};
                  patch[srv.key] = !p[srv.key];
                  markPolicy(patch);
                })
              );
            })
          ),

          /* Allowed AI Agents */
          h('div', { style: 'margin-top:22px' },
            h('div.panel__head',
              h('h4.panel__title', { style: 'font-size:15px' }, t('pol_agents_title')),
              h('span.panel__aside', allowed === null || allowed === undefined ? t('pol_agents_all') : t('pol_agents_some', { n: allowedCount, all: AGENTS.length }))
            ),
            h('p.ent-row__desc', { style: 'margin-top:4px' }, t('pol_agents_desc')),
            h('div.ent-agents', AGENTS.map(function (a) {
              var checked = allowed === null || allowed === undefined || allowed.indexOf(a.id) >= 0;
              return h('label.ent-agent' + (checked ? '.is-checked' : ''),
                h('input', {
                  type: 'checkbox', checked: checked ? true : null,
                  onchange: function () { toggleAgent(a.id); }
                }),
                h('span', h('span.ent-agent__name', a.name), h('span.ent-agent__id', a.id))
              );
            }))
          ),

          /* Worker Permission Cap + Worktree + Min Version */
          h('div.ent-list', { style: 'margin-top:20px' },
            h('div.ent-row',
              h('div.ent-row__text',
                h('p.ent-row__title', t('pol_perm_title')),
                h('p.ent-row__desc', t('pol_perm_desc'))
              ),
              h('div.ent-seg', { role: 'group', 'aria-label': t('pol_perm_title') },
                h('button.ent-seg__btn', {
                  type: 'button', 'aria-pressed': String(p.max_worker_permission !== 'ask_only'),
                  onclick: function () { markPolicy({ max_worker_permission: 'unrestricted' }); }
                }, t('pol_perm_unrestricted')),
                h('button.ent-seg__btn', {
                  type: 'button', 'aria-pressed': String(p.max_worker_permission === 'ask_only'),
                  onclick: function () { markPolicy({ max_worker_permission: 'ask_only' }); }
                }, t('pol_perm_ask_only'))
              )
            ),
            h('div.ent-row',
              h('div.ent-row__text',
                h('p.ent-row__title', t('pol_worktree')),
                h('p.ent-row__desc', t('pol_worktree_desc'))
              ),
              toggleSwitch('pol-worktree', !!p.require_worktree, false, false, t('pol_worktree'), function () {
                markPolicy({ require_worktree: !p.require_worktree });
              })
            ),
            h('div.ent-row',
              h('div.ent-row__text',
                h('label.ent-row__title', { 'for': 'pol-min-ver' }, t('pol_min_ver')),
                h('p.ent-row__desc', t('pol_min_ver_hint'))
              ),
              h('div.ent-field', { style: 'width:180px' },
                h('input#pol-min-ver', {
                  type: 'text', placeholder: t('pol_min_ver_ph'),
                  value: p.min_app_version || '',
                  oninput: function (ev) { markPolicy({ min_app_version: ev.target.value }); }
                })
              )
            )
          ),

          h('div.ent-form__acts', { style: 'margin-top:16px' },
            ctx.button(t('pol_save'), { primary: true, busy: E.busy.policy, onclick: savePolicyAction }),
            E.policyDirty ? h('span.pill.pill--waiting', t('pol_unsaved')) : null
          )
        ),

        /* Verified Domains Panel */
        h('section.panel',
          h('div.panel__head',
            h('h3.panel__title', t('dom_title')),
            h('span.panel__aside', t('ov_pill_domains', { n: ctx.num(domains.filter(function (d) { return !!d.verified_at; }).length) }))
          ),
          h('p.panel__fine', { style: 'margin-top:6px' }, t('dom_lede')),
          h('form.ent-form', { onsubmit: addDomainSubmit },
            h('div.ent-toolbar',
              h('input.ent-search#dom-input', {
                type: 'text', placeholder: t('dom_add_ph'), value: E.domainInput,
                oninput: function (ev) { E.domainInput = ev.target.value; }
              }),
              ctx.button(t('dom_add_btn'), { primary: true, small: true, submit: true, busy: E.busy.addDomain })
            ),
            E.domainError ? h('p.sso-box__error', { role: 'alert' }, E.domainError) : null
          ),
          !domains.length
            ? h('p.ledger-empty', t('dom_empty'))
            : h('div.acct-stack', { style: 'margin-top:14px;gap:12px' }, domains.map(function (d) {
              var verified = !!d.verified_at;
              var host = '_hangar-verify.' + d.domain;
              var val = d.verification_token && d.verification_token.indexOf('hangar-verify=') === 0
                ? d.verification_token : 'hangar-verify=' + (d.verification_token || '');
              var autoSeat = d.auto_join_seat !== undefined ? !!d.auto_join_seat : !!d.auto_assign_seat;
              var busyV = !!E.busy['domv:' + d.id];
              var busyP = !!E.busy['domp:' + d.id];
              return h('div.ent-domain',
                h('div.ent-domain__top',
                  h('div.ent-domain__name',
                    d.domain,
                    h('span.pill.' + (verified ? 'pill--ok' : 'pill--waiting'), t(verified ? 'dom_verified' : 'dom_pending'))
                  ),
                  h('div.ent-acts',
                    !verified ? ctx.button(t('dom_verify_btn'), { id: 'dom-' + d.id, primary: true, small: true, busy: busyV, onclick: function () { verifyDomainAction(d); } }) : null,
                    ctx.button(t('dom_remove_btn'), { small: true, quiet: true, busy: E.busy['domd:' + d.id], onclick: function () { deleteDomainAction(d); } })
                  )
                ),
                !verified ? h('div.ent-dns',
                  h('div.ent-dns__row',
                    h('span.ent-dns__label', t('dom_txt_host')),
                    h('code.ent-dns__code', host),
                    ctx.button(t('copy'), { small: true, onclick: function () { copyText(host).then(function () { ctx.toast(t('dom_copied_toast')); }); } })
                  ),
                  h('div.ent-dns__row',
                    h('span.ent-dns__label', t('dom_txt_val')),
                    h('code.ent-dns__code', val),
                    ctx.button(t('copy'), { small: true, onclick: function () { copyText(val).then(function () { ctx.toast(t('dom_copied_toast')); }); } })
                  )
                ) : null,
                h('div.ent-domain__toggles',
                  h('span.ent-inline-toggle',
                    toggleSwitch(null, !!d.auto_join, busyP, !verified, t('dom_auto_join'), function () {
                      patchDomainToggle(d, 'auto_join', !d.auto_join);
                    }),
                    t('dom_auto_join')
                  ),
                  h('span.ent-inline-toggle',
                    toggleSwitch(null, autoSeat, busyP, !verified || !d.auto_join, t('dom_auto_seat'), function () {
                      patchDomainToggle(d, 'auto_join_seat', !autoSeat);
                    }),
                    t('dom_auto_seat')
                  ),
                  h('span.ent-inline-toggle',
                    toggleSwitch(null, !!d.require_sso, busyP, !verified, t('dom_require_sso'), function () {
                      patchDomainToggle(d, 'require_sso', !d.require_sso);
                    }),
                    t('dom_require_sso')
                  )
                )
              );
            }))
        ),

        /* SSO (OIDC) Panel */
        h('section.panel',
          h('div.panel__head',
            h('h3.panel__title', t('sso_title')),
            E.ssoConfig && E.ssoConfig.enabled
              ? h('span.pill.pill--ok', t(E.ssoConfig.enforced ? 'ov_pill_sso_enforced' : 'ov_pill_sso_on'))
              : h('span.pill.pill--muted', t('ov_pill_sso_off'))
          ),
          h('p.panel__fine', { style: 'margin-top:6px' }, t('sso_lede')),
          E.domains && !proven ? domainFirst(domains, sf) : null,
          ssoAddress(org),

          /* Presets */
          h('div.ent-presets', { role: 'group', 'aria-label': t('sso_preset') },
            SSO_PRESETS.map(function (pr) {
              return h('button.chip-btn', {
                type: 'button',
                'aria-pressed': String(sf.preset === pr.id),
                onclick: function () {
                  sf.preset = pr.id;
                  if (pr.id === 'google' && !sf.issuer) sf.issuer = pr.placeholder;
                  if (!sf.scopes) sf.scopes = pr.scopes;
                  ctx.render();
                }
              }, pr.label);
            })
          ),

          h('form.ent-form', { onsubmit: saveSsoSubmit },
            h('div.ent-fields',
              h('div.ent-field',
                h('label', { 'for': 'sso-issuer' }, t('sso_issuer')),
                h('input#sso-issuer', {
                  type: 'url', placeholder: presetMeta.placeholder, value: sf.issuer,
                  oninput: function (ev) { sf.issuer = ev.target.value; }
                }),
                E.ssoConfig ? h('span.ent-field__hint', t('sso_issuer_change')) : null
              ),
              h('div.ent-field',
                h('label', { 'for': 'sso-client-id' }, t('sso_client_id')),
                h('input#sso-client-id', {
                  type: 'text', autocomplete: 'off', value: sf.client_id, placeholder: '0oa…',
                  oninput: function (ev) { sf.client_id = ev.target.value; }
                })
              ),
              h('div.ent-field',
                h('label', { 'for': 'sso-secret' }, t('sso_client_secret')),
                h('input#sso-secret', {
                  type: 'password', autocomplete: 'new-password',
                  placeholder: E.ssoConfig ? '••••••••••••' : '',
                  value: sf.client_secret,
                  'aria-invalid': E.ssoSecretError ? 'true' : null,
                  'aria-describedby': 'sso-secret-hint',
                  oninput: function (ev) { sf.client_secret = ev.target.value; }
                }),
                E.ssoSecretError ? h('p.sso-box__error#sso-secret-hint', { role: 'alert' }, E.ssoSecretError)
                  : E.ssoConfig ? h('span.ent-field__hint#sso-secret-hint', t('sso_secret_keep')) : null
              ),
              h('div.ent-field',
                h('label', { 'for': 'sso-scopes' }, t('sso_scopes')),
                h('input#sso-scopes', {
                  type: 'text', value: sf.scopes,
                  oninput: function (ev) { sf.scopes = ev.target.value; }
                })
              )
            ),

            h('div.ent-list',
              h('div.ent-row',
                h('div.ent-row__text', h('p.ent-row__title', t('sso_enable')), h('p.ent-row__desc', t('sso_enable_d'))),
                toggleSwitch('sso-en', sf.enabled, false, !proven && !sf.enabled, t('sso_enable'), function () { sf.enabled = !sf.enabled; ctx.render(); })
              ),
              h('div.ent-row',
                h('div.ent-row__text', h('p.ent-row__title', t('sso_enforce')), h('p.ent-row__desc', t('sso_enforce_d'))),
                toggleSwitch('sso-enf', sf.enforced, false, !sf.enabled, t('sso_enforce'), function () { sf.enforced = !sf.enforced; ctx.render(); })
              ),
              h('div.ent-row',
                h('div.ent-row__text', h('p.ent-row__title', t('sso_jit')), h('p.ent-row__desc', t('sso_jit_d'))),
                toggleSwitch('sso-jit', sf.jit_provisioning, false, !sf.enabled, t('sso_jit'), function () { sf.jit_provisioning = !sf.jit_provisioning; ctx.render(); })
              ),
              h('div.ent-row',
                h('div.ent-row__text', h('p.ent-row__title', t('sso_jit_seat')), h('p.ent-row__desc', t('sso_jit_seat_d'))),
                toggleSwitch('sso-jits', sf.jit_assign_seat, false, !sf.enabled || !sf.jit_provisioning, t('sso_jit_seat'), function () { sf.jit_assign_seat = !sf.jit_assign_seat; ctx.render(); })
              )
            ),

            E.ssoTestResult ? h('div.ent-sso-diag.' + (E.ssoTestResult.ok ? 'ent-sso-diag--ok' : 'ent-sso-diag--err'),
              h('strong', t(E.ssoTestResult.ok ? 'sso_test_ok' : 'sso_test_fail')),
              E.ssoTestResult.error ? h('p', E.ssoTestResult.error) : null,
              E.ssoTestResult.ok ? h('dl',
                E.ssoTestResult.issuer ? [h('dt', 'Issuer'), h('dd', E.ssoTestResult.issuer)] : null,
                E.ssoTestResult.authorization_endpoint ? [h('dt', 'Auth'), h('dd', E.ssoTestResult.authorization_endpoint)] : null,
                E.ssoTestResult.token_endpoint ? [h('dt', 'Token'), h('dd', E.ssoTestResult.token_endpoint)] : null,
                E.ssoTestResult.jwks_uri ? [h('dt', 'JWKS'), h('dd', E.ssoTestResult.jwks_uri + (E.ssoTestResult.key_count ? ' (' + E.ssoTestResult.key_count + ' keys)' : ''))] : null
              ) : null
            ) : null,

            h('div.ent-form__acts',
              ctx.button(t('sso_save_btn'), { primary: true, submit: true, busy: E.busy.ssoSave }),
              ctx.button(t('sso_test_btn'), { busy: E.busy.ssoTest, onclick: testSsoAction }),
              E.ssoConfig ? ctx.button(t('sso_remove_btn'), { quiet: true, busy: E.busy.ssoDel, onclick: deleteSsoAction }) : null
            )
          )
        )
      );
    }

    // What the organization registers at its provider, there before anything
    // is saved: the provider asks for it to give a client ID.
    function ssoAddress(org) {
      var address = (E.ssoConfig && E.ssoConfig.redirect_uri)
        || entApi().server + '/v1/auth/sso/' + encodeURIComponent(org.id) + '/callback';
      return h('div.ent-dns', { style: 'margin-top:14px' },
        h('div.ent-dns__row',
          h('span.ent-dns__label', t('sso_address')),
          h('code.ent-dns__code#sso-address', address),
          ctx.button(t('copy'), { small: true, onclick: function () { copyText(address).then(function () { ctx.toast(t('sso_address_copied')); }); } })
        ),
        h('span.ent-field__hint', t('sso_address_hint'))
      );
    }

    // Without a proven domain nobody signs in: what to do, and the way there.
    function domainFirst(domains, sf) {
      var waiting = domains[0];
      return h('div.notice.notice--warn.ent-lead', { role: 'status' },
        h('p', t(sf.enabled ? 'sso_domain_none' : 'sso_domain_first')),
        ctx.button(waiting ? t('sso_domain_finish', { domain: waiting.domain }) : t('sso_domain_add'), {
          small: true, onclick: function () {
            ctx.focus(waiting ? '#dom-' + waiting.id : '#dom-input');
            ctx.render();
          }
        })
      );
    }

    /* 4. Credits & Billing sub-view */
    function viewBilling(org) {
      var invoice = org.billing_mode === 'invoice';
      var pooled = org.credits_mode === 'pooled';
      var minSeats = Math.max(3, org.seats_used || 0);
      var draftSeats = Math.max(minSeats, E.seatDraft || org.seat_limit || 3);
      var perSeatCents = pooled ? 3200 : 1800;
      var u = E.usage;
      var payg = org.payg || (ctx.state.summary && ctx.state.summary.credits && ctx.state.summary.credits.payg);

      return h('div.acct-stack',
        /* Seat count adjuster */
        h('section.panel',
          h('div.panel__head',
            h('h3.panel__title', t('bill_seats_title')),
            h('span.panel__aside', t('ov_seats_count', { used: ctx.num(org.seats_used || 0), limit: ctx.num(org.seat_limit || 0) }))
          ),
          h('p.panel__fine', { style: 'margin-top:6px' }, t(invoice ? 'bill_seats_invoice' : 'bill_seats_lede')),
          h('div.ent-seat-adjust',
            h('div.ent-stepper',
              h('button', {
                type: 'button', 'aria-label': '−',
                disabled: (invoice || draftSeats <= minSeats) ? true : null,
                onclick: function () { E.seatDraft = Math.max(minSeats, draftSeats - 1); ctx.render(); }
              }, '−'),
              h('input', {
                type: 'number', min: minSeats, max: 10000, value: draftSeats,
                disabled: invoice ? true : null,
                oninput: function (ev) {
                  var v = parseInt(ev.target.value, 10);
                  if (!isNaN(v)) { E.seatDraft = v; ctx.render(); }
                }
              }),
              h('button', {
                type: 'button', 'aria-label': '+',
                disabled: invoice ? true : null,
                onclick: function () { E.seatDraft = draftSeats + 1; ctx.render(); }
              }, '+')
            ),
            h('div.ent-seat-calc',
              h('p.ent-seat-calc__total', t('bill_seats_total', { price: formatEurCents(draftSeats * perSeatCents) })),
              h('p.ent-seat-calc__sub', t('bill_seats_per', { price: formatEurCents(perSeatCents) }) +
                (pooled ? ' · ' + ctx.num(draftSeats * 3000) + ' ' + t('credits').toLowerCase() + '/mo' : ' · 0 ' + t('credits').toLowerCase()))
            ),
            ctx.button(t('bill_seats_btn'), {
              primary: true,
              busy: E.busy.seats,
              onclick: (invoice || draftSeats === org.seat_limit) ? null : updateSeatsAction,
              cls: (invoice || draftSeats === org.seat_limit) ? 'btn--disabled' : ''
            })
          )
        ),

        /* Mode switcher: Software only vs Team credit pool */
        h('section.panel',
          h('div.panel__head', h('h3.panel__title', t('bill_mode_title'))),
          h('p.panel__fine', { style: 'margin-top:6px' }, t('bill_mode_lede')),
          h('div.ent-modes',
            h('div.ent-mode' + (!pooled ? '.is-active' : ''),
              h('div.ent-mode__head',
                h('span.ent-mode__title', t('ov_mode_sw')),
                !pooled ? h('span.pill.pill--ok', t('bill_mode_current')) : null
              ),
              h('p.ent-mode__price', t('bill_mode_sw_price')),
              h('p.ent-mode__desc', t('ov_mode_sw_desc')),
              !invoice && (pooled || org.seat_limit === 0) ? ctx.button(
                t(org.seat_limit === 0 ? 'bill_mode_start_sw' : 'bill_mode_switch_sw'),
                { small: true, busy: E.busy.mode, onclick: function () { switchCreditsModeAction('software_only'); } }
              ) : null
            ),
            h('div.ent-mode' + (pooled ? '.is-active' : ''),
              h('div.ent-mode__head',
                h('span.ent-mode__title', t('ov_mode_pooled')),
                pooled ? h('span.pill.pill--ok', t('bill_mode_current')) : null
              ),
              h('p.ent-mode__price', t('bill_mode_pool_price')),
              h('p.ent-mode__desc', t('ov_mode_pooled_desc')),
              !invoice && (!pooled || org.seat_limit === 0) ? ctx.button(
                t(org.seat_limit === 0 ? 'bill_mode_start_pool' : 'bill_mode_switch_pool'),
                { primary: true, small: true, busy: E.busy.mode, onclick: function () { switchCreditsModeAction('pooled'); } }
              ) : null
            )
          )
        ),

        /* Pooled credit pool, default cap, org credit packs & org PAYG */
        pooled ? h('section.panel',
          h('div.panel__head', h('h3.panel__title', t('bill_pool_title'))),
          u ? h('div.ent-grid', { style: 'margin-top:14px' },
            h('div.ent-kpi',
              h('span.ent-kpi__label', t('bill_pool_allowance')),
              h('span.ent-kpi__value', ctx.num(u.pool_allowance_left)),
              h('span.ent-kpi__sub', t('allowance_left', { left: ctx.num(u.pool_allowance_left), total: ctx.num(u.pool_allowance_total) })),
              h('div.ent-meter', h('i', { style: 'width:' + (u.pool_allowance_total ? Math.round(u.pool_allowance_left / u.pool_allowance_total * 100) : 0) + '%' }))
            ),
            h('div.ent-kpi',
              h('span.ent-kpi__label', t('bill_pool_purchased')),
              h('span.ent-kpi__value', ctx.num(u.pool_purchased_left)),
              h('span.ent-kpi__sub', t('bill_packs_fine'))
            )
          ) : null,

          /* Default member monthly credit cap */
          h('form.ent-form', { onsubmit: saveDefaultCapAction },
            h('div.ent-field', { style: 'max-width:340px' },
              h('label', { 'for': 'bill-def-cap' }, t('bill_default_cap')),
              h('div.ent-toolbar', { style: 'margin-top:0' },
                h('input#bill-def-cap', {
                  type: 'number', min: 0, step: 100, placeholder: t('bill_default_cap_ph'),
                  value: E.defaultCapDraft,
                  oninput: function (ev) { E.defaultCapDraft = ev.target.value; }
                }),
                ctx.button(t('bill_save_cap'), { small: true, submit: true, busy: E.busy.defaultCap })
              ),
              h('span.ent-field__hint', t('bill_default_cap_hint'))
            )
          ),

          /* Org Credit Packs */
          !invoice ? h('div', { style: 'margin-top:20px;padding-top:16px;border-top:1px solid var(--line)' },
            h('h4.panel__title', { style: 'font-size:15px' }, t('bill_packs_title')),
            h('div.packs',
              ctx.button(t('buy_pack', { n: ctx.num(1000) }) + ' · ' + formatEurCents(300), {
                small: true, busy: E.busy['checkout:credits_1000'],
                onclick: function () { startOrgCheckout({ product: 'credits_1000', org_id: org.id, 'return': 'account' }); }
              }),
              ctx.button(t('buy_pack', { n: ctx.num(5000) }) + ' · ' + formatEurCents(1000), {
                small: true, busy: E.busy['checkout:credits_5000'],
                onclick: function () { startOrgCheckout({ product: 'credits_5000', org_id: org.id, 'return': 'account' }); }
              }),
              h('p.packs__fine', t('bill_packs_fine'))
            )
          ) : null,

          /* Org PAYG */
          !invoice && payg ? orgPaygBlock(org, payg) : null
        ) : null,

        /* Stripe Portal OR Invoice Contract summary */
        invoice
          ? h('section.panel',
            h('div.panel__head',
              h('h3.panel__title', t('bill_contract_title')),
              orgStatusPill(org.status)
            ),
            h('p.panel__fine', { style: 'margin-top:6px' }, t('bill_contract_desc')),
            h('dl.ent-invoice-box',
              h('div', h('dt', t('bill_contract_email')), h('dd', org.billing_email || '—')),
              h('div', h('dt', t('bill_contract_po')), h('dd', org.po_number || '—')),
              h('div', h('dt', t('bill_contract_seats')), h('dd', ctx.num(org.seat_limit || 0))),
              h('div', h('dt', t('bill_contract_mode')), h('dd', t(pooled ? 'ov_mode_pooled' : 'ov_mode_sw'))),
              org.valid_until ? h('div', h('dt', t('bill_contract_expiry')), h('dd', ctx.date(org.valid_until))) : null
            ),
            h('div.ent-quick',
              h('a.btn.btn--sm', { href: 'mailto:enterprise@hangarai.dev?subject=' + encodeURIComponent('Enterprise invoice contract — ' + org.name) }, t('bill_contract_contact'))
            )
          )
          : h('section.panel',
            h('div.panel__head', h('h3.panel__title', t('bill_portal_title'))),
            h('p.panel__fine', { style: 'margin-top:6px' }, t('bill_portal_desc')),
            h('div.ent-quick',
              ctx.button(t('bill_portal_btn'), {
                primary: true, external: true, busy: E.busy.orgPortal, onclick: openOrgBillingPortal
              })
            )
          )
      );
    }

    function orgPaygBlock(org, p) {
      var on = !!(p.enabled && p.available);
      var presets = (p.limits && p.limits.presets) || [2500, 5000, 10000, 25000];
      var current = p.limit && p.limit.amount;
      var custom = E.orgPaygCustom || (current && presets.indexOf(current) < 0);
      return h('div.payg' + (on ? '.is-on' : ''),
        h('div.payg__head',
          h('div.payg__text',
            h('h4.payg__title', t('bill_payg_title')),
            h('p.payg__lede', t('bill_payg_lede'))
          ),
          toggleSwitch('org-payg-sw', on, E.busy.orgPayg, !p.available, t('bill_payg_title'), function () {
            if (on) return setOrgPaygAction({ enabled: false }, 'payg_off_toast');
            var lim = p.limit || { amount: presets[1] || 5000, currency: 'EUR' };
            if (p.setup === 'checkout') return startOrgCheckout({ product: 'payg', org_id: org.id, payg_limit: lim, 'return': 'account' });
            setOrgPaygAction({ enabled: true, limit: lim }, 'payg_on_toast');
          })
        ),
        on ? h('div.payg__limit',
          h('p.payg__label', t('payg_limit')),
          h('div.chips',
            presets.map(function (amt) {
              return h('button.chip-btn', {
                type: 'button', 'aria-pressed': String(!custom && current === amt),
                onclick: function () { E.orgPaygCustom = false; setOrgPaygAction({ enabled: true, limit: { amount: amt, currency: 'EUR' } }, 'payg_limit_toast'); }
              }, formatEurCents(amt));
            }),
            h('button.chip-btn', {
              type: 'button', 'aria-pressed': String(!!custom),
              onclick: function () { E.orgPaygCustom = true; ctx.render(); }
            }, t('payg_other'))
          ),
          custom ? h('form.payg__custom', {
            onsubmit: function (ev) {
              ev.preventDefault();
              var inp = document.getElementById('org-payg-custom');
              var cents = Math.round(parseFloat(String(inp.value || '').replace(',', '.')) * 100);
              if (!(cents >= 100)) return;
              setOrgPaygAction({ enabled: true, limit: { amount: cents, currency: 'EUR' } }, 'payg_limit_toast');
            }
          },
            h('div.payg__row',
              h('input#org-payg-custom', { type: 'number', min: 1, step: 5, value: current ? current / 100 : 50 }),
              ctx.button(t('payg_set'), { small: true, submit: true, busy: E.busy.orgPayg })
            )
          ) : null
        ) : null,
        E.orgPaygError ? h('p.payg__error', { role: 'alert' }, E.orgPaygError) : null
      );
    }

    /* 5. Usage sub-view */
    function viewUsage(org) {
      if (E.usageLoading && !E.usage) {
        return h('section.panel', h('div.ledger-wait', h('span.spinner', { 'aria-hidden': 'true' })));
      }
      var u = E.usage;
      if (!u) return h('section.panel', h('p.ledger-empty', t('use_empty')));
      var active14 = Math.max(0, (u.seats_assigned || 0) - (u.inactive_seats_14d || 0));
      var byFeat = (u.by_feature || []).slice().sort(function (a, b) { return b.credits - a.credits; });
      var maxFeat = byFeat.length ? Math.max(1, byFeat[0].credits) : 1;
      var members = (u.members || []).slice().sort(function (a, b) {
        return (b.credits_spent - a.credits_spent) || (b.active_seconds - a.active_seconds);
      });
      var maxMemCredits = members.length ? Math.max(1, members[0].credits_spent) : 1;

      return h('div.acct-stack',
        /* Seat activity summary */
        h('div.ent-grid.ent-grid--4',
          h('div.ent-kpi',
            h('span.ent-kpi__label', t('use_seats_assigned')),
            h('span.ent-kpi__value', ctx.num(u.seats_assigned) + ' / ' + ctx.num(u.seat_limit))
          ),
          h('div.ent-kpi',
            h('span.ent-kpi__label', t('use_active_14')),
            h('span.ent-kpi__value', ctx.num(active14))
          ),
          h('div.ent-kpi',
            h('span.ent-kpi__label', t('use_inactive_14')),
            h('span.ent-kpi__value', ctx.num(u.inactive_seats_14d || 0))
          ),
          h('div.ent-kpi',
            h('span.ent-kpi__label', t('use_inactive_30')),
            h('span.ent-kpi__value', ctx.num(u.inactive_seats_30d || 0))
          )
        ),

        /* Spend by feature + spend by member */
        h('div.ent-grid',
          h('section.panel',
            h('div.panel__head',
              h('h3.panel__title', t('use_by_feature')),
              h('span.panel__aside', ctx.num(u.total_credits_spent || 0) + ' ' + t('credits').toLowerCase())
            ),
            u.credits_mode === 'software_only'
              ? h('p.ledger-empty', t('use_sw_note'))
              : !byFeat.length
                ? h('p.ledger-empty', t('use_no_spend'))
                : h('div.ent-bars', byFeat.map(function (f) {
                  var pct = Math.max(3, Math.round(f.credits / maxFeat * 100));
                  return h('div.ent-bar-item',
                    h('div.ent-bar-item__head',
                      h('span.ent-bar-item__name', ctx.featureName(f.feature)),
                      h('span.ent-bar-item__val', ctx.num(f.credits) + ' ' + t('credits').toLowerCase())
                    ),
                    h('div.ent-meter', h('i', { style: 'width:' + pct + '%' }))
                  );
                }))
          ),
          h('section.panel',
            h('div.panel__head', h('h3.panel__title', t('use_by_member'))),
            u.credits_mode === 'software_only'
              ? h('p.ledger-empty', t('use_sw_note'))
              : !members.some(function (m) { return m.credits_spent > 0; })
                ? h('p.ledger-empty', t('use_no_spend'))
                : h('div.ent-bars', members.filter(function (m) { return m.credits_spent > 0; }).slice(0, 8).map(function (m) {
                  var denom = m.effective_credit_cap || maxMemCredits;
                  var pct = Math.min(100, Math.max(3, Math.round(m.credits_spent / denom * 100)));
                  var tone = m.effective_credit_cap && pct >= 90 ? ' ent-meter--warn' : '';
                  return h('div.ent-bar-item',
                    h('div.ent-bar-item__head',
                      h('span.ent-bar-item__name', m.display_name),
                      h('span.ent-bar-item__val', ctx.num(m.credits_spent) + (m.effective_credit_cap ? ' / ' + ctx.num(m.effective_credit_cap) : ''))
                    ),
                    h('div.ent-meter' + tone, h('i', { style: 'width:' + pct + '%' }))
                  );
                }))
          )
        ),

        /* Team coding stats table */
        h('section.panel',
          h('div.panel__head',
            h('h3.panel__title', t('use_coding_title')),
            h('span.panel__aside', t('use_coding_sub', { start: ctx.shortDate(u.period_start), end: ctx.shortDate(u.period_end) }))
          ),
          !members.length
            ? h('p.ledger-empty', t('use_empty'))
            : h('div.ent-table-wrap',
              h('table.ent-table',
                h('thead', h('tr',
                  h('th', t('use_col_member')),
                  h('th.num', t('use_col_sessions')),
                  h('th.num', t('use_col_hours')),
                  h('th.num', t('use_col_tokens')),
                  h('th.num', t('use_col_cost')),
                  u.credits_mode === 'pooled' ? h('th.num', t('use_col_credits')) : null
                )),
                h('tbody', members.map(function (m) {
                  return h('tr',
                    h('td',
                      h('p.ent-member__name', m.display_name),
                      m.email ? h('p.ent-member__email', m.email) : null
                    ),
                    h('td.num', ctx.num(m.sessions || 0)),
                    h('td.num', formatHours(m.active_seconds || 0)),
                    h('td.num', formatTokens(m.input_tokens) + ' / ' + formatTokens(m.output_tokens)),
                    h('td.num', formatUsd(m.cost_usd_micros || 0)),
                    u.credits_mode === 'pooled' ? h('td.num', ctx.num(m.credits_spent || 0)) : null
                  );
                }))
              )
            )
        )
      );
    }

    /* 6. Audit Log sub-view */
    function viewAudit() {
      var a = E.audit;
      return h('section.panel',
        h('div.panel__head',
          h('h3.panel__title', t('aud_title')),
          h('div.ent-acts',
            ctx.button(t('aud_export_csv'), { small: true, busy: E.busy['exp:csv'], onclick: function () { exportAuditAction('csv'); } }),
            ctx.button(t('aud_export_json'), { small: true, busy: E.busy['exp:json'], onclick: function () { exportAuditAction('json'); } })
          )
        ),
        h('p.panel__fine', { style: 'margin-top:6px' }, t('aud_lede')),
        h('form.ent-toolbar', {
          onsubmit: function (ev) { ev.preventDefault(); loadAudit(true); }
        },
          h('div.ent-toolbar__filters',
            h('select.ent-select', {
              'aria-label': t('aud_col_action'),
              onchange: function (ev) { a.action = ev.target.value; loadAudit(true); }
            },
              h('option', { value: '', selected: !a.action ? true : null }, t('aud_all_actions')),
              AUDIT_ACTIONS.map(function (act) {
                return h('option', { value: act, selected: a.action === act ? true : null }, act);
              })
            ),
            h('input.ent-select', {
              type: 'date', 'aria-label': t('aud_since'), value: a.since,
              onchange: function (ev) { a.since = ev.target.value; loadAudit(true); }
            }),
            h('input.ent-select', {
              type: 'date', 'aria-label': t('aud_until'), value: a.until,
              onchange: function (ev) { a.until = ev.target.value; loadAudit(true); }
            })
          ),
          ctx.button(t('aud_apply'), { small: true, submit: true, busy: a.loading })
        ),
        !a.loaded && a.loading
          ? h('div.ledger-wait', h('span.spinner', { 'aria-hidden': 'true' }))
          : !a.entries.length
            ? h('p.ledger-empty', t('aud_empty'))
            : h('div.ent-table-wrap',
              h('table.ent-table',
                h('thead', h('tr',
                  h('th', t('aud_col_time')),
                  h('th', t('aud_col_actor')),
                  h('th', t('aud_col_action')),
                  h('th', t('aud_col_target')),
                  h('th', t('aud_col_detail'))
                )),
                h('tbody', a.entries.map(function (e) {
                  return h('tr',
                    h('td', { style: 'white-space:nowrap;color:var(--fg-secondary)' }, dateTime(e.at)),
                    h('td', e.actor_label || e.actor_account_id || 'system'),
                    h('td', h('span.ent-action-pill', e.action)),
                    h('td', [e.target_type, e.target_id].filter(Boolean).join(': ') || '—'),
                    h('td.ent-audit-detail', e.detail || '—')
                  );
                }))
              )
            ),
        a.next ? h('div.ledger-more',
          ctx.button(t('aud_more'), { small: true, busy: a.loading, onclick: function () { loadAudit(false); } })
        ) : null
      );
    }

    /* ── 5. Drawers & Modals ─────────────────────────────────── */

    // The way a device was signed in. The ones from before it was written
    // down came by GitHub, the only way there was.
    function signedInWith(method) {
      if (method === 'sso' || method === 'oidc') return t('dev_auth_sso');
      return { google: 'Google', apple: 'Apple', github: 'GitHub' }[method || 'github'] || null;
    }

    function devicesDrawerOverlay() {
      var d = E.devicesDrawer;
      if (!d) return null;
      var m = d.member;
      return h('div.ent-drawer-backdrop', {
        onclick: function (ev) { if (ev.target === ev.currentTarget) { E.devicesDrawer = null; ctx.render(); } }
      },
        h('aside.ent-drawer', { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'dev-drawer-title' },
          h('div.ent-drawer__head',
            h('div',
              h('h3.ent-drawer__title#dev-drawer-title', t('dev_drawer_title', { name: m.display_name })),
              h('p.ent-drawer__sub', t('dev_drawer_sub'))
            ),
            ctx.button(t('close'), { small: true, quiet: true, onclick: function () { E.devicesDrawer = null; ctx.render(); } })
          ),
          h('div.ent-drawer__body',
            d.loading ? h('div.ledger-wait', h('span.spinner', { 'aria-hidden': 'true' }))
              : d.error ? h('div.notice.notice--error', h('p', d.error))
                : !d.devices.length ? h('p.ledger-empty', t('dev_empty'))
                  : d.devices.map(function (dev) {
                    var revoked = !!dev.revoked_at;
                    var auth = signedInWith(dev.auth_method);
                    return h('div.ent-device' + (revoked ? '.ent-device--revoked' : ''),
                      h('div',
                        h('p.ent-device__name', dev.name, ' ', auth ? h('span.chip', auth) : null),
                        h('p.ent-device__meta', [
                          dev.os || null,
                          revoked ? t('dev_revoked', { when: ctx.ago(dev.revoked_at) }) : t('seen', { when: ctx.ago(dev.last_seen_at) })
                        ].filter(Boolean).join(' · '))
                      ),
                      !revoked ? ctx.button(t('dev_signout_btn'), {
                        small: true, cls: 'btn--danger', busy: E.busy['dev:' + dev.id],
                        onclick: function () { revokeDeviceAction(m, dev); }
                      }) : null
                    );
                  })
          )
        )
      );
    }

    function modalOverlay() {
      if (!E.modal) return null;
      var org = E.org;
      function close() { E.modal = null; E.flash = null; ctx.render(); }

      var error = E.flash ? h('p.sso-box__error', { role: 'alert' }, E.flash) : null;
      var body = null;
      if (E.modal === 'create') {
        var cf = E.createForm;
        body = h('form.ent-modal', { onsubmit: createOrgSubmit },
          h('div.ent-modal__head',
            h('h3.ent-modal__title', t('cr_title')),
            ctx.button(t('close'), { small: true, quiet: true, onclick: close })
          ),
          h('p.ent-row__desc', t('cr_desc')),
          h('div.ent-field',
            h('label', { 'for': 'cr-name' }, t('ov_name')),
            h('input#cr-name', { type: 'text', required: true, maxlength: 80, placeholder: 'Acme Engineering', value: cf.name, oninput: function (ev) { cf.name = ev.target.value; } })
          ),
          h('div.ent-field',
            h('label', { 'for': 'cr-slug' }, t('ov_slug')),
            h('input#cr-slug', { type: 'text', maxlength: 48, placeholder: 'acme', value: cf.slug, oninput: function (ev) { cf.slug = ev.target.value; } }),
            h('span.ent-field__hint', t('cr_slug_hint'))
          ),
          h('div.ent-field',
            h('label', { 'for': 'cr-email' }, t('ov_billing_email')),
            h('input#cr-email', { type: 'email', placeholder: 'billing@acme.com', value: cf.billing_email, oninput: function (ev) { cf.billing_email = ev.target.value; } })
          ),
          error,
          h('div.ent-modal__acts',
            ctx.button(t('cancel'), { quiet: true, onclick: close }),
            ctx.button(t('cr_submit'), { primary: true, submit: true, busy: E.busy.createOrg })
          )
        );
      } else if (E.modal === 'invite' && org) {
        var f = E.inviteForm;
        body = E.createdInviteLink
          ? h('div.ent-modal',
            h('div.ent-modal__head',
              h('h3.ent-modal__title', t('inv_created_title')),
              ctx.button(t('close'), { small: true, quiet: true, onclick: close })
            ),
            h('p.ent-row__desc', t('inv_created_hint')),
            h('div.ent-copybox',
              h('code', E.createdInviteLink),
              ctx.button(t('inv_copy'), {
                primary: true, small: true, onclick: function () {
                  copyText(E.createdInviteLink).then(function () { ctx.toast(t('inv_copied')); });
                }
              })
            ),
            h('div.ent-modal__acts', ctx.button(t('close'), { onclick: close }))
          )
          : h('form.ent-modal', { onsubmit: createInviteSubmit },
            h('div.ent-modal__head',
              h('h3.ent-modal__title', t('inv_modal_title', { org: org.name })),
              ctx.button(t('close'), { small: true, quiet: true, onclick: close })
            ),
            h('div.ent-seg',
              h('button.ent-seg__btn', { type: 'button', 'aria-pressed': String(f.kind === 'email'), onclick: function () { f.kind = 'email'; ctx.render(); } }, t('inv_kind_email')),
              h('button.ent-seg__btn', { type: 'button', 'aria-pressed': String(f.kind === 'link'), onclick: function () { f.kind = 'link'; ctx.render(); } }, t('inv_kind_link'))
            ),
            f.kind === 'email'
              ? h('div.ent-field',
                h('label', { 'for': 'inv-email' }, t('inv_email_label')),
                h('input#inv-email', { type: 'email', required: true, placeholder: t('inv_email_ph'), value: f.email, oninput: function (ev) { f.email = ev.target.value; } })
              )
              : h('div.ent-fields',
                h('div.ent-field',
                  h('label', { 'for': 'inv-max' }, t('inv_max_uses')),
                  h('input#inv-max', { type: 'number', min: 1, placeholder: '∞', value: f.max_uses, oninput: function (ev) { f.max_uses = ev.target.value; } })
                ),
                h('div.ent-field',
                  h('label', { 'for': 'inv-exp' }, t('inv_expiry_days')),
                  h('input#inv-exp', { type: 'number', min: 1, max: 90, value: f.expires_in_days, oninput: function (ev) { f.expires_in_days = ev.target.value; } })
                )
              ),
            h('div.ent-field',
              h('label', { 'for': 'inv-role' }, t('inv_role_label')),
              h('select#inv-role', { onchange: function (ev) { f.role = ev.target.value; } },
                ['member', 'admin', 'billing'].concat(isOwner(org) ? ['owner'] : []).map(function (r) {
                  return h('option', { value: r, selected: f.role === r ? true : null }, roleLabel(r));
                })
              )
            ),
            h('div.ent-list',
              h('div.ent-row',
                h('div.ent-row__text', h('p.ent-row__title', t('inv_assign_seat'))),
                toggleSwitch(null, f.seat_assigned, false, false, t('inv_assign_seat'), function () { f.seat_assigned = !f.seat_assigned; ctx.render(); })
              ),
              h('div.ent-row',
                h('div.ent-row__text', h('p.ent-row__title', t('inv_req_approval'))),
                toggleSwitch(null, f.require_approval, false, false, t('inv_req_approval'), function () { f.require_approval = !f.require_approval; ctx.render(); })
              )
            ),
            error,
            h('div.ent-modal__acts',
              ctx.button(t('cancel'), { quiet: true, onclick: close }),
              ctx.button(t('inv_create_btn'), { primary: true, submit: true, busy: E.busy.createInvite })
            )
          );
      } else if (E.modal === 'transfer' && org) {
        var me = ctx.state.summary && ctx.state.summary.account;
        var candidates = (E.members || []).filter(function (m) { return m.status === 'active' && (!me || m.account_id !== me.id); });
        body = h('form.ent-modal', { onsubmit: transferOwnershipSubmit },
          h('div.ent-modal__head',
            h('h3.ent-modal__title', t('tr_title')),
            ctx.button(t('close'), { small: true, quiet: true, onclick: close })
          ),
          h('p.ent-row__desc', t('tr_desc', { org: org.name })),
          candidates.length
            ? h('div.ent-field',
              h('label', { 'for': 'tr-target' }, t('tr_select')),
              h('select#tr-target', {
                onchange: function (ev) { E.transferTarget = ev.target.value; ctx.render(); }
              },
                h('option', { value: '' }, '—'),
                candidates.map(function (c) {
                  return h('option', { value: c.account_id, selected: E.transferTarget === c.account_id ? true : null }, c.display_name + (c.email ? ' (' + c.email + ')' : ''));
                })
              )
            )
            : h('p.ledger-empty', t('tr_none')),
          error,
          h('div.ent-modal__acts',
            ctx.button(t('cancel'), { quiet: true, onclick: close }),
            candidates.length ? ctx.button(t('tr_confirm'), { primary: true, submit: true, busy: E.busy.transfer, cls: !E.transferTarget ? 'btn--disabled' : '' }) : null
          )
        );
      } else if (E.modal === 'delete' && org) {
        var match = E.deleteConfirmSlug === org.slug;
        body = h('form.ent-modal', { onsubmit: deleteOrgSubmit },
          h('div.ent-modal__head',
            h('h3.ent-modal__title', t('del_title', { org: org.name })),
            ctx.button(t('close'), { small: true, quiet: true, onclick: close })
          ),
          h('p.ent-row__desc', t('del_desc', { slug: org.slug })),
          h('div.ent-field',
            h('input#del-slug', {
              type: 'text', placeholder: t('del_placeholder', { slug: org.slug }),
              value: E.deleteConfirmSlug,
              oninput: function (ev) { E.deleteConfirmSlug = ev.target.value; ctx.render(); }
            })
          ),
          error,
          h('div.ent-modal__acts',
            ctx.button(t('cancel'), { quiet: true, onclick: close }),
            ctx.button(t('del_confirm'), { submit: true, cls: 'btn--danger' + (match ? '' : ' btn--disabled'), busy: E.busy.deleteOrg })
          )
        );
      }

      if (!body) return null;
      return h('div.ent-modal-backdrop', {
        onclick: function (ev) { if (ev.target === ev.currentTarget) close(); }
      }, body);
    }

    /* ── 6. Main Organization Tab View ───────────────────────── */

    function view() {
      if (E.loading && !E.org) {
        return h('div.ent',
          h('div.panel.panel--bones', h('div.bone.bone--title'), h('div.bone.bone--line'), h('div.bone.bone--row'))
        );
      }
      if (E.error && !E.org) {
        return h('div.ent',
          h('section.panel',
            h('div.notice.notice--error', { role: 'alert' }, h('p', E.error)),
            h('div.ent-quick', ctx.button(t('retry'), { small: true, onclick: function () { load({ fresh: true }); } }))
          )
        );
      }
      if (!E.orgs || !E.orgs.length || !E.org) {
        return h('div.ent',
          h('section.panel.ent-empty',
            h('h2.panel__title', { style: 'font-size:20px' }, t('ent_empty_title')),
            h('p.acct-page__lede', t('ent_empty_lede')),
            h('div.ent-empty__grid',
              h('div.ent-empty__feat', h('h3', t('ent_empty_f1_t')), h('p', t('ent_empty_f1_d'))),
              h('div.ent-empty__feat', h('h3', t('ent_empty_f2_t')), h('p', t('ent_empty_f2_d'))),
              h('div.ent-empty__feat', h('h3', t('ent_empty_f3_t')), h('p', t('ent_empty_f3_d')))
            ),
            h('div.ent-quick',
              ctx.button(t('ent_create_btn'), { primary: true, onclick: function () { E.modal = 'create'; E.flash = null; ctx.render(); } }),
              h('a.btn', { href: '../pricing/#enterprise' }, t('ent_buy_cta'))
            )
          ),
          modalOverlay()
        );
      }

      var org = E.org;
      var content;
      if (org.my_role === 'member') {
        content = memberReadOnlyView(org);
      } else if (E.subtab === 'members') {
        content = viewMembers(org);
      } else if (E.subtab === 'security') {
        content = viewSecurity(org);
      } else if (E.subtab === 'billing') {
        content = viewBilling(org);
      } else if (E.subtab === 'usage') {
        content = viewUsage(org);
      } else if (E.subtab === 'audit') {
        content = viewAudit(org);
      } else {
        content = viewOverview(org);
      }

      var gated = E.needsSso === org.id;
      if (gated && E.subtab !== 'overview') content = null;
      return h('div.ent',
        topBar(org),
        subNav(org),
        gated ? ssoGate(org) : null,
        !E.modal && E.flash ? h('div.notice.notice--error', { role: 'alert' }, h('p', E.flash)) : null,
        content,
        devicesDrawerOverlay(),
        modalOverlay()
      );
    }

    function ssoGate(org) {
      return h('section.panel',
        h('h3.panel__title', t('ent_sso_gate_t', { org: org.name })),
        h('p.panel__fine', { style: 'margin-top:6px' }, t('ent_sso_gate_d')),
        E.ssoError ? h('p.sso-box__error', { role: 'alert' }, E.ssoError) : null,
        h('div.ent-quick', ctx.button(t('ent_sso_gate_btn', { org: org.name }), {
          primary: true, busy: E.ssoBusy,
          onclick: function () { E.ssoInput = org.slug; startSsoSignIn(); }
        }))
      );
    }

    function reset() {
      E.needsSso = null;
      E.ssoSecretError = null;
      E.orgs = null;
      E.org = null;
      E.selectedOrgId = null;
      E.members = null;
      E.invites = null;
      E.requests = null;
      E.domains = null;
      E.ssoConfig = undefined;
      E.ssoForm = null;
      E.ssoTestResult = null;
      E.usage = null;
      E.audit = { entries: [], next: null, loading: false, action: '', since: '', until: '', loaded: false };
      E.devicesDrawer = null;
      E.modal = null;
      E.flash = null;
      E.error = null;
    }

    return {
      state: E,
      load: load,
      reset: reset,
      view: view,
      ssoSignInView: ssoSignInView,
      initInviteFromUrl: initInviteFromUrl,
      inviteCardView: inviteCardView,
      setSubtab: setSubtab
    };
  }

  window.HangarEnterprise = {
    STR: STR,
    create: create,
    makeClient: makeClient
  };
})();
