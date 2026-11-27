"""Regulation upload validation, source viewing, audit attribution and deletion rights."""

from conftest import PDF_BYTES, wait_until


def upload(client, headers, data=PDF_BYTES, name="SEBI circular.pdf", **params):
    return client.post("/api/circulars", headers=headers, params=params, files={"file": (name, data, "application/pdf")})


def test_non_pdf_is_refused(client, officer):
    assert upload(client, officer, data=b"MZ\x90\x00 executable", name="evil.pdf").status_code == 415


def test_empty_file_is_refused(client, officer):
    assert upload(client, officer, data=b"").status_code == 400


def test_oversized_file_is_refused(client, officer):
    assert upload(client, officer, data=PDF_BYTES + b"0" * (1024 * 1024 + 10)).status_code == 413


def test_upload_is_attributed_to_the_signed_in_person_and_name_is_sanitised(client, app, officer):
    response = client.post(
        "/api/circulars", headers=officer, data={"actor": "Someone Else"},
        files={"file": ("../../secret/../SEBI-2026.pdf", PDF_BYTES + b"unique-1", "application/pdf")},
    )
    assert response.status_code == 202, response.text
    circular = response.json()["circular"]
    assert circular["file_name"] == "SEBI-2026.pdf"

    audit = client.get("/api/audit", headers=officer, params={"circular_id": circular["id"]}).json()
    assert audit[0]["actor"] == "Ananya Rao"
    assert wait_until(lambda: circular["id"] in app.state.pipeline.runs)


def test_identical_upload_is_reported_as_duplicate(client, officer):
    first = upload(client, officer, data=PDF_BYTES + b"unique-2")
    second = upload(client, officer, data=PDF_BYTES + b"unique-2")
    assert first.status_code == 202 and second.status_code == 200
    assert second.json()["duplicate"] is True


def test_source_pdf_is_served_inline(client, officer):
    circular = upload(client, officer, data=PDF_BYTES + b"unique-3").json()["circular"]
    response = client.get(f"/api/circulars/{circular['id']}/source", headers=officer)
    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert response.headers["content-disposition"].startswith("inline")
    assert response.content.startswith(b"%PDF-")


def test_only_administrators_delete_and_the_audit_names_them(client, app, officer, admin):
    circular = upload(client, officer, data=PDF_BYTES + b"unique-4").json()["circular"]
    assert wait_until(lambda: not app.state.circular_service.is_processing(circular["id"]))
    assert client.delete(f"/api/circulars/{circular['id']}", headers=officer).status_code == 403
    assert client.delete(f"/api/circulars/{circular['id']}", headers=admin, params={"actor": "Spoofed"}).status_code == 204
    assert client.get(f"/api/circulars/{circular['id']}", headers=admin).status_code == 404

    removal = [event for event in client.get("/api/audit", headers=admin).json() if event["action"] == "Removed circular"]
    assert removal[0]["actor"] == "Admin User"
