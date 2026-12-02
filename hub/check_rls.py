import psycopg2
conn = psycopg2.connect('postgresql://postgres:postgres@127.0.0.1:54322/postgres')
cur = conn.cursor()
cur.execute("SELECT relname, relrowsecurity FROM pg_class WHERE relkind='r' AND relnamespace=(SELECT oid FROM pg_namespace WHERE nspname='public') ORDER BY relname")
tables = cur.fetchall()
print('Table RLS status:')
for t in tables:
    print(f'  {t[0]}: RLS={"on" if t[1] else "off"}')
cur.close()
conn.close()