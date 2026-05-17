from unittest import TestCase

from tree_sitter import Language, Parser
import tree_sitter_overpassql


class TestLanguage(TestCase):
    def test_can_load_grammar(self):
        try:
            Parser(Language(tree_sitter_overpassql.language()))
        except Exception:
            self.fail("Error loading Overpass QL grammar")
