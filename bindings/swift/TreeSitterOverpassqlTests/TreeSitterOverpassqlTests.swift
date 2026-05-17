import XCTest
import SwiftTreeSitter
import TreeSitterOverpassql

final class TreeSitterOverpassqlTests: XCTestCase {
    func testCanLoadGrammar() throws {
        let parser = Parser()
        let language = Language(language: tree_sitter_overpassql())
        XCTAssertNoThrow(try parser.setLanguage(language),
                         "Error loading Overpass QL grammar")
    }
}
