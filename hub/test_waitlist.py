from orovi.config import get_settings
from orovi.infrastructure.storage.local_table_store import LocalTableStore
from orovi.infrastructure.database.engine import Database
from orovi.application.waitlist.waitlist_service import WaitlistService
from orovi.application.dto.waitlist_dto import WaitlistSignupIn
import asyncio

async def test():
    settings = get_settings()
    db = Database(settings.database_url)
    store = LocalTableStore(db)
    service = WaitlistService(store=store, settings=settings)
    
    # First signup - get referral code
    result1 = await service.signup(
        WaitlistSignupIn(email='user1@test.com'),
        client_ip='127.0.0.1'
    )
    print('User1 Result:', result1)
    
    # Second signup with referral code
    referral_code = result1['referral_code']
    result2 = await service.signup(
        WaitlistSignupIn(email='user2@test.com', referral_code=referral_code),
        client_ip='127.0.0.2'
    )
    print('User2 Result:', result2)
    
    # Check referral stats for user1
    from orovi.application.services.referral_service import ReferralService
    referral_service = ReferralService(store)
    stats = await referral_service.get_referral_stats('user1@test.com')
    print('Referral Stats:', stats)

asyncio.run(test())