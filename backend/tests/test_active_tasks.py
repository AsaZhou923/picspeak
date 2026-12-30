from __future__ import annotations

import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.deps import CurrentActor, get_db, get_optional_actor  # noqa: E402
from app.api.routers.tasks import router  # noqa: E402
from app.db.models import UserPlan  # noqa: E402


class ActiveTasksTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine('sqlite://', connect_args={'check_same_thread': False}, poolclass=StaticPool)
        self.addCleanup(engine.dispose)
        self.db = Session(engine)
        self.addCleanup(self.db.close)
        # Deliberately omit prompt/request_payload and other private columns:
        # the discoverability query must not load full ORM objects.
        for table in ('review_tasks', 'image_generation_tasks'):
            mode = ", mode TEXT DEFAULT 'pro'" if table == 'review_tasks' else ''
            self.db.execute(text(f'''CREATE TABLE {table} (
                id INTEGER PRIMARY KEY, owner_user_id INTEGER, public_id TEXT,
                status TEXT, progress INTEGER, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP {mode}
            )'''))
            for index, status in enumerate(('PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED', 'EXPIRED', 'DEAD_LETTER', 'PENDING')):
                self.db.execute(
                    text(f'INSERT INTO {table} (owner_user_id, public_id, status, progress) VALUES (:owner,:id,:status,42)'),
                    {'owner': 2 if index == 6 else 1, 'id': f'{table}-{index}', 'status': status},
                )
        self.db.commit()
        self.actor = CurrentActor(SimpleNamespace(id=1, plan=UserPlan.free))
        self.app = FastAPI()
        self.app.include_router(router)
        self.app.dependency_overrides[get_db] = lambda: self.db
        self.app.dependency_overrides[get_optional_actor] = lambda: self.actor
        self.client = TestClient(self.app)
        self.addCleanup(self.client.close)

    def test_only_own_unfinished_work_is_visible_per_kind(self):
        for kind, table in [('review', 'review_tasks'), ('generation', 'image_generation_tasks')]:
            response = self.client.get('/me/active-tasks', params={'kind': kind})
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.headers['cache-control'], 'private, no-store')
            rows = response.json()
            self.assertEqual([r['task_id'] for r in rows], [f'{table}-1', f'{table}-0'])
            self.assertEqual(set(rows[0]), {'task_id', 'progress', 'status', 'mode', 'created_at'})
            self.assertEqual(rows[0]['mode'], 'pro' if kind == 'review' else None)
            self.assertEqual(rows[0]['progress'], 42)
            self.db.execute(text(f"UPDATE {table} SET status='SUCCEEDED' WHERE owner_user_id=1"))
            self.db.commit()
            self.assertEqual(self.client.get('/me/active-tasks', params={'kind': kind}).json(), [])

    def test_existing_guest_uses_the_rate_limit_without_creating_an_identity(self):
        self.actor.plan = UserPlan.guest
        with patch('app.api.routers.tasks.enforce_guest_api_rate_limit') as limit, \
             patch('app.api.routers.tasks.guest_rate_limit_scope_key', return_value='test'):
            response = self.client.get('/me/active-tasks?kind=review')
        self.assertEqual(response.status_code, 200)
        limit.assert_called_once_with(self.db, self.actor, '/me/active-tasks', 'test')
        self.assertNotIn('set-cookie', response.headers)

    def test_missing_credentials_and_invalid_kind_fail_closed(self):
        self.assertEqual(self.client.get('/me/active-tasks?kind=unknown').status_code, 422)
        del self.app.dependency_overrides[get_optional_actor]
        with patch('app.api.deps.create_guest_user') as create_guest:
            response = self.client.get('/me/active-tasks?kind=review')
        self.assertEqual(response.status_code, 401)
        self.assertNotIn('set-cookie', response.headers)
        create_guest.assert_not_called()
