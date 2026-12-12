-- Edge Functions authenticate as service_role. Ensure it has DML on all
-- public tables and sequence usage regardless of project default privileges
-- (fresh projects created after certain defaults may lack them; verified on
-- scratch ewytvoryejbnktdfcagi: 42501 permission denied for service_role).

grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to service_role;
