from sqlalchemy import create_engine, text
engine = create_engine('sqlite:///./orovi.db')
with engine.connect() as conn:
    result = conn.execute(text('SELECT * FROM alembic_version'))
    for row in result:
        print('alembic_version:', row)
    result = conn.execute(text('SELECT name FROM sqlite_master WHERE type="table" ORDER BY name'))
    for row in result:
        print('table:', row[0])