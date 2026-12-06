from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app


@pytest.fixture()
def client(tmp_path) -> Generator[TestClient, None, None]:
    engine = create_engine(
        f"sqlite:///{(tmp_path / 'test.db').as_posix()}",
        connect_args={"check_same_thread": False},
    )
    TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    engine.dispose()


@pytest.fixture()
def auth_headers(client: TestClient) -> dict[str, str]:
    response = client.post(
        "/api/auth/register",
        json={
            "email": "engineer@aquacycle.example.com",
            "full_name": "Test Engineer",
            "password": "StrongPass123!",
        },
    )
    assert response.status_code == 201, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


@pytest.fixture()
def sample(client: TestClient, auth_headers: dict[str, str]) -> dict:
    response = client.post(
        "/api/samples",
        headers=auth_headers,
        json={
            "source": "Kitchen",
            "volume_l": 80,
            "ph": 6.6,
            "tds_ppm": 720,
            "turbidity_ntu": 260,
            "notes": "Measured with handheld meter.",
        },
    )
    assert response.status_code == 201, response.text
    return response.json()
