from __future__ import annotations

import io
import random
from datetime import datetime

from docx import Document
from flask import Flask, render_template, request, send_file

from comments import (
    COMPETENCY_COMMENTS,
    QUALITY_COMMENTS,
    SUBJECT_COMMENTS,
)

app = Flask(__name__)


def choose_comment(pool: list[str], subject: str | None = None) -> str:
    """Pick a random comment and format subject if provided."""
    template = random.choice(pool)
    return template.format(subject=subject) if subject else template


def build_comments(form_data: dict[str, str]) -> dict[str, str]:
    """Generate comments for subject, competencies, and qualities."""
    subject = form_data["subject"]
    completion = form_data["completion"]

    subject_pool = SUBJECT_COMMENTS[completion]
    subject_comment = choose_comment(subject_pool, subject=subject)

    competency_comment = " ".join(
        choose_comment(COMPETENCY_COMMENTS[item])
        for item in form_data.getlist("competencies")
    )
    quality_comment = " ".join(
        choose_comment(QUALITY_COMMENTS[item])
        for item in form_data.getlist("qualities")
    )

    full_comment = " ".join(
        part
        for part in [subject_comment, competency_comment, quality_comment]
        if part
    )

    return {
        "subject_comment": subject_comment,
        "competency_comment": competency_comment,
        "quality_comment": quality_comment,
        "full_comment": f"Em {full_comment}".strip(),
    }


def build_docx(form_data: dict[str, str], comments: dict[str, str]) -> io.BytesIO:
    document = Document()
    document.add_heading("Nhận xét học sinh", level=1)

    metadata = [
        f"Họ và tên: {form_data['student_name']}",
        f"Lớp: {form_data['class_level']}",
        f"Môn học: {form_data['subject']}",
        f"Thời điểm đánh giá: {form_data['evaluation_time']}",
        f"Mức độ hoàn thành: {form_data['completion']}",
        f"Ngày tạo: {datetime.now().strftime('%d/%m/%Y')}",
    ]
    for line in metadata:
        document.add_paragraph(line)

    document.add_paragraph("")
    document.add_paragraph("Nhận xét môn học:")
    document.add_paragraph(f"Em {comments['subject_comment']}")
    if comments["competency_comment"]:
        document.add_paragraph("Nhận xét năng lực:")
        document.add_paragraph(f"Em {comments['competency_comment']}")
    if comments["quality_comment"]:
        document.add_paragraph("Nhận xét phẩm chất:")
        document.add_paragraph(f"Em {comments['quality_comment']}")

    document.add_paragraph("")
    document.add_paragraph("Nhận xét tổng hợp:")
    document.add_paragraph(comments["full_comment"])

    buffer = io.BytesIO()
    document.save(buffer)
    buffer.seek(0)
    return buffer


@app.route("/", methods=["GET", "POST"])
def index():
    if request.method == "POST":
        comments = build_comments(request.form)
        if request.form.get("action") == "download":
            docx_file = build_docx(request.form, comments)
            filename = f"nhan-xet-{request.form['student_name']}.docx"
            return send_file(
                docx_file,
                as_attachment=True,
                download_name=filename,
                mimetype="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )

        return render_template("index.html", form=request.form, comments=comments)

    return render_template("index.html", form=None, comments=None)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
