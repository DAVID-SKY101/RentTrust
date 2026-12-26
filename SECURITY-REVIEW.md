# RentTrust SQL Migration Security Review

Review scope: `renttrust_initial_migration.sql` (762 lines). This is a static, read-only review. The SQL was not executed and the Supabase database was not modified.

## Summary

The migration contains 18 application tables. Static inspection found no PostgreSQL syntax errors. It defines the expected ownership, role, lease, rent, payment, expense, maintenance, document, notification and activity structures, with RLS and helper functions.

The migration is not safe to apply blindly to an existing Supabase project. Several policies grant broader access than intended, and several data relationships are not enforced by database constraints. Transactional RPCs referenced by the frontend are absent from the migration.

| # | Severity | Lines / object | Finding | Confidence |
|---|----------|----------------|---------|------------|
| 1 | HIGH | `has_property_access()` and dependent policies | Tenant access is conflated with property-management access | 9/10 |
| 2 | HIGH | `payment_allocations_manage` | Confirmed payments can be allocated to unrelated rent charges | 9/10 |
| 3 | HIGH | `leases`, `units`, `buildings` | Lease/unit and unit/building relationships are not relationally enforced | 9/10 |
| 4 | HIGH | `rent_charges`, `payments` | Charge/payment tenant values can disagree with their lease | 9/10 |
| 5 | HIGH | Migration and frontend RPC calls | Required transactional RPCs are absent | 10/10 |
| 6 | HIGH | `CREATE TABLE IF NOT EXISTS` and later objects | Existing Supabase objects may conflict with the migration assumptions | 9/10 |
| 7 | MEDIUM | `documents_insert_authorised` | Property document insertion lacks document-management permission | 9/10 |
| 8 | MEDIUM | `has_property_access()` and payment creation | Active lease access ignores lease dates | 9/10 |
| 9 | MEDIUM | `activity_logs_insert_actor` | Authenticated users can forge arbitrary activity-log records | 9/10 |
| 10 | MEDIUM | `leases_unit_dates_idx` | Lease overlap prevention is absent | 9/10 |
| 11 | MEDIUM | Invitations, expenses, maintenance, documents | Property/unit/lease/tenant associations are not relationally consistent | 9/10 |
| 12 | MEDIUM | Invitation tables and policies | Invitation acceptance is not atomic or expiry/status-safe | 9/10 |

No CRITICAL or LOW issues were identified.

## Detailed findings and proposed corrections

### 1. Tenant access is conflated with property-management access

**Severity:** HIGH

`has_property_access()` returns true for a tenant with an active lease at a property. Multiple policies use that helper for property-wide records, including profiles, tenant details, leases, rent charges, payments, allocations, expenses, maintenance, documents and activity logs.

A tenant at property P can therefore potentially read records belonging to another tenant at P, including profile details, emergency contacts, notes, lease/payment metadata, expenses and document metadata.

**Correction:** Separate tenant-owned access from management access.

- For tenant-owned rows, use explicit `tenant_id = auth.uid()` predicates.
- Use owner/manager permission helpers only for property-wide management records.
- Define explicit policies for intentionally shared property records rather than reusing `has_property_access()`.
- Keep `has_property_access()` for genuinely shared access only, or replace it with narrowly named helpers.

### 2. Payment allocation permits unrelated rent charges

**Severity:** HIGH

`payment_allocations_manage` validates the payment's lease and the caller's finance permission, but does not verify that the rent charge belongs to the same lease or tenant. It also does not enforce allocation totals against the payment amount or remaining charge balance.

**Correction:** Do not permit direct client writes to `payment_allocations`.

- Add a transactional RPC for allocation.
- Verify payment and rent charge have the same lease and tenant.
- Reject allocations above the confirmed payment balance or remaining charge balance.
- Update payment/charge ledger state atomically.
- Revoke direct allocation writes from the browser where possible.

### 3. Lease/unit and unit/building relationships are not relationally enforced

**Severity:** HIGH

`leases.property_id` and `leases.unit_id` are independent foreign keys. RLS checks only the property permission. A permitted manager can therefore create a property-A lease with a unit from property B.

`units.property_id` and `units.building_id` are independent foreign keys. The unit policies do not prove that the building belongs to the unit's property.

**Correction:** Add composite foreign keys or validated triggers.

- Add `UNIQUE (property_id, id)` to `units`, then add a composite foreign key `(property_id, unit_id)` from `leases`.
- Add `UNIQUE (property_id, id)` to `buildings`, then add a composite foreign key `(property_id, building_id)` from `units`.
- Alternatively use a locking trigger that validates both relationships before insert/update.

### 4. Rent charges and payments can mismatch their lease tenant

**Severity:** HIGH

`rent_charges.lease_id` and `rent_charges.tenant_id` are independent foreign keys. `payments` has the same issue. The policies validate lease access but do not require the tenant value to match the lease.

The migration also permits payment review fields to be inconsistent and does not enforce charge status against `amount_paid`.

**Correction:**

- Add composite foreign keys from `(lease_id, tenant_id)` to `leases(id, tenant_id)`.
- Add constraints or triggers for payment review fields:
  - `confirmed` requires `reviewed_by` and `reviewed_at`.
  - `pending` requires review fields to be null.
- Add a constraint or trigger ensuring `amount_paid` and `status` agree.
- Use transactional RPCs for payment confirmation and allocation.

### 5. Required transactional RPCs are absent

**Severity:** HIGH

The frontend services expect `confirm_payment`, `reject_payment`, `allocate_payment`, `renew_lease`, and `generate_rent_charges`, but the migration does not define them. The migration explicitly defers payment confirmation and allocation.

**Correction:** Define and test these RPCs before wiring them to the UI.

- Use `security invoker` or a carefully scoped `security definer` function.
- Set `search_path = ''`.
- Validate caller authorization inside the function.
- Perform status transitions, allocations and ledger updates atomically.
- Add tests for authorization failure, invalid state transitions, and rollback behavior.

### 6. Blind `CREATE TABLE IF NOT EXISTS` conflicts with existing Supabase objects

**Severity:** HIGH

`CREATE TABLE IF NOT EXISTS` silently skips existing tables with the same name, even if their columns or constraints differ. Later `CREATE POLICY`, `ALTER TABLE`, `CREATE INDEX`, trigger and function statements assume the exact new schema.

`CREATE POLICY` has no `DROP POLICY IF EXISTS`, and `CREATE OR REPLACE FUNCTION` can overwrite same-signature existing functions.

**Correction:** Inspect the existing database first. Apply explicit migrations that:

- Add or alter only required columns and constraints.
- Preserve existing table and function behavior.
- Guard policy creation by name.
- Record existing trigger/function definitions before replacement.
- Use a deployment/rollback plan rather than applying this file blindly.

### 7. Property document insertion lacks document-management permission

**Severity:** MEDIUM

`documents_insert_authorised` accepts any property access, including tenant access. A tenant can create arbitrary property-scoped document metadata and later delete rows uploaded by them.

**Correction:**

- Require `manage_documents` permission for property-scoped document metadata, or add an explicit document-management permission.
- Permit tenant inserts only for documents tied to their own tenant identity.
- Reject impossible combinations of property/unit/lease/tenant associations.

### 8. Active lease access ignores lease dates

**Severity:** MEDIUM

`has_property_access()` requires `leases.status = 'active'` but does not check `start_date` or `end_date`. An expired active lease continues to grant access. The same issue affects payment creation.

**Correction:**

- Require `start_date <= current_date <= end_date` in tenant access predicates.
- Apply date checks to payment creation and other tenant actions.
- Add a controlled lease-expiration workflow or trigger.

### 9. Activity logs are forgeable by any authenticated user

**Severity:** MEDIUM

`activity_logs_insert_actor` checks only `actor_id = auth.uid()`. It does not verify property access, entity relationships or permitted audit fields.

**Correction:**

- Prefer service-role-only audit insertion or protected triggers/functions.
- If client insertion remains necessary, validate property access and entity relationships.
- Restrict permitted actions and fields, and prevent clients from setting trusted actor/system metadata.

### 10. Lease overlap prevention is absent

**Severity:** MEDIUM

`leases_unit_dates_idx` is a normal index. It does not prevent overlapping leases for one unit.

**Correction:** Add an exclusion constraint using a date range and unit key, with a predicate for applicable statuses. If an exclusion constraint is unsuitable, use a locking trigger that checks overlaps for active/draft leases.

### 11. Cross-table associations are not relationally consistent

**Severity:** MEDIUM

`tenant_invitations`, `expenses`, `maintenance_requests` and `documents` have independent property/unit/lease/tenant columns. RLS validates property permission but does not prove that the referenced unit, lease or tenant belongs to the property.

**Correction:** Add composite foreign keys or validated triggers for each relationship.

- Invitations: `(property_id, unit_id)` must identify a unit belonging to that property.
- Expenses and maintenance: property/unit associations must match.
- Documents: property/unit/lease/tenant associations must be mutually consistent.
- Require at least one valid association where appropriate.

### 12. Invitation acceptance is not atomic or expiry/status-safe

**Severity:** MEDIUM

The invitation tables contain token hashes, status and expiry fields, but no acceptance workflow exists. There is no `accepted_at`, no status/accepted-by consistency constraint, no expiry enforcement, and no policy allowing invitee acceptance.

**Correction:** Create a server RPC or Edge Function that:

- Hashes the presented token and performs a single lookup.
- Validates status, expiry and invited email.
- Verifies `auth.uid()` and expected account identity.
- Atomically sets `accepted_by`, `accepted_at`, status and related assignment.
- Consumes/revokes the invitation to prevent replay.

## Syntax and trigger review

- No PostgreSQL syntax errors were found during static inspection.
- Security-definer helper functions use `set search_path = ''`, and `auth.uid()` is schema-qualified.
- Profile role protection blocks authenticated users from changing their own role or account status.
- New Auth users receive a tenant profile by default.
- The trigger ordering does not appear to conflict, but the existing live trigger state was not inspected.

## Missing constraints and indexes

Recommended additions:

- Composite keys and foreign keys for property/unit/building, lease/unit, and lease/tenant relationships.
- Lease overlap protection.
- Payment review-field consistency.
- Charge status/amount consistency.
- Payment allocation balance checks.
- Invitation status/accepted-by/expiry consistency.
- Document association consistency.
- Indexes for the most common access queries, particularly:
  - `leases(property_id, status, end_date)`
  - `rent_charges(status, due_date)`
  - `payments(status, paid_at)`
  - `maintenance_requests(property_id, status, created_at)`
  - `documents(property_id, tenant_id, lease_id)`

Existing indexes should not be removed. Any new indexes should be tested against the existing workload.

## Validation and remaining tasks

- Do not execute the migration until the existing database schema and objects are inspected.
- Apply explicit, reviewed migrations rather than this file as a blind initial migration.
- Test RLS with separate landlord, manager and tenant users.
- Test cross-property, cross-tenant, expired-lease and stale-status scenarios.
- Create and test all transactional RPCs.
- Add Storage buckets and matching `storage.objects` RLS policies.
- Add stricter invitation acceptance and lease overlap checks.
- Test the migration against an isolated Supabase test project before production use.

No database was executed or modified during this review.
