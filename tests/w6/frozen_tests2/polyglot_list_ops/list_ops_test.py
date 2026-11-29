# Public interface:
# append(list1, list2)
# concat(lists)
# filter(function, list)
# length(list)
# map(function, list)
# foldl(function, list, initial)
# foldr(function, list, initial)
# reverse(list)
#
# Canonical fold convention:
# foldl calls function(accumulator, element).
# foldr calls function(element, accumulator).

import list_ops


def test_append_empty_lists():
    assert list_ops.append([], []) == []


def test_append_second_to_empty_first():
    assert list_ops.append([], [1, 2, 3]) == [1, 2, 3]


def test_append_empty_second_to_first():
    assert list_ops.append([1, 2, 3], []) == [1, 2, 3]


def test_append_non_empty_lists():
    assert list_ops.append([1, 2], [3, 4, 5]) == [1, 2, 3, 4, 5]


def test_append_strings():
    assert list_ops.append(["a"], ["b", "c"]) == ["a", "b", "c"]


def test_concat_empty_outer_list():
    assert list_ops.concat([]) == []


def test_concat_single_empty_list():
    assert list_ops.concat([[]]) == []


def test_concat_multiple_empty_lists():
    assert list_ops.concat([[], [], []]) == []


def test_concat_non_empty_lists():
    assert list_ops.concat([[1, 2], [3, 4], [5, 6]]) == [1, 2, 3, 4, 5, 6]


def test_concat_with_inner_empty_lists():
    assert list_ops.concat([[1], [], [2, 3]]) == [1, 2, 3]


def test_concat_strings():
    assert list_ops.concat([["a", "b"], ["c"]]) == ["a", "b", "c"]


def test_filter_empty_list():
    assert list_ops.filter(lambda x: True, []) == []


def test_filter_removes_all_items():
    assert list_ops.filter(lambda x: False, [1, 2, 3]) == []


def test_filter_odd_numbers():
    assert list_ops.filter(lambda x: x % 2 == 1, [1, 2, 3, 4, 5]) == [1, 3, 5]


def test_filter_positive_numbers():
    assert list_ops.filter(lambda x: x > 0, [-2, -1, 0, 1, 2]) == [1, 2]


def test_filter_strings_by_length():
    assert list_ops.filter(lambda s: len(s) > 4, ["apple", "pear", "banana", "kiwi"]) == [
        "apple",
        "banana",
    ]


def test_length_empty_list():
    assert list_ops.length([]) == 0


def test_length_single_item():
    assert list_ops.length([1]) == 1


def test_length_multiple_items():
    assert list_ops.length([1, 2, 3, 4, 5]) == 5


def test_length_strings():
    assert list_ops.length(["a", "b"]) == 2


def test_map_empty_list():
    assert list_ops.map(lambda x: x + 1, []) == []


def test_map_increments_each_item():
    assert list_ops.map(lambda x: x + 1, [1, 2, 3, 4, 5]) == [2, 3, 4, 5, 6]


def test_map_doubles_each_item():
    assert list_ops.map(lambda x: x * 2, [1, 2, 3]) == [2, 4, 6]


def test_map_converts_ints_to_strings():
    assert list_ops.map(str, [1, 2, 3]) == ["1", "2", "3"]


def test_map_uppercases_strings():
    assert list_ops.map(lambda s: s.upper(), ["a", "b"]) == ["A", "B"]


def test_foldl_empty_list_returns_initial():
    assert list_ops.foldl(lambda acc, x: acc + x, [], 0) == 0


def test_foldl_sums_list():
    assert list_ops.foldl(lambda acc, x: acc + x, [1, 2, 3, 4], 0) == 10


def test_foldl_uses_accumulator_then_element_order():
    assert list_ops.foldl(lambda acc, x: acc + [x], [1, 2, 3], []) == [1, 2, 3]


def test_foldl_subtracts_from_left():
    assert list_ops.foldl(lambda acc, x: acc - x, [1, 2, 3], 10) == 4


def test_foldl_concatenates_strings():
    assert list_ops.foldl(lambda acc, ch: acc + ch, ["a", "b", "c"], "") == "abc"


def test_foldr_empty_list_returns_initial():
    assert list_ops.foldr(lambda x, acc: x + acc, [], 0) == 0


def test_foldr_sums_list():
    assert list_ops.foldr(lambda x, acc: x + acc, [1, 2, 3, 4], 0) == 10


def test_foldr_uses_element_then_accumulator_order():
    assert list_ops.foldr(lambda x, acc: [x] + acc, [1, 2, 3], []) == [1, 2, 3]


def test_foldr_reverses_with_append_to_accumulator():
    assert list_ops.foldr(lambda x, acc: acc + [x], [1, 2, 3], []) == [3, 2, 1]


def test_foldr_concatenates_strings():
    assert list_ops.foldr(lambda x, acc: x + acc, ["a", "b", "c"], "") == "abc"


def test_reverse_empty_list():
    assert list_ops.reverse([]) == []


def test_reverse_single_item():
    assert list_ops.reverse([1]) == [1]


def test_reverse_multiple_items():
    assert list_ops.reverse([1, 2, 3]) == [3, 2, 1]


def test_reverse_strings():
    assert list_ops.reverse(["a", "b", "c"]) == ["c", "b", "a"]
