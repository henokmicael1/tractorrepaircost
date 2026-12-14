alter table submissions add column if not exists has_invoice boolean not null default false;

update submissions set has_invoice = true where invoice_mime is not null and has_invoice = false;
