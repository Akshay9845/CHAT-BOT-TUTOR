import importlib


def test_import_app():
    m = importlib.import_module('app')
    assert hasattr(m, 'app')
