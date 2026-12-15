-- =============================================================================
-- DEALFLOW — Migration 0006: investment strategy of each asset
-- An asset can suit one or more strategies (e.g. value-add and opportunistic).
-- The same vocabulary as investor_criteria.strategies, so matching can compare them.
-- Idempotent: safe to run more than once.
-- =============================================================================
alter table public.assets add column if not exists strategies text[] not null default '{}';

alter table public.assets drop constraint if exists assets_strategies_valid;
alter table public.assets add constraint assets_strategies_valid
  check (strategies <@ array['core','core_plus','value_add','opportunistic','development']::text[]);
