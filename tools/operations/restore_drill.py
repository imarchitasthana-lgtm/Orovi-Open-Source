"""Rehearse only against the two explicitly named synthetic Podman databases.

This does not export, restore, or establish backup coverage for production.
"""
import hashlib
import json
import subprocess
import time
import uuid
from pathlib import Path

from sqlalchemy import create_engine

from orovi.infrastructure.database.models import Household, Profile, Task

SOURCE = 'orovi-migration-drill-20261018'
TARGET = 'orovi-recovery-drill-20261018'


def run(args, data=None):
    return subprocess.run(args, input=data, capture_output=True, check=True, timeout=60).stdout


def main():
    address = run(['podman', 'port', SOURCE, '5432/tcp']).decode().strip()
    assert address.startswith('127.0.0.1:') and '\n' not in address
    url = f'postgresql://postgres:synthetic-drill-only@{address}/orovi_ci'
    engine = create_engine(url)
    owner, household, first, second = [uuid.uuid4() for _ in range(4)]
    with engine.begin() as connection:
        connection.execute(Household.__table__.insert().values(id=household, name='Synthetic restore drill'))
        connection.execute(Profile.__table__.insert().values(id=owner, household_id=household, email=f'{owner}@example.invalid', display_name='Synthetic'))
        for identity in [first, second]:
            connection.execute(Task.__table__.insert().values(id=identity, owner_id=owner, household_id=household, created_by_id=owner, assigned_to_id=owner, title='Synthetic recovery evidence', task_type='personal'))
    engine.dispose()
    started = time.monotonic()
    dump = run(['podman', 'exec', SOURCE, 'pg_dump', '-U', 'postgres', '-d', 'orovi_ci', '--format=custom', '--no-owner', '--no-privileges'])
    # A synthetic archive is kept only to make the rehearsal reproducible.
    archive = Path('/tmp/orovi-synthetic-recovery.dump')
    archive.touch(mode=0o600)
    archive.write_bytes(dump)
    roles = b"DO $$ BEGIN CREATE ROLE anon NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$; DO $$ BEGIN CREATE ROLE authenticated NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$; DO $$ BEGIN CREATE ROLE service_role NOLOGIN BYPASSRLS; EXCEPTION WHEN duplicate_object THEN NULL; END $$;"
    run(['podman', 'exec', '-i', TARGET, 'psql', '-U', 'postgres', '-d', 'orovi_drill', '-v', 'ON_ERROR_STOP=1'], roles)
    # --clean is intentionally restricted to the named synthetic target.
    run(['podman', 'exec', '-i', TARGET, 'pg_restore', '-U', 'postgres', '-d', 'orovi_drill', '--clean', '--if-exists', '--no-owner', '--no-privileges', '--exit-on-error'], dump)
    query = f"select count(*) from tasks t join profiles p on t.owner_id=p.id join households h on p.household_id=h.id where p.id='{owner}' and t.id in ('{first}','{second}');"
    restored = run(['podman', 'exec', TARGET, 'psql', '-U', 'postgres', '-d', 'orovi_drill', '-At', '-c', query]).decode().strip()
    assert restored == '2'
    revision = run(['podman', 'exec', TARGET, 'psql', '-U', 'postgres', '-d', 'orovi_drill', '-At', '-c', 'select version_num from alembic_version']).decode().strip()
    assert revision == '20261003_task_workflows'
    result = {'scope': 'synthetic PostgreSQL only; not a production backup/restore', 'restored_linked_tasks': 2, 'migration_revision': revision, 'archive_sha256': hashlib.sha256(dump).hexdigest(), 'archive_bytes': len(dump), 'elapsed_seconds': round(time.monotonic()-started, 3), 'production_rpo_rto': 'not established'}
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    main()
