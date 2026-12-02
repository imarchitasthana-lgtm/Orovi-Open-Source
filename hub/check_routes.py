from orovi.main import create_app

app = create_app()

# Access routes via the app's router
print('Routes (from app.routes):')
for r in app.routes:
    path = getattr(r, 'path', getattr(r, 'path_format', str(r)))
    if 'widget' in str(path):
        print(f'  {path}')

# Try the actual routes
print()
print('Routes via app.router.routes:')
if hasattr(app, 'router') and hasattr(app.router, 'routes'):
    for r in app.router.routes:
        path = getattr(r, 'path', getattr(r, 'path_format', str(r)))
        if 'widget' in str(path):
            print(f'  {path}')
        elif path.startswith('/api'):
            print(f'  {path}')

# Check individual routers
from orovi.presentation.api.v1 import widgets as widgets_module
print()
print('Widgets router routes:')
for r in widgets_module.router.routes:
    path = getattr(r, 'path', getattr(r, 'path_format', str(r)))
    print(f'  {path}')