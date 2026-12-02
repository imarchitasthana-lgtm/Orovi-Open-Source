import psycopg2
conn = psycopg2.connect('postgresql://postgres:postgres@127.0.0.1:54322/postgres')
cur = conn.cursor()
cur.execute("SELECT version_num FROM alembic_version")
print('alembic_version:', cur.fetchone())
cur.execute("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' ORDER BY table_name")
tables = cur.fetchall()
print(f'Total tables: {len(tables)}')
for t in tables:
    print(' ', t[0])
cur.close()
conn.close()