from orovi.config import get_settings
from orovi.infrastructure.database.engine import Database
from orovi.infrastructure.storage.local_table_store import LocalTableStore
from orovi.application.waitlist.waitlist_service import WaitlistService

settings = get_settings()
db = Database(settings.database_url)
store = LocalTableStore(db)
service = WaitlistService(store=store, settings=settings)
print('Services initialized successfully')
print('SMTP configured:', service.smtp_configured)