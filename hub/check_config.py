from orovi.config import get_settings
s = get_settings()
print('PRIMARY_STORAGE=' + s.primary_storage)
print('DATABASE_URL=' + s.database_url)
print('POSTGRES_URL=' + str(s.postgres_url))
print('SUPABASE_URL=' + str(s.supabase_url))
print('resolved_postgres_url=' + str(s.resolved_postgres_url))