/**
 * @file Tree-sitter parser for Overpass QL
 * @author Based on the Overpass QL Specification
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

function commaSep1(rule) {
  return seq(rule, repeat(seq(',', rule)));
}

export default grammar({
  name: 'overpassql',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  // Handle precedence for mathematical, logical, and relational expressions
  precedences: $ => [
    [
      'unary',
      'multiply',
      'add',
      'compare',
      'equality',
      'and',
      'or',
      'ternary'
    ]
  ],

  conflicts: $ => [
    [$.out_statement],
    [$.query_statement],
    [$.recurse_statement],
    [$.is_in_statement],
    [$.map_to_area_statement],
    [$.local_statement],
    [$.standalone_compare],
    [$.compare_block],
  ],


  rules: {
    source_file: $ => seq(
      optional($.settings),
      repeat($._statement)
    ),

    // ---------- SETTINGS ----------
    settings: $ => seq(
      repeat1(seq('[', $.setting, ']')),
      ';'
    ),

    setting: $ => seq(
      $.identifier, // e.g. out, timeout, maxsize, bbox, date, diff
      optional(seq(
        ':',
        choice(
          $.identifier,
          $.string,
          $.number,
          $.csv_config,
          $.bbox_config,
          $.turbo_macro // Allows macros like [bbox: {{bbox}}] or [date: {{date}}]
        )
      ))
    ),

    csv_config: $ => seq(
      'csv', '(',
      commaSep1($.csv_field),
      optional(seq(';', choice('true', 'false'), optional(seq(';', $.string)))),
      ')'
    ),

    csv_field: $ => choice(
      $.string,
      $.identifier,
      seq('::', choice($.identifier, $.string)) // captures meta fields like ::id, ::"id", ::type, ::count
    ),

    bbox_config: $ => seq(
      $._coordinate_or_macro, ',', $._coordinate_or_macro, ',', $._coordinate_or_macro, ',', $._coordinate_or_macro
    ),

    // ---------- STATEMENTS ----------
    _statement: $ => choice(
      seq($._terminated_statement, ';'),
      $._block_statement
    ),

    _terminated_statement: $ => choice(
      $.out_statement,
      $.query_statement,
      $.item_statement,
      $.recurse_statement,
      $.is_in_statement,
      $.map_to_area_statement,
      $.timeline_statement,
      $.local_statement,
      $.convert_statement,
      $.make_statement,
      $.standalone_compare,
      $.macro_statement,
      $.union_block,
      $.difference_block,
      $.compare_block
    ),

    _block_statement: $ => choice(
      $.if_block,
      $.for_block,
      $.foreach_block,
      $.complete_block,
      $.retro_block,
      $.standalone_macro,
      $.union_block,
      $.difference_block
    ),

    out_statement: $ => seq(
      optional($.in_set),
      'out',
      repeat($.out_param)
    ),

    out_param: $ => choice(
      'body', 'skel', 'tags', 'meta', 'ids', 'noids',
      'geom', 'bb', 'center',
      'asc', 'qt', 'count',
      $.number,
      $.bbox_filter,
      $.turbo_macro
    ),

    query_statement: $ => seq(
      optional($.in_set),
      $.element_type,
      repeat($._filter),
      optional($.out_set)
    ),

    item_statement: $ => seq(
      $.in_set,
      optional($.out_set)
    ),

    recurse_statement: $ => seq(
      optional($.in_set),
      choice('<', '<<', '>', '>>'),
      optional($.out_set)
    ),

    is_in_statement: $ => seq(
      optional($.in_set),
      'is_in',
      optional(seq('(', $._coordinate_or_macro, ',', $._coordinate_or_macro, ')')),
      optional($.out_set)
    ),

    map_to_area_statement: $ => seq(
      optional($.in_set),
      'map_to_area',
      optional($.out_set)
    ),

    timeline_statement: $ => seq(
      'timeline',
      '(',
      $.element_type,
      ',',
      $.evaluator,
      optional(seq(',', $.evaluator)),
      ')',
      optional($.out_set)
    ),

    local_statement: $ => seq(
      optional($.in_set),
      'local',
      optional(choice('ll', 'llb')),
      optional($.out_set)
    ),

    convert_statement: $ => seq(
      'convert',
      $.identifier,
      optional(commaSep1($.tag_assignment))
    ),

    make_statement: $ => seq(
      'make',
      $.identifier,
      optional(commaSep1($.make_tag_assignment))
    ),

    standalone_compare: $ => seq(
      optional($.in_set),
      'compare',
      optional(seq('(', 'delta', ':', $.evaluator, ')')),
      optional($.out_set)
    ),

    macro_statement: $ => seq(
      $.turbo_macro,
      optional($.out_set)
    ),

    // ---------- BLOCKS ----------
    union_block: $ => seq(
      '(',
      repeat($._statement),
      ')',
      optional($.out_set)
    ),

    difference_block: $ => seq(
      '(',
      $._statement,
      '-',
      $._statement,
      ')',
      optional($.out_set)
    ),

    compare_block: $ => seq(
      optional($.in_set),
      'compare',
      optional(seq('(', 'delta', ':', $.evaluator, ')')),
      optional($.out_set),
      '{',
      repeat($._statement),
      '}'
    ),

    if_block: $ => prec.right(seq(
      'if', '(', $.evaluator, ')',
      choice(seq('{', repeat($._statement), '}'), $._statement),
      optional(seq('else', choice(seq('{', repeat($._statement), '}'), $._statement)))
    )),

    for_block: $ => seq(
      'for',
      optional($.in_set),
      optional($.out_set),
      '(', $.evaluator, ')',
      choice(seq('{', repeat($._statement), '}'), $._statement)
    ),

    foreach_block: $ => seq(
      'foreach',
      optional($.in_set),
      optional($.out_set),
      choice(seq('{', repeat($._statement), '}'), $._statement)
    ),

    complete_block: $ => seq(
      'complete',
      optional(seq('(', $.number, ')')),
      optional($.in_set),
      optional($.out_set),
      choice(seq('{', repeat($._statement), '}'), $._statement)
    ),

    retro_block: $ => seq(
      'retro',
      '(', $.evaluator, ')',
      choice(seq('{', repeat($._statement), '}'), $._statement)
    ),

    standalone_macro: $ => $.turbo_macro,

    // ---------- SET MANIPULATION ----------
    set_name: $ => choice($.identifier, '_'),
    in_set: $ => seq('.', $.set_name),
    out_set: $ => seq('->', '.', $.set_name),

    // ---------- FILTERS ----------
    _filter: $ => choice(
      $.tag_filter,
      $.bbox_filter,
      $.recurse_filter,
      $.id_filter,
      $.around_filter,
      $.poly_filter,
      $.newer_filter,
      $.changed_filter,
      $.user_filter,
      $.area_filter,
      $.pivot_filter,
      $.if_filter,
      $.in_set_filter,
      $.macro_filter
    ),

    tag_filter: $ => seq(
      '[',
      choice(
        seq('!', $.string_or_ident),                                                                              // [!key]
        seq('~', $.string_or_ident, '~', $.string_or_ident, optional(seq(',', 'i'))),                             // [~keyregex~valueregex]
        seq($.string_or_ident, choice('=', '!=', '~', '!~'), $.string_or_ident, optional(seq(',', 'i'))),         // [key=value]
        $.string_or_ident                                                                                         // [key]
      ),
      ']'
    ),

    bbox_filter: $ => seq(
      '(', $._coordinate_or_macro, ',', $._coordinate_or_macro, ',', $._coordinate_or_macro, ',', $._coordinate_or_macro, ')'
    ),

    recurse_filter: $ => seq(
      '(',
      choice('w', 'r', 'bn', 'bw', 'br', 'way_cnt', 'way_link'),
      optional($.in_set),
      optional(seq(':', choice($.string, $.identifier, seq($.number, optional(seq('-', optional($.number))))))),
      ')'
    ),

    id_filter: $ => seq(
      '(',
      choice(
        $.number,
        seq('id', ':', commaSep1($.string_or_ident))
      ),
      ')'
    ),

    around_filter: $ => seq(
      '(', 'around', optional($.in_set), ':', choice($.number, $.turbo_macro),
      optional(seq(',', commaSep1($._coordinate_or_macro))),
      ')'
    ),

    poly_filter: $ => seq(
      '(', 'poly', ':', $.string, ')'
    ),

    newer_filter: $ => seq(
      '(', 'newer', ':', $.string, ')'
    ),

    changed_filter: $ => seq(
      '(', 'changed', ':', $.string, optional(seq(',', $.string)), ')'
    ),

    user_filter: $ => seq(
      '(', choice('user', 'uid', 'user_touched', 'uid_touched'), ':', commaSep1($.string_or_ident), ')'
    ),

    area_filter: $ => seq(
      '(', 'area', optional(choice($.in_set, seq(':', $.number))), ')'
    ),

    pivot_filter: $ => seq(
      '(', 'pivot', optional($.in_set), ')'
    ),

    if_filter: $ => seq(
      '(', 'if', ':', $.evaluator, ')'
    ),

    in_set_filter: $ => seq('.', $.set_name),

    macro_filter: $ => seq('(', $.turbo_macro, ')'),

    // ---------- EVALUATORS & EXPRESSIONS ----------
    evaluator: $ => choice(
      $._evaluator_literal,
      $._evaluator_property,
      $._evaluator_tag,
      $._evaluator_function,
      $._evaluator_aggregator,
      $._evaluator_stat_count,
      $._evaluator_unary,
      $._evaluator_binary,
      $._evaluator_ternary,
      seq('(', $.evaluator, ')')
    ),

    _evaluator_literal: $ => choice(
      $.number,
      $.string,
      $.turbo_macro
    ),

    _evaluator_property: $ => seq(
      $.set_name, '.', $.identifier // e.g. group.val
    ),

    _evaluator_tag: $ => choice(
      seq('t', '[', $.evaluator, ']'),
      seq('is_tag', '(', $.evaluator, ')'),
      '::'
    ),

    _evaluator_function: $ => choice(
      // Parameterless functions
      seq(choice(
        'id', 'type', 'version', 'timestamp', 'changeset', 'uid', 'user', 'keys',
        'count_tags', 'count_members', 'count_distinct_members', 'pos', 'mtype', 'ref', 'role', 'angle', 'is_closed', 'geom', 'length', 'lat', 'lon'
      ), '(', ')'),
      
      // Functions with 1+ parameters
      seq(choice(
        'count_by_role', 'count_distinct_by_role', 'per_member', 'per_vertex',
        'number', 'is_number', 'suffix', 'abs', 'date', 'is_date', 'center', 'trace', 'hull',
        'lrs_min', 'lrs_max', 'lrs_in', 'lrs_isect', 'lrs_union',
        'pt', 'lstr', 'poly'
      ), '(', commaSep1($.evaluator), ')')
    ),

    _evaluator_aggregator: $ => seq(
      optional(seq($.set_name, '.')),
      choice('u', 'set', 'min', 'max', 'sum', 'gcat'),
      '(', $.evaluator, ')'
    ),

    _evaluator_stat_count: $ => seq(
      optional(seq($.set_name, '.')),
      'count',
      '(', $.plural_element_type, ')' // Count uses plural versions of the element types
    ),

    _evaluator_unary: $ => prec('unary', seq(
      choice('!', '-'),
      $.evaluator
    )),

    _evaluator_binary: $ => choice(
      prec.left('multiply', seq($.evaluator, choice('*', '/'), $.evaluator)),
      prec.left('add',      seq($.evaluator, choice('+', '-'), $.evaluator)),
      prec.left('compare',  seq($.evaluator, choice('<', '<=', '>', '>='), $.evaluator)),
      prec.left('equality', seq($.evaluator, choice('==', '!='), $.evaluator)),
      prec.left('and',      seq($.evaluator, '&&', $.evaluator)),
      prec.left('or',       seq($.evaluator, '||', $.evaluator))
    ),

    _evaluator_ternary: $ => prec.right('ternary', seq(
      $.evaluator, '?', $.evaluator, ':', $.evaluator
    )),

    // ---------- UTILITIES & TOKENS ----------
    element_type: $ => choice(
      'node', 'n', 'way', 'w', 'relation', 'rel', 'r',
      'nwr', 'nw', 'wr', 'nr',
      'derived', 'area'
    ),

    plural_element_type: $ => choice(
      'nodes', 'ways', 'relations', 'deriveds',
      'nwr', 'nw', 'wr', 'nr'
    ),

    tag_assignment: $ => choice(
      seq($.string_or_ident, '=', $.evaluator),
      seq('::', $.string_or_ident, '=', $.evaluator),
      seq('::', '=', $.evaluator),
      seq('!', $.string_or_ident)
    ),

    make_tag_assignment: $ => choice(
      $.tag_assignment,
      seq($.set_name, '::', '=', $.evaluator)
    ),

    // Allow # prefix to elegantly support standard wrapper templates like #AREA or #TAG
    identifier: $ => /#?[a-zA-Z_][a-zA-Z0-9_]*/,

    number: $ => /[0-9]+(\.[0-9]+)?/,

    coordinate: $ => seq(optional('-'), $.number),

    _coordinate_or_macro: $ => choice($.coordinate, $.turbo_macro),

    string: $ => choice(
      seq('"', repeat(choice(/[^"\\]+/, /\\./)), '"'),
      seq("'", repeat(choice(/[^'\\]+/, /\\./)), "'")
    ),

    string_or_ident: $ => choice(
      $.string, 
      $.identifier, 
      seq(optional('-'), $.number), 
      $.turbo_macro
    ),

    turbo_macro: $ => token(choice(
      /\{\{([^}]|\}[^}])*\}\}/,
      /%[a-zA-Z]+/,
      /@[a-zA-Z0-9_]+@/
    )),

    comment: $ => token(choice(
      seq('//', /.*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/')
    )),
  }
});