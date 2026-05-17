package tree_sitter_overpassql_test

import (
	"testing"

	tree_sitter "github.com/tree-sitter/go-tree-sitter"
	tree_sitter_overpassql "github.com/n0kovo/tree-sitter-overpassql/bindings/go"
)

func TestCanLoadGrammar(t *testing.T) {
	language := tree_sitter.NewLanguage(tree_sitter_overpassql.Language())
	if language == nil {
		t.Errorf("Error loading Overpass QL grammar")
	}
}
