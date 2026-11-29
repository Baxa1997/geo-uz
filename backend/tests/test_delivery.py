"""The report's PDF (29 Nov 2026): a page the site answers in the report's place is never taken for the report.

On the server, Vercel's Security Checkpoint answered Chrome with one page ("Failed to verify your browser"), which
came back as a PDF of 19 KB: past the size check, and it would have been downloaded, kept and emailed.
"""

from pathlib import Path

import pytest

from app import delivery


def fake_pdf(page_count: int) -> bytes:
    """A PDF as Chrome writes one: each page's object plainly, one `/Pages`, padded past the size check."""
    body = b"".join(b"%d 0 obj << /Type /Page /Parent 2 0 R >> endobj\n" % (index + 3) for index in range(page_count))
    return b"%PDF-1.4\n2 0 obj << /Type /Pages /Count " + str(page_count).encode() + b" >> endobj\n" + body + b"%" * 6000


def printing(monkeypatch, document: bytes) -> None:
    """Chrome stood in for: found, and writing `document` where it is told to print."""
    monkeypatch.setattr(delivery, "_chrome", lambda: "chrome")

    def run(command, **_):
        target = next(part.split("=", 1)[1] for part in command if part.startswith("--print-to-pdf="))
        Path(target).write_bytes(document)

    monkeypatch.setattr(delivery.subprocess, "run", run)


def test_pages_counts_page_objects_not_the_tree():
    assert delivery.pages(fake_pdf(1)) == 1
    assert delivery.pages(fake_pdf(35)) == 35


def test_a_one_page_answer_is_not_the_report(monkeypatch):
    printing(monkeypatch, fake_pdf(1))
    with pytest.raises(delivery.DeliveryError) as refused:
        delivery.pdf("project", "run", "en")
    assert refused.value.args[0] == "not_the_report"


def test_a_report_of_several_pages_is_returned(monkeypatch):
    document = fake_pdf(12)
    printing(monkeypatch, document)
    assert delivery.pdf("project", "run", "en") == document
