# Kiểm tra UI/UX bằng design-taste-frontend

Ngày: 16/12/2026. Phạm vi: ứng dụng quản lý ký túc xá PTIT, React + Vite.

`GATE: OFF (no build active)` — lượt đánh giá hiện trạng, không mở một lượt xây dựng/chỉnh sửa giao diện và không có chứng nhận GATE PASS.

## Phạm vi và cách đọc

- Dùng skill `design-taste-frontend` 2.5.1 và bộ kiểm tra đi kèm.
- Kiểm tra trực tiếp bản production ở màn đăng nhập. Các màn có bảo vệ đăng nhập được rà soát qua mã nguồn; chưa xác minh tương tác hay bố cục bằng phiên đăng nhập thực.
- Đây là một lượt đánh giá, chưa chỉnh sửa mã nguồn giao diện.
- Không áp dụng máy móc các tiêu chí dành cho website giới thiệu: hero chiếm một màn hình, ảnh sản phẩm, hiệu ứng trình diễn, chia section theo màn hình, palette ngẫu nhiên hay lời kêu gọi mua hàng. Không thêm waiver để tạo kết quả PASS.
- P1: cần ưu tiên vì có thể làm hiểu sai dữ liệu hoặc cản trở thao tác. P2: cải thiện khả năng sử dụng. P3: hoàn thiện thiết kế.

## Những điểm đang làm tốt

- Component dùng chung cho bảng, biểu mẫu, nút, trạng thái và hộp thoại giúp giao diện thống nhất.
- Nội dung tiếng Việt, nhãn biểu mẫu nhìn thấy được; đăng nhập đã có autocomplete và trạng thái đang gửi.
- Có skeleton khi tải dữ liệu; thao tác xóa, chấm dứt hợp đồng và thanh toán có bước xác nhận.
- Badge có cả chữ và màu; không dùng màu làm tín hiệu duy nhất.
- Bảng có vùng cuộn ngang riêng. Grid dashboard và tiêu đề trang đã có breakpoint responsive.
- Font Geist được tải từ tài nguyên cục bộ, có subset tiếng Việt.

## Phát hiện và hướng xử lý

### 1. P1 — Dashboard có thể hiển thị tổng thiếu khi dữ liệu vượt 100 bản ghi

Bằng chứng: `src/features/dashboard/DashboardPage.tsx:61` và `:65` chỉ lấy trang đầu của phòng, hóa đơn với `MAX_PAGE_SIZE`; giá trị này là 100 ở `src/lib/constants.ts:16`. Các phép cộng ở dòng 70–81 tính trên phần dữ liệu đó, trong khi nhãn viết “Tổng các hóa đơn đã thanh toán” và số chỗ đã sử dụng.

Tác động: với hơn 100 bản ghi, tổng doanh thu, tiền cần thu, số hóa đơn chưa thanh toán và công suất phòng có thể thấp hơn thực tế. Tổng số phòng lấy từ `totalElements` nhưng số chỗ lấy từ một trang còn khiến hai chỉ số lệch phạm vi.

Đề xuất: dùng API thống kê tính trên toàn bộ dữ liệu; ghi rõ kỳ thống kê. Trong thời gian chờ API, thể hiện rõ giới hạn dữ liệu và tránh gọi đó là tổng toàn hệ thống.

Xác minh: phân tích mã nguồn; chưa tái hiện bằng dữ liệu thực vượt 100 bản ghi.

### 2. P1 — Lỗi tải dữ liệu bị gộp với trạng thái chưa có dữ liệu

Bằng chứng: `src/features/students/StudentsPage.tsx:26` chỉ dùng `data` và `isLoading`. `src/components/common/DataTable.tsx:75` chuyển sang empty state khi không có dữ liệu, không nhận trạng thái lỗi. Các danh sách phòng, hợp đồng, hóa đơn dùng cùng mô hình. Dashboard dùng `?? 0` và không hiển thị lỗi query.

Tác động: khi request đầu tiên thất bại do mất kết nối hoặc lỗi máy chủ, người dùng có thể thấy “Chưa có sinh viên nào” hoặc số 0 và hiểu đó là dữ liệu thật.

Đề xuất: có error state riêng kèm nút “Thử lại”; phân biệt lỗi, danh sách rỗng, không có kết quả tìm kiếm và dữ liệu cũ đang cập nhật. Dashboard hiển thị “Không tải được” thay cho số 0 khi request lỗi.

Xác minh: phân tích mã nguồn; chưa mô phỏng API lỗi trong phiên đăng nhập.

### 3. P1 — Biểu mẫu dài trong dialog có nguy cơ nằm ngoài màn hình điện thoại

Bằng chứng: `src/components/ui/dialog.tsx:62` đặt dialog cố định ở giữa màn hình nhưng không có `max-height` và `overflow-y-auto`. Dialog sinh viên (`src/features/students/StudentFormDialog.tsx:189`) có 9 trường, xếp một cột ở màn hẹp. Dialog hợp đồng và tạo hóa đơn cũng chưa bổ sung giới hạn chiều cao.

Tác động dự kiến: trên màn hình thấp hoặc khi bàn phím ảo mở, đầu biểu mẫu hoặc nút lưu có thể vượt viewport; nội dung fixed không có vùng cuộn riêng.

Đề xuất: giới hạn chiều cao theo `dvh`, cho vùng nội dung cuộn, giữ hành động lưu dễ tiếp cận; kiểm tra lại khi có lỗi validation và bàn phím ảo.

Xác minh: rủi ro từ mã nguồn; cần tái hiện trực tiếp ở 390×844, 320×640 và màn ngang trước khi kết luận mức độ cắt cụ thể.

### 4. P2 — Kích thước điều khiển còn nhỏ cho cảm ứng

Bằng chứng: `src/components/ui/button.tsx:24` dùng nút mặc định cao 32px, loại nhỏ 28px, nút icon 32px. `src/components/ui/input.tsx:10` dùng input cao 32px. Kích thước dùng chung nên ảnh hưởng cả đăng nhập, phân trang và menu thao tác.

Đề xuất: trên thiết bị cảm ứng, tăng vùng chạm về khoảng 44px; có thể giữ mật độ gọn cho desktop. Kiểm tra cả khoảng cách giữa các mục menu và các nút liền nhau.

Xác minh trực tiếp: checker đo input và nút đăng nhập 326×32px ở 390px, 256×32px ở 320px; xếp loại WARN vì các vùng chạm hiện chưa sát nhau đến mức FAIL.

### 5. P2 — Thông báo lỗi chưa được liên kết với input; ô tìm kiếm thiếu nhãn

Bằng chứng: `src/components/common/FormField.tsx:13` chỉ gắn `data-invalid` lên wrapper. `FieldError` có `role="alert"`, nhưng không có ID liên kết bằng `aria-describedby`, và input chưa nhận `aria-invalid`. `src/components/common/SearchInput.tsx:22` chỉ dùng placeholder để mô tả chức năng.

Tác động: trình đọc màn hình có thể thông báo lỗi nhưng khó gắn lỗi với trường tương ứng; người dùng cũng không có nhãn tìm kiếm tồn tại khi đã nhập nội dung. Kiểu viền lỗi trong component Input phụ thuộc `aria-invalid` nên chưa được kích hoạt bởi wrapper này.

Đề xuất: truyền `aria-invalid`, `aria-describedby` và ID thông báo lỗi đến đúng control. Thêm label cho tìm kiếm, có thể dùng nhãn ẩn nếu bố cục yêu cầu. Bổ sung tên rõ ràng cho bộ lọc và ngữ cảnh bản ghi cho menu “Thao tác”.

### 6. P2 — Empty state chưa phản ánh kết quả tìm kiếm

Bằng chứng: `src/features/students/StudentsPage.tsx:120` luôn dùng “Chưa có sinh viên nào”, kể cả khi đang tìm kiếm theo từ khóa.

Tác động: người dùng không phân biệt hệ thống chưa có sinh viên với việc bộ lọc không tìm thấy kết quả.

Đề xuất: nếu có từ khóa, dùng “Không tìm thấy sinh viên phù hợp” và nút xóa tìm kiếm; nếu danh sách thật sự trống, giải thích cách thêm hoặc nhập Excel.

### 7. P2 — Dashboard thiếu đường đi đến công việc cần xử lý

Bằng chứng: các StatCard trong `src/features/dashboard/DashboardPage.tsx:84` chỉ hiển thị số liệu, chưa có liên kết đến danh sách tương ứng. Dashboard chỉ gồm sáu thẻ thống kê.

Đề xuất: thêm liên kết rõ ràng từ hợp đồng chờ duyệt, hóa đơn chưa thanh toán đến danh sách đã lọc; ưu tiên một khu vực “Cần xử lý” với số lượng và hành động. Tránh thêm biểu đồ nếu chưa giúp quyết định quản lý cụ thể.

Xác minh: đánh giá cấu trúc component, chưa đánh giá bố cục dashboard qua ảnh thực tế.

### 8. P2 — Cần hoàn thiện trải nghiệm bảng ở màn hẹp

Bằng chứng: bảng sinh viên có 8 cột, hợp đồng có 9 cột, cell dùng `whitespace-nowrap`. Đã có cuộn ngang, nhưng phần phân trang ở `src/components/common/DataTable.tsx:91` luôn đặt tổng bản ghi và hai nút trên một hàng.

Đề xuất: kiểm tra với tên dài, tên file dài và tổng bản ghi lớn ở 320px. Có thể ưu tiên vài cột quan trọng trên mobile, đưa phần còn lại vào chi tiết và cho phân trang xuống hàng. Cân nhắc giữ cột nhận diện hoặc thao tác nếu vẫn dùng cuộn ngang.

Xác minh: rủi ro từ mã nguồn; chưa kết luận có tràn trang ở màn quản trị thực tế.

### 9. P3 — Nhận diện PTIT và trải nghiệm đăng nhập còn có thể hoàn thiện

Bằng chứng: `src/index.css` chủ yếu dùng token trung tính mặc định; biểu tượng Building xuất hiện ở đăng nhập và sidebar. Màn đăng nhập không có nút hiện/ẩn mật khẩu. Tiêu đề đăng nhập dùng CardTitle, component này render `div`, nên chưa tạo heading ngữ nghĩa.

Quan sát qua ảnh 1440px và 390px: biểu tượng tòa nhà bám trái, nhưng tiêu đề và mô tả lại căn giữa. Khối đầu card chưa có một trục căn chỉnh rõ ràng. `CardHeader` dùng CSS grid; `items-center` không căn giữa item theo chiều ngang của grid.

Đề xuất: thống nhất màu nhận diện theo tài liệu thương hiệu được cung cấp, giữ nền trung tính cho dữ liệu; bổ sung hiện/ẩn mật khẩu và heading `h1`. Chỉ thêm hỗ trợ tài khoản nếu có quy trình hỗ trợ thật.

Với header đăng nhập, chọn cùng một trục cho icon và tiêu đề: dùng `justify-items-center` để căn giữa toàn khối, hoặc căn trái đồng nhất.

Không cần thêm ảnh trang trí hoặc hiệu ứng trình diễn cho ứng dụng quản trị này.

### 10. P2 — Viền focus bàn phím chưa đủ rõ ở màn đăng nhập

Bằng chứng trực tiếp: checker đo tương phản của thay đổi focus trên username, password và nút đăng nhập lần lượt khoảng 2.58:1, 1.73:1, 1.86:1; dưới ngưỡng 3:1 của công cụ. Ảnh cho thấy vòng focus xám nhạt. Đây là phép đo của công cụ, không phải chứng nhận accessibility độc lập.

Đề xuất: dùng màu ring đậm hơn và viền focus rõ, không chỉ tăng độ dày của bóng mờ; kiểm tra lại bằng Tab ở cả hai giao diện sáng/tối.

## Thứ tự cải thiện

1. Tính đúng tổng thống kê và tách lỗi tải dữ liệu khỏi empty state.
2. Bảo đảm dialog dài dùng được trên điện thoại; tăng vùng chạm.
3. Hoàn thiện nhãn, trạng thái lỗi và keyboard accessibility.
4. Làm rõ tìm kiếm, bộ lọc, phân trang và các đường đi từ dashboard.
5. Hoàn thiện nhận diện thương hiệu và màn đăng nhập.

## Kết quả kiểm tra kỹ thuật

- `npm run build`: PASS (TypeScript và Vite). Vite cảnh báo bundle chính khoảng 779.67 kB minified, 241.88 kB gzip. Cân nhắc chia mã theo route sau khi đo hiệu năng; kích thước này chưa chứng minh trang chậm trong thực tế.
- `consistency.mjs`: hoàn thành ở 1440×900, 1024×768, 820×1180, 768×1024, 390×844; thêm sweep 1280/1152/896 và lượt 320×640. Kết quả thô: **43 FAIL, 15 WARN**. Con số này gồm các phát hiện lặp theo viewport và quy tắc landing page, không phải 43 lỗi UX độc lập.
- Không phát hiện tràn ngang, chồng lấn, chữ bị cắt hoặc lỗi tương phản chữ ở màn đăng nhập trong lượt đo này. Không suy rộng kết quả sang các màn quản trị chưa đăng nhập.
- `assets/layout/check.mjs`: **ERROR / không hoàn thành**. Bộ kiểm tra dừng ở 1440px với `Cannot read properties of undefined (reading 'map')` và `r.sections is not iterable`. Cấu trúc ứng dụng không có section theo mẫu landing page mà công cụ chờ đợi; đây chưa phải bằng chứng lỗi bố cục của sản phẩm. Không sửa kit hoặc cấu trúc sản phẩm để né lỗi công cụ.
- `perf.mjs`: kết quả thô **2 FAIL, 2 WARN** trên 1440px và 390px, mỗi viewport lấy trung vị 3 lượt. Hai FAIL là request `/login` trả 404 trên máy chủ tĩnh tích hợp của công cụ, chưa cấu hình SPA fallback; cần đo lại trên Vite preview hoặc máy chủ triển khai có fallback trước khi kết luận lỗi route của ứng dụng. Hai WARN là JS parsed khoảng 761.4 KiB. Transfer khoảng 303–306 KiB, FCP/LCP trung vị 112–116ms và CLS 0 trong môi trường cục bộ này. Các con số không đại diện hiệu năng thực tế trên mạng/thiết bị người dùng và không chứng minh tất cả route tải trực tiếp được khi triển khai.
- Ảnh desktop và mobile đã chụp và xem trực tiếp; ảnh crop của checker cung cấp thêm bằng chứng ở các viewport còn lại. Không hoàn thành bộ ảnh layout chuẩn của cả 5 viewport do lỗi layout checker nêu trên.
- `copy-lint.mjs` trên HTML đã render: **0 FAIL, 0 WARN**. Bộ luật chủ yếu dành cho văn bản tiếng Anh nên độ bao phủ văn bản tiếng Việt có giới hạn.
- Không có waiver, không sửa bộ checker và không sửa giao diện để làm đẹp kết quả.
- Chưa xác minh: đăng nhập thành công, dữ liệu thật, thao tác lưu/xóa/duyệt/thanh toán, dialog mở, bàn phím ảo, dark mode và trải nghiệm trình đọc màn hình thực tế.
- Không tạo palette/deal mới, không giả định số liệu nghiệp vụ, không thêm ảnh stand-in, biểu mẫu hay thông tin liên hệ.

## Phân loại kết quả thô của checker

| Check | Kết luận cho ứng dụng này |
| --- | --- |
| `no-visual` (5 FAIL) | Không áp dụng yêu cầu ảnh/effect cho form đăng nhập. |
| `container-edges` (32 FAIL) | Quy tắc `.wrap`, chia section, lề landing page không phù hợp với card đăng nhập đặt giữa màn hình. Không có nghĩa card bị tràn viewport. |
| `copy-fact` (1 FAIL) | Không cần giá, số liệu hoặc thông điệp bán hàng ở trang đăng nhập. |
| `copy-headline` (1 FAIL) | Có vấn đề ngữ nghĩa thật: thiếu `h1`; không cần viết lại thành tiêu đề quảng cáo. |
| `forms` (1 FAIL) | Chưa xác nhận lỗi gửi form. Code có `handleSubmit` → `login` → API; lượt đo không có tài khoản hợp lệ và bị validation chặn. Không thể kết luận đăng nhập hỏng chỉ từ check này. |
| `focus-visible` (3 FAIL) | Giữ là vấn đề cần sửa; xem phát hiện 10. |
| `tap-size` (WARN) | Giữ là cải thiện cần làm cho cảm ứng; xem phát hiện 4. |
| `heading-scale` (WARN) | Trùng nguyên nhân thiếu `h1`. |
| `copy-buttons` (WARN) | False positive: “Đăng nhập” là động từ tiếng Việt hợp lệ; checker ưu tiên danh sách động từ tiếng Anh. |
| `moment-none` (WARN) | Không cần hiệu ứng trình diễn trong ứng dụng quản trị. |
| `skip-link` (WARN) | Không phải ưu tiên ở form có 3 điểm Tab; cần kiểm tra skip link tại layout có sidebar sau đăng nhập. |
| `page-meta`, `share-meta` (WARN) | Có thể bổ sung mô tả/theme-color; ảnh chia sẻ và SEO ít quan trọng với ứng dụng nội bộ cần xác thực. |
| `form-fields` (WARN) | Form chưa có status riêng. Đã có lỗi từng trường và toast; cần kiểm tra thông báo đang gửi/lỗi bằng trình đọc màn hình trước khi kết luận không được đọc. |

Ảnh và dữ liệu kiểm tra:

- [Đăng nhập desktop](../.taste-skill/audit/login-1440.png)
- [Đăng nhập mobile](../.taste-skill/audit/login-390.png)
- [Kết quả consistency đầy đủ](../.taste-skill/audit/consistency/report.json)
- [Kết quả perf đầy đủ](../.taste-skill/audit/perf.json)

## Kết quả sau khi sửa

Kiểm tra lại ngày 16/12/2026 trên Chrome với phiên đăng nhập quản trị và dữ liệu thật (dev server + API gateway cục bộ).

| Phát hiện | Trạng thái | Xác minh |
| --- | --- | --- |
| 1. Tổng thống kê dashboard | Đã sửa | Dashboard gộp toàn bộ trang qua `fetchAllPages`; khu vực "Cần xử lý" hiển thị và liên kết đúng danh sách đã lọc. |
| 2. Lỗi tải dữ liệu | Đã sửa | Chặn request API: bảng sinh viên hiện "Không tải được dữ liệu" kèm nút "Thử lại", không còn hiện như danh sách rỗng. |
| 3. Dialog trên màn thấp | Đã sửa | Ở 320×640, dialog sinh viên (9 trường) nằm trong viewport và cuộn được; footer chứa nút "Lưu" ghim ở đáy vùng cuộn. Footer dùng chung biến padding với dialog nên tràn sát mép ở cả dialog `p-4` và `p-6`. |
| 4. Vùng chạm | Đã sửa | Nút/input tăng lên 40–44px khi `pointer: coarse`; desktop giữ mật độ gọn. |
| 5. Nhãn và lỗi biểu mẫu | Đã sửa | Ô tìm kiếm có nhãn "Tìm sinh viên"; các bộ lọc có nhãn "Lọc theo …"; không còn control thiếu tên trên 6 trang. |
| 6. Empty state khi tìm kiếm | Đã sửa | Tìm từ khóa không tồn tại hiện "Không tìm thấy sinh viên phù hợp" và nút "Xóa tìm kiếm". |
| 7. Đường đi từ dashboard | Đã sửa | Mỗi thẻ thống kê có liên kết tới danh sách tương ứng. |
| 8. Bảng ở màn hẹp | Đã sửa | Ở 390px và 320px, cả 6 trang không tràn ngang; bảng cuộn trong vùng riêng; phân trang xuống hàng. |
| 9. Nhận diện PTIT, đăng nhập | Một phần | Đã có `h1`, hiện/ẩn mật khẩu, header căn một trục. Bảng màu vẫn trung tính vì chưa có tài liệu thương hiệu. |
| 10. Viền focus | Đã sửa | Viền focus ô nhập là `oklch(0.45 0 0)` trên nền trắng, vượt ngưỡng 3:1. |

Mỗi trang quản trị có đúng một `h1` và một `main`.

Kích thước bundle: chia mã theo route bằng `React.lazy` và tách vendor (`react-vendor`, `ui-vendor`, `data-vendor`). Mã ứng dụng chính giảm từ 791 kB xuống 66 kB; không còn chunk nào vượt 500 kB nên Vite hết cảnh báo. Thư viện `docx` vẫn chỉ tải khi xuất file Word.

Chưa xác minh: bàn phím ảo trên thiết bị thật, dark mode và trình đọc màn hình thực tế. Cửa sổ Chrome không đổi kích thước được nên bố cục mobile được đo trong iframe cùng origin ở 390×844 và 320×640, không mô phỏng `pointer: coarse`.
