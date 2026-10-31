"""
Đặc tả mô hình và tiêu chí chấp nhận, KHÓA TRƯỚC KHI CHẠY.
Nguồn gốc tham số:  S = suy ra từ nghiên cứu đã công bố (nêu rõ);  A = giả định (tiên nghiệm rộng, chưa có dữ liệu độc lập).
Dữ liệu 98 bình chỉ dùng để (i) tạo phân bố biến đồng hành (cận biên) và (ii) so sánh kết quả sau cùng.
"""
import numpy as np

# ---- Biến đồng hành: phân bố cận biên lấy từ Bảng 1 và 4 của bài VLU (chỉ cận biên, không dùng kết cục) ----
COV = dict(
    n_pet=15, n_sports=21, n_total=98,
    dur_counts=(18, 30, 14, 36),                  # <3, 3-<6, 6-<12, >=12 tháng
    p_scratch_given_dur=(0.35, 0.55, 0.70, 0.88), # A: dựng để tái tạo cận biên 65.3% trầy/mòn
    wash_counts=(58, 14, 23, 3),                  # hằng ngày, 3-6/tuần, 1-2/tuần, <1/tuần
    wash_interval_h=(24.0, 48.0, 112.0, 336.0),   # A: khoảng cách rửa đặc trưng (giờ)
    p_soap=76/98, p_brush=50/98, p_dis=91/98,
    p_dry_other=16/98, p_sugary=18/98, p_filtered=73/98, p_tap_given_filtered=34/73,
)

# ---- Tiên nghiệm tham số (tên: (loại, tham số, nguồn, ghi chú)) ----
# 'ln'  : LogNormal(median, sdlog);  'lu': 10^U(a,b);  'u': U(a,b);  'n': Normal(mean,sd);  'beta': Beta(a,b)
PRIORS = {
 # Tăng trưởng vi khuẩn
 'r_ss':     ('ln',   (0.069, 0.5), 'S', 'ln(1.23)/3 h: Hariharan 2024, bình inox tăng 23% sau 3 giờ'),
 'm_pet_r':  ('ln',   (2.6, 0.5),   'S', 'tỷ số tốc độ ròng PET/inox = ln(1.70)/ln(1.23): Hariharan 2024'),
 'logK':     ('u',    (3.0, 7.0),   'A', 'log10 sức chứa vi khuẩn trên bề mặt lấy mẫu; thang tuyệt đối không xác định được từ y văn'),
 'm_pet_K':  ('ln',   (1.5, 0.5),   'A', ''),
 'm_scr_K':  ('ln',   (2.0, 0.6),   'A', 'trầy xước che chở màng sinh học (định tính: Mouafo 2024, Hubbard 2020)'),
 'm_cap_K':  ('ln',   (1.5, 0.5),   'A', 'nắp thể thao có nhiều khe'),
 'het_sd':   ('u',    (0.2, 0.8),   'A', 'độ lệch chuẩn log giữa các bình'),
 # Nhiễm vào
 'sips_day': ('ln',   (15.0, 0.5),  'A', 'số lần uống/ngày'),
 'inoc_log': ('u',    (0.0, 3.0),   'A', 'log10 CFU vi khuẩn mỗi lần uống'),
 'm_cap_in': ('ln',   (1.5, 0.5),   'A', ''),
 # Màng sinh học
 'phi':      ('lu',   (-3.0, -1.7), 'A', 'tỷ lệ/giờ vi khuẩn chuyển vào pool được bảo vệ'),
 'shed':     ('lu',   (-2.3, -1.3), 'A', 'tỷ lệ/giờ pool được bảo vệ phóng thích lại'),
 'e_bio':    ('u',    (0.1, 0.6),   'A', 'hiệu quả rửa trên pool được bảo vệ (tương đối); bình trầy giảm một nửa'),
 # Rửa
 'L_ref':    ('n',    (0.86, 0.30), 'S', 'log10(80.4/11.2): tải trung bình sau 3 giờ so với sau rửa, Hariharan 2024'),
 'b_soap':   ('n',    (0.15, 0.30), 'A', 'tiên nghiệm gồm cả 0: BCIT 2018 không thấy khác biệt giữa rửa nước và xà phòng (29 bình inox)'),
 'b_brush':  ('n',    (0.30, 0.30), 'A', ''),
 'b_dis':    ('n',    (0.20, 0.20), 'A', ''),
 'Ly_ratio': ('u',    (0.4, 1.0),   'A', 'nấm men được loại bỏ ít hơn vi khuẩn'),
 # Nấm men
 'f_ry':     ('ln',   (0.4, 0.5),   'A', 'tốc độ tăng của nấm men so với vi khuẩn'),
 'logKy':    ('u',    (2.0, 5.5),   'A', ''),
 'inoc_y':   ('u',    (-2.0, 1.0),  'A', 'log10 CFU nấm men mỗi lần uống'),
 'm_sug_y':  ('ln',   (2.0, 0.5),   'A', 'đồ uống có đường/cà phê tăng nấm men (định tính: Sun 2017, theo bàn luận của bài VLU)'),
 'm_sug_K':  ('ln',   (1.3, 0.3),   'A', ''),
 # Yếu tố chưa rõ hướng (tiên nghiệm tập trung quanh 1, không gắn hướng)
 'm_dry_r':  ('ln',   (1.0, 0.3),   'A', 'phương pháp làm khô khác'),
 'm_tap_in': ('ln',   (1.0, 0.2),   'A', 'nguồn nước máy'),
 # Lấy mẫu
 'rho':      ('beta', (2.0, 6.0),   'A', 'hiệu suất thu hồi swab (trung bình 0.25)'),
 'rho_sd':   ('u',    (0.1, 0.5),   'A', 'độ lệch chuẩn log của thu hồi giữa các bình'),
 'f_gn':     ('beta', (5.0, 3.0),   'A', 'tỷ lệ vi khuẩn mọc được trên MacConkey'),
}

# ---- Thông số cố định (A) ----
FIXED = dict(rf_ratio=0.2, Kf_ratio=0.3, horizon_h=504.0, dt=2.0, awake_frac=1.0)

# ---- Giá trị quan sát (để so sánh SAU KHI chạy) ----
OBS = dict(prev_overall=96/98, prop_high=80/98, prev_fungi=46/98, prev_gn=72/98,
           n_sig_binary=0, delta_cond_ci=(-0.037, 0.319), delta_wash_ci=(0.006, 0.294))
# Ghi chú: 80/98 = 81.6% mật độ > 300; 46/98 = 46.9% nấm; 72/98 = 73.5% Gram âm (đúng như Bảng 2-3 và Hình 1).

# ---- Cấu hình chạy (khóa) ----
RUN = dict(M=3000, seed=20261031, n_cohort=98, M300=1200, n_big=300)
