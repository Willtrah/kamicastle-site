"""Contrôles hors réseau. Les réponses serveur et toutes les commandes gh sont simulées."""
import contextlib
import io
import json
import unittest
from unittest.mock import call, patch
from urllib.error import HTTPError

import idees_vers_issues as index


def reponse(data):
    return io.BytesIO(json.dumps({"status": 1, "data": data}).encode())


def dossier():
    return reponse([{"file": "idees.json"}])


def boite():
    idee = {"id": "test-identifiant", "fait": False, "texte": "contenu-test"}
    return reponse({"content": json.dumps([idee, idee, {"id": "traite", "fait": True}])})


class TestIndex(unittest.TestCase):
    def setUp(self):
        stack = contextlib.ExitStack()
        self.addCleanup(stack.close)
        stack.enter_context(patch.dict(index.os.environ, {"CPANEL_TOKEN": "simulation"}))
        self.ouvrir = stack.enter_context(patch.object(index.urllib.request, "build_opener")).return_value.open
        self.github = stack.enter_context(patch.object(index, "gh", return_value="[]"))
        self.pause = stack.enter_context(patch.object(index.time, "sleep"))
        self.log = stack.enter_context(contextlib.redirect_stdout(io.StringIO()))

    def test_reprise_lecture_seule_et_une_creation_anonyme(self):
        self.ouvrir.side_effect = [io.BytesIO(b""), io.BytesIO(b"contenu-test"), dossier(), boite()]
        index.main()
        self.assertEqual(self.pause.call_args_list, [call(5), call(10)])
        creations = [c for c in self.github.call_args_list if c.args[:2] == ("issue", "create")]
        self.assertEqual(len(creations), 1)
        for prive in ("contenu-test", "test-identifiant", "simulation"):
            self.assertNotIn(prive, self.log.getvalue() + str(self.github.call_args_list))
        self.assertIn("réponse vide", self.log.getvalue())
        self.assertIn("réponse non JSON", self.log.getvalue())

    def test_erreurs_transitoires_bornees(self):
        self.ouvrir.side_effect = [TimeoutError(), HTTPError("", 503, "", {}, None), io.BytesIO(b" ")]
        with self.assertRaisesRegex(SystemExit, "tentative 3/3"):
            index.main()
        self.assertEqual(self.ouvrir.call_count, 3)
        self.github.assert_not_called()

    def test_refus_sans_seconde_tentative(self):
        self.ouvrir.side_effect = HTTPError("", 403, "", {}, None)
        with self.assertRaisesRegex(SystemExit, "HTTP 403"):
            index.main()
        self.pause.assert_not_called()
        self.github.assert_not_called()

    def test_repertoire_invalide_ou_boite_corrompue(self):
        for suite in ([reponse([{}])], [dossier(), reponse({"content": "invalide"})],
                      [dossier(), reponse({"content": '[{"id": "abc"}]'})]):
            self.ouvrir.side_effect = suite
            with self.assertRaises(SystemExit):
                index.main()
        self.pause.assert_not_called()
        self.github.assert_not_called()

    def test_absence_confirmee(self):
        self.ouvrir.side_effect = [reponse([{"file": "autre"}])]
        index.main()
        self.github.assert_not_called()

    def test_historique_present_ou_incomplet(self):
        self.ouvrir.side_effect = [dossier(), boite(), dossier(), boite()]
        self.github.return_value = '[{"body":"test-identifiant"}]'
        index.main()
        self.github.return_value = '['
        with self.assertRaisesRegex(SystemExit, "Historique"):
            index.main()
        self.assertFalse(any(c.args[:2] == ("issue", "create") for c in self.github.call_args_list))

    def test_ecriture_github_jamais_rejouee(self):
        self.ouvrir.side_effect = [dossier(), boite()]
        self.github.side_effect = ["", "[]", TimeoutError()]
        with self.assertRaises(TimeoutError):
            index.main()
        self.assertEqual(self.github.call_count, 3)
        self.pause.assert_not_called()


if __name__ == "__main__":
    unittest.main()
