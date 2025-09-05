import pytest
import os
import shutil


def test_local_ocr_available():
    import importlib
    app = importlib.import_module('app')
    # If pytesseract import missing or tesseract binary not on PATH, skip
    if not getattr(app, 'TESSERACT_AVAILABLE', False) or not shutil.which('tesseract'):
        pytest.skip('Tesseract/pytesseract or tesseract binary not installed in this environment')

    sample = None
    uploads = 'uploads'
    if os.path.isdir(uploads):
        files = [f for f in os.listdir(uploads) if f.lower().endswith(('.png', '.jpg', '.jpeg'))]
        if files:
            sample = os.path.join(uploads, files[0])

    if not sample:
        pytest.skip('No image sample available in uploads/ to test local_ocr')

    result = app.local_ocr(sample)
    assert isinstance(result, str)
    assert len(result.strip()) > 0
