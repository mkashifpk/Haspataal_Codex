-- The QA views are defined by the backend owner against the physical schema.
-- Export only invariant fields from one consistent, read-only DB snapshot.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '90s';

SELECT jsonb_build_object(
  'version', 1,
  'captured_at', transaction_timestamp(),
  'bills', COALESCE((SELECT jsonb_agg(records) FROM (
    SELECT bill_id::text AS bill_id, gross_total::text AS gross_total FROM qa_invariants.bills
  ) AS records), '[]'::jsonb),
  'bill_lines', COALESCE((SELECT jsonb_agg(records) FROM (
    SELECT bill_id::text AS bill_id, line_total::text AS line_total FROM qa_invariants.bill_lines
  ) AS records), '[]'::jsonb),
  'stock', COALESCE((SELECT jsonb_agg(records) FROM (
    SELECT stock_id::text AS stock_id, quantity::text AS quantity FROM qa_invariants.stock
  ) AS records), '[]'::jsonb),
  'patients', COALESCE((SELECT jsonb_agg(records) FROM (
    SELECT patient_id::text AS patient_id, mrn::text AS mrn FROM qa_invariants.patients
  ) AS records), '[]'::jsonb),
  'doctors', COALESCE((SELECT jsonb_agg(records) FROM (
    SELECT doctor_id::text AS doctor_id FROM qa_invariants.doctors
  ) AS records), '[]'::jsonb),
  'prescriptions', COALESCE((SELECT jsonb_agg(records) FROM (
    SELECT prescription_id::text AS prescription_id, patient_id::text AS patient_id,
      prescriber_id::text AS prescriber_id FROM qa_invariants.prescriptions
  ) AS records), '[]'::jsonb)
);

ROLLBACK;
