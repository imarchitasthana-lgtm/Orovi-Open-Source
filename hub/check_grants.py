import psycopg2
conn = psycopg2.connect('postgresql://postgres:postgres@127.0.0.1:54322/postgres')
cur = conn.cursor()

# Check grants for anon role
cur.execute("""
    SELECT table_name, privilege_type 
    FROM information_schema.table_privileges 
    WHERE grantee = 'anon' AND table_schema = 'public'
    ORDER BY table_name, privilege_type
""")
anon_grants = cur.fetchall()

# Check grants for authenticated role
cur.execute("""
    SELECT table_name, privilege_type 
    FROM information_schema.table_privileges 
    WHERE grantee = 'authenticated' AND table_schema = 'public'
    ORDER BY table_name, privilege_type
""")
auth_grants = cur.fetchall()

print(f'ANON grants: {len(anon_grants)}')
for t, p in anon_grants:
    print(f'  {t}: {p}')

print(f'\nAUTHENTICATED grants: {len(auth_grants)}')
for t, p in auth_grants:
    print(f'  {t}: {p}')

cur.close()
conn.close()