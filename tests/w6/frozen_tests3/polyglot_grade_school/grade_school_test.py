# Public interface:
# class School:
#   def __init__(self)
#   def add_student(self, name, grade)
#   def roster(self)
#   def grade(self, grade_number)
#   def added(self)
#
# Canonical conventions for this exercise family:
# - add_student returns True if the student was added, False if the student is already in the roster.
# - added() returns the list of students in the order they were successfully added.

import pytest
from grade_school import School

def test_roster_is_empty_when_no_student_is_added():
    school = School()
    assert school.roster() == []

def test_grade_is_empty_when_no_student_is_added():
    school = School()
    assert school.grade(1) == []

def test_added_is_empty_when_no_student_is_added():
    school = School()
    assert school.added() == []

def test_add_student_returns_true_when_student_is_added():
    school = School()
    assert school.add_student("Aimee", 2) is True

def test_add_student_adds_to_roster():
    school = School()
    school.add_student("Aimee", 2)
    assert school.roster() == ["Aimee"]

def test_add_student_adds_to_grade():
    school = School()
    school.add_student("Aimee", 2)
    assert school.grade(2) == ["Aimee"]

def test_add_student_adds_to_added():
    school = School()
    school.add_student("Aimee", 2)
    assert school.added() == ["Aimee"]

def test_add_student_returns_false_when_student_is_already_in_roster():
    school = School()
    school.add_student("Aimee", 2)
    assert school.add_student("Aimee", 2) is False

def test_add_student_does_not_add_duplicate_to_roster():
    school = School()
    school.add_student("Aimee", 2)
    school.add_student("Aimee", 2)
    assert school.roster() == ["Aimee"]

def test_add_student_does_not_add_duplicate_to_grade():
    school = School()
    school.add_student("Aimee", 2)
    school.add_student("Aimee", 2)
    assert school.grade(2) == ["Aimee"]

def test_add_student_does_not_add_duplicate_to_added():
    school = School()
    school.add_student("Aimee", 2)
    school.add_student("Aimee", 2)
    assert school.added() == ["Aimee"]

def test_add_student_cannot_add_same_student_to_different_grade():
    school = School()
    school.add_student("Aimee", 2)
    assert school.add_student("Aimee", 3) is False
    assert school.grade(2) == ["Aimee"]
    assert school.grade(3) == []
    assert school.roster() == ["Aimee"]
    assert school.added() == ["Aimee"]

def test_adding_multiple_students_in_same_grade():
    school = School()
    school.add_student("Blair", 2)
    school.add_student("James", 2)
    school.add_student("Paul", 2)
    assert school.grade(2) == ["Blair", "James", "Paul"]

def test_adding_multiple_students_in_different_grades():
    school = School()
    school.add_student("Blair", 2)
    school.add_student("James", 3)
    school.add_student("Paul", 2)
    assert school.grade(2) == ["Blair", "Paul"]
    assert school.grade(3) == ["James"]

def test_roster_is_sorted_by_grade_then_name():
    school = School()
    school.add_student("Jim", 5)
    school.add_student("Zoe", 2)
    school.add_student("Alex", 2)
    school.add_student("Peter", 2)
    school.add_student("Charlie", 1)
    school.add_student("Barb", 1)
    school.add_student("Anna", 1)
    assert school.roster() == ["Anna", "Barb", "Charlie", "Alex", "Peter", "Zoe", "Jim"]

def test_grade_is_sorted_by_name():
    school = School()
    school.add_student("Zoe", 2)
    school.add_student("Alex", 2)
    school.add_student("Peter", 2)
    assert school.grade(2) == ["Alex", "Peter", "Zoe"]

def test_added_returns_students_in_order_added():
    school = School()
    school.add_student("Aimee", 2)
    school.add_student("Blair", 1)
    school.add_student("Charlie", 2)
    assert school.added() == ["Aimee", "Blair", "Charlie"]

def test_added_does_not_include_duplicates():
    school = School()
    school.add_student("Aimee", 2)
    school.add_student("Aimee", 2)
    school.add_student("Blair", 1)
    assert school.added() == ["Aimee", "Blair"]

def test_grade_with_no_students_in_that_grade():
    school = School()
    school.add_student("Aimee", 2)
    assert school.grade(1) == []

def test_specification_example():
    school = School()
    school.add_student("Jim", 5)
    school.add_student("Zoe", 2)
    school.add_student("Alex", 2)
    school.add_student("Peter", 2)
    school.add_student("Charlie", 1)
    school.add_student("Barb", 1)
    school.add_student("Anna", 1)
    assert school.roster() == ["Anna", "Barb", "Charlie", "Alex", "Peter", "Zoe", "Jim"]
    assert school.grade(1) == ["Anna", "Barb", "Charlie"]
    assert school.grade(2) == ["Alex", "Peter", "Zoe"]
    assert school.grade(5) == ["Jim"]
    assert school.added() == ["Jim", "Zoe", "Alex", "Peter", "Charlie", "Barb", "Anna"]
