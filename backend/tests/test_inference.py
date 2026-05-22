"""
tests/test_inference.py
Run: pytest tests/
"""
import numpy as np
import pytest
from services.inference import analyze_frame, grade_from_score, build_result_dict


def test_analyze_frame_returns_correct_schema():
    dummy = np.zeros((480, 640, 3), dtype=np.uint8)
    result, annotated = analyze_frame(dummy)

    assert "asana" in result
    assert "confidence" in result
    assert "score" in result
    assert "grade" in result
    assert "mistakes" in result
    assert "steps" in result
    assert "keypoints" in result
    assert "debug" in result

    assert isinstance(result["score"], int)
    assert 0 <= result["score"] <= 100
    assert isinstance(result["confidence"], float)
    assert 0.0 <= result["confidence"] <= 1.0
    assert result["grade"] in ["A+", "A", "B", "C", "D", "F"]


def test_grade_from_score():
    assert grade_from_score(100) == "A+"
    assert grade_from_score(95)  == "A+"
    assert grade_from_score(85)  == "A"
    assert grade_from_score(75)  == "B"
    assert grade_from_score(65)  == "C"
    assert grade_from_score(50)  == "D"
    assert grade_from_score(30)  == "F"


def test_build_result_dict():
    r = build_result_dict("tadasana", 0.9, 88, "A", [], [])
    assert r["asana"] == "tadasana"
    assert len(r["steps"]) > 0
