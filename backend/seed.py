"""
MathMaster Database Seeder
==========================
Tệp nạp dữ liệu mẫu ban đầu cho toàn bộ hệ thống MathMaster.

Cách chạy:
    python seed.py           # Nạp dữ liệu mẫu nếu chưa có
    python seed.py --refresh # Xóa sạch database cũ và tạo mới dữ liệu mẫu hoàn chỉnh
"""

import sys
from datetime import datetime, timedelta
from app import create_app
from app.models import (
    db, User, SchoolClass, Subject, Chapter, Topic,
    Question, QuestionOption, Exam, ExamQuestion,
    Assignment, AssignmentTarget, Submission, SubmissionAnswer, Grade,
    AiImportJob, AiImportResult
)

def run_seed(refresh=False):
    app = create_app()

    with app.app_context():
        if refresh:
            print("==================================================")
            print("⚠️  Đang xóa toàn bộ dữ liệu và bảng cũ (--refresh)...")
            db.drop_all()
            db.create_all()
            print("✅ Đã tạo lại cấu trúc bảng mới tinh!")
            print("==================================================")
        else:
            db.create_all()
            existing_admin = User.query.filter_by(email='admin@mathmaster.vn').first()
            if existing_admin:
                print("ℹ️  Dữ liệu đã tồn tại. Để làm mới hoàn toàn, chạy: python seed.py --refresh")
                return

        print("🚀 Bắt đầu quá trình nạp dữ liệu mẫu cho MathMaster...")

        # -------------------------------------------------------------
        # 1. NGƯỜI DÙNG (USERS)
        # -------------------------------------------------------------
        print(" -> Đang tạo tài khoản Người dùng...")

        admin = User(
            name='Admin MathMaster',
            email='admin@mathmaster.vn',
            role='admin',
            provider='local',
            email_verified=True,
            is_active=True
        )
        admin.set_password('Admin@123')
        db.session.add(admin)

        teacher1 = User(
            name='Thầy Hoàng Tuấn',
            email='teacher@mathmaster.vn',
            role='teacher',
            provider='local',
            email_verified=True,
            is_active=True
        )
        teacher1.set_password('Teacher@123')
        db.session.add(teacher1)

        teacher2 = User(
            name='Cô Mai Lan',
            email='teacher2@mathmaster.vn',
            role='teacher',
            provider='local',
            email_verified=True,
            is_active=True
        )
        teacher2.set_password('Teacher@123')
        db.session.add(teacher2)

        student_data = [
            ('Nguyễn Văn An', 'student1@mathmaster.vn'),
            ('Trần Thị Bình', 'student2@mathmaster.vn'),
            ('Lê Hoàng Cường', 'student3@mathmaster.vn'),
            ('Phạm Minh Đức', 'student4@mathmaster.vn'),
            ('Hoàng Thu Giang', 'student5@mathmaster.vn'),
        ]

        students = []
        for name, email in student_data:
            st = User(
                name=name,
                email=email,
                role='student',
                provider='local',
                email_verified=True,
                is_active=True
            )
            st.set_password('Student@123')
            db.session.add(st)
            students.append(st)

        db.session.flush()

        # -------------------------------------------------------------
        # 2. KHỐI LỚP (SCHOOL CLASSES)
        # -------------------------------------------------------------
        print(" -> Đang tạo Lớp học & phân công giáo viên...")

        class_9a1 = SchoolClass(name='Lớp 9A1', grade=9, description='Lớp chuyên đề Toán ôn thi tuyển sinh vào 10', teacher_id=teacher1.id)
        class_8a1 = SchoolClass(name='Lớp 8A1', grade=8, description='Toán học nâng cao Đại số & Hình học 8', teacher_id=teacher1.id)
        class_7a1 = SchoolClass(name='Lớp 7A1', grade=7, description='Toán học cơ bản & phát triển tư duy 7', teacher_id=teacher2.id)
        class_6a1 = SchoolClass(name='Lớp 6A1', grade=6, description='Toán học trực quan THCS lớp 6', teacher_id=teacher2.id)

        db.session.add_all([class_9a1, class_8a1, class_7a1, class_6a1])
        db.session.flush()

        # Phân học sinh vào lớp 9A1 và 8A1
        class_9a1.students.extend([students[0], students[1], students[4]])
        class_8a1.students.extend([students[2], students[3]])

        # -------------------------------------------------------------
        # 3. MÔN HỌC, CHƯƠNG & CHUYÊN ĐỀ (SUBJECTS, CHAPTERS, TOPICS)
        # -------------------------------------------------------------
        print(" -> Đang tạo Cây kiến thức: Môn học, Chương, Chuyên đề (Lớp 6-9)...")

        # Toán 9
        sub9 = Subject(name='Toán học 9', grade=9, semester=1, description='Chương trình Toán THCS lớp 9 GDPT mới')
        db.session.add(sub9)
        db.session.flush()

        ch9_1 = Chapter(subject_id=sub9.id, name='Chương I: Căn bậc hai và Căn bậc ba', order_index=1)
        ch9_2 = Chapter(subject_id=sub9.id, name='Chương II: Hàm số bậc nhất và Hệ hai phương trình', order_index=2)
        ch9_3 = Chapter(subject_id=sub9.id, name='Chương III: Đường tròn và Tứ giác nội tiếp', order_index=3)
        db.session.add_all([ch9_1, ch9_2, ch9_3])
        db.session.flush()

        top9_1 = Topic(chapter_id=ch9_1.id, name='Rút gọn biểu thức chứa căn bậc hai', order_index=1)
        top9_2 = Topic(chapter_id=ch9_2.id, name='Hệ hai phương trình bậc nhất hai ẩn', order_index=2)
        top9_3 = Topic(chapter_id=ch9_3.id, name='Tiếp tuyến và Tứ giác nội tiếp đường tròn', order_index=3)
        db.session.add_all([top9_1, top9_2, top9_3])

        # Toán 8
        sub8 = Subject(name='Toán học 8', grade=8, semester=1, description='Chương trình Toán THCS lớp 8')
        db.session.add(sub8)
        db.session.flush()

        ch8_1 = Chapter(subject_id=sub8.id, name='Chương I: Đa thức và Hằng đẳng thức', order_index=1)
        ch8_2 = Chapter(subject_id=sub8.id, name='Chương II: Định lý Thalès và Tam giác đồng dạng', order_index=2)
        db.session.add_all([ch8_1, ch8_2])
        db.session.flush()

        top8_1 = Topic(chapter_id=ch8_1.id, name='7 Hằng đẳng thức đáng nhớ & Phân tích đa thức', order_index=1)
        top8_2 = Topic(chapter_id=ch8_2.id, name='Định lý Thalès trong tam giác', order_index=2)
        db.session.add_all([top8_1, top8_2])

        # Toán 7 & 6
        sub7 = Subject(name='Toán học 7', grade=7, semester=1, description='Chương trình Toán THCS lớp 7')
        sub6 = Subject(name='Toán học 6', grade=6, semester=1, description='Chương trình Toán THCS lớp 6')
        db.session.add_all([sub7, sub6])
        db.session.flush()

        ch7_1 = Chapter(subject_id=sub7.id, name='Chương I: Số hữu tỉ và Số thực', order_index=1)
        ch6_1 = Chapter(subject_id=sub6.id, name='Chương I: Số tự nhiên và Số nguyên', order_index=1)
        db.session.add_all([ch7_1, ch6_1])
        db.session.flush()

        top7_1 = Topic(chapter_id=ch7_1.id, name='Phép tính với số hữu tỉ', order_index=1)
        top6_1 = Topic(chapter_id=ch6_1.id, name='Ước chung và Bội chung nhỏ nhất', order_index=1)
        db.session.add_all([top7_1, top6_1])
        db.session.flush()

        # -------------------------------------------------------------
        # 4. NGÂN HÀNG CÂU HỎI (QUESTIONS VỚI LATEX KATEX)
        # -------------------------------------------------------------
        print(" -> Đang nạp Ngân hàng câu hỏi chuẩn LaTeX (Trắc nghiệm, Điền số, Đúng/Sai, Tự luận)...")

        questions = []

        # Câu 1: Toán 9 - Single Choice
        q1 = Question(
            subject_id=sub9.id,
            chapter_id=ch9_1.id,
            topic_id=top9_1.id,
            created_by=admin.id,
            type='single',
            difficulty='medium',
            content='Cho biểu thức $P = \\sqrt{x^2 - 4x + 4} + |x - 3|$. Khi $x = 1$, giá trị của biểu thức $P$ bằng:',
            solution='Ta có $P = \\sqrt{(x - 2)^2} + |x - 3| = |x - 2| + |x - 3|$. Thay $x = 1$ vào, ta được: $P = |1 - 2| + |1 - 3| = |-1| + |-2| = 1 + 2 = 3$.',
            source='Đề thi thử vào 10 Hà Nội',
            status='published'
        )
        db.session.add(q1)
        db.session.flush()
        db.session.add_all([
            QuestionOption(question_id=q1.id, label='A', content='$P = 1$', is_correct=False),
            QuestionOption(question_id=q1.id, label='B', content='$P = 3$', is_correct=True),
            QuestionOption(question_id=q1.id, label='C', content='$P = 5$', is_correct=False),
            QuestionOption(question_id=q1.id, label='D', content='$P = -1$', is_correct=False),
        ])
        questions.append(q1)

        # Câu 2: Toán 9 - Single Choice
        q2 = Question(
            subject_id=sub9.id,
            chapter_id=ch9_2.id,
            topic_id=top9_2.id,
            created_by=admin.id,
            type='single',
            difficulty='medium',
            content='Nghiệm $(x; y)$ của hệ phương trình $\\begin{cases} 2x + y = 5 \\\\ x - 3y = -1 \\end{cases}$ là:',
            solution='Từ phương trình thứ nhất suy ra $y = 5 - 2x$. Thế vào phương trình thứ hai: $x - 3(5 - 2x) = -1 \\iff 7x - 15 = -1 \\iff 7x = 14 \\iff x = 2$. Thay lại tính được $y = 5 - 2(2) = 1$. Vậy hệ có nghiệm duy nhất $(2; 1)$.',
            source='Đề thi HK1 Toán 9',
            status='published'
        )
        db.session.add(q2)
        db.session.flush()
        db.session.add_all([
            QuestionOption(question_id=q2.id, label='A', content='$(1; 3)$', is_correct=False),
            QuestionOption(question_id=q2.id, label='B', content='$(2; 1)$', is_correct=True),
            QuestionOption(question_id=q2.id, label='C', content='$(3; -1)$', is_correct=False),
            QuestionOption(question_id=q2.id, label='D', content='$(0; 5)$', is_correct=False),
        ])
        questions.append(q2)

        # Câu 3: Toán 9 - True/False
        q3 = Question(
            subject_id=sub9.id,
            chapter_id=ch9_3.id,
            topic_id=top9_3.id,
            created_by=teacher1.id,
            type='true_false',
            difficulty='easy',
            content='Khẳng định sau đúng hay sai: "Một tứ giác có tổng hai góc đối diện bằng $180^\\circ$ thì nội tiếp được trong một đường tròn."',
            solution='Đúng. Theo định lý đảo về tứ giác nội tiếp: Nếu một tứ giác có tổng số đo hai góc đối diện bằng $180^\\circ$ thì tứ giác đó nội tiếp được trong đường tròn.',
            source='SGK Toán 9 Tập 2',
            status='published'
        )
        db.session.add(q3)
        db.session.flush()
        db.session.add_all([
            QuestionOption(question_id=q3.id, label='Đúng', content='Đúng', is_correct=True),
            QuestionOption(question_id=q3.id, label='Sai', content='Sai', is_correct=False),
        ])
        questions.append(q3)

        # Câu 4: Toán 8 - Single Choice
        q4 = Question(
            subject_id=sub8.id,
            chapter_id=ch8_1.id,
            topic_id=top8_1.id,
            created_by=teacher1.id,
            type='single',
            difficulty='easy',
            content='Khai triển hằng đẳng thức hiệu hai bình phương $A^2 - B^2$ ta được:',
            solution='Theo công thức hằng đẳng thức số 3: $A^2 - B^2 = (A - B)(A + B)$.',
            source='SGK Toán 8',
            status='published'
        )
        db.session.add(q4)
        db.session.flush()
        db.session.add_all([
            QuestionOption(question_id=q4.id, label='A', content='$(A - B)^2$', is_correct=False),
            QuestionOption(question_id=q4.id, label='B', content='$(A + B)(A - B)$', is_correct=True),
            QuestionOption(question_id=q4.id, label='C', content='$A^2 - 2AB + B^2$', is_correct=False),
            QuestionOption(question_id=q4.id, label='D', content='$(A + B)^2$', is_correct=False),
        ])
        questions.append(q4)

        # Câu 5: Toán 6 - Fill in blank
        q5 = Question(
            subject_id=sub6.id,
            chapter_id=ch6_1.id,
            topic_id=top6_1.id,
            created_by=teacher2.id,
            type='fill',
            difficulty='medium',
            content='Tìm số nguyên dương nhỏ nhất chia hết cho cả $6$, $8$ và $12$. Điền số nguyên:',
            solution='Số cần tìm là bội chung nhỏ nhất: $\\text{BCNN}(6, 8, 12) = 24$.',
            source='Toán 6 Nâng cao',
            status='published'
        )
        db.session.add(q5)
        questions.append(q5)

        # Câu 6: Toán 9 - Essay
        q6 = Question(
            subject_id=sub9.id,
            chapter_id=ch9_3.id,
            topic_id=top9_3.id,
            created_by=admin.id,
            type='essay',
            difficulty='hard',
            content='Cho đường tròn $(O; R)$ và điểm $A$ nằm ngoài đường tròn. Từ $A$ kẻ hai tiếp tuyến $AB, AC$ với $(O)$ ($B, C$ là tiếp điểm). Chứng minh rằng đường thẳng $OA$ vuông góc với đoạn thẳng $BC$.',
            solution='Vì $AB, AC$ là hai tiếp tuyến cắt nhau tại $A$, suy ra $AB = AC$ và $AO$ là tia phân giác góc $\\widehat{BAC}$. Tam giác $ABC$ cân tại $A$ có $AO$ là đường phân giác nên đồng thời là đường cao, do đó $OA \\perp BC$.',
            source='Đề tuyển sinh vào 10 chuyên',
            status='published'
        )
        db.session.add(q6)
        questions.append(q6)

        db.session.flush()

        # -------------------------------------------------------------
        # 5. ĐỀ THI MẪU (EXAMS)
        # -------------------------------------------------------------
        print(" -> Đang tạo Đề thi mẫu chuẩn cấu trúc kỳ thi...")

        exam1 = Exam(
            title='Đề kiểm tra chất lượng môn Toán 9 - Học kỳ I (Đề số 01)',
            description='Đề thi chính thức chuẩn cấu trúc tuyển sinh vào lớp 10 THPT gồm Đại số và Hình học.',
            subject_id=sub9.id,
            created_by=admin.id,
            type='test',
            duration_minutes=45,
            total_score=10.0,
            difficulty='medium',
            grade=9,
            semester=1,
            is_public=True,
            status='published'
        )
        db.session.add(exam1)
        db.session.flush()

        # Gán câu hỏi vào Exam 1
        db.session.add_all([
            ExamQuestion(exam_id=exam1.id, question_id=q1.id, order_index=1, score=2.0),
            ExamQuestion(exam_id=exam1.id, question_id=q2.id, order_index=2, score=2.0),
            ExamQuestion(exam_id=exam1.id, question_id=q3.id, order_index=3, score=2.0),
            ExamQuestion(exam_id=exam1.id, question_id=q5.id, order_index=4, score=2.0),
            ExamQuestion(exam_id=exam1.id, question_id=q6.id, order_index=5, score=2.0),
        ])

        exam2 = Exam(
            title='Kiểm tra 15 phút: Hằng đẳng thức đáng nhớ - Toán 8',
            description='Đề rèn luyện kỹ năng biến đổi đại số cơ bản và nâng cao.',
            subject_id=sub8.id,
            created_by=teacher1.id,
            type='practice',
            duration_minutes=15,
            total_score=10.0,
            difficulty='easy',
            grade=8,
            semester=1,
            is_public=True,
            status='published'
        )
        db.session.add(exam2)
        db.session.flush()
        db.session.add(ExamQuestion(exam_id=exam2.id, question_id=q4.id, order_index=1, score=10.0))

        # -------------------------------------------------------------
        # 6. BÀI TẬP VỀ NHÀ ĐƯỢC GIAO (ASSIGNMENTS)
        # -------------------------------------------------------------
        print(" -> Đang tạo Bài tập được giao cho học sinh...")

        assign1 = Assignment(
            title='Bài tập tuần 12: Đa thức, Căn thức & Rút gọn biểu thức',
            description='Các em làm đầy đủ các câu hỏi trắc nghiệm và câu tự luận. Nộp bài trực tuyến trước hạn.',
            exam_id=exam1.id,
            created_by=teacher1.id,
            start_at=datetime.utcnow() - timedelta(days=2),
            due_at=datetime.utcnow() + timedelta(days=5),
            allow_late=True
        )
        db.session.add(assign1)
        db.session.flush()

        # Giao cho Lớp 9A1
        db.session.add(AssignmentTarget(
            assignment_id=assign1.id,
            target_type='class',
            target_id=class_9a1.id
        ))

        # Bài tập 2: Giao riêng cho một số học sinh chọn lọc (ví dụ học sinh bồi dưỡng)
        assign2 = Assignment(
            title='Bài tập nâng cao: Bất đẳng thức & Cực trị Hình học 9',
            description='Bài tập tự luận nâng cao dành cho học sinh thi học sinh giỏi cấp trường. Chụp ảnh bài giải chi tiết và nộp tại đây.',
            exam_id=None,
            created_by=teacher1.id,
            start_at=datetime.utcnow() - timedelta(days=1),
            due_at=datetime.utcnow() + timedelta(days=7),
            allow_late=True
        )
        db.session.add(assign2)
        db.session.flush()

        # Giao riêng cho học sinh 1 và học sinh 2 trong lớp 9A1
        db.session.add_all([
            AssignmentTarget(assignment_id=assign2.id, target_type='student', target_id=students[0].id),
            AssignmentTarget(assignment_id=assign2.id, target_type='student', target_id=students[1].id),
        ])

        # -------------------------------------------------------------
        # 7. BÀI NỘP & CHẤM ĐIỂM MẪU (SUBMISSIONS & GRADES)
        # -------------------------------------------------------------
        print(" -> Đang tạo Bài nộp mẫu & Điểm số của giáo viên...")

        # Học sinh 1 đã nộp bài tập 1 (trắc nghiệm) và được chấm điểm
        sub1 = Submission(
            assignment_id=assign1.id,
            exam_id=exam1.id,
            student_id=students[0].id,
            started_at=datetime.utcnow() - timedelta(hours=5),
            submitted_at=datetime.utcnow() - timedelta(hours=4),
            score=8.5,
            status='graded',
            is_late=False
        )
        db.session.add(sub1)
        db.session.flush()

        # Chi tiết câu trả lời của học sinh 1 (có câu đúng, có câu sai để giáo viên kiểm tra)
        db.session.add_all([
            SubmissionAnswer(submission_id=sub1.id, question_id=q1.id, answer='A', is_correct=True, score=3.33),
            SubmissionAnswer(submission_id=sub1.id, question_id=q2.id, answer='C', is_correct=False, score=0.0, feedback='Em cần nhớ lại định lý Viète: x1*x2 = c/a chứ không phải -c/a!'),
            SubmissionAnswer(submission_id=sub1.id, question_id=q3.id, answer='A', is_correct=True, score=3.33),
        ])

        grade1 = Grade(
            submission_id=sub1.id,
            graded_by=teacher1.id,
            total_score=8.5,
            feedback='Bài làm rất tốt, tuy nhiên cần chú ý câu 2 về định lý Viète để không bị nhầm dấu!',
            graded_at=datetime.utcnow() - timedelta(hours=2)
        )
        db.session.add(grade1)

        # Học sinh 2 đã nộp bài tập 2 (tự luận) với ảnh chụp bài làm
        sub2 = Submission(
            assignment_id=assign2.id,
            student_id=students[1].id,
            started_at=datetime.utcnow() - timedelta(hours=3),
            submitted_at=datetime.utcnow() - timedelta(hours=1),
            score=None,
            status='submitted',
            is_late=False,
            file_url='https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=800&q=80'
        )
        db.session.add(sub2)

        # -------------------------------------------------------------
        # 8. AI IMPORT JOB MẪU (CHO ADMIN KIỂM DUYỆT)
        # -------------------------------------------------------------
        print(" -> Đang tạo Job AI Import câu hỏi mẫu để kiểm duyệt...")

        ai_job = AiImportJob(
            created_by=admin.id,
            query='Đề thi Toán 9 học kỳ 1 hình học đường tròn',
            grade=9,
            status='completed',
            result_count=2,
            approved_count=1
        )
        db.session.add(ai_job)
        db.session.flush()

        db.session.add_all([
            AiImportResult(
                job_id=ai_job.id,
                content='Cho đường tròn $(O; R)$ và dây cung $BC = R\\sqrt{3}$. Tính khoảng cách từ tâm $O$ đến dây $BC$.',
                type='single',
                difficulty='medium',
                options_json=[
                    {'label': 'A', 'content': '$R/2$', 'is_correct': True},
                    {'label': 'B', 'content': '$R\\sqrt{2}/2$', 'is_correct': False},
                    {'label': 'C', 'content': '$R\\sqrt{3}/2$', 'is_correct': False},
                    {'label': 'D', 'content': '$R$', 'is_correct': False},
                ],
                solution='Kẻ $OH \\perp BC$ tại $H$, suy ra $H$ là trung điểm $BC$ nên $HB = \\frac{R\\sqrt{3}}{2}$. Áp dụng định lý Pythagore trong tam giác vuông $OHB$: $OH = \\sqrt{OB^2 - HB^2} = \\sqrt{R^2 - \\frac{3R^2}{4}} = \\frac{R}{2}$.',
                source_url='https://violet.vn/de-thi-toan-thcs',
                status='approved',
                reviewed_at=datetime.utcnow()
            ),
            AiImportResult(
                job_id=ai_job.id,
                content='Tìm giá trị nhỏ nhất của biểu thức $A = x - 2\\sqrt{x - 1} + 3$ với $x \\ge 1$.',
                type='fill',
                difficulty='hard',
                options_json=[],
                solution='Ta có $A = (x - 1) - 2\\sqrt{x - 1} + 4 = (\\sqrt{x - 1} - 1)^2 + 3 \\ge 3$. Dấu "=" xảy ra khi $\\sqrt{x - 1} = 1 \\iff x = 2$. Vậy $\\min A = 3$.',
                source_url='https://hocmai.vn/toan-9-nang-cao',
                status='pending'
            ),
        ])

        # -------------------------------------------------------------
        # HOÀN TẤT & LƯU CƠ SỞ DỮ LIỆU
        # -------------------------------------------------------------
        db.session.commit()

        print("==================================================")
        print("🎉 NẠP DỮ LIỆU MẪU MATHMASTER THÀNH CÔNG RỰC RỠ!")
        print("==================================================")
        print("📋 Danh sách tài khoản thử nghiệm:")
        print("  👑 Quản trị viên (Admin):   admin@mathmaster.vn    / Admin@123")
        print("  👨‍🏫 Giáo viên 1 (Teacher):    teacher@mathmaster.vn  / Teacher@123")
        print("  👩‍🏫 Giáo viên 2 (Teacher):    teacher2@mathmaster.vn / Teacher@123")
        print("  🎓 Học sinh 1..5 (Student):  student1@mathmaster.vn / Student@123")
        print("==================================================")

if __name__ == '__main__':
    refresh_flag = '--refresh' in sys.argv
    run_seed(refresh=refresh_flag)

