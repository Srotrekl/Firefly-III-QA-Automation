-- Creates the database user "qa_readonly" that tests use for checks. It may only SELECT.
-- Runs once, when the database volume is empty. The password comes from docker/.env.
\getenv readonly_password DB_READONLY_PASSWORD

CREATE ROLE qa_readonly LOGIN PASSWORD :'readonly_password';

-- :"DBNAME" and :"USER" are filled in by psql: the Firefly III database and its owner.
GRANT CONNECT ON DATABASE :"DBNAME" TO qa_readonly;
GRANT USAGE ON SCHEMA public TO qa_readonly;

-- By default every user may create temporary tables. Take that away.
REVOKE TEMPORARY ON DATABASE :"DBNAME" FROM PUBLIC;

-- Firefly III creates its tables later, on first start. "Default privileges" apply
-- the SELECT right automatically to every table that the owner creates from now on.
ALTER DEFAULT PRIVILEGES FOR ROLE :"USER" IN SCHEMA public
  GRANT SELECT ON TABLES TO qa_readonly;
