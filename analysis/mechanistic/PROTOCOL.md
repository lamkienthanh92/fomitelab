# Giao thức in silico (khóa trước khi chạy)

Mô hình: động học nhiễm, tăng trưởng, màng sinh học và rửa trên bề mặt trong của bình nước; cộng mô hình lấy mẫu (swab, ba môi trường, mức mật độ 0 / 1–100 / 101–300 / >300).
Tiên nghiệm: model_spec.py (nguồn S = suy ra từ nghiên cứu công bố, A = giả định). Không điều chỉnh tham số sau khi thấy kết quả.

## Tiêu chí chấp nhận (Giai đoạn 1: dự đoán tiên nghiệm, chạy một lần)
Quy ước: "PPI 95%" = khoảng giữa 95% của phân bố dự đoán tiên nghiệm (3000 bộ tham số, mỗi bộ mô phỏng một nhóm 98 bình có phân bố biến đồng hành như bài VLU).
- C1: tỷ lệ nhiễm chung quan sát (96/98) nằm trong PPI 95%.
- C2: tỷ lệ mật độ > 300 quan sát (80/98) nằm trong PPI 95%.
- C3: tỷ lệ có nấm quan sát (46/98) nằm trong PPI 95%.
- C4: tỷ lệ có Gram âm quan sát (72/98) nằm trong PPI 95%.
- C5: số yếu tố có p < 0.05 (Fisher, nhị phân) trong 10 yếu tố: kết quả quan sát là 0; đạt nếu P(số = 0) theo dự đoán ≥ 0.05.
- C6: Cliff's delta dự đoán (trung vị) nằm trong khoảng tin cậy 95% quan sát: trầy/mòn vs mới [-0.037, 0.319]; không rửa hằng ngày vs hằng ngày [0.006, 0.294].
- C7 (ngoại kiểm, BCIT 2018): 29 bình inox, nhóm rửa ≤ 1 ngày (n≈14) so với 1–30 ngày (n≈15), t-test log CFU không có ý nghĩa. Đạt nếu P(không có ý nghĩa ở mức 0.05) theo mô hình ≥ 0.05.

Không dùng để kiểm chứng: dữ liệu Hariharan 2024 (đã dùng để đặt tiên nghiệm r_ss, m_pet_r, L_ref).
Ghi nhận trước các hạn chế: (i) thang tuyệt đối của tải lượng (logK, rho) không xác định được từ y văn nên C1–C4 là kiểm tra khả thi yếu; (ii) hướng tác động của trầy xước, PET, đồ uống có đường được cài sẵn dương nên C6 chỉ kiểm tra độ lớn, không kiểm tra hướng.

## Giai đoạn 2 (thăm dò, chỉ sau Giai đoạn 1, ghi rõ là hậu nghiệm/thăm dò)
Phân tích độ nhạy (PRCC), kịch bản can thiệp, dự đoán sức mạnh nhị phân so với thứ bậc; nếu cần, hiệu chỉnh ABC bằng cận biên và kiểm tra ngoài mẫu trên các kết quả điều kiện.
