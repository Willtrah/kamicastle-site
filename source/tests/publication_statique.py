"""Replay the exact CI transaction with an in-memory FTPS double and no network."""
from contextlib import contextmanager, redirect_stdout
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory
from textwrap import dedent
import os
import sys
import unittest
from unittest.mock import patch

WORKFLOW = Path(__file__).resolve().parents[2] / '.github/workflows/publier.yml'
TEXT = WORKFLOW.read_text(encoding='utf-8')
CODE = dedent(TEXT.split('          # DEBUT TRANSACTION KAMI\n', 1)[1]
              .split('          # FIN TRANSACTION KAMI\n', 1)[0])
DEPLOY = {'__name__': 'test_publication'}
exec(compile(CODE, str(WORKFLOW), 'exec'), DEPLOY)
INDEX, AUDIO, MOBILE = DEPLOY['INDEX'], DEPLOY['AUDIO'], DEPLOY['MOBILE']
JS, CSS = 'assets/index-12345abc.js', 'assets/index-Abcd6789.css'
HTML = (b'<link rel="stylesheet" href="./' + CSS.encode() + b'"><div id="root"></div>'
        b'<script type="module" src="./' + JS.encode() + b'"></script>')
BUILD = {JS: b'new JS', CSS: b'new CSS', AUDIO: b'new sound', MOBILE: b'mobile', INDEX: HTML}
PROTECTED = {'porte-kami.php': b'gate', 'data/offres.json': b'offers',
             'veille/offres.json': b'private', 'sw.js': b'service', '.htaccess': b'config',
             'veille/ninja.php': b'backend', 'assets/.htaccess': b'assets-config',
             'joanna-v13.glb': b'model',
             'assets/previous-12345678.js': b'old JS', 'audio/existing.mp3': b'old track'}


class Server:
    def __init__(self):
        self.live = {**PROTECTED, INDEX: b'old HTML', CSS: b'old CSS'}
        self.before = self.live.copy()
        self.sessions = self.checks = 0
        self.fail_gate = self.fail_read = self.lose_reply = self.corrupt = None
        self.link = self.lose_target = None
        self.ops = []

    @contextmanager
    def connect(self):
        self.sessions += 1
        yield self

    def gate(self):
        self.checks += 1
        if self.checks == self.fail_gate:
            raise OSError('gate not confirmed')

    def mlsd(self, path=''):
        if not path:
            for d in ('assets', 'data', 'audio', 'veille'):
                yield d, {'type': 'dir'}
        for name in sorted(self.live):
            d, _, file = name.rpartition('/')
            if path == d:
                yield file, {'type': 'link' if name == self.link else 'file'}

    def retrbinary(self, command, callback, blocksize):
        verb, name = command.split(' ')
        assert verb == 'RETR'
        self.ops.append(('read', name))
        if self.fail_read == name:
            raise OSError('unreadable file')
        callback(self.live[name])

    def storbinary(self, command, buf, blocksize):
        verb, name = command.split(' ')
        assert verb == 'STOR' and name.endswith('.tmp') and name not in self.live
        data = buf.read()
        self.ops.append(('stage', name))
        self.live[name] = b'incomplete' if data == self.corrupt else data

    def rename(self, old, new):
        self.ops.append(('rename', new))
        if self.lose_target == new:
            self.lose_target = None
            self.live.pop(new)
            raise OSError('incomplete rename')
        self.live[new] = self.live.pop(old)
        if self.lose_reply == new:
            self.lose_reply = None
            raise OSError('lost confirmation')

    def deploy(self, files=BUILD):
        with patch('socket.socket', side_effect=AssertionError('network forbidden')), redirect_stdout(StringIO()):
            DEPLOY['publish'](files, self.connect, self.gate)


class Offline(unittest.TestCase):
    def setUp(self):
        self.server = Server()

    def unchanged(self):
        self.assertEqual(self.server.before, {n: b for n, b in self.server.live.items() if not n.endswith('.tmp')})

    def test_control_flow(self):
        self.assertIn('set -euo pipefail\n          npm ci', TEXT)
        self.assertIn('npm run check 2>&1 | tee ../types.txt', TEXT)
        self.assertIn("if: github.ref == 'refs/heads/main'", TEXT)
        self.assertNotIn('actions/checkout', TEXT.split('\n  publier:\n')[1])
        self.assertNotIn('mirror -R', TEXT)
        self.assertNotIn('.delete(', CODE)
        self.assertNotIn('rmd(', CODE)

    def test_mobile_restored(self):
        s = self.server
        s.live[MOBILE] = s.before[MOBILE] = b'previous avatar'
        s.corrupt = BUILD[MOBILE]
        with self.assertRaises(RuntimeError):
            s.deploy()
        self.unchanged()

    def test_build(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            for name, data in {**BUILD, **PROTECTED}.items():
                p = root / name
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_bytes(data)
            self.assertEqual(DEPLOY['package'](root), {**BUILD, 'assets/previous-12345678.js': b'old JS'})
            (root / INDEX).write_bytes(HTML.replace(JS.encode(), b'assets/missing-12345678.js'))
            with self.assertRaises(RuntimeError):
                DEPLOY['package'](root)
            (root / INDEX).write_bytes(HTML)
            (root / 'assets' / 'shell.php-12345678.js').write_bytes(b'invalid')
            with self.assertRaises(RuntimeError):
                DEPLOY['package'](root)

    def test_success_and_replay(self):
        s = self.server
        s.deploy()
        self.assertEqual(s.live, {**s.before, **BUILD})
        self.assertEqual(s.checks, 3)
        first = next(i for i, op in enumerate(s.ops) if op[0] == 'stage')
        self.assertEqual({name for op, name in s.ops[:first] if op == 'read'}, {CSS, INDEX})
        self.assertFalse(any(name in PROTECTED for _, name in s.ops))
        self.assertEqual([name for op, name in s.ops if op == 'rename'][-1], INDEX)
        s.ops.clear()
        s.deploy()
        self.assertTrue(all(op == 'read' for op, _ in s.ops))

    def test_preflight_has_no_side_effects(self):
        for attr, value in [('fail_read', INDEX), ('fail_gate', 1), ('fail_gate', 2),
                            ('link', CSS), ('link', 'joanna-v13.glb'), ('link', 'porte-kami.php')]:
            with self.subTest(attr=attr, value=value):
                s = Server()
                setattr(s, attr, value)
                with self.assertRaises((RuntimeError, OSError)):
                    s.deploy()
                self.assertEqual(s.live, s.before)
                self.assertTrue(all(op == 'read' for op, _ in s.ops))

    def test_lost_reply_after_index_swap(self):
        self.server.lose_reply = INDEX
        with self.assertRaises(OSError):
            self.server.deploy()
        self.assertEqual(self.server.sessions, 2)
        self.unchanged()

    def test_interrupted_rename_restores_missing_index(self):
        self.server.lose_target = INDEX
        with self.assertRaises(OSError):
            self.server.deploy()
        self.unchanged()

    def test_artifact_digest(self):
        fingerprint = DEPLOY['fingerprint']
        expected = fingerprint(BUILD)
        self.assertEqual(expected, fingerprint(dict(reversed(list(BUILD.items())))))
        self.assertNotEqual(expected, fingerprint({**BUILD, JS: b'incomplete'}))
        self.assertNotEqual(expected, fingerprint({k: v for k, v in BUILD.items() if k != CSS}))

    def test_bad_staged_audio(self):
        self.server.corrupt = BUILD[AUDIO]
        with self.assertRaises(RuntimeError):
            self.server.deploy()
        self.unchanged()

    def test_gate_failure_after_activation(self):
        s = self.server
        s.fail_gate = 3
        with self.assertRaises(OSError):
            s.deploy()
        self.assertEqual(s.sessions, 2)
        self.assertEqual(s.checks, 4)
        self.unchanged()

    def test_concurrent_index_change_aborts(self):
        s = self.server
        original = s.gate
        def gate():
            original()
            if s.checks == 2:
                s.live[INDEX] = b'another publisher'
        s.gate = gate
        with self.assertRaises(RuntimeError):
            s.deploy()
        self.assertEqual(s.live[INDEX], b'another publisher')
        self.assertEqual(s.live[CSS], s.before[CSS])

    def test_preserve_dependencies_if_index_rollback_is_uncertain(self):
        s = self.server
        def gate():
            if s.live[INDEX] == HTML:
                s.live[INDEX] = b'concurrent revision'
                raise OSError()
        s.gate = gate
        with self.assertRaises(RuntimeError):
            s.deploy()
        self.assertEqual(s.live[INDEX], b'concurrent revision')
        self.assertEqual(s.live[JS], BUILD[JS])


if __name__ == '__main__':
    if len(sys.argv) > 1:
        bundle = DEPLOY['package'](Path(sys.argv.pop(1)))
        print('Validated static bundle:', len(bundle), 'files,', sum(map(len, bundle.values())), 'bytes')

        def test_built_bundle_rollback(self):
            self.server.fail_gate = 3
            with self.assertRaises(OSError):
                self.server.deploy(bundle)
            self.assertEqual(self.server.checks, 4)
            self.unchanged()

        Offline.test_built_bundle_rollback = test_built_bundle_rollback
        if 'GITHUB_OUTPUT' in os.environ:
            with open(os.environ['GITHUB_OUTPUT'], 'a', encoding='utf-8') as output:
                print('sha256=' + DEPLOY['fingerprint'](bundle), file=output)
    unittest.main(verbosity=2)
