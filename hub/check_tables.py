import os
os.environ['PRIMARY_STORAGE'] = 'sqlite'
from sqlalchemy import create_engine, inspect
engine = create_engine('sqlite:///orovi.db')
insp = inspect(engine)
print("All tables:")
for t in insp.get_table_names():
    print(f'  {t}')