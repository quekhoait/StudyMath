import unittest
from datetime import datetime
from unittest.mock import patch

from flask import Flask
from flask_jwt_extended import JWTManager, create_access_token

from app.controllers.exam_controller import exam_api
from app.models.assignment_model import Submission, SubmissionAnswer
from app.models.base_model import db
from app.models.exam_model import Exam, ExamQuestion
from app.models.question_model import Question, QuestionOption
from app.models.user_model import User
from app.services import exam_service
from app.utils.exception import init_error_handlers


class ExamSharingTest(unittest.TestCase):
    def setUp(self):
        app = Flask(__name__)
        app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
        app.config['JWT_SECRET_KEY'] = 'test-only-key-for-isolated-flask-client'
        JWTManager(app)
        app.register_blueprint(exam_api)
        init_error_handlers(app)
        self.client = app.test_client()
        db.init_app(app)
        context = app.app_context()
        context.push()
        self.addCleanup(context.pop)
        db.create_all()
        self.teacher = User(name='Teacher', role='teacher', email='teacher@example.com')
        self.students = [User(name=name, email=f'{name}@example.com') for name in ('a', 'b')]
        exam = Exam(title='Test', author=self.teacher, status='private', is_public=False)
        db.session.add_all([exam, *self.students])
        db.session.commit()
        self.exam_id = exam.id
        self.emails = [student.email for student in self.students]
        with patch.object(exam_service, '_notify_shared_students'):
            exam_service.share_exam_with_emails(self.exam_id, self.emails, self.teacher)

    def shared_ids(self, student):
        result = exam_service.get_exams({'scope': 'shared'}, student)
        for item in result['items']:
            self.assertEqual(item['shared_emails'], [])
        return [item['id'] for item in result['items']]

    def test_history_is_read_only_and_respects_results_and_sharing(self):
        student, other = self.students
        exam = db.session.get(Exam, self.exam_id)
        question = Question(content='1 + 1', type='single', solution='secret-solution', options=[
            QuestionOption(label='A', content='2', is_correct=True),
            QuestionOption(label='B', content='3', is_correct=False),
        ])
        short = Question(content='2 + 2', type='short_answer', options=[
            QuestionOption(label='A', content='secret-key', is_correct=True),
        ])
        binary = Question(content='2 > 1', type='true_false', options=[
            QuestionOption(label='A', content='Đúng', is_correct=True),
            QuestionOption(label='B', content='Sai', is_correct=False),
        ])
        group = Question(content='Nhận định', type='true_false_group', options=[
            QuestionOption(label=label, content=label, is_correct=True) for label in 'ABCD'
        ])
        exam.questions = [ExamQuestion(question=q, order_index=i)
                          for i, q in enumerate([question, short, binary, group], start=1)]
        first = Submission(exam=exam, student=student, submitted_at=datetime(2026, 1, 1), status='graded', score=0)
        second = Submission(exam=exam, student=student, submitted_at=datetime(2026, 1, 2), status='submitted',
                            answers=[SubmissionAnswer(question=short, answer='0'),
                                     SubmissionAnswer(question=binary, answer=''),
                                     SubmissionAnswer(question=group, answer='{"A": true, "B": false}'),
                                     SubmissionAnswer(question=question, answer='B', is_correct=False, score=0)])
        db.session.add_all([first, second, Submission(exam=exam, student=other, status='graded', score=10),
                            Submission(exam=exam, student=student, status='in_progress')])
        db.session.commit()

        def auth(user):
            return {'Authorization': 'Bearer ' + create_access_token(identity=str(user.id))}

        def history():
            response = self.client.get('/api/exams?scope=shared', headers=auth(student))
            self.assertEqual(response.status_code, 200)
            return response.json['data']['items'][0]['history']

        self.assertEqual([(row['id'], row['score']) for row in history()], [(second.id, None), (first.id, 0)])
        url = f'/api/exams/{exam.id}/history/{second.id}'
        self.assertEqual(self.client.get(url, headers=auth(other)).status_code, 404)
        self.assertEqual(self.client.put(url, headers=auth(student), json={}).status_code, 405)
        second.status = 'graded'
        second.score = 8
        db.session.commit()
        self.assertEqual(history()[0]['score'], 8)
        exam.show_solution_mode = 'never'
        db.session.commit()
        self.assertEqual([item['score'] for item in history()], [None, None])
        response = self.client.get(url, headers=auth(student))
        detail = response.json['data']
        self.assertIsNone(detail['score'])
        choice, short_answer, unanswered, statements = detail['questions']
        self.assertEqual(choice['student_answer'], 'B')
        self.assertEqual([o['content'] for o in choice['options']], ['2', '3'])
        self.assertEqual(short_answer['student_answer'], '0')
        self.assertEqual(short_answer['options'], [])
        self.assertEqual(unanswered['student_answer'], '')
        self.assertEqual([o['content'] for o in unanswered['options']], ['Đúng', 'Sai'])
        self.assertEqual(len(statements['options']), 4)
        self.assertEqual(statements['statement_answers'], {'A': True, 'B': False})
        for field in ('is_correct', 'correct_answer', 'solution', 'secret-key'):
            self.assertNotIn(field, response.get_data(as_text=True))
        exam.is_public = True
        exam.status = 'published'
        db.session.commit()
        exam_service.remove_shared_email(exam.id, student.email, self.teacher)
        self.assertEqual(self.client.get(url, headers=auth(student)).status_code, 404)

    @patch('app.utils.socket_manager.send_notification_to_user')
    def test_visibility_keeps_direct_shares_until_explicit_removal(self, _notify):
        def change(visibility):
            return exam_service.change_exam_visibility(self.exam_id, visibility, self.teacher)

        for status, transition in (
            ('pending_review', lambda: change('public')),
            ('rejected', lambda: exam_service.reject_exam(self.exam_id)),
            ('pending_review', lambda: change('public')),
            ('published', lambda: exam_service.approve_exam(self.exam_id)),
            ('private', lambda: change('private')),
        ):
            result = transition()
            self.assertEqual(result['status'], status)
            self.assertCountEqual(result['shared_emails'], self.emails)
            self.assertCountEqual(exam_service.get_shared_exams_with_students(self.teacher)[0]['shared_emails'], self.emails)
            for student in self.students:
                self.assertEqual(self.shared_ids(student), [self.exam_id])
                detail = exam_service.get_exam_detail(self.exam_id, current_user=student)
                self.assertEqual(detail['shared_emails'], [])

        remaining = exam_service.remove_shared_email(self.exam_id, self.emails[0], self.teacher)
        self.assertEqual(remaining, self.emails[1:])
        self.assertEqual(self.shared_ids(self.students[0]), [])
        self.assertEqual(self.shared_ids(self.students[1]), [self.exam_id])
        self.assertEqual(change('public')['shared_emails'], remaining)
        exam_service.approve_exam(self.exam_id)
        exam_service.remove_shared_email(self.exam_id, self.emails[1], self.teacher)
        self.assertEqual(self.shared_ids(self.students[1]), [])
        self.assertEqual(exam_service.get_shared_exams_with_students(self.teacher), [])
        self.assertTrue(exam_service.get_exam_detail(self.exam_id, current_user=self.students[1])['is_public'])
