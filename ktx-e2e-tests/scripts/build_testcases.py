import json
import re
import sys
from datetime import datetime
from pathlib import Path

from openpyxl import Workbook
from openpyxl.formatting.rule import CellIsRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

sys.path.insert(0, str(Path(__file__).resolve().parent))
from testcases_data import BUGS, MODULES, TEST_CASES  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "testcases" / "KTX_E2E_TestCases.xlsx"
RESULTS = ROOT / "test-results" / "results.json"

FONT = "Arial"
NAVY = "1F3864"
BLUE = "D9E2F3"
GREY = "F2F2F2"
THIN = Side(style="thin", color="A6A6A6")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
WRAP_TOP = Alignment(wrap_text=True, vertical="top")
CENTER = Alignment(horizontal="center", vertical="center", wrap_text=True)

PASS, FAIL, NOT_RUN = "Pass", "Fail", "Chưa chạy"
TC_PATTERN = re.compile(r"\[(TC_[A-Z]+_\d+)\]")


def font(**kwargs):
    return Font(name=FONT, **{"size": 10, **kwargs})


def module_of(tc_id):
    return MODULES[tc_id.split("_")[1]]


def load_results():
    if not RESULTS.exists():
        return {}, None
    data = json.loads(RESULTS.read_text(encoding="utf-8"))
    found = {}

    def walk(suite):
        for spec in suite.get("specs", []):
            match = TC_PATTERN.search(spec.get("title", ""))
            if not match:
                continue
            for test in spec.get("tests", []):
                found[match.group(1)] = test
        for child in suite.get("suites", []):
            walk(child)

    for suite in data.get("suites", []):
        walk(suite)
    start = data.get("stats", {}).get("startTime")
    return found, start


def outcome(test):
    if test is None:
        return NOT_RUN, "", ""
    status = test.get("status")
    annotations = test.get("annotations", [])
    known_bug = next((a.get("description", "") for a in annotations if a.get("type") == "fail"), None)
    results = test.get("results") or [{}]
    duration = sum(r.get("duration", 0) for r in results) / 1000
    if status == "skipped":
        return NOT_RUN, "Bị bỏ qua khi chạy", duration
    if known_bug is not None and status == "expected":
        return FAIL, f"Tái hiện lỗi đã biết: {known_bug}", duration
    if status in ("expected", "flaky"):
        note = "Đúng như kết quả mong đợi" + (" (chạy lại mới đạt)" if status == "flaky" else "")
        return PASS, note, duration
    errors = [e.get("message", "") for r in results for e in r.get("errors", [])]
    message = re.sub(r"\x1b\[[0-9;]*m", "", errors[0] if errors else "Lỗi không xác định")
    return FAIL, message.strip().splitlines()[0][:300], duration


def spec_ids():
    ids = set()
    for path in (ROOT / "tests").rglob("*.spec.ts"):
        ids.update(TC_PATTERN.findall(path.read_text(encoding="utf-8")))
    return ids


def style_header(ws, row, columns):
    for col in range(1, columns + 1):
        cell = ws.cell(row=row, column=col)
        cell.font = font(bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor=NAVY)
        cell.alignment = CENTER
        cell.border = BORDER


def build_testcase_sheet(wb, results):
    ws = wb.create_sheet("Test Cases")
    headers = [
        "STT", "Mã TC", "Phân hệ", "Chức năng", "Tiêu đề test case", "Tiền điều kiện",
        "Các bước thực hiện", "Dữ liệu kiểm thử", "Kết quả mong đợi", "Mức độ ưu tiên",
        "Loại kiểm thử", "Tự động hóa", "File script", "Kết quả thực tế", "Trạng thái",
        "Thời gian (giây)", "Ghi chú",
    ]
    widths = [6, 13, 24, 20, 38, 32, 48, 30, 55, 12, 16, 11, 34, 40, 12, 10, 24]
    ws.append(headers)
    style_header(ws, 1, len(headers))
    ws.row_dimensions[1].height = 32
    for idx, width in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(idx)].width = width

    bug_by_tc = {
        tc_id.strip(): f'{bug["id"]} ({bug["status"].lower()})'
        for bug in BUGS
        for tc_id in bug["tc"].split(",")
    }
    for index, case in enumerate(TEST_CASES, start=1):
        module, script = module_of(case["id"])
        status, actual, duration = outcome(results.get(case["id"]))
        steps = "\n".join(f"{i}. {step}" for i, step in enumerate(case["steps"], start=1))
        expected = "\n".join(f"- {item}" for item in case["expected"])
        note = bug_by_tc.get(case["id"], "")
        ws.append([
            index, case["id"], module, case["feature"], case["title"], case["pre"], steps,
            case["data"] or "-", expected, case["priority"], case["kind"], "Có", script,
            actual, status, duration if duration != "" else None, note,
        ])
        row = ws.max_row
        for col in range(1, len(headers) + 1):
            cell = ws.cell(row=row, column=col)
            cell.font = font()
            cell.border = BORDER
            cell.alignment = WRAP_TOP
        for col in (1, 2, 10, 11, 12, 15, 16):
            ws.cell(row=row, column=col).alignment = Alignment(horizontal="center", vertical="top", wrap_text=True)
        ws.cell(row=row, column=2).font = font(bold=True)
        ws.cell(row=row, column=16).number_format = "0.0"
        if index % 2 == 0:
            for col in range(1, len(headers) + 1):
                ws.cell(row=row, column=col).fill = PatternFill("solid", fgColor="FAFBFD")

    last = ws.max_row
    status_range = f"O2:O{last}"
    ws.conditional_formatting.add(status_range, CellIsRule(operator="equal", formula=[f'"{PASS}"'],
                                  fill=PatternFill("solid", fgColor="C6EFCE"), font=Font(name=FONT, color="006100", bold=True)))
    ws.conditional_formatting.add(status_range, CellIsRule(operator="equal", formula=[f'"{FAIL}"'],
                                  fill=PatternFill("solid", fgColor="FFC7CE"), font=Font(name=FONT, color="9C0006", bold=True)))
    ws.conditional_formatting.add(status_range, CellIsRule(operator="equal", formula=[f'"{NOT_RUN}"'],
                                  fill=PatternFill("solid", fgColor="FFEB9C"), font=Font(name=FONT, color="9C5700")))
    validation = DataValidation(type="list", formula1=f'"{PASS},{FAIL},{NOT_RUN},Blocked"', allow_blank=True)
    ws.add_data_validation(validation)
    validation.add(status_range)
    priority = DataValidation(type="list", formula1='"Cao,Trung bình,Thấp"', allow_blank=True)
    ws.add_data_validation(priority)
    priority.add(f"J2:J{last}")

    ws.freeze_panes = "C2"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(headers))}{last}"
    ws.sheet_view.zoomScale = 90
    return last


def build_summary_sheet(wb, last_row, run_start):
    ws = wb.active
    ws.title = "Tổng quan"
    ws.sheet_view.showGridLines = False
    for col, width in zip("ABCDEFGH", [4, 36, 12, 12, 12, 12, 14, 4]):
        ws.column_dimensions[col].width = width

    ws["B2"] = "BỘ TEST CASE KIỂM THỬ E2E - HỆ THỐNG QUẢN LÝ KÝ TÚC XÁ PTIT"
    ws["B2"].font = font(bold=True, size=16, color=NAVY)
    ws.merge_cells("B2:G2")

    info = [
        ("Phạm vi", "Trang quản lý (ktx-admin-frontend) và Cổng sinh viên (ktx-student-frontend) qua API Gateway"),
        ("Công cụ", "Playwright Test + TypeScript (repo ktx-e2e-tests), trình duyệt Chromium"),
        ("Tài khoản kiểm thử", "admin / admin123 (seed V2__seed_admin.sql); tài khoản sinh viên được tạo tự động cho từng test"),
        ("Dữ liệu kiểm thử", "Mỗi test tự tạo dữ liệu riêng qua API (tiền tố E2E) và tự dọn dẹp sau khi chạy"),
        ("Lần chạy gần nhất", run_start.replace("T", " ")[:19] if run_start else "Chưa chạy"),
        ("Ngày tạo tài liệu", datetime.now().strftime("%d/%m/%Y")),
        ("Cập nhật kết quả", "Chạy 'bun run test' rồi 'bun run testcases' để ghi kết quả vào cột Trạng thái"),
    ]
    row = 4
    for label, value in info:
        ws.cell(row=row, column=2, value=label).font = font(bold=True)
        ws.cell(row=row, column=3, value=value).font = font()
        ws.merge_cells(start_row=row, start_column=3, end_row=row, end_column=7)
        ws.cell(row=row, column=3).alignment = Alignment(wrap_text=True, vertical="center")
        ws.row_dimensions[row].height = 18
        row += 1

    row += 1
    ws.cell(row=row, column=2, value="THỐNG KÊ THEO PHÂN HỆ").font = font(bold=True, size=12, color=NAVY)
    row += 1
    header_row = row
    for col, title in enumerate(["Phân hệ", "Tổng số", PASS, FAIL, NOT_RUN, "Tỉ lệ đạt"], start=2):
        ws.cell(row=row, column=col, value=title)
    style_header(ws, row, 7)
    ws.cell(row=row, column=1).fill = PatternFill(fill_type=None)
    ws.cell(row=row, column=1).border = Border()

    tc_range = f"'Test Cases'!$C$2:$C${last_row}"
    st_range = f"'Test Cases'!$O$2:$O${last_row}"
    modules = []
    for name, _ in MODULES.values():
        if name not in modules:
            modules.append(name)
    first_data = row + 1
    for name in modules:
        row += 1
        ws.cell(row=row, column=2, value=name)
        ws.cell(row=row, column=3, value=f'=COUNTIF({tc_range},B{row})')
        ws.cell(row=row, column=4, value=f'=COUNTIFS({tc_range},B{row},{st_range},"{PASS}")')
        ws.cell(row=row, column=5, value=f'=COUNTIFS({tc_range},B{row},{st_range},"{FAIL}")')
        ws.cell(row=row, column=6, value=f'=C{row}-D{row}-E{row}')
        ws.cell(row=row, column=7, value=f'=IF(D{row}+E{row}=0,0,D{row}/(D{row}+E{row}))')
    last_data = row
    row += 1
    ws.cell(row=row, column=2, value="TỔNG CỘNG")
    for col in "CDEF":
        ws[f"{col}{row}"] = f"=SUM({col}{first_data}:{col}{last_data})"
    ws[f"G{row}"] = f"=IF(D{row}+E{row}=0,0,D{row}/(D{row}+E{row}))"
    total_row = row

    for r in range(header_row + 1, total_row + 1):
        for c in range(2, 8):
            cell = ws.cell(row=r, column=c)
            cell.border = BORDER
            cell.font = font(bold=(r == total_row))
            cell.alignment = CENTER if c > 2 else Alignment(vertical="center")
            if r == total_row:
                cell.fill = PatternFill("solid", fgColor=BLUE)
        ws.cell(row=r, column=7).number_format = "0.0%"

    row += 2
    ws.cell(row=row, column=2, value="THỐNG KÊ THEO MỨC ĐỘ ƯU TIÊN").font = font(bold=True, size=12, color=NAVY)
    row += 1
    pr_header = row
    for col, title in enumerate(["Mức độ ưu tiên", "Tổng số", PASS, FAIL, NOT_RUN], start=2):
        ws.cell(row=row, column=col, value=title)
    style_header(ws, row, 6)
    ws.cell(row=row, column=1).fill = PatternFill(fill_type=None)
    ws.cell(row=row, column=1).border = Border()
    pr_range = f"'Test Cases'!$J$2:$J${last_row}"
    for level in ["Cao", "Trung bình", "Thấp"]:
        row += 1
        ws.cell(row=row, column=2, value=level)
        ws.cell(row=row, column=3, value=f'=COUNTIF({pr_range},B{row})')
        ws.cell(row=row, column=4, value=f'=COUNTIFS({pr_range},B{row},{st_range},"{PASS}")')
        ws.cell(row=row, column=5, value=f'=COUNTIFS({pr_range},B{row},{st_range},"{FAIL}")')
        ws.cell(row=row, column=6, value=f'=C{row}-D{row}-E{row}')
    for r in range(pr_header + 1, row + 1):
        for c in range(2, 7):
            cell = ws.cell(row=r, column=c)
            cell.border = BORDER
            cell.font = font()
            cell.alignment = CENTER if c > 2 else Alignment(vertical="center")

    row += 2
    ws.cell(row=row, column=2, value="CHÚ THÍCH").font = font(bold=True, size=12, color=NAVY)
    legend = [
        (PASS, "C6EFCE", "Kết quả thực tế khớp kết quả mong đợi"),
        (FAIL, "FFC7CE", "Kết quả thực tế khác kết quả mong đợi (xem sheet 'Lỗi phát hiện')"),
        (NOT_RUN, "FFEB9C", "Chưa có kết quả chạy tự động"),
        ("Mã TC", GREY, "TC_<phân hệ>_<số thứ tự>, trùng với tiêu đề test trong file script"),
        ("Trạng thái", GREY, "Cột duy nhất cần sửa tay khi kiểm thử thủ công (chọn từ danh sách)"),
    ]
    for label, color, text in legend:
        row += 1
        cell = ws.cell(row=row, column=2, value=label)
        cell.fill = PatternFill("solid", fgColor=color)
        cell.font = font(bold=True)
        cell.border = BORDER
        ws.cell(row=row, column=3, value=text).font = font()
        ws.merge_cells(start_row=row, start_column=3, end_row=row, end_column=7)


def build_bug_sheet(wb):
    ws = wb.create_sheet("Lỗi phát hiện")
    headers = ["Mã lỗi", "Test case", "Tiêu đề", "Phân hệ", "Mức độ", "Các bước tái hiện",
               "Kết quả mong đợi", "Kết quả thực tế", "Nguyên nhân (phân tích mã nguồn)", "Cách sửa", "Trạng thái"]
    widths = [10, 16, 36, 26, 11, 40, 30, 30, 50, 40, 11]
    ws.append(headers)
    style_header(ws, 1, len(headers))
    for idx, width in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(idx)].width = width
    for bug in BUGS:
        ws.append([bug["id"], bug["tc"], bug["title"], bug["module"], bug["severity"], bug["steps"],
                   bug["expected"], bug["actual"], bug["cause"], bug.get("fix", ""), bug["status"]])
        for col in range(1, len(headers) + 1):
            cell = ws.cell(row=ws.max_row, column=col)
            cell.font = font(bold=(col == 1))
            cell.border = BORDER
            cell.alignment = WRAP_TOP
    ws.freeze_panes = "B2"


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ids = [case["id"] for case in TEST_CASES]
    duplicates = {i for i in ids if ids.count(i) > 1}
    if duplicates:
        raise SystemExit(f"Trùng mã test case: {sorted(duplicates)}")
    in_specs = spec_ids()
    missing_in_excel = sorted(in_specs - set(ids))
    missing_in_specs = sorted(set(ids) - in_specs)
    if missing_in_excel or missing_in_specs:
        print("Cảnh báo: test case lệch giữa Excel và script")
        print("  Có trong script, thiếu trong Excel:", missing_in_excel)
        print("  Có trong Excel, thiếu trong script:", missing_in_specs)

    results, run_start = load_results()
    wb = Workbook()
    last_row = build_testcase_sheet(wb, results)
    build_summary_sheet(wb, last_row, run_start)
    build_bug_sheet(wb)
    wb.move_sheet("Tổng quan", offset=-wb.index(wb["Tổng quan"]))
    wb.active = 0
    wb.calculation.fullCalcOnLoad = True

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    wb.save(OUTPUT)
    statuses = [outcome(results.get(i))[0] for i in ids]
    print(f"Đã ghi {OUTPUT.relative_to(ROOT)}: {len(ids)} test case "
          f"(Pass {statuses.count(PASS)}, Fail {statuses.count(FAIL)}, Chưa chạy {statuses.count(NOT_RUN)})")


if __name__ == "__main__":
    main()
