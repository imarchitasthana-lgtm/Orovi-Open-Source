from orovi.infrastructure.ai.fake_ai_provider import FakeAIProvider


def test_chat_receives_owned_workspace_and_respects_journal_opt_out(client, auth_headers):
    container = client.app.state.container
    provider = FakeAIProvider()
    container._ai_provider = provider
    note = client.post(
        "/api/v1/records/notes",
        headers=auth_headers,
        json={"payload": {"title": "Workspace recall", "content": "Read my blue notebook"}},
    )
    assert note.status_code == 201
    entry = client.get("/api/v1/journal/today", headers=auth_headers).json()["data"]
    saved = client.put(
        f"/api/v1/journal/{entry['id']}",
        headers=auth_headers,
        json={"content": "Journal-only secret orchid", "revision_id": entry["revision_id"]},
    )
    assert saved.status_code == 200
    assert (
        client.patch(
            "/api/v1/privacy/preferences",
            headers=auth_headers,
            json={"remember_journal_entries": False},
        ).status_code
        == 200
    )
    response = client.post(
        "/api/v1/ai/chat",
        headers=auth_headers,
        json={"user_message": "Find my notebook and orchid", "stream": False},
    )
    assert response.status_code == 200, response.text
    prompt = " ".join(message.content for message in provider.calls[-1].messages)
    assert "Read my blue notebook" in prompt
    assert "Journal-only secret orchid" not in prompt
