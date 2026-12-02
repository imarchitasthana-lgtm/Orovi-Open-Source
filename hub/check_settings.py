from orovi.config import get_settings
s = get_settings()
print('PRIMARY_STORAGE:', s.primary_storage)
print('DATABASE_URL:', s.database_url)
print('POSTGRES_URL:', s.postgres_url)
print('SUPABASE_URL:', s.supabase_url)
print('uses_supabase:', s.uses_supabase)
print('resolved_postgres_url:', s.resolved_postgres_url)