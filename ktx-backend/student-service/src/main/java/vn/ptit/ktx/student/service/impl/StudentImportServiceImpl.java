package vn.ptit.ktx.student.service.impl;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import lombok.RequiredArgsConstructor;
import org.apache.poi.EncryptedDocumentException;
import org.apache.poi.ss.usermodel.BorderStyle;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.DataValidation;
import org.apache.poi.ss.usermodel.DataValidationHelper;
import org.apache.poi.ss.usermodel.DateUtil;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.FormulaEvaluator;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.apache.poi.ss.util.CellRangeAddressList;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.student.client.AuthGateway;
import vn.ptit.ktx.student.client.dto.StudentAccountRequest;
import vn.ptit.ktx.student.client.dto.StudentAccountResult;
import vn.ptit.ktx.student.dto.request.StudentRequest;
import vn.ptit.ktx.student.dto.response.StudentImportResult;
import vn.ptit.ktx.student.entity.Gender;
import vn.ptit.ktx.student.entity.Student;
import vn.ptit.ktx.student.mapper.StudentMapper;
import vn.ptit.ktx.student.repository.StudentRepository;
import vn.ptit.ktx.student.service.StudentImportService;

@Service
@RequiredArgsConstructor
public class StudentImportServiceImpl implements StudentImportService {

    private static final int MAX_ROWS = 2000;
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern NINE_DIGITS = Pattern.compile("^\\d{9}$");
    private static final Pattern NON_ALNUM = Pattern.compile("[^a-z0-9 ]");
    private static final Pattern SPACES = Pattern.compile("\\s+");
    private static final Pattern MARKS = Pattern.compile("\\p{M}+");
    private static final List<DateTimeFormatter> DATE_FORMATS = List.of(
            DateTimeFormatter.ofPattern("d/M/uuuu").withResolverStyle(ResolverStyle.STRICT),
            DateTimeFormatter.ofPattern("d-M-uuuu").withResolverStyle(ResolverStyle.STRICT),
            DateTimeFormatter.ofPattern("d.M.uuuu").withResolverStyle(ResolverStyle.STRICT),
            DateTimeFormatter.ofPattern("uuuu-M-d").withResolverStyle(ResolverStyle.STRICT),
            DateTimeFormatter.ofPattern("uuuu/M/d").withResolverStyle(ResolverStyle.STRICT));

    private enum Column {
        STUDENT_CODE("Mã SV", 16, "ma sv", "ma sinh vien", "studentcode", "student code"),
        FULL_NAME("Họ và tên", 28, "ho va ten", "ho ten", "fullname", "full name"),
        GENDER("Giới tính", 12, "gioi tinh", "gender"),
        DATE_OF_BIRTH("Ngày sinh", 14, "ngay sinh", "dateofbirth", "date of birth", "dob"),
        PHONE("Số điện thoại", 16, "so dien thoai", "dien thoai", "sdt", "phone"),
        EMAIL("Email", 28, "email"),
        FACULTY("Khoa", 24, "khoa", "faculty"),
        CLASS_NAME("Lớp", 14, "lop", "classname", "class name", "class"),
        HOMETOWN("Quê quán", 28, "que quan", "hometown");

        private final String header;
        private final int width;
        private final Set<String> aliases;

        Column(String header, int width, String... aliases) {
            this.header = header;
            this.width = width;
            this.aliases = Set.of(aliases);
        }
    }

    private record ParsedRow(int rowNumber, StudentRequest request) {
    }

    private final StudentRepository studentRepository;
    private final StudentMapper studentMapper;
    private final AuthGateway authGateway;

    @Override
    @Transactional
    public StudentImportResult importStudents(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException("Vui lòng chọn file Excel");
        }
        String filename = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase(Locale.ROOT);
        if (!filename.endsWith(".xlsx") && !filename.endsWith(".xls")) {
            throw new BusinessException("Chỉ hỗ trợ file Excel (.xlsx, .xls)");
        }

        List<StudentImportResult.RowError> errors = new ArrayList<>();
        List<ParsedRow> parsedRows = new ArrayList<>();
        int totalRows = 0;

        try (InputStream in = file.getInputStream(); Workbook workbook = WorkbookFactory.create(in)) {
            if (workbook.getNumberOfSheets() == 0) {
                throw new BusinessException("File Excel không có dữ liệu");
            }
            Sheet sheet = workbook.getSheetAt(0);
            DataFormatter formatter = new DataFormatter();
            FormulaEvaluator evaluator = workbook.getCreationHelper().createFormulaEvaluator();

            int headerIndex = sheet.getFirstRowNum();
            Map<Column, Integer> columns = mapHeader(sheet.getRow(headerIndex), formatter, evaluator);

            Map<String, Integer> codesInFile = new HashMap<>();
            Map<String, Integer> emailsInFile = new HashMap<>();
            for (int i = headerIndex + 1; i <= sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i);
                if (isBlankRow(row, formatter, evaluator)) {
                    continue;
                }
                totalRows++;
                if (totalRows > MAX_ROWS) {
                    throw new BusinessException("File vượt quá " + MAX_ROWS + " dòng dữ liệu");
                }
                int rowNumber = i + 1;
                List<String> messages = new ArrayList<>();
                StudentRequest request = parseRow(row, columns, formatter, evaluator, messages);
                String code = request.getStudentCode();
                if (code != null) {
                    Integer firstRow = codesInFile.putIfAbsent(code, rowNumber);
                    if (firstRow != null) {
                        messages.add("Mã SV trùng với dòng " + firstRow + " trong file");
                    }
                }
                String email = request.getEmail();
                if (email != null) {
                    Integer firstRow = emailsInFile.putIfAbsent(email.toLowerCase(Locale.ROOT), rowNumber);
                    if (firstRow != null) {
                        messages.add("Email trùng với dòng " + firstRow + " trong file");
                    }
                }
                if (messages.isEmpty()) {
                    parsedRows.add(new ParsedRow(rowNumber, request));
                } else {
                    errors.add(new StudentImportResult.RowError(rowNumber, code, String.join("; ", messages)));
                }
            }
        } catch (IOException | EncryptedDocumentException | IllegalArgumentException ex) {
            throw new BusinessException("Không đọc được file Excel, vui lòng kiểm tra lại định dạng file");
        }

        if (totalRows == 0) {
            throw new BusinessException("File Excel không có dòng dữ liệu nào");
        }

        Set<String> existingCodes = parsedRows.isEmpty()
                ? Set.of()
                : studentRepository.findExistingStudentCodes(
                        parsedRows.stream().map(p -> p.request().getStudentCode()).toList());

        List<ParsedRow> acceptedRows = new ArrayList<>();
        List<Student> students = new ArrayList<>();
        for (ParsedRow parsed : parsedRows) {
            String code = parsed.request().getStudentCode();
            if (existingCodes.contains(code)) {
                errors.add(new StudentImportResult.RowError(parsed.rowNumber(), code, "Mã SV đã tồn tại trong hệ thống"));
            } else {
                acceptedRows.add(parsed);
                students.add(studentMapper.toEntity(parsed.request()));
            }
        }
        studentRepository.saveAllAndFlush(students);

        List<StudentAccountResult> accounts = authGateway.createAccounts(students.stream()
                .map(s -> new StudentAccountRequest(s.getStudentCode(), s.getFullName(), s.getEmail()))
                .toList());
        List<Student> failedStudents = new ArrayList<>();
        for (int i = 0; i < students.size(); i++) {
            Student student = students.get(i);
            StudentAccountResult account = accounts.get(i);
            if (account.error() == null) {
                student.setUserId(account.userId());
            } else {
                failedStudents.add(student);
                errors.add(new StudentImportResult.RowError(
                        acceptedRows.get(i).rowNumber(), student.getStudentCode(), account.error()));
            }
        }
        studentRepository.deleteAll(failedStudents);

        errors.sort(Comparator.comparingInt(StudentImportResult.RowError::row));
        return StudentImportResult.builder()
                .totalRows(totalRows)
                .successCount(students.size() - failedStudents.size())
                .failedCount(errors.size())
                .errors(errors)
                .build();
    }

    @Override
    public byte[] buildTemplate() {
        try (XSSFWorkbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Sinh viên");

            Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerFont.setColor(IndexedColors.WHITE.getIndex());
            CellStyle headerStyle = workbook.createCellStyle();
            headerStyle.setFont(headerFont);
            headerStyle.setFillForegroundColor(IndexedColors.DARK_BLUE.getIndex());
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            headerStyle.setBorderBottom(BorderStyle.THIN);

            CellStyle textStyle = workbook.createCellStyle();
            textStyle.setDataFormat(workbook.createDataFormat().getFormat("@"));
            CellStyle dateStyle = workbook.createCellStyle();
            dateStyle.setDataFormat(workbook.createDataFormat().getFormat("dd/mm/yyyy"));

            Row header = sheet.createRow(0);
            for (Column column : Column.values()) {
                Cell cell = header.createCell(column.ordinal());
                cell.setCellValue(column.header);
                cell.setCellStyle(headerStyle);
                sheet.setColumnWidth(column.ordinal(), column.width * 256);
                sheet.setDefaultColumnStyle(column.ordinal(),
                        column == Column.DATE_OF_BIRTH ? dateStyle : textStyle);
            }
            sheet.createFreezePane(0, 1);

            DataValidationHelper helper = sheet.getDataValidationHelper();
            DataValidation genderValidation = helper.createValidation(
                    helper.createExplicitListConstraint(new String[] {"Nam", "Nữ", "Khác"}),
                    new CellRangeAddressList(1, MAX_ROWS, Column.GENDER.ordinal(), Column.GENDER.ordinal()));
            genderValidation.setShowErrorBox(true);
            sheet.addValidationData(genderValidation);

            Sheet guide = workbook.createSheet("Hướng dẫn");
            String[] lines = {
                "Hướng dẫn nhập danh sách sinh viên",
                "- Nhập dữ liệu ở sheet \"Sinh viên\", mỗi dòng là một sinh viên, giữ nguyên dòng tiêu đề.",
                "- Bắt buộc: Mã SV (tối đa 30 ký tự), Họ và tên (tối đa 100 ký tự), Giới tính (Nam / Nữ / Khác), Email.",
                "- Mỗi sinh viên được tạo tài khoản đăng nhập (tên đăng nhập là Mã SV), liên hệ quản trị viên để lấy mã đặt mật khẩu.",
                "- Ngày sinh: định dạng dd/MM/yyyy, phải nhỏ hơn ngày hiện tại.",
                "- Email phải đúng định dạng, không trùng trong file và chưa được dùng cho tài khoản khác; Số điện thoại tối đa 20 ký tự.",
                "- Mã SV không được trùng trong file và không được trùng với sinh viên đã có.",
                "- Tối đa " + MAX_ROWS + " dòng mỗi lần nhập. Dòng lỗi sẽ được bỏ qua, các dòng hợp lệ vẫn được nhập."
            };
            for (int i = 0; i < lines.length; i++) {
                guide.createRow(i).createCell(0).setCellValue(lines[i]);
            }
            guide.setColumnWidth(0, 110 * 256);

            workbook.write(out);
            return out.toByteArray();
        } catch (IOException ex) {
            throw new IllegalStateException("Cannot build import template", ex);
        }
    }

    private Map<Column, Integer> mapHeader(Row header, DataFormatter formatter, FormulaEvaluator evaluator) {
        Map<Column, Integer> columns = new EnumMap<>(Column.class);
        if (header != null) {
            for (Cell cell : header) {
                String key = normalize(formatter.formatCellValue(cell, evaluator));
                for (Column column : Column.values()) {
                    if (column.aliases.contains(key)) {
                        columns.putIfAbsent(column, cell.getColumnIndex());
                    }
                }
            }
        }
        if (!columns.containsKey(Column.STUDENT_CODE)
                || !columns.containsKey(Column.FULL_NAME)
                || !columns.containsKey(Column.GENDER)
                || !columns.containsKey(Column.EMAIL)) {
            throw new BusinessException(
                    "File không đúng mẫu: dòng đầu tiên phải có các cột Mã SV, Họ và tên, Giới tính, Email");
        }
        return columns;
    }

    private StudentRequest parseRow(
            Row row, Map<Column, Integer> columns, DataFormatter formatter, FormulaEvaluator evaluator,
            List<String> messages) {
        StudentRequest request = new StudentRequest();

        String code = text(row, columns.get(Column.STUDENT_CODE), formatter, evaluator);
        if (code == null) {
            messages.add("Thiếu Mã SV");
        } else if (code.length() > 30) {
            messages.add("Mã SV tối đa 30 ký tự");
        }
        request.setStudentCode(code);

        String fullName = text(row, columns.get(Column.FULL_NAME), formatter, evaluator);
        if (fullName == null) {
            messages.add("Thiếu Họ và tên");
        } else if (fullName.length() > 100) {
            messages.add("Họ và tên tối đa 100 ký tự");
        }
        request.setFullName(fullName);

        String genderText = text(row, columns.get(Column.GENDER), formatter, evaluator);
        if (genderText == null) {
            messages.add("Thiếu Giới tính");
        } else {
            Gender gender = parseGender(genderText);
            if (gender == null) {
                messages.add("Giới tính không hợp lệ (Nam / Nữ / Khác)");
            }
            request.setGender(gender);
        }

        Integer dobIndex = columns.get(Column.DATE_OF_BIRTH);
        Cell dobCell = dobIndex == null || row == null ? null : row.getCell(dobIndex);
        if (!isBlankCell(dobCell, formatter, evaluator)) {
            LocalDate dob = parseDate(dobCell, formatter, evaluator);
            if (dob == null) {
                messages.add("Ngày sinh không hợp lệ (dd/MM/yyyy)");
            } else if (!dob.isBefore(LocalDate.now())) {
                messages.add("Ngày sinh phải ở trong quá khứ");
            }
            request.setDateOfBirth(dob);
        }

        String phone = text(row, columns.get(Column.PHONE), formatter, evaluator);
        if (phone != null) {
            phone = SPACES.matcher(phone).replaceAll("");
            if (NINE_DIGITS.matcher(phone).matches()) {
                phone = "0" + phone;
            }
            if (phone.length() > 20) {
                messages.add("Số điện thoại tối đa 20 ký tự");
            }
        }
        request.setPhone(phone);

        String email = text(row, columns.get(Column.EMAIL), formatter, evaluator);
        if (email == null) {
            messages.add("Thiếu Email");
        } else {
            if (!EMAIL_PATTERN.matcher(email).matches()) {
                messages.add("Email không hợp lệ");
            } else if (email.length() > 100) {
                messages.add("Email tối đa 100 ký tự");
            }
        }
        request.setEmail(email);

        request.setFaculty(limited(text(row, columns.get(Column.FACULTY), formatter, evaluator),
                100, "Khoa", messages));
        request.setClassName(limited(text(row, columns.get(Column.CLASS_NAME), formatter, evaluator),
                50, "Lớp", messages));
        request.setHometown(limited(text(row, columns.get(Column.HOMETOWN), formatter, evaluator),
                150, "Quê quán", messages));
        return request;
    }

    private String limited(String value, int max, String label, List<String> messages) {
        if (value != null && value.length() > max) {
            messages.add(label + " tối đa " + max + " ký tự");
        }
        return value;
    }

    private String text(Row row, Integer index, DataFormatter formatter, FormulaEvaluator evaluator) {
        if (row == null || index == null) {
            return null;
        }
        Cell cell = row.getCell(index);
        if (cell == null) {
            return null;
        }
        String value = formatter.formatCellValue(cell, evaluator).trim();
        return value.isEmpty() ? null : value;
    }

    private boolean isBlankCell(Cell cell, DataFormatter formatter, FormulaEvaluator evaluator) {
        return cell == null || formatter.formatCellValue(cell, evaluator).isBlank();
    }

    private boolean isBlankRow(Row row, DataFormatter formatter, FormulaEvaluator evaluator) {
        if (row == null) {
            return true;
        }
        for (Cell cell : row) {
            if (!isBlankCell(cell, formatter, evaluator)) {
                return false;
            }
        }
        return true;
    }

    private LocalDate parseDate(Cell cell, DataFormatter formatter, FormulaEvaluator evaluator) {
        CellType type = cell.getCellType() == CellType.FORMULA
                ? evaluator.evaluateFormulaCell(cell)
                : cell.getCellType();
        if (type == CellType.NUMERIC) {
            double value = cell.getNumericCellValue();
            return DateUtil.isValidExcelDate(value) ? DateUtil.getLocalDateTime(value).toLocalDate() : null;
        }
        String value = formatter.formatCellValue(cell, evaluator).trim();
        for (DateTimeFormatter format : DATE_FORMATS) {
            try {
                return LocalDate.parse(value, format);
            } catch (DateTimeParseException ignored) {
            }
        }
        return null;
    }

    private Gender parseGender(String value) {
        return switch (normalize(value)) {
            case "nam", "male", "m" -> Gender.MALE;
            case "nu", "female", "f" -> Gender.FEMALE;
            case "khac", "other" -> Gender.OTHER;
            default -> null;
        };
    }

    private String normalize(String value) {
        if (value == null) {
            return "";
        }
        String lower = value.toLowerCase(Locale.ROOT).replace('đ', 'd');
        String noMarks = MARKS.matcher(Normalizer.normalize(lower, Normalizer.Form.NFD)).replaceAll("");
        String cleaned = NON_ALNUM.matcher(noMarks).replaceAll(" ");
        return SPACES.matcher(cleaned).replaceAll(" ").trim();
    }
}
