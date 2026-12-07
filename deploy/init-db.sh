#!/bin/sh
# Lancé UNE SEULE FOIS par PostgreSQL, au tout premier démarrage (volume vide).
# Crée deux comptes séparés :
#   mela31_owner : propriétaire des tables, sert uniquement aux migrations
#   mela31_app   : utilisé par le site, peut seulement lire/écrire des données
set -eu

: "${MELA31_OWNER_PASSWORD:?manquant dans .env.db}"
: "${MELA31_APP_PASSWORD:?manquant dans .env.db}"

psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d postgres \
  -v owner_pw="$MELA31_OWNER_PASSWORD" -v app_pw="$MELA31_APP_PASSWORD" <<'SQL'
CREATE ROLE mela31_owner LOGIN PASSWORD :'owner_pw';
CREATE ROLE mela31_app   LOGIN PASSWORD :'app_pw' CONNECTION LIMIT 30;
CREATE DATABASE mela31 OWNER mela31_owner;
REVOKE ALL ON DATABASE mela31 FROM PUBLIC;
GRANT CONNECT ON DATABASE mela31 TO mela31_app;
SQL

psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d mela31 <<'SQL'
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO mela31_owner;
GRANT USAGE ON SCHEMA public TO mela31_app;
-- Tout ce que mela31_owner créera plus tard (migrations) sera accessible au site,
-- mais seulement en lecture/écriture de données : pas de DROP, ALTER, TRUNCATE.
ALTER DEFAULT PRIVILEGES FOR ROLE mela31_owner IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO mela31_app;
ALTER DEFAULT PRIVILEGES FOR ROLE mela31_owner IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO mela31_app;
SQL
