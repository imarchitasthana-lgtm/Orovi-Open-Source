import os
os.environ['PRIMARY_STORAGE'] = 'sqlite'
from sqlalchemy import create_engine, inspect
engine = create_engine('sqlite:///orovi.db')
insp = inspect(engine)
for t in insp.get_table_names():
    if 'habit' in t.lower() or 'health' in t.lower() or 'goal' in t.lower():
        print(f'  {t}')
        for col in insp.get_columns(t):
            print(f'    {col["name"]}: {col["type"]}')