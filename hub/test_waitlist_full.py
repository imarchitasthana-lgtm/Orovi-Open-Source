import asyncio
from orovi.config import get_settings
from orovi.infrastructure.database.engine import Database
from orovi.infrastructure.storage.local_table_store import LocalTableStore
from orovi.application.waitlist.waitlist_service import WaitlistService
from orovi.application.dto.waitlist_dto import WaitlistSignupIn

async def test():
    settings = get_settings()
    db = Database(settings.database_url)
    store = LocalTableStore(db)
    service = WaitlistService(store=store, settings=settings)
    
    # Test signup
    result = await service.signup(
        WaitlistSignupIn(email="test@example.com"),
        client_ip='127.0.0.1'
    )
    print('Result:', result)
    
    # Test duplicate
    result2 = await service.signup(
        WaitlistSignupIn(email="test@example.com"),
        client_ip='127.0.0.1'
    )
    print('Duplicate result:', result2)
    
    # Test referral
    result3 = await service.signup(
        WaitlistSignupIn(email="test2@example.com", referral_code=result.get("referral_code")),
        client_ip='127.0.0.1'
    )
    print('Referral result:', result3)

asyncio.run(test())