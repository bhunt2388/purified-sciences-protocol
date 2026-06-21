-- Set default value for route column so existing rows and new rows without explicit route never violate NOT NULL
ALTER TABLE public.protocol_compounds ALTER COLUMN route SET DEFAULT 'SubQ';
