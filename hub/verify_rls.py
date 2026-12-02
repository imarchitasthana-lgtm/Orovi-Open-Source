#!/usr/bin/env python3
"""Verify RLS status and anon grants."""
import psycopg2

conn = psycopg2.connect('postgresql://postgres:postgres@127.0.0.1:54322/postgres')
cur = conn.cursor()

# Check RLS status
cur.execute("""
    SELECT c.relname, c.relrowsecurity 
    FROM pg_class c 
    JOIN pg_namespace n ON n.oid = c.relnamespace 
    WHERE n.nspname = 'public' AND c.relkind = 'r'
    ORDER BY c.relname
""")
tables = cur.fetchall()
print('RLS Status:')
for t in tables:
    print(f'  {t[0]}: {"ON" if t[1] else "OFF"}')

# Check anon grants
cur.execute("""
    SELECT table_name, COUNT(*) as grant_count
    FROM information_schema.table_privileges
    WHERE grantee = 'anon' AND table_schema = 'public'
    GROUP BY table_name
    ORDER BY grant_count DESC
""")
grants = cur.fetchall()
print(f'\nAnon grants: {len(grants)} tables')
for g in grants:
    print(f'  {g[0]}: {g[1]} grants')

# Check service_role grants
cur.execute("""
    SELECT table_name, COUNT(*) as grant_count
    FROM information_schema.table_privileges
    WHERE grantee = 'service_role' AND table_schema = 'public'
    GROUP BY table_name
    ORDER BY grant_count DESC
""")
grants = cur.fetchall()
print(f'\nService role grants: {len(grants)} tables')
for g in grants:
    print(f'  {g[0]}: {g[1]} grants')