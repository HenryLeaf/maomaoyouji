"""Exercise the CLI with a one-page test volume, without touching real receipts."""
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
import os
import sys
from tempfile import TemporaryDirectory
from unittest.mock import patch

import context
import handoff
import inherit


def capture(func, *args, **kwargs):
    with redirect_stdout(StringIO()) as buf:
        func(*args, **kwargs)
    return buf.getvalue()


def packet(role, query, *options):
    cwd = Path.cwd()
    try:
        with TemporaryDirectory() as folder, patch.object(handoff, 'directory', return_value=Path(folder)), \
                patch.object(inherit, 'pages', return_value=['test volume']):
            proof = capture(handoff.show, role).split()[-1]
            with patch.object(sys, 'argv', ['context.py', role, query, '--create', '--receipt', proof, *options]):
                return capture(context.main)
    finally:
        os.chdir(cwd)
