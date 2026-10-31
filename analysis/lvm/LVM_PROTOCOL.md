# Mô hình đo lường biến ẩn (LVM): giao thức khóa trước khi chạy

Ý tưởng: mỗi bình có tải lượng ẩn X (log10 số khuẩn lạc tiềm năng trên swab), X ~ Normal(mu_g, sigma), sigma chung. Quan sát = X cắt theo ngưỡng:
t0 = 0 (>= 1 khuẩn lạc), t1 = 2.0 (> 100), t2 = log10(300.5) = 2.478 (> 300). Không có giả định sinh học nào khác.

## Hiệu chỉnh (dùng dữ liệu VLU hợp lệ vì đây là mô hình đo lường, không phải mô hình cơ chế)
Chỉ dùng bốn con số tổng hợp công bố: không nhiễm 2/98, mật độ > 300 là 80/98 (hai ngưỡng -> mu, sigma).
Cấu trúc nhóm: tỷ lệ mật độ > 300 theo nhóm (trầy/mòn 55/64, mới 25/34; không rửa hằng ngày 36/40, hằng ngày 44/58) -> mu_g của từng nhóm.

## Kiểm chứng đặt trước (ngoài mẫu: dùng ngưỡng KHÁC của cùng biến ẩn)
V1. Dùng mu_g đã hiệu chỉnh từ tỷ lệ mật độ > 300 để dự đoán số bình nhiễm (ngưỡng t0) ở 4 nhóm: 64/64, 32/34, 40/40, 56/58.
    Đạt nếu số quan sát nằm trong khoảng dự đoán hậu nghiệm 95% (có cả sai số của hiệu chỉnh và nhị thức) ở CẢ 4 nhóm.
V2. (Thuật toán) Độ phủ của khoảng tin cậy trong app (Wilson cho một tỷ lệ; Newcombe cho RD) khi tỷ lệ gần 98%: đạt nếu độ phủ danh nghĩa 95% nằm trong [0.93, 0.97] ở mọi cấu hình mô phỏng đã nêu, hoặc nêu rõ cấu hình vi phạm.

## Thăm dò (không có tiêu chí đạt/trượt)
Sức mạnh của kết quả nhị phân, thứ bậc 4 mức, thứ bậc mở rộng 7 mức (thêm mức > 3000, > 30000, > 300000 khuẩn lạc), và liên tục (không bị cắt cụt), theo hiệu ứng chuẩn hóa delta (đơn vị sigma), n mỗi nhóm = 49 và 150, và theo tỷ lệ nhiễm nền.
Giả định cần nêu: phân bố chuẩn của biến ẩn quyết định hình dạng đuôi phía trên ngưỡng 300 (không quan sát được); mọi kết luận về kết quả mở rộng/liên tục là có điều kiện trên giả định này.
