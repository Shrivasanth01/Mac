from typing import Tuple, Dict, Any, List, Optional
from sqlalchemy.orm import Session
from app.models.examination import GradingScale, GradingScaleRule

def calculate_grade_with_scale(
    marks_obtained: float,
    max_marks: float = 100.0,
    grading_scale: Optional[GradingScale] = None
) -> Tuple[str, float, bool]:
    """
    Calculates letter grade, grade point, and is_passing status using provided GradingScale or default CBSE.
    Returns: (grade, grade_point, is_passing)
    """
    if max_marks <= 0:
        return ("D", 4.0, True)

    pct = round((marks_obtained / max_marks) * 100.0, 2)

    if grading_scale and grading_scale.rules:
        # Match against custom grading scale rules sorted descending by min_percentage
        for rule in sorted(grading_scale.rules, key=lambda r: r.min_percentage, reverse=True):
            if pct >= rule.min_percentage:
                return (rule.grade, rule.grade_point, rule.is_passing)
        # If below lowest min, return the lowest rule
        lowest = min(grading_scale.rules, key=lambda r: r.min_percentage)
        return (lowest.grade, lowest.grade_point, lowest.is_passing)

    # Standard CBSE 9-Point Grading Scale fallback
    return calculate_cbse_grade_full(pct)


def calculate_cbse_grade_full(pct: float) -> Tuple[str, float, bool]:
    if pct >= 91.0:
        return ("A1", 10.0, True)
    elif pct >= 81.0:
        return ("A2", 9.0, True)
    elif pct >= 71.0:
        return ("B1", 8.0, True)
    elif pct >= 61.0:
        return ("B2", 7.0, True)
    elif pct >= 51.0:
        return ("C1", 6.0, True)
    elif pct >= 41.0:
        return ("C2", 5.0, True)
    elif pct >= 33.0:
        return ("D", 4.0, True)
    elif pct >= 21.0:
        return ("E1", 0.0, False)
    else:
        return ("E2", 0.0, False)


def calculate_cbse_grade(marks_obtained: float, max_marks: float = 100.0) -> Tuple[str, float]:
    """
    Backward-compatible signature used across existing codebase.
    """
    grade, gp, _ = calculate_grade_with_scale(marks_obtained, max_marks, grading_scale=None)
    return (grade, gp)


def calculate_overall_metrics(
    marks_items: List[Dict[str, Any]],
    grading_scale: Optional[GradingScale] = None
) -> Dict[str, Any]:
    """
    Aggregates subject marks to compute overall percentage, CGPA, letter grade, and promotion status.
    """
    if not marks_items:
        return {
            "total_marks_obtained": 0.0,
            "total_max_marks": 0.0,
            "percentage": 0.0,
            "overall_grade": "N/A",
            "overall_cgpa": 0.0,
            "promotion_status": "In Progress"
        }

    valid_items = [item for item in marks_items if not item.get("is_exempt")]
    
    total_obtained = sum(
        item.get("marks_obtained") or 0.0
        for item in valid_items
        if not item.get("is_absent") and item.get("marks_obtained") is not None
    )
    total_max = sum(item.get("max_marks") or 100.0 for item in valid_items)

    pct = round((total_obtained / total_max * 100.0), 2) if total_max > 0 else 0.0
    grade, _, is_passing_overall = calculate_grade_with_scale(total_obtained, total_max, grading_scale)

    # Calculate CGPA from average grade points of non-exempt, non-absent subjects
    grade_points = [
        item.get("grade_point")
        for item in valid_items
        if item.get("grade_point") is not None and not item.get("is_absent")
    ]
    cgpa = round(sum(grade_points) / len(grade_points), 2) if grade_points else 0.0

    # Promotion check:
    # 1. Subject failed check (marks_obtained < pass_marks or is_passing is False)
    failed_count = 0
    for item in valid_items:
        if item.get("is_absent"):
            failed_count += 1
            continue
        m_obt = item.get("marks_obtained")
        p_mks = item.get("pass_marks", 33.0)
        grd = item.get("grade", "")
        if m_obt is not None and m_obt < p_mks:
            failed_count += 1
        elif grd in ["E1", "E2", "F"]:
            failed_count += 1

    if failed_count == 0 and pct >= 33.0 and is_passing_overall:
        promotion_status = "Promoted"
    elif failed_count <= 2:
        promotion_status = "Compartment"
    else:
        promotion_status = "Detained"

    return {
        "total_marks_obtained": total_obtained,
        "total_max_marks": total_max,
        "percentage": pct,
        "overall_grade": grade,
        "overall_cgpa": cgpa,
        "promotion_status": promotion_status,
        "failed_subjects_count": failed_count
    }
