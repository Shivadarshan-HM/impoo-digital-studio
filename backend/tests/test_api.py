import asyncio
import json
import sys
import unittest
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

# Ensure backend package root is on sys.path
BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.database import Base, get_db  # noqa: E402
from app.main import app, request_history  # noqa: E402
from app.routers.admin_upload import _is_valid_image_magic  # noqa: E402


async def call_asgi(
    asgi_app,
    method: str,
    path: str,
    *,
    json_body: dict | None = None,
    headers: dict[str, str] | None = None,
    raw_body: bytes | None = None,
) -> tuple[int, dict[str, str], dict | list | str]:
    """Minimal zero-dependency ASGI test client for FastAPI."""
    query_string = b""
    if "?" in path:
        path, qs = path.split("?", 1)
        query_string = qs.encode("utf-8")

    body_bytes = raw_body or b""
    req_headers: list[tuple[bytes, bytes]] = [(b"host", b"testserver")]
    if json_body is not None:
        body_bytes = json.dumps(json_body).encode("utf-8")
        req_headers.append((b"content-type", b"application/json"))
    if headers:
        for k, v in headers.items():
            req_headers.append((k.lower().encode("utf-8"), v.encode("utf-8")))

    scope = {
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": method.upper(),
        "scheme": "http",
        "path": path,
        "raw_path": path.encode("utf-8"),
        "query_string": query_string,
        "headers": req_headers,
        "client": ("127.0.0.1", 12345),
        "server": ("testserver", 80),
    }

    sent_body = False
    status_code = 500
    resp_headers: dict[str, str] = {}
    chunks: list[bytes] = []

    async def receive():
        nonlocal sent_body
        if not sent_body:
            sent_body = True
            return {"type": "http.request", "body": body_bytes, "more_body": False}
        return {"type": "http.disconnect"}

    async def send(message):
        nonlocal status_code, resp_headers
        if message["type"] == "http.response.start":
            status_code = message["status"]
            resp_headers = {
                k.decode("utf-8").lower(): v.decode("utf-8")
                for k, v in message.get("headers", [])
            }
        elif message["type"] == "http.response.body":
            chunks.append(message.get("body", b""))

    await asgi_app(scope, receive, send)
    raw = b"".join(chunks).decode("utf-8")
    try:
        parsed = json.loads(raw) if raw else ""
    except json.JSONDecodeError:
        parsed = raw
    return status_code, resp_headers, parsed


class BackendAPITests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.engine = create_engine(
            "sqlite:///:memory:",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        cls.TestingSessionLocal = sessionmaker(
            autocommit=False, autoflush=False, bind=cls.engine
        )
        Base.metadata.create_all(bind=cls.engine)

        def override_get_db():
            db = cls.TestingSessionLocal()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db

    @classmethod
    def tearDownClass(cls):
        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=cls.engine)

    def setUp(self):
        request_history.clear()

    def _req(self, method: str, path: str, **kwargs):
        return asyncio.run(call_asgi(app, method, path, **kwargs))

    def test_01_health_and_security_headers(self):
        status, headers, body = self._req("GET", "/health")
        self.assertEqual(status, 200)
        self.assertEqual(body, {"status": "healthy"})
        self.assertEqual(headers.get("x-content-type-options"), "nosniff")
        self.assertEqual(headers.get("x-frame-options"), "DENY")

    def test_02_auth_register_login_and_single_admin(self):
        status, _, body = self._req("GET", "/api/v1/auth/register-status")
        self.assertEqual(status, 200)
        self.assertTrue(body["registration_open"])

        status, _, _ = self._req(
            "POST",
            "/api/v1/auth/register",
            json_body={
                "email": "admin@example.com",
                "password": "StrongPassword123!",
                "confirm_password": "StrongPassword123!",
            },
        )
        self.assertEqual(status, 201)

        # Second registration must be rejected
        status, _, _ = self._req(
            "POST",
            "/api/v1/auth/register",
            json_body={
                "email": "second@example.com",
                "password": "StrongPassword123!",
                "confirm_password": "StrongPassword123!",
            },
        )
        self.assertEqual(status, 403)

        # Login succeeds
        status, _, token_body = self._req(
            "POST",
            "/api/v1/auth/login",
            json_body={"email": "admin@example.com", "password": "StrongPassword123!"},
        )
        self.assertEqual(status, 200)
        self.assertIn("access_token", token_body)
        self.__class__.token = token_body["access_token"]

        # Protected /me works with bearer token and fails without
        status, _, _ = self._req("GET", "/api/v1/auth/me")
        self.assertEqual(status, 401)

        status, _, me_body = self._req(
            "GET",
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {self.__class__.token}"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(me_body["email"], "admin@example.com")

    def test_03_categories_photos_and_public_filtering(self):
        auth_headers = {"Authorization": f"Bearer {self.__class__.token}"}

        # Create two categories with colliding explicit slug -> second gets unique slug
        s1, _, c1 = self._req(
            "POST",
            "/api/v1/admin/categories",
            headers=auth_headers,
            json_body={"name": "Pre Wedding", "slug": "pre-wedding", "is_published": True},
        )
        self.assertEqual(s1, 201)
        self.assertEqual(c1["slug"], "pre-wedding")

        s2, _, c2 = self._req(
            "POST",
            "/api/v1/admin/categories",
            headers=auth_headers,
            json_body={"name": "Pre Wedding 2", "slug": "pre-wedding", "is_published": False},
        )
        self.assertEqual(s2, 201)
        self.assertEqual(c2["slug"], "pre-wedding-1")

        # Add published & unpublished photos to c1
        sp1, _, p1 = self._req(
            "POST",
            "/api/v1/admin/photos",
            headers=auth_headers,
            json_body={
                "category_id": c1["id"],
                "image_url": "https://res.cloudinary.com/demo/image/upload/v1/a.jpg",
                "is_cover": False,
                "is_published": True,
            },
        )
        self.assertEqual(sp1, 201)
        self.assertTrue(p1["is_cover"])  # Auto-promoted when category had no cover

        sp2, _, p2 = self._req(
            "POST",
            "/api/v1/admin/photos",
            headers=auth_headers,
            json_body={
                "category_id": c1["id"],
                "image_url": "https://res.cloudinary.com/demo/image/upload/v1/b.jpg",
                "is_cover": False,
                "is_published": True,
            },
        )
        self.assertEqual(sp2, 201)

        # Hide photo 2 via PATCH /admin/photos/{id}
        su, _, pu = self._req(
            "PATCH",
            f"/api/v1/admin/photos/{p2['id']}",
            headers=auth_headers,
            json_body={"is_published": False},
        )
        self.assertEqual(su, 200)
        self.assertFalse(pu["is_published"])

        # Public API only sees published category & published photo
        spub, _, pub_cats = self._req("GET", "/api/v1/public/categories")
        self.assertEqual(spub, 200)
        self.assertEqual(len(pub_cats), 1)
        self.assertEqual(pub_cats[0]["slug"], "pre-wedding")
        self.assertEqual(pub_cats[0]["photo_count"], 1)

        spub_photos, _, pub_photos = self._req(
            "GET", "/api/v1/public/categories/slug/pre-wedding/photos"
        )
        self.assertEqual(spub_photos, 200)
        self.assertEqual(len(pub_photos), 1)

    def test_04_public_leads_honeypot_and_settings(self):
        # Honeypot lead succeeds with id=0 without hitting DB
        s_hp, _, hp_body = self._req(
            "POST",
            "/api/v1/public/leads",
            json_body={
                "name": "Bot User",
                "phone": "1234567890",
                "email": "bot@example.com",
                "event_type": "Wedding",
                "message": "Spam message content",
                "hp_website": "https://spam.example",
            },
        )
        self.assertEqual(s_hp, 201)
        self.assertEqual(hp_body["id"], 0)

        # Real lead persists
        s_real, _, real_body = self._req(
            "POST",
            "/api/v1/public/leads",
            json_body={
                "name": "Aarav",
                "phone": "+91 99999 88888",
                "email": "aarav@example.com",
                "event_type": "Pre-Wedding",
                "event_date": "2026-12-25",
                "message": "Interested in a Mysore shoot.",
            },
        )
        self.assertEqual(s_real, 201)
        self.assertGreater(real_body["id"], 0)

        # Public settings endpoint returns defaults cleanly
        s_set, _, set_body = self._req("GET", "/api/v1/public/settings")
        self.assertEqual(s_set, 200)
        self.assertIn("studio_name", set_body)
        self.assertIn("phone", set_body)

    def test_05_image_magic_validation(self):
        self.assertTrue(_is_valid_image_magic(b"\xff\xd8\xff\xe0" + b"\x00" * 16))
        self.assertTrue(_is_valid_image_magic(b"\x89PNG\r\n\x1a\n" + b"\x00" * 16))
        self.assertTrue(_is_valid_image_magic(b"RIFF\x00\x00\x00\x00WEBP" + b"\x00" * 8))
        self.assertFalse(_is_valid_image_magic(b"<svg><script>alert(1)</script></svg>"))
        self.assertFalse(_is_valid_image_magic(b"short"))


if __name__ == "__main__":
    unittest.main()
