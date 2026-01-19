-- Transaction test: Simulate a bank transfer
BEGIN;

-- Debit from one account
UPDATE users 
SET metadata = jsonb_set(
    metadata, 
    '{balance}', 
    to_jsonb((metadata->>'balance')::numeric - 100)
)
WHERE id = 1;

-- Credit to another account
UPDATE users 
SET metadata = jsonb_set(
    metadata, 
    '{balance}', 
    to_jsonb((metadata->>'balance')::numeric + 100)
)
WHERE id = 2;

COMMIT;
