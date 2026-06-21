-- Add DB-level default for dose_unit to prevent NOT NULL constraint violations
ALTER TABLE public.protocol_compounds ALTER COLUMN dose_unit SET DEFAULT 'mcg';
