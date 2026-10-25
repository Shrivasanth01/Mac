from typing import Tuple, Dict, Any, List

def calculate_cbse_grade(marks_obtained: float, max_marks: float = 100.0) -> Tuple[str, float]:
    """
    Standard CBSE 9-Point Grading Scale:
    Marks Range (%) | Grade | Grade Point
    91 - 100        | A1    | 10.0
    81 - 90         | A2    | 9.0
    71 - 80         | B1    | 8.0
    61 - 70         | B2    | 7.0
    51 - 60         | C1    | 6.0
    41 - 50         | C2    | 5.0
    33 - 40         | D     | 4.0
    21 - 32         | E1    | 0.0 (Needs Improvement)
    00 - 20         | E2    | 0.0 (Needs Improvement)
    """
    if max_marks <= 0:
        return ("D", 4.0)
    
    pct = round((marks_obtained / max_marks) * 100.0, 2)

    if pct >= 91.0:
        return ("A1", 10.0)
    elif pct >= 81.0:
        return ("A2", 9.0)
    elif pct >= 71.0:
        return ("B1", 8.0)
    elif pct >= 61.0:
        return ("B2", 7.0)
    elif pct >= 51.0:
        return ("C1", 6.0)
    elif pct >= 41.0:
        return ("C2", 5.0)
    elif pct >= 33.0:
        return ("D", 4.0)
    elif pct >= 21.0:
        return ("E1", 0.0)
    else:
        return ("E2", 0.0)


def calculate_overall_metrics(marks_items: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Aggregates subject marks to compute overall percentage, CGPA, and letter grade.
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

    total_obtained = sum(item.get("marks_obtained") or 0.0 for item in marks_items if not item.get("is_absent"))
    total_max = sum(item.get("max_marks") or 100.0 for item in marks_items)
    
    pct = round((total_obtained / total_max * 100.0), 2) if total_max > 0 else 0.0
    grade, _ = calculate_cbse_grade(total_obtained, total_max)
    
    # Calculate CGPA from average grade points
    grade_points = [item.get("grade_point") for item in marks_items if item.get("grade_point") is not None]
    cgpa = round(sum(grade_points) / len(grade_points), 2) if grade_points else 0.0
    
    # Promotion check: Must score at least 33% overall and no E1/E2 in core subjects
    has_failed_subject = any(item.get("grade") in ["E1", "E2"] for item in marks_items)
    promotion_status = "Promoted" if (pct >= 33.0 and not has_failed_subject) else "Needs Improvement / Compartment"

    return {
        "total_marks_obtained": total_obtained,
        "total_max_marks": total_max,
        "percentage": pct,
        "overall_grade": grade,
        "overall_cgpa": cgpa,
        "promotion_status": promotion_status
    }
