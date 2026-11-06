from typing import Optional, List
from sqlalchemy import select
from app.models.base_model import db
from app.models.assignment_model import Assignment, Submission, SubmissionAnswer, Grade
from app.repositories import base_repo


def get_by_id(assignment_id: int) -> Optional[Assignment]:
    return base_repo.get_by_id(Assignment, assignment_id)


def get_all_assignments() -> List[Assignment]:
    return base_repo.get_all(Assignment)


def get_submission(assignment_id: Optional[int], exam_id: Optional[int], student_id: int) -> Optional[Submission]:
    stmt = select(Submission).where(Submission.student_id == student_id)
    if assignment_id:
        stmt = stmt.where(Submission.assignment_id == assignment_id)
    if exam_id:
        stmt = stmt.where(Submission.exam_id == exam_id)
    return db.session.scalar(stmt)


def save_assignment(assignment: Assignment) -> Assignment:
    return base_repo.save(assignment)


def save_submission(submission: Submission) -> Submission:
    return base_repo.save(submission)


def save_grade(grade: Grade) -> Grade:
    return base_repo.save(grade)

