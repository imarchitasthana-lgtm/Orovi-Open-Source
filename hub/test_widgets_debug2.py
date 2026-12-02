from fastapi.testclient import TestClient
from jose import jwt
from datetime import datetime, timedelta, UTC
import uuid
from orovi.main import create_app
from orovi.config import Settings

# Create test settings with minimal config
settings = Settings(
    DATABASE_URL="sqlite:///./test_widgets.db",
    SUPABASE_JWT_SECRET="test-supabase-secret",
    HUB_JWT_SECRET="test-hub-secret",
    PRIMARY_STORAGE="local",
    OROVI_ENV="development",
)

app = create_app(settings)
client = TestClient(app, raise_server_exceptions=True)

# Create a test token
def create_test_token(user_id: str | uuid.UUID, email: str = "test@example.com") -> str:
    now = datetime.now(UTC)
    payload = {
        "sub": str(user_id),
        "email": email,
        "role": "authenticated",
        "aud": "authenticated",
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=1)).timestamp()),
    }
    return jwt.encode(payload, "test-supabase-secret", algorithm="HS256")

token = create_test_token(uuid.uuid4())
headers = {"Authorization": f"Bearer {token}"}

# Test briefing endpoint
print("Testing /api/v1/widgets/briefing/morning...")
try:
    response = client.get("/api/v1/widgets/briefing/morning", headers=headers)
    print(f"  Status: {response.status_code}")
    print(f"  Body: {response.json()}")
except Exception as e:
    print(f"  Error: {e}")
    import traceback
    traceback.print_exc()

# Test integrations/status
print("\nTesting /api/v1/widgets/integrations/status...")
try:
    response = client.get("/api/v1/widgets/integrations/status", headers=headers)
    print(f"  Status: {response.status_code}")
    print(f"  Body: {response.json()}")
except Exception as e:
    print(f"  Error: {e}")
    import traceback
    traceback.print_exc()

# Test usage/tokens
print("\nTesting /api/v1/widgets/usage/tokens...")
try:
    response = client.get("/api/v1/widgets/usage/tokens", headers=headers)
    print(f"  Status: {response.status_code}")
    print(f"  Body: {response.json()}")
except Exception as e:
    print(f"  Error: {e}")
    import traceback
    traceback.print_exc()