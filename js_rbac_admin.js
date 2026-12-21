// =========================================================================
// 🛡️ TRUNG TÂM QUẢN TRỊ & PHÂN QUYỀN CHI TIẾT (RBAC STUDIO V3 - KIẾN TRÚC 2 TẦNG)
// 1. Tầng Role (Role Templates): Thiết lập quyền gốc cho từng Role & Tạo Role mới (Đồng bộ Cloud + Local).
// 2. Tầng Cá nhân (User Overrides): Kế thừa quyền từ Role gốc + Tinh chỉnh riêng từng người.
// 3. UI Siêu gọn: Bộ lọc tầng 1 hàng kiểu Nhật ký, Lưới quyền 2 cột, Ẩn 100% thanh kéo.
// =========================================================================

window._rbacUsersCache = [];
window._rbacClassesCache = [];
window._rbacSelectedUser = null;
window._rbacStudioMode = 'roles'; // 'roles' (Cấu hình Role gốc) | 'users' (Tinh chỉnh cá nhân)
window._rbacSelectedRoleKey = 'teacher';

window._rbacEsc = function(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
};

// 1. DANH MỤC 32 QUYỀN HẠN CHI TIẾT
window.RBAC_PERMISSION_DEFINITIONS = {
    bank_group: {
        title: '📚 1. Ngân hàng Câu hỏi & Học phần',
        colorClass: 'text-info',
        forRoles: ['admin', 'ktyh_dean', 'ktyh_head', 'ktyh_academic', 'teacher', 'custom'],
        items: [
            { key: 'bank_view_questions', icon: 'bi-eye-fill text-info', title: 'Xem kho câu hỏi & Đáp án', desc: 'Xem toàn bộ câu hỏi, đáp án đúng và lời giải' },
            { key: 'bank_add_edit_questions', icon: 'bi-pencil-square text-warning', title: 'Soạn & Sửa câu hỏi', desc: 'Thêm mới, sửa câu hỏi, MathJax, Magic Vocab' },
            { key: 'bank_import_export_tsv', icon: 'bi-file-earmark-spreadsheet-fill text-success', title: 'Nhập / Xuất lô TSV-Excel', desc: 'Nạp hàng loạt câu hỏi từ Excel/Sheets' },
            { key: 'bank_delete_questions', icon: 'bi-trash3-fill text-danger', title: 'Xóa câu hỏi & Bài học', desc: 'Xóa câu hỏi hoặc dọn dẹp bài học trong môn' },
            { key: 'bank_config_bloom', icon: 'bi-diagram-3-fill text-primary', title: 'Cài đặt Ma trận Bloom', desc: 'Thiết lập tỷ lệ Nhớ - Hiểu - Vận dụng' }
        ]
    },
    exam_group: {
        title: '📡 2. Tổ chức Thi, Radar & Xuất Đề Giấy',
        colorClass: 'text-warning',
        forRoles: ['admin', 'ktyh_dean', 'ktyh_head', 'ktyh_academic', 'teacher', 'proctor', 'custom'],
        items: [
            { key: 'exam_create_and_config', icon: 'bi-plus-circle-dotted text-info', title: 'Tạo & Cấu hình Phòng thi', desc: 'Tạo mã đề, đặt giờ, mật khẩu, đối tượng thi' },
            { key: 'exam_toggle_open_close', icon: 'bi-power text-danger', title: 'Đóng / Mở khóa Phòng thi', desc: 'Mở khóa hoặc đóng khẩn cấp phòng thi' },
            { key: 'exam_monitor_live_radar', icon: 'bi-radar text-warning', title: 'Giám sát Radar & Điểm danh', desc: 'Theo dõi rời tab, mất mạng, tiến độ làm bài' },
            { key: 'exam_force_submit_reset', icon: 'bi-shield-exclamation text-danger', title: 'Thu nháp / Cho thi lại / Cộng giờ', desc: 'Thu bài từ xa, mở khóa vi phạm, reset lượt' },
            { key: 'exam_export_word_pdf', icon: 'bi-file-earmark-word-fill text-primary', title: 'Xuất Đề & Tờ Bài Làm (DOC/PDF)', desc: 'Trộn mã đề, xuất phách kép & phiếu OMR' },
            { key: 'exam_quick_grade_paper', icon: 'bi-lightning-charge-fill text-warning', title: 'Chấm nhanh bài giấy & Sửa điểm', desc: 'Chấm phiếu giấy siêu tốc & cập nhật điểm' },
            { key: 'exam_export_score_excel', icon: 'bi-file-earmark-excel-fill text-success', title: 'Xem & Xuất Bảng điểm Excel', desc: 'Tải bảng điểm và xem thống kê phổ điểm' }
        ]
    },
    system_group: {
        title: '⚙️ 3. Quản trị Hệ thống & Tuyển sinh',
        colorClass: 'text-danger',
        forRoles: ['admin', 'ktyh_dean', 'ktyh_academic', 'teacher', 'custom'],
        items: [
            { key: 'sys_create_class', icon: 'bi-building-add text-success', title: 'Tạo lớp học mới (Kèm nhập Excel)', desc: 'Mở form tạo lớp mới và nhập danh sách sinh viên từ Excel' },
            { key: 'sys_create_subject', icon: 'bi-journal-plus text-info', title: 'Tạo môn học mới', desc: 'Thêm môn học mới vào danh mục môn học của hệ thống' },
            { key: 'sys_manage_subjects', icon: 'bi-collection-fill text-info', title: 'Quản lý Danh mục Môn & Sheets', desc: 'Cấu hình mã môn, ID Google Sheets, giao diện' },
            { key: 'sys_manage_users_classes', icon: 'bi-people-fill text-success', title: 'Quản lý Danh bạ & Lớp học', desc: 'Thêm/sửa/xóa SV từ Excel, gán mã lớp' },
            { key: 'sys_manage_rbac', icon: 'bi-person-lock text-danger', title: 'Quản trị Phân quyền (RBAC)', desc: 'Thay đổi Role và cấp quyền cho tài khoản khác' },
            { key: 'sys_manage_admissions', icon: 'bi-person-plus-fill text-warning', title: 'Quản lý & Phân tích Tuyển sinh', desc: 'Theo dõi nguồn thí sinh và báo cáo tuyển sinh' },
            { key: 'sys_view_server_logs', icon: 'bi-journal-text text-info', title: 'Tra cứu Nhật ký Hệ thống (Log IP)', desc: 'Xem lịch sử đăng nhập, IP và thiết bị' },
            { key: 'sys_manage_inventory_gifts', icon: 'bi-gift-fill text-danger', title: 'Cấp / Thu hồi Quà tặng (🎁)', desc: 'Điều chỉnh hộp quà chăm chỉ (inventory)' }
        ]
    },
    ktyh_group: {
        title: '🏥 4. Quản trị Khoa KTYH & Chấm công (C01-HD)',
        colorClass: 'text-info',
        forRoles: ['admin', 'ktyh_dean', 'ktyh_head', 'ktyh_academic', 'ktyh_specialist', 'timekeeper', 'teacher', 'custom'],
        items: [
            { key: 'ktyh_portal_access', icon: 'bi-hospital-fill text-success', title: 'Truy cập Cổng Khoa KTYH', desc: 'Mở giao diện điều hành Khoa KTYH & Tự chấm công cá nhân' },
            { key: 'ktyh_view_all_depts', icon: 'bi-diagram-3-fill text-info', title: 'Xem dữ liệu toàn Khoa (4 BM + VP)', desc: 'Bật: xem mọi Bộ môn; Tắt: khóa phạm vi trong Bộ môn phụ trách' },
            { key: 'ktyh_timesheet_manage', icon: 'bi-calendar2-check-fill text-warning', title: 'Xem & Chấm thay bảng công C01-HD', desc: 'Xem lưới tổng hợp 31 ngày và chỉnh sửa công cho cán bộ trong đơn vị' },
            { key: 'ktyh_timesheet_approve', icon: 'bi-patch-check-fill text-success', title: 'Phê duyệt bảng chấm công', desc: 'Hiển thị nút Bộ môn / Khoa duyệt công C01-HD' },
            { key: 'ktyh_export_full_c01', icon: 'bi-file-earmark-excel-fill text-success', title: 'Xuất Excel 2 Sheet & In A4 toàn đơn vị', desc: 'Xuất bảng tổng hợp VC. / HĐLĐ chuẩn Thông tư 107/2017/TT-BTC' },
            { key: 'ktyh_hr_view_sensitive', icon: 'bi-shield-lock-fill text-danger', title: 'Xem hồ sơ nhạy cảm (CCCD, STK, Lương)', desc: 'Xem đủ 27 trường hồ sơ nhân sự và cảnh báo nâng bậc lương' },
            { key: 'ktyh_hr_edit_role', icon: 'bi-person-gear text-primary', title: 'Phân công Bộ môn, Chức vụ & Chấm công', desc: 'Điều chuyển Bộ môn, đổi cấp bậc Khoa và gắn cờ Người chấm công' },
            { key: 'ktyh_hr_import_delete', icon: 'bi-cloud-upload-fill text-danger', title: 'Nhập Excel nhân sự & Xóa tài khoản', desc: 'Quyền tối cao: Nạp file Vien chuc.xlsx / HĐLĐ và xóa đồng bộ DB' }
        ]
    },
    student_group: {
        title: '🎓 5. Quyền Học tập & Dự thi (Sinh viên)',
        colorClass: 'text-success',
        forRoles: ['k12', 'medical', 'custom'],
        items: [
            { key: 'student_can_practice', icon: 'bi-journal-check text-info', title: 'Ôn tập tự do (Luôn hiện điểm & giải thích)', desc: 'Truy cập kho bài học tự luyện tập và xem ngay điểm + lời giải khi ôn tập' },
            { key: 'student_can_take_exam', icon: 'bi-pencil-square text-warning', title: 'Tham gia Kỳ thi chính thức (Phòng thi)', desc: 'Đăng nhập mã đề và làm bài trong các phòng thi Online đang mở' },
            { key: 'student_view_exam_score', icon: 'bi-eye-slash-fill text-danger', title: 'Xem điểm ngay khi nộp bài THI THẬT', desc: 'MẶC ĐỊNH TẮT: Khi tắt, nộp bài thi thật chỉ báo Đã nộp, bảo mật điểm số' },
            { key: 'student_view_exam_explain', icon: 'bi-shield-lock-fill text-danger', title: 'Xem đáp án đúng/sai đề THI THẬT', desc: 'MẶC ĐỊNH TẮT: Chặn sinh viên xem lại câu hỏi và đáp án của đề thi chính thức' },
            { key: 'student_use_gift_shop', icon: 'bi-gift-fill text-warning', title: 'Nhận Quà chăm chỉ & Túi đồ (🎁)', desc: 'Tích lũy hộp quà khi ôn tập vượt mốc điểm và mở vật phẩm sưu tầm' },
            { key: 'student_view_leaderboard', icon: 'bi-trophy-fill text-success', title: 'Xem Bảng xếp hạng chuyên cần', desc: 'Theo dõi thứ hạng ôn tập và lịch sử tiến bộ của bản thân' }
        ]
    }
};

// 2. KHỞI TẠO KHUNG QUYỀN GỐC CHO TỪNG ROLE
window.DEFAULT_RBAC_ROLE_TEMPLATES = {
    admin: {
        roleKey: 'admin',
        label: '👑 Quản trị viên (Admin)',
        badgeClass: 'bg-danger text-white',
        groupType: 'staff',
        legacyPermText: 'all',
        permissions: {
            bank_view_questions: true, bank_add_edit_questions: true, bank_import_export_tsv: true, bank_delete_questions: true, bank_config_bloom: true,
            exam_create_and_config: true, exam_toggle_open_close: true, exam_monitor_live_radar: true, exam_force_submit_reset: true, exam_export_word_pdf: true, exam_quick_grade_paper: true, exam_export_score_excel: true,
            sys_create_class: true, sys_create_subject: true, sys_manage_subjects: true, sys_manage_users_classes: true, sys_manage_rbac: true, sys_manage_admissions: true, sys_view_server_logs: true, sys_manage_inventory_gifts: true,
            ktyh_portal_access: true, ktyh_view_all_depts: true, ktyh_timesheet_manage: true, ktyh_timesheet_approve: true, ktyh_export_full_c01: true, ktyh_hr_view_sensitive: true, ktyh_hr_edit_role: true, ktyh_hr_import_delete: true,
            student_can_practice: true, student_can_take_exam: true, student_view_exam_score: true, student_view_exam_explain: true, student_use_gift_shop: true, student_view_leaderboard: true
        }
    },
    ktyh_dean: {
        roleKey: 'ktyh_dean',
        label: '🏛️ Lãnh đạo Khoa KTYH',
        badgeClass: 'bg-danger text-white',
        groupType: 'staff',
        legacyPermText: 'banks,exams,subjects,stats',
        permissions: {
            bank_view_questions: true, bank_add_edit_questions: true, bank_import_export_tsv: true, bank_delete_questions: true, bank_config_bloom: true,
            exam_create_and_config: true, exam_toggle_open_close: true, exam_monitor_live_radar: true, exam_force_submit_reset: true, exam_export_word_pdf: true, exam_quick_grade_paper: true, exam_export_score_excel: true,
            sys_manage_subjects: true, sys_manage_users_classes: false, sys_manage_rbac: false, sys_manage_admissions: false, sys_view_server_logs: true, sys_manage_inventory_gifts: false,
            ktyh_portal_access: true, ktyh_view_all_depts: true, ktyh_timesheet_manage: true, ktyh_timesheet_approve: true, ktyh_export_full_c01: true, ktyh_hr_view_sensitive: true, ktyh_hr_edit_role: true, ktyh_hr_import_delete: false,
            student_can_practice: true, student_can_take_exam: true, student_view_exam_score: true, student_view_exam_explain: true, student_use_gift_shop: true, student_view_leaderboard: true
        }
    },
    ktyh_head: {
        roleKey: 'ktyh_head',
        label: '🔬 Lãnh đạo Bộ môn (KTYH)',
        badgeClass: 'bg-primary text-white',
        groupType: 'staff',
        legacyPermText: 'banks,exams,stats',
        permissions: {
            bank_view_questions: true, bank_add_edit_questions: true, bank_import_export_tsv: true, bank_delete_questions: true, bank_config_bloom: true,
            exam_create_and_config: true, exam_toggle_open_close: true, exam_monitor_live_radar: true, exam_force_submit_reset: true, exam_export_word_pdf: true, exam_quick_grade_paper: true, exam_export_score_excel: true,
            sys_create_class: false, sys_create_subject: false, sys_manage_subjects: false, sys_manage_users_classes: false, sys_manage_rbac: false, sys_manage_admissions: false, sys_view_server_logs: true, sys_manage_inventory_gifts: false,
            ktyh_portal_access: true, ktyh_view_all_depts: false, ktyh_timesheet_manage: true, ktyh_timesheet_approve: true, ktyh_export_full_c01: true, ktyh_hr_view_sensitive: false, ktyh_hr_edit_role: false, ktyh_hr_import_delete: false,
            student_can_practice: true, student_can_take_exam: true, student_view_exam_score: true, student_view_exam_explain: true, student_use_gift_shop: true, student_view_leaderboard: true
        }
    },
    ktyh_academic: {
        roleKey: 'ktyh_academic',
        label: '📚 Giáo vụ Khoa KTYH',
        badgeClass: 'bg-info text-dark',
        groupType: 'staff',
        legacyPermText: 'exams,subjects,stats',
        permissions: {
            bank_view_questions: true, bank_add_edit_questions: false, bank_import_export_tsv: false, bank_delete_questions: false, bank_config_bloom: false,
            exam_create_and_config: true, exam_toggle_open_close: true, exam_monitor_live_radar: true, exam_force_submit_reset: false, exam_export_word_pdf: true, exam_quick_grade_paper: false, exam_export_score_excel: true,
            sys_manage_subjects: true, sys_manage_users_classes: false, sys_manage_rbac: false, sys_manage_admissions: false, sys_view_server_logs: true, sys_manage_inventory_gifts: false,
            ktyh_portal_access: true, ktyh_view_all_depts: true, ktyh_timesheet_manage: true, ktyh_timesheet_approve: false, ktyh_export_full_c01: true, ktyh_hr_view_sensitive: false, ktyh_hr_edit_role: false, ktyh_hr_import_delete: false,
            student_can_practice: false, student_can_take_exam: false, student_view_exam_score: false, student_view_exam_explain: false, student_use_gift_shop: false, student_view_leaderboard: false
        }
    },
    ktyh_specialist: {
        roleKey: 'ktyh_specialist',
        label: '🗂️ Chuyên viên Khoa',
        badgeClass: 'bg-warning text-dark',
        groupType: 'staff',
        legacyPermText: 'stats',
        permissions: {
            bank_view_questions: false, bank_add_edit_questions: false, bank_import_export_tsv: false, bank_delete_questions: false, bank_config_bloom: false,
            exam_create_and_config: false, exam_toggle_open_close: false, exam_monitor_live_radar: false, exam_force_submit_reset: false, exam_export_word_pdf: false, exam_quick_grade_paper: false, exam_export_score_excel: false,
            sys_manage_subjects: false, sys_manage_users_classes: false, sys_manage_rbac: false, sys_manage_admissions: false, sys_view_server_logs: false, sys_manage_inventory_gifts: false,
            ktyh_portal_access: true, ktyh_view_all_depts: false, ktyh_timesheet_manage: false, ktyh_timesheet_approve: false, ktyh_export_full_c01: false, ktyh_hr_view_sensitive: false, ktyh_hr_edit_role: false, ktyh_hr_import_delete: false,
            student_can_practice: false, student_can_take_exam: false, student_view_exam_score: false, student_view_exam_explain: false, student_use_gift_shop: false, student_view_leaderboard: false
        }
    },
    timekeeper: {
        roleKey: 'timekeeper',
        label: '⏱️ Cán bộ Chấm công (KTYH)',
        badgeClass: 'bg-warning text-dark',
        groupType: 'staff',
        legacyPermText: '',
        permissions: {
            bank_view_questions: false, bank_add_edit_questions: false, bank_import_export_tsv: false, bank_delete_questions: false, bank_config_bloom: false,
            exam_create_and_config: false, exam_toggle_open_close: false, exam_monitor_live_radar: false, exam_force_submit_reset: false, exam_export_word_pdf: false, exam_quick_grade_paper: false, exam_export_score_excel: false,
            sys_manage_subjects: false, sys_manage_users_classes: false, sys_manage_rbac: false, sys_manage_admissions: false, sys_view_server_logs: false, sys_manage_inventory_gifts: false,
            ktyh_portal_access: true, ktyh_view_all_depts: false, ktyh_timesheet_manage: true, ktyh_timesheet_approve: false, ktyh_export_full_c01: true, ktyh_hr_view_sensitive: false, ktyh_hr_edit_role: false, ktyh_hr_import_delete: false,
            student_can_practice: false, student_can_take_exam: false, student_view_exam_score: false, student_view_exam_explain: false, student_use_gift_shop: false, student_view_leaderboard: false
        }
    },
    teacher: {
        roleKey: 'teacher',
        label: '👨‍🏫 Giảng viên (Teacher)',
        badgeClass: 'bg-info text-dark',
        groupType: 'staff',
        legacyPermText: 'banks,exams,stats',
        permissions: {
            bank_view_questions: true, bank_add_edit_questions: true, bank_import_export_tsv: true, bank_delete_questions: false, bank_config_bloom: true,
            exam_create_and_config: true, exam_toggle_open_close: true, exam_monitor_live_radar: true, exam_force_submit_reset: true, exam_export_word_pdf: true, exam_quick_grade_paper: true, exam_export_score_excel: true,
            sys_manage_subjects: false, sys_manage_users_classes: false, sys_manage_rbac: false, sys_manage_admissions: false, sys_view_server_logs: true, sys_manage_inventory_gifts: false,
            ktyh_portal_access: true, ktyh_view_all_depts: false, ktyh_timesheet_manage: false, ktyh_timesheet_approve: false, ktyh_export_full_c01: false, ktyh_hr_view_sensitive: false, ktyh_hr_edit_role: false, ktyh_hr_import_delete: false,
            student_can_practice: true, student_can_take_exam: true, student_view_exam_score: true, student_view_exam_explain: true, student_use_gift_shop: true, student_view_leaderboard: true
        }
    },
    proctor: {
        roleKey: 'proctor',
        label: '🛡️ Cán bộ coi thi (Proctor)',
        badgeClass: 'bg-warning text-dark',
        groupType: 'proctor',
        legacyPermText: 'exams',
        permissions: {
            bank_view_questions: false, bank_add_edit_questions: false, bank_import_export_tsv: false, bank_delete_questions: false, bank_config_bloom: false,
            exam_create_and_config: false, exam_toggle_open_close: true, exam_monitor_live_radar: true, exam_force_submit_reset: true, exam_export_word_pdf: false, exam_quick_grade_paper: true, exam_export_score_excel: true,
            sys_manage_subjects: false, sys_manage_users_classes: false, sys_manage_rbac: false, sys_manage_admissions: false, sys_view_server_logs: true, sys_manage_inventory_gifts: false,
            ktyh_portal_access: false, ktyh_view_all_depts: false, ktyh_timesheet_manage: false, ktyh_timesheet_approve: false, ktyh_export_full_c01: false, ktyh_hr_view_sensitive: false, ktyh_hr_edit_role: false, ktyh_hr_import_delete: false,
            student_can_practice: false, student_can_take_exam: false, student_view_exam_score: false, student_view_exam_explain: false, student_use_gift_shop: false, student_view_leaderboard: false
        }
    },
    medical: {
        roleKey: 'medical',
        label: '🩺 Sinh viên Y khoa (medical)',
        badgeClass: 'bg-success text-white',
        groupType: 'student',
        legacyPermText: '',
        permissions: {
            bank_view_questions: false, bank_add_edit_questions: false, bank_import_export_tsv: false, bank_delete_questions: false, bank_config_bloom: false,
            exam_create_and_config: false, exam_toggle_open_close: false, exam_monitor_live_radar: false, exam_force_submit_reset: false, exam_export_word_pdf: false, exam_quick_grade_paper: false, exam_export_score_excel: false,
            sys_manage_subjects: false, sys_manage_users_classes: false, sys_manage_rbac: false, sys_manage_admissions: false, sys_view_server_logs: false, sys_manage_inventory_gifts: false,
            ktyh_portal_access: false, ktyh_view_all_depts: false, ktyh_timesheet_manage: false, ktyh_timesheet_approve: false, ktyh_export_full_c01: false, ktyh_hr_view_sensitive: false, ktyh_hr_edit_role: false, ktyh_hr_import_delete: false,
            student_can_practice: true,
            student_can_take_exam: true,
            student_view_exam_score: false,
            student_view_exam_explain: false,
            student_use_gift_shop: true,
            student_view_leaderboard: true
        }
    },
    k12: {
        roleKey: 'k12',
        label: '🎓 Sinh viên (k12)',
        badgeClass: 'bg-success text-white',
        groupType: 'student',
        legacyPermText: '',
        permissions: {
            bank_view_questions: false, bank_add_edit_questions: false, bank_import_export_tsv: false, bank_delete_questions: false, bank_config_bloom: false,
            exam_create_and_config: false, exam_toggle_open_close: false, exam_monitor_live_radar: false, exam_force_submit_reset: false, exam_export_word_pdf: false, exam_quick_grade_paper: false, exam_export_score_excel: false,
            sys_manage_subjects: false, sys_manage_users_classes: false, sys_manage_rbac: false, sys_manage_admissions: false, sys_view_server_logs: false, sys_manage_inventory_gifts: false,
            ktyh_portal_access: false, ktyh_view_all_depts: false, ktyh_timesheet_manage: false, ktyh_timesheet_approve: false, ktyh_export_full_c01: false, ktyh_hr_view_sensitive: false, ktyh_hr_edit_role: false, ktyh_hr_import_delete: false,
            student_can_practice: true,
            student_can_take_exam: true,
            student_view_exam_score: false,
            student_view_exam_explain: false,
            student_use_gift_shop: true,
            student_view_leaderboard: true
        }
    }
};

window.CORE_RBAC_ROLE_KEYS = ['admin', 'ktyh_dean', 'ktyh_head', 'ktyh_academic', 'ktyh_specialist', 'timekeeper', 'teacher', 'proctor', 'medical', 'k12'];

// Nạp cấu hình Role Templates từ LocalStorage + Hợp nhất với DEFAULT_RBAC_ROLE_TEMPLATES
window.load_rbac_role_templates = function() {
    let baseDefaults = JSON.parse(JSON.stringify(window.DEFAULT_RBAC_ROLE_TEMPLATES));
    let saved = {};
    try {
        let raw = localStorage.getItem('app_rbac_role_templates_v4');
        if (raw) saved = JSON.parse(raw);
    } catch (e) {}

    window.RBAC_ROLE_PRESETS = {};
    let allRoleKeys = new Set([...Object.keys(baseDefaults), ...Object.keys(saved)]);
    allRoleKeys.forEach(rKey => {
        if (baseDefaults[rKey] && saved[rKey]) {
            window.RBAC_ROLE_PRESETS[rKey] = Object.assign({}, baseDefaults[rKey], saved[rKey], {
                permissions: Object.assign({}, baseDefaults[rKey].permissions, saved[rKey].permissions || {})
            });
        } else if (saved[rKey]) {
            window.RBAC_ROLE_PRESETS[rKey] = Object.assign({
                roleKey: rKey,
                label: rKey,
                badgeClass: 'bg-primary text-white',
                groupType: 'staff',
                legacyPermText: '',
                permissions: Object.assign({}, baseDefaults.teacher.permissions, saved[rKey].permissions || {})
            }, saved[rKey]);
        } else {
            window.RBAC_ROLE_PRESETS[rKey] = baseDefaults[rKey];
        }
    });
    return window.RBAC_ROLE_PRESETS;
};
window.load_rbac_role_templates();

window.save_rbac_role_templates_to_storage = function() {
    try {
        localStorage.setItem('app_rbac_role_templates_v4', JSON.stringify(window.RBAC_ROLE_PRESETS));
    } catch (e) {}
};

// Đồng bộ Role Templates từ bảng public.rbac_role_templates trên Supabase
window.sync_rbac_role_templates_from_cloud = async function() {
    try {
        const clientDb = typeof db !== 'undefined' ? db : window._supabase;
        if (!clientDb) return window.RBAC_ROLE_PRESETS;
        const { data, error } = await clientDb.from('rbac_role_templates').select('*');
        if (error || !Array.isArray(data)) return window.RBAC_ROLE_PRESETS;

        let baseDefaults = JSON.parse(JSON.stringify(window.DEFAULT_RBAC_ROLE_TEMPLATES));
        data.forEach(row => {
            if (!row || !row.role_key) return;
            let rKey = String(row.role_key).trim();
            let basePerms = baseDefaults[rKey]?.permissions || baseDefaults.teacher.permissions;
            window.RBAC_ROLE_PRESETS[rKey] = {
                roleKey: rKey,
                label: row.label || baseDefaults[rKey]?.label || rKey,
                badgeClass: row.badge_class || baseDefaults[rKey]?.badgeClass || 'bg-info text-dark',
                groupType: row.group_type || baseDefaults[rKey]?.groupType || 'staff',
                legacyPermText: row.legacy_perm_text ?? (baseDefaults[rKey]?.legacyPermText || ''),
                permissions: Object.assign({}, basePerms, row.permissions || {})
            };
        });
        window.save_rbac_role_templates_to_storage();
    } catch (e) {
        console.warn('Chưa đồng bộ được rbac_role_templates từ Cloud:', e.message);
    }
    return window.RBAC_ROLE_PRESETS;
};

// 🔐 KHÓA / MỞ NÚT & HÀM THEO QUYỀN: sys_create_class & sys_create_subject
(function initCreateClassAndSubjectPermissions() {
    if (window._createClassSubjPermInitialized) return;
    window._createClassSubjPermInitialized = true;

    const ensureDefaults = () => {
        if (window.DEFAULT_RBAC_ROLE_TEMPLATES) {
            Object.keys(window.DEFAULT_RBAC_ROLE_TEMPLATES).forEach(rKey => {
                const perms = window.DEFAULT_RBAC_ROLE_TEMPLATES[rKey].permissions || {};
                if (typeof perms.sys_create_class === 'undefined') perms.sys_create_class = (rKey === 'admin');
                if (typeof perms.sys_create_subject === 'undefined') perms.sys_create_subject = (rKey === 'admin');
            });
            window.load_rbac_role_templates?.();
        }
    };
    ensureDefaults();

    // 1. Kiểm tra quyền từ hồ sơ RBAC của user đang đăng nhập
    window.has_rbac_permission = function(permKey) {
        if (window._tempAllowManageSubjects && permKey === 'sys_manage_subjects') {
            return true;
        }
        if (window._tempAllowManageUsersClasses && permKey === 'sys_manage_users_classes') {
            return true;
        }
        const profile = window.current_rbac_profile || {};
        const u = window.current_user_obj || window.currentUser || {};
        const role = String(profile.role || u.role || window.current_user_role || '').trim().toLowerCase();

        if (role === 'admin' || role === 'superadmin') return true;
        if (profile.overrides && typeof profile.overrides[permKey] === 'boolean') {
            return profile.overrides[permKey];
        }
        if (profile.permissions && typeof profile.permissions[permKey] === 'boolean') {
            return profile.permissions[permKey];
        }
        const presets = window.RBAC_ROLE_PRESETS || window.DEFAULT_RBAC_ROLE_TEMPLATES || {};
        const roleCfg = presets[role];
        if (roleCfg && roleCfg.permissions && typeof roleCfg.permissions[permKey] === 'boolean') {
            return roleCfg.permissions[permKey];
        }
        return false;
    };

    const hasRawPerm = (permKey) => {
        const profile = window.current_rbac_profile || {};
        const u = window.current_user_obj || window.currentUser || {};
        const role = String(profile.role || u.role || window.current_user_role || '').trim().toLowerCase();
        if (role === 'admin' || role === 'superadmin') return true;
        if (profile.overrides && typeof profile.overrides[permKey] === 'boolean') return profile.overrides[permKey];
        if (profile.permissions && typeof profile.permissions[permKey] === 'boolean') return profile.permissions[permKey];
        const presets = window.RBAC_ROLE_PRESETS || window.DEFAULT_RBAC_ROLE_TEMPLATES || {};
        return Boolean(presets[role]?.permissions?.[permKey]);
    };

    const hasFullManageSubjects = () => hasRawPerm('sys_manage_subjects');
    const hasFullUserMgmt = () => hasRawPerm('sys_manage_users_classes');

    // Tách riêng danh sách lớp do chính giáo viên tự tạo & lớp thuộc phạm vi quản lý
    const getSelfCreatedClassCodes = (sid) => {
        const created = new Set();
        if (!sid) return created;
        try {
            const saved = JSON.parse(localStorage.getItem(`teacher_own_created_classes_${sid}`) || '[]');
            if (Array.isArray(saved)) saved.forEach(c => { if (c) created.add(String(c).trim().toUpperCase()); });
        } catch (_) {}
        return created;
    };

    const getTeacherOwnedClassCodes = () => {
        const codes = new Set();
        const profile = window.current_rbac_profile || {};
        const sid = String(profile.student_id || window.current_student_id || '').trim().toLowerCase();

        if (Array.isArray(profile.assigned_classes)) {
            profile.assigned_classes.forEach(c => { if (c) codes.add(String(c).trim().toUpperCase()); });
        }
        getSelfCreatedClassCodes(sid).forEach(c => codes.add(c));
        return codes;
    };

    const rememberCreatedClassForTeacher = async (rawClassCode) => {
        const newCode = String(rawClassCode || '').trim().toUpperCase();
        if (!newCode) return;

        const profile = window.current_rbac_profile || {};
        const sid = String(profile.student_id || window.current_student_id || '').trim().toLowerCase();
        if (!sid) return;

        // 1. Ghi nhận ngay vào localStorage và RAM để giao diện hiện lớp mới tức thì (không bị độ trễ 2s)
        const selfCreated = getSelfCreatedClassCodes(sid);
        selfCreated.add(newCode);
        try {
            localStorage.setItem(`teacher_own_created_classes_${sid}`, JSON.stringify(Array.from(selfCreated)));
        } catch (_) {}

        const curClasses = Array.isArray(profile.assigned_classes) ? [...profile.assigned_classes] : [];
        if (!curClasses.map(c => String(c).trim().toUpperCase()).includes(newCode)) {
            curClasses.push(newCode);
            profile.assigned_classes = curClasses;
        }

        // 2. Đồng bộ lên Supabase (lưu vào users.rbac_config.assigned_classes và created_classes)
        try {
            const clientDb = typeof db !== 'undefined' ? db : window._supabase;
            if (!clientDb) return;
            const { data: uRow } = await clientDb
                .from('users')
                .select('student_id, rbac_config')
                .ilike('student_id', sid)
                .maybeSingle();
            if (uRow) {
                let prevCfg = uRow.rbac_config;
                if (typeof prevCfg === 'string') {
                    try { prevCfg = JSON.parse(prevCfg); } catch (_) { prevCfg = {}; }
                }
                if (!prevCfg || typeof prevCfg !== 'object') prevCfg = {};

                const mergedAssigned = [...new Set([
                    ...(Array.isArray(prevCfg.assigned_classes) ? prevCfg.assigned_classes : []),
                    ...curClasses
                ].map(c => String(c || '').trim().toUpperCase()).filter(Boolean))];
                const mergedCreated = [...new Set([
                    ...(Array.isArray(prevCfg.created_classes) ? prevCfg.created_classes : []),
                    ...Array.from(selfCreated)
                ].map(c => String(c || '').trim().toUpperCase()).filter(Boolean))];
                const nextCfg = Object.assign({}, prevCfg, {
                    assigned_classes: mergedAssigned,
                    created_classes: mergedCreated
                });
                await clientDb
                    .from('users')
                    .update({ rbac_config: nextCfg })
                    .eq('student_id', uRow.student_id);
            }
            window._adminCreatorCacheTs = 0;
            window.reset_strict_teacher_scope_cache?.();
        } catch (_) {}
    };

    const canTeacherManageClass = (classCode, requireSelfCreated = false) => {
        if (hasFullUserMgmt()) return true;
        if (!window.has_rbac_permission('sys_create_class')) return false;
        const clean = String(classCode || '').trim().toUpperCase();
        if (!clean) return !requireSelfCreated;

        const sid = String(window.current_rbac_profile?.student_id || window.current_student_id || '').trim().toLowerCase();
        if (requireSelfCreated) return getSelfCreatedClassCodes(sid).has(clean);

        const owned = getTeacherOwnedClassCodes();
        return owned.has('ALL') || owned.has('*') || owned.has(clean);
    };

    const getSubjectConfigMap = () => window.subjectConfig || window.SUBJECT_CONFIG || window.subjects_config || {};

    // =====================================================================
    // 🗑️ THÙNG RÁC MÔN HỌC & KIỂM TRA TRÙNG KHI TẠO / SỬA MÔN
    // =====================================================================
    const SUBJECT_TRASH_KEY = 'rbac_deleted_subjects_trash_v1';
    const normSubjCode = (v) => String(v || '').trim().toLowerCase();

    const getDeletedSubjectTrash = () => {
        try {
            const raw = JSON.parse(localStorage.getItem(SUBJECT_TRASH_KEY) || '{}');
            return (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
        } catch (_) {
            return {};
        }
    };

    const setDeletedSubjectTrash = (trashObj) => {
        try {
            localStorage.setItem(SUBJECT_TRASH_KEY, JSON.stringify(trashObj || {}));
        } catch (_) {}
    };

    const createSubjectSnapshot = (subjKey, deletedBy = '') => {
        const cleanKey = String(subjKey || '').trim();
        const norm = normSubjCode(cleanKey);
        if (!norm) return null;

        const cfgMap = getSubjectConfigMap();
        const foundEntry = Object.entries(cfgMap).find(([k]) => normSubjCode(k) === norm);
        const realKey = foundEntry ? foundEntry[0] : cleanKey;
        const cfgObj = foundEntry ? foundEntry[1] : null;

        let clonedCfg = null;
        if (cfgObj && typeof cfgObj === 'object') {
            try { clonedCfg = JSON.parse(JSON.stringify(cfgObj)); } catch (_) { clonedCfg = null; }
        }

        return {
            norm,
            key: realKey,
            name: String(cfgObj?.name || cfgObj?.title || realKey).trim(),
            config: clonedCfg,
            deleted_by: String(deletedBy || '').trim(),
            deleted_at: new Date().toISOString()
        };
    };

    const saveSubjectSnapshotToTrash = (snapshot) => {
        if (!snapshot || !snapshot.norm) return;
        const trash = getDeletedSubjectTrash();
        const { norm, ...record } = snapshot;
        trash[norm] = record;
        setDeletedSubjectTrash(trash);
    };

    const toCompactSubjSlug = (v) => String(v || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');

    const escapeSqlLike = (v) => String(v || '').replace(/[\\%_]/g, '\\$&');

    const findDuplicateSubject = (rawKey, rawName = '', excludeKey = '') => {
        const keyNorm = normSubjCode(rawKey);
        const nameNorm = normSubjCode(rawName);
        const excludeNorm = normSubjCode(excludeKey);
        const cfgMap = getSubjectConfigMap();

        // 1. Kiểm tra trong danh mục môn đang hoạt động
        for (const [k, cfg] of Object.entries(cfgMap)) {
            const kLow = normSubjCode(k);
            if (excludeNorm && kLow === excludeNorm) continue;
            const nLow = normSubjCode(cfg?.name || cfg?.title || '');
            if ((keyNorm && kLow === keyNorm) || (nameNorm && (kLow === nameNorm || (nLow && nLow === nameNorm)))) {
                return {
                    location: 'active',
                    key: k,
                    name: String(cfg?.name || cfg?.title || k).trim()
                };
            }
        }

        // 2. Kiểm tra trong thùng rác môn học
        const trash = getDeletedSubjectTrash();
        for (const [kLow, item] of Object.entries(trash)) {
            if (excludeNorm && kLow === excludeNorm) continue;
            const itemNameLow = normSubjCode(item?.name || '');
            if ((keyNorm && (kLow === keyNorm || (itemNameLow && itemNameLow === keyNorm))) ||
                (nameNorm && (kLow === nameNorm || (itemNameLow && itemNameLow === nameNorm)))) {
                return {
                    location: 'trash',
                    key: item?.key || kLow,
                    name: String(item?.name || item?.key || kLow).trim(),
                    deleted_at: item?.deleted_at || ''
                };
            }
        }

        return null;
    };

    const removeSubjectFromTrash = (subjKey) => {
        const norm = normSubjCode(subjKey);
        if (!norm) return;
        const trash = getDeletedSubjectTrash();
        if (Object.prototype.hasOwnProperty.call(trash, norm)) {
            delete trash[norm];
            setDeletedSubjectTrash(trash);
        }
    };

    // 3. Kiểm tra trực tiếp xem mã môn đã có câu hỏi cũ trong Supabase chưa (kể cả khi trash rỗng)
    const findOldQuestionsInDb = async (rawKey, rawName = '', excludeKey = '') => {
        const clientDb = typeof db !== 'undefined' ? db : window._supabase;
        if (!clientDb) return null;

        const excludeNorm = normSubjCode(excludeKey);
        const keyTrim = String(rawKey || '').trim();
        const keyCandidates = keyTrim
            ? [keyTrim]
            : (rawName ? [toCompactSubjSlug(rawName)].filter(Boolean) : []);

        const tables = [...new Set([window.SUPA_TABLES?.questions || 'questions', 'phanxa_questions'])];

        for (const cand of keyCandidates) {
            const candLow = normSubjCode(cand);
            if (!candLow || (excludeNorm && candLow === excludeNorm)) continue;

            for (const tbl of tables) {
                try {
                    const { count, error } = await clientDb
                        .from(tbl)
                        .select('subject_key', { count: 'exact', head: true })
                        .ilike('subject_key', escapeSqlLike(cand));
                    if (!error && Number(count) > 0) {
                        return { table: tbl, key: cand, count: Number(count) };
                    }
                } catch (err) {
                    console.warn(`[RBAC] Lỗi kiểm tra câu hỏi cũ ở ${tbl}:`, err);
                }
            }
        }
        return null;
    };

    // Hộp thoại cảnh báo trùng môn học / câu hỏi cũ theo chuẩn Super App Tràn Viền
    const showSubjectDuplicateDialog = ({ dup = null, oldQ = null, inputKey = '', inputName = '' }) => {
        const escDlg = (s) => String(s ?? '')
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

        if (!document.getElementById('rbac_subj_dup_modal_styles')) {
            const styleEl = document.createElement('style');
            styleEl.id = 'rbac_subj_dup_modal_styles';
            styleEl.textContent = `
                @media (max-width: 767.98px) {
                    .mobile-px-half { padding-left: 0.5px !important; padding-right: 0.5px !important; }
                    .mobile-margin-0 { margin-left: 0 !important; margin-right: 0 !important; }
                }
                .unified-input {
                    padding: 10px 15px !important;
                    border-radius: 12px !important;
                    font-size: 0.95rem !important;
                    height: 48px !important;
                    line-height: 1.5 !important;
                    box-shadow: 0 2px 5px rgba(0,0,0,0.1) !important;
                    background: #1a1d20 !important;
                    border: 1px solid #2b3035 !important;
                    color: #fff !important;
                }
                .unified-input:focus {
                    border-color: #0ea5e9 !important;
                    box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.15) !important;
                    outline: none;
                }
                .dark-label {
                    font-size: 0.75rem;
                    font-weight: 700;
                    color: #adb5bd;
                    margin-bottom: 4px;
                    letter-spacing: 0.5px;
                }
                #rbac_subj_dup_modal .custom-scrollbar {
                    overflow-x: hidden;
                    -webkit-overflow-scrolling: touch;
                    touch-action: pan-y;
                    scrollbar-width: none;
                }
                #rbac_subj_dup_modal .custom-scrollbar::-webkit-scrollbar {
                    display: none;
                }
                #rbac_subj_dup_modal .rbac-dup-footer-btn {
                    min-height: 54px;
                    border-radius: 0 !important;
                    background: transparent;
                    border: 0;
                    transition: background 0.15s ease;
                    -webkit-tap-highlight-color: transparent;
                }
                #rbac_subj_dup_modal .rbac-dup-footer-btn:hover {
                    background: rgba(255, 255, 255, 0.06);
                }
                #rbac_subj_dup_modal .rbac-dup-footer-btn.is-proceed:hover {
                    background: rgba(245, 158, 11, 0.12);
                }
            `;
            document.head.appendChild(styleEl);
        }

        document.getElementById('rbac_subj_dup_modal')?.remove();

        const isActiveConflict = dup?.location === 'active';
        const isTrashConflict = dup?.location === 'trash';
        const displayKey = String(dup?.key || oldQ?.key || inputKey || '').trim();
        const displayName = String(dup?.name || inputName || displayKey).trim();
        const suggestKey = displayKey ? `${displayKey}_2026` : '';

        let deletedTimeText = '';
        if (isTrashConflict && dup?.deleted_at) {
            try {
                deletedTimeText = new Date(dup.deleted_at).toLocaleString('vi-VN');
            } catch (_) {}
        }

        const headerIcon = isActiveConflict
            ? 'bi-shield-exclamation text-danger'
            : (isTrashConflict ? 'bi-trash3-fill text-warning' : 'bi-exclamation-triangle-fill text-warning');
        const headerTitle = isActiveConflict
            ? 'MÔN HỌC ĐÃ TỒN TẠI'
            : (oldQ ? 'PHÁT HIỆN CÂU HỎI CŨ' : 'MÔN ĐANG TRONG THÙNG RÁC');

        const trashBlockHtml = isTrashConflict ? `
            <div class="d-flex align-items-start gap-2 p-3 rounded-4 ${oldQ ? 'mb-2' : ''}"
                 style="background: rgba(245, 158, 11, 0.11); border: 1px solid rgba(245, 158, 11, 0.4);">
                <i class="bi bi-trash3 text-warning mt-1 flex-shrink-0"></i>
                <div class="small text-white-50" style="line-height: 1.5;">
                    Môn này đang nằm trong <b class="text-warning">Thùng rác</b>${deletedTimeText ? ` (xóa lúc ${escDlg(deletedTimeText)})` : ''}.
                </div>
            </div>` : '';

        const oldQBlockHtml = oldQ ? `
            <div class="d-flex align-items-start gap-2 p-3 rounded-4"
                 style="background: rgba(56, 189, 248, 0.11); border: 1px solid rgba(56, 189, 248, 0.4);">
                <i class="bi bi-database-fill-exclamation text-info mt-1 flex-shrink-0"></i>
                <div class="small text-white-50" style="line-height: 1.5;">
                    Tìm thấy <b class="text-info">${escDlg(oldQ.count)} câu hỏi cũ</b> trong bảng
                    <span class="font-monospace text-white">${escDlg(oldQ.table)}</span> gắn với mã
                    <span class="font-monospace text-warning">${escDlg(oldQ.key)}</span>.
                </div>
            </div>` : '';

        const activeBlockHtml = isActiveConflict ? `
            <div class="small text-white-50" style="line-height: 1.55;">
                Mã hoặc tên môn này đang được sử dụng trong danh mục môn học hiện tại. Để tránh ghi đè dữ liệu đang chạy, vui lòng đặt tên hoặc mã môn khác.
            </div>` : `
            <div class="small text-white-50" style="line-height: 1.55;">
                <i class="bi bi-lightbulb text-warning me-1"></i>
                ${oldQ
                    ? `Chọn <b class="text-warning">Vẫn tạo &amp; nhập câu cũ</b> để gộp ngay <b>${escDlg(oldQ.count)}</b> câu hỏi cũ vào môn này, hoặc đổi sang mã mới${suggestKey ? ` (vd: <span class="font-monospace text-info">${escDlg(suggestKey)}</span>)` : ''} nếu muốn tạo môn trắng.`
                    : `Chọn <b class="text-warning">Khôi phục &amp; vẫn tạo</b> để dùng lại mã này, hoặc đổi mã khác để tạo môn mới hoàn toàn.`}
            </div>`;

        const proceedLabel = oldQ
            ? 'VẪN TẠO &amp; NHẬP CÂU CŨ'
            : 'KHÔI PHỤC &amp; VẪN TẠO';

        const footerHtml = isActiveConflict
            ? `
                <button type="button" data-dup-act="cancel"
                        class="btn fw-bold py-3 flex-grow-1 w-100 text-info rbac-dup-footer-btn"
                        style="border-radius: 0;">
                    <i class="bi bi-pencil-square me-1"></i>ĐỔI MÃ KHÁC
                </button>`
            : `
                <button type="button" data-dup-act="cancel"
                        class="btn fw-bold py-3 px-2 flex-grow-1 text-white-50 border-end border-secondary rbac-dup-footer-btn lh-sm"
                        style="border-radius: 0; flex-basis: 0;">
                    ĐỔI MÃ KHÁC
                </button>
                <button type="button" data-dup-act="proceed"
                        class="btn fw-bold py-3 px-2 flex-grow-1 text-warning rbac-dup-footer-btn is-proceed lh-sm"
                        style="border-radius: 0; flex-basis: 0; font-size: 0.86rem;">
                    <i class="bi bi-arrow-repeat me-1"></i>${proceedLabel}
                </button>`;

        return new Promise((resolve) => {
            const modalEl = document.createElement('div');
            modalEl.id = 'rbac_subj_dup_modal';
            modalEl.className = 'position-fixed top-0 start-0 w-100 h-100 d-flex flex-column animate__animated animate__fadeInUp';
            modalEl.setAttribute('role', 'dialog');
            modalEl.setAttribute('aria-modal', 'true');
            modalEl.style.cssText = 'background: #212529; z-index: 1000050; overflow: hidden; height: 100dvh;';
            modalEl.innerHTML = `
                <!-- HEADER TRÀN VIỀN -->
                <div class="d-flex justify-content-between align-items-center p-3 border-bottom border-secondary bg-dark flex-shrink-0"
                     style="margin-left: -0.5px; margin-right: -0.5px;">
                    <button type="button" data-dup-act="cancel"
                            class="btn btn-sm text-light fw-bold d-flex align-items-center p-1 border-0 bg-transparent flex-shrink-0"
                            aria-label="Thoát">
                        <i class="bi bi-chevron-left fs-4"></i><span class="ms-1">Thoát</span>
                    </button>
                    <h6 class="fw-bold text-white mb-0 text-center flex-grow-1 text-truncate text-uppercase px-2"
                        style="font-size: 0.96rem; letter-spacing: 0.4px;">
                        <i class="bi ${headerIcon} me-1"></i>${headerTitle}
                    </h6>
                    <span class="flex-shrink-0" style="width: 64px;"></span>
                </div>

                <!-- BODY TRƯỢT TỰ DO -->
                <div class="flex-grow-1 overflow-auto custom-scrollbar p-0 p-md-3" style="min-height: 0;">
                    <div class="mobile-px-half mx-auto py-2 py-md-0" style="max-width: 640px;">
                        <div class="rounded-4 p-3 mb-2 mobile-margin-0"
                             style="background: rgba(0,0,0,0.15); border: 1px solid #2b3035;">
                            <div class="row g-2 mobile-margin-0">
                                <div class="col-12 col-sm-7 px-0 pe-sm-1">
                                    <div class="dark-label text-uppercase">Tên môn học</div>
                                    <div class="unified-input d-flex align-items-center fw-bold text-truncate">
                                        ${escDlg(displayName || '(chưa đặt tên)')}
                                    </div>
                                </div>
                                <div class="col-12 col-sm-5 px-0 ps-sm-1">
                                    <div class="dark-label text-uppercase">Mã môn (subject_key)</div>
                                    <div class="unified-input d-flex align-items-center font-monospace text-warning text-truncate">
                                        ${escDlg(displayKey || '(tự tạo)')}
                                    </div>
                                </div>
                            </div>
                        </div>

                        ${(isTrashConflict || oldQ) ? `
                        <div class="rounded-4 p-3 mb-2 mobile-margin-0"
                             style="background: rgba(0,0,0,0.15); border: 1px solid #2b3035;">
                            <div class="dark-label text-uppercase mb-2">Chi tiết phát hiện</div>
                            ${trashBlockHtml}
                            ${oldQBlockHtml}
                        </div>` : ''}

                        <div class="rounded-4 p-3 mb-2 mobile-margin-0"
                             style="background: rgba(0,0,0,0.15); border: 1px solid ${isActiveConflict ? 'rgba(239,68,68,0.45)' : 'rgba(245,158,11,0.4)'};">
                            <div class="dark-label text-uppercase mb-2">Hướng xử lý</div>
                            ${activeBlockHtml}
                        </div>
                    </div>
                </div>

                <!-- FOOTER CHỐT ĐÁY -->
                <div class="border-top border-secondary bg-dark flex-shrink-0 d-flex w-100 mt-auto">
                    ${footerHtml}
                </div>
            `;

            const close = (result) => {
                document.removeEventListener('keydown', onKeyDown);
                modalEl.remove();
                resolve(result);
            };
            const onKeyDown = (e) => {
                if (e.key === 'Escape') {
                    e.stopPropagation();
                    close('cancel');
                }
            };

            modalEl.addEventListener('click', (e) => {
                if (e.target === modalEl) return close('cancel');
                const btn = e.target.closest('[data-dup-act]');
                if (btn) close(btn.getAttribute('data-dup-act'));
            });
            document.addEventListener('keydown', onKeyDown);
            document.body.appendChild(modalEl);
        });
    };

    // 2. Tách riêng danh sách môn tự tạo của giáo viên (không trộn với môn Admin phân công)
    const getSelfCreatedSubjectKeys = (sid) => {
        const created = new Set();
        if (!sid) return created;
        try { localStorage.removeItem(`teacher_created_subjects_${sid}`); } catch (_) {}
        try {
            const saved = JSON.parse(localStorage.getItem(`teacher_own_created_subjects_${sid}`) || '[]');
            if (Array.isArray(saved)) saved.forEach(k => { if (k) created.add(String(k).trim()); });
        } catch (_) {}
        const cfgMap = getSubjectConfigMap();
        Object.entries(cfgMap).forEach(([k, cfg]) => {
            const owner = String(cfg?.created_by || cfg?.teacher_id || cfg?.owner_id || '').trim().toLowerCase();
            if (owner && owner === sid) created.add(String(k).trim());
        });
        return created;
    };

    const getTeacherOwnedSubjectKeys = () => {
        const keys = new Set();
        const profile = window.current_rbac_profile || {};
        const sid = String(profile.student_id || window.current_student_id || '').trim().toLowerCase();

        // Chuẩn hóa toàn bộ về chữ thường để không bị lệch hoa/thường khi đối chiếu
        if (Array.isArray(profile.assigned_subjects)) {
            profile.assigned_subjects.forEach(k => {
                if (k) keys.add(String(k).trim().toLowerCase());
            });
        }
        getSelfCreatedSubjectKeys(sid).forEach(k => {
            if (k) keys.add(String(k).trim().toLowerCase());
        });
        return keys;
    };

    // Kiểm tra giáo viên có được phép tạo mới hoặc sửa/xóa mã môn này không
    const canTeacherCreateOrEditSubject = (targetKey) => {
        if (hasFullManageSubjects()) return true;
        if (!window.has_rbac_permission('sys_create_subject')) return false;

        const cfgMap = getSubjectConfigMap();
        const cleanKey = String(targetKey || '').trim();
        // Mã môn chưa tồn tại -> đang tạo môn mới -> cho phép
        if (!cleanKey || !cfgMap[cleanKey]) return true;

        // Môn đã tồn tại -> chỉ cho phép nếu là môn do chính giáo viên đó tạo
        const sid = String(window.current_rbac_profile?.student_id || window.current_student_id || '').trim().toLowerCase();
        return getSelfCreatedSubjectKeys(sid).has(cleanKey);
    };

    const claimNewlyCreatedSubjectsForTeacher = async (explicitKeys = [], baselineKeysSet = null) => {
        if (hasFullManageSubjects() || !window.has_rbac_permission('sys_create_subject')) return;
        const cfgMap = getSubjectConfigMap();
        const currentKeys = Object.keys(cfgMap);

        const candidateSet = new Set();
        (Array.isArray(explicitKeys) ? explicitKeys : [explicitKeys]).forEach(k => {
            const clean = String(k || '').trim();
            if (clean && cfgMap[clean]) candidateSet.add(clean);
        });
        if (baselineKeysSet instanceof Set) {
            currentKeys.forEach(k => {
                if (!baselineKeysSet.has(k)) candidateSet.add(k);
            });
        }

        const addedKeys = Array.from(candidateSet);
        if (addedKeys.length === 0) return;

        const profile = window.current_rbac_profile || {};
        const sid = String(profile.student_id || window.current_student_id || '').trim().toLowerCase();
        if (!sid) return;

        // 1. Lưu danh sách môn tự tạo vào localStorage
        const selfCreated = getSelfCreatedSubjectKeys(sid);
        addedKeys.forEach(k => selfCreated.add(k));
        try {
            localStorage.setItem(`teacher_own_created_subjects_${sid}`, JSON.stringify(Array.from(selfCreated)));
        } catch (_) {}

        // 2. Cập nhật ngay vào hồ sơ RBAC trên RAM để mở Tạo lớp / Gán môn thấy liền
        const curAssigned = Array.isArray(profile.assigned_subjects) ? [...profile.assigned_subjects] : [];
        const normAssigned = new Set(curAssigned.map(s => String(s || '').trim().toLowerCase()));
        let assignedChanged = false;
        addedKeys.forEach(k => {
            const low = k.toLowerCase();
            if (!normAssigned.has(low)) {
                curAssigned.push(low);
                normAssigned.add(low);
                assignedChanged = true;
            }
        });
        profile.assigned_subjects = curAssigned;
        profile.created_subjects = Array.from(selfCreated);

        ['view', 'edit', 'exam', 'import', 'bloom'].forEach(scope => {
            if (Array.isArray(window.currentUserPerms?.[scope])) {
                addedKeys.forEach(k => {
                    if (!window.currentUserPerms[scope].includes(k)) window.currentUserPerms[scope].push(k);
                });
            }
        });

        // 3. Đồng bộ lên bảng users trên Supabase để giữ nguyên sau khi F5 hoặc đổi thiết bị
        if (assignedChanged) {
            try {
                const clientDb = typeof db !== 'undefined' ? db : window._supabase;
                if (clientDb) {
                    const { data: uRow } = await clientDb
                        .from('users')
                        .select('student_id, assigned_subjects, rbac_config')
                        .ilike('student_id', sid)
                        .maybeSingle();
                    if (uRow) {
                        const prevCfg = (uRow.rbac_config && typeof uRow.rbac_config === 'object') ? uRow.rbac_config : {};
                        const mergedDbSubjs = [...new Set([
                            ...(Array.isArray(uRow.assigned_subjects) ? uRow.assigned_subjects : []),
                            ...(Array.isArray(prevCfg.assigned_subjects) ? prevCfg.assigned_subjects : []),
                            ...curAssigned
                        ].map(s => String(s || '').trim()).filter(Boolean))];
                        const mergedCreatedSubjs = [...new Set([
                            ...(Array.isArray(prevCfg.created_subjects) ? prevCfg.created_subjects : []),
                            ...Array.from(selfCreated)
                        ].map(s => String(s || '').trim().toLowerCase()).filter(Boolean))];
                        const nextCfg = Object.assign({}, prevCfg, {
                            assigned_subjects: mergedDbSubjs,
                            created_subjects: mergedCreatedSubjs
                        });
                        await clientDb
                            .from('users')
                            .update({ assigned_subjects: mergedDbSubjs, rbac_config: nextCfg })
                            .eq('student_id', uRow.student_id);
                    }
                    // Thử ghi nhận thêm cột created_by trên bảng subjects (tự bỏ qua nếu bảng chưa có cột)
                    for (const k of addedKeys) {
                        if (window.subjectConfig?.[k]) window.subjectConfig[k].created_by = sid;
                        try {
                            await clientDb.from('subjects').update({ created_by: sid }).eq('subject_key', k);
                        } catch (_) {}
                    }
                    window._adminCreatorCacheTs = 0;
                }
            } catch (_) {}
        }
    };

    // Đồng bộ ID giáo viên cho tách biệt lớp-môn
    if (typeof window.get_current_teacher_rbac_id === 'function' && !window.get_current_teacher_rbac_id._profileWrapped) {
        const origGetId = window.get_current_teacher_rbac_id;
        const wrappedGetId = async function(...args) {
            const pid = window.current_rbac_profile?.student_id || window.current_student_id;
            if (pid) return String(pid).trim().toLowerCase();
            return origGetId.apply(this, args);
        };
        wrappedGetId._profileWrapped = true;
        window.get_current_teacher_rbac_id = wrappedGetId;
    }

    const setElementVisible = (el, visible) => {
        if (!el) return;
        el.classList.toggle('d-none', !visible);
        if (visible) {
            if (el.style.display === 'none') el.style.removeProperty('display');
            el.removeAttribute('hidden');
        }
    };

    // Bộ nhớ đệm tra cứu giảng viên tạo Lớp & Môn học dành cho Admin
    const loadAdminCreatorMetadata = async (force = false) => {
        if (!hasFullUserMgmt() && !hasFullManageSubjects()) return null;
        const now = Date.now();
        if (!force && window._adminCreatorCache && (now - (window._adminCreatorCacheTs || 0) < 25000)) {
            return window._adminCreatorCache;
        }
        if (window._adminCreatorLoadingPromise) return window._adminCreatorLoadingPromise;

        window._adminCreatorLoadingPromise = (async () => {
            const clientDb = typeof db !== 'undefined' ? db : window._supabase;
            const userMap = new Map();
            const classCreatorMap = new Map();
            const subjectCreatorMap = new Map();

            const formatCreatorLabel = (rawId, prefix = 'GV tạo') => {
                const cleanId = String(rawId || '').trim();
                if (!cleanId) return '';
                const info = userMap.get(cleanId.toLowerCase());
                if (info) {
                    const rolePrefix = (info.role === 'admin' || info.role === 'superadmin')
                        ? prefix.replace(/^GV\b/i, 'Admin')
                        : prefix;
                    return info.name && info.name.toLowerCase() !== info.sid.toLowerCase()
                        ? `${rolePrefix}: ${info.name} (${info.sid})`
                        : `${rolePrefix}: ${info.sid}`;
                }
                return `${prefix}: ${cleanId}`;
            };

            try {
                if (clientDb) {
                    const [{ data: uRows }, { data: clsRows }, { data: subjRows }] = await Promise.all([
                        clientDb.from('users').select('student_id, full_name, role, assigned_subjects, rbac_config'),
                        clientDb.from('classes').select('*'),
                        clientDb.from('subjects').select('*')
                    ]);

                    const staffUsers = [];
                    (uRows || []).forEach(u => {
                        const sid = String(u.student_id || '').trim();
                        if (!sid) return;
                        const role = String(u.role || 'k12').trim().toLowerCase();
                        userMap.set(sid.toLowerCase(), {
                            sid,
                            name: String(u.full_name || '').trim(),
                            role
                        });
                        if (!['k12', 'medical', 'student'].includes(role)) {
                            staffUsers.push(u);
                        }
                    });

                    // 1. Nguồn chính xác từ cột created_by trên bảng classes & subjects
                    const creatorCols = ['created_by', 'owner_id', 'teacher_id', 'creator_id', 'author_id'];
                    (clsRows || []).forEach(c => {
                        const code = String(c.class_code || c.code || '').trim().toUpperCase();
                        const creator = creatorCols.map(k => c[k]).find(v => v !== undefined && v !== null && String(v).trim() !== '');
                        if (code && creator) {
                            classCreatorMap.set(code, { text: formatCreatorLabel(creator, 'GV tạo'), isExact: true });
                        }
                    });

                    (subjRows || []).forEach(s => {
                        const key = String(s.subject_key || '').trim().toLowerCase();
                        const creator = creatorCols.map(k => s[k]).find(v => v !== undefined && v !== null && String(v).trim() !== '');
                        if (key && creator) {
                            subjectCreatorMap.set(key, { text: formatCreatorLabel(creator, 'GV tạo'), isExact: true });
                        }
                    });

                    // 2. Nguồn chính xác từ users.rbac_config (created_classes / created_subjects)
                    staffUsers.forEach(u => {
                        const sid = String(u.student_id || '').trim();
                        const cfg = (u.rbac_config && typeof u.rbac_config === 'object') ? u.rbac_config : {};
                        (Array.isArray(cfg.created_classes) ? cfg.created_classes : []).forEach(c => {
                            const code = String(c || '').trim().toUpperCase();
                            if (code && code !== 'ALL' && !classCreatorMap.has(code)) {
                                classCreatorMap.set(code, { text: formatCreatorLabel(sid, 'GV tạo'), isExact: true });
                            }
                        });
                        (Array.isArray(cfg.created_subjects) ? cfg.created_subjects : []).forEach(s => {
                            const key = String(s || '').trim().toLowerCase();
                            if (key && key !== 'all' && !subjectCreatorMap.has(key)) {
                                subjectCreatorMap.set(key, { text: formatCreatorLabel(sid, 'GV tạo'), isExact: true });
                            }
                        });
                    });

                    // 3. Fallback hiển thị giảng viên được phân công phụ trách (với lớp/môn cũ chưa có cột người tạo)
                    const assignedClassOwners = new Map();
                    const assignedSubjOwners = new Map();
                    staffUsers.forEach(u => {
                        const role = String(u.role || '').trim().toLowerCase();
                        if (role === 'admin' || role === 'superadmin') return;
                        const sid = String(u.student_id || '').trim();
                        const info = userMap.get(sid.toLowerCase());
                        const shortName = info?.name ? `${info.name} (${sid})` : sid;
                        const cfg = (u.rbac_config && typeof u.rbac_config === 'object') ? u.rbac_config : {};

                        const clsList = Array.isArray(u.assigned_classes)
                            ? u.assigned_classes
                            : (Array.isArray(cfg.assigned_classes) ? cfg.assigned_classes : []);
                        clsList.forEach(c => {
                            const code = String(c || '').trim().toUpperCase();
                            if (!code || code === 'ALL' || classCreatorMap.has(code)) return;
                            if (!assignedClassOwners.has(code)) assignedClassOwners.set(code, new Set());
                            assignedClassOwners.get(code).add(shortName);
                        });

                        const subjList = Array.isArray(u.assigned_subjects)
                            ? u.assigned_subjects
                            : (Array.isArray(cfg.assigned_subjects) ? cfg.assigned_subjects : []);
                        subjList.forEach(s => {
                            const key = String(s || '').trim().toLowerCase();
                            if (!key || key === 'all' || subjectCreatorMap.has(key)) return;
                            if (!assignedSubjOwners.has(key)) assignedSubjOwners.set(key, new Set());
                            assignedSubjOwners.get(key).add(shortName);
                        });
                    });

                    assignedClassOwners.forEach((ownersSet, code) => {
                        if (!classCreatorMap.has(code)) {
                            classCreatorMap.set(code, {
                                text: `GV phụ trách: ${Array.from(ownersSet).join(', ')}`,
                                isExact: false
                            });
                        }
                    });
                    assignedSubjOwners.forEach((ownersSet, key) => {
                        if (!subjectCreatorMap.has(key)) {
                            subjectCreatorMap.set(key, {
                                text: `GV phụ trách: ${Array.from(ownersSet).join(', ')}`,
                                isExact: false
                            });
                        }
                    });
                }

                // 4. Bổ sung từ window.subjectConfig nếu có
                const cfgMap = getSubjectConfigMap();
                Object.entries(cfgMap).forEach(([k, cfg]) => {
                    const key = String(k || '').trim().toLowerCase();
                    const creator = cfg?.created_by || cfg?.teacher_id || cfg?.owner_id;
                    if (key && creator && !subjectCreatorMap.has(key)) {
                        subjectCreatorMap.set(key, { text: formatCreatorLabel(creator, 'GV tạo'), isExact: true });
                    }
                });
            } catch (e) {
                console.warn('[RBAC Admin Creator Metadata]', e);
            } finally {
                window._adminCreatorLoadingPromise = null;
            }

            window._adminCreatorCache = { classCreatorMap, subjectCreatorMap };
            window._adminCreatorCacheTs = Date.now();
            return window._adminCreatorCache;
        })();

        return window._adminCreatorLoadingPromise;
    };

    const renderAdminSubjectCreatorBadges = () => {
        if (!hasFullManageSubjects()) return;
        if (!window._adminCreatorCache) {
            loadAdminCreatorMetadata().then(() => renderAdminSubjectCreatorBadges());
            return;
        }
        const { subjectCreatorMap } = window._adminCreatorCache;
        const actionEls = Array.from(document.querySelectorAll('[onclick*="open_subject_modal("], [onclick*="remove_subject("]'))
            .filter(el => !el.closest('#rbac_matrix_studio_modal, #class_subjects_config_modal, #create_class_modal'));

        const seenCards = new Set();
        actionEls.forEach(btn => {
            const oc = btn.getAttribute('onclick') || '';
            const m = oc.match(/(?:open_subject_modal|remove_subject)\(\s*['"]([^'"]+)['"]\s*\)/);
            if (!m || !m[1]) return;

            const subjKeyNorm = m[1].trim().toLowerCase();
            const info = subjectCreatorMap.get(subjKeyNorm);
            if (!info) return;

            const cardCol =
                btn.closest('.col-12, .col-md-6, .col-md-4, .col-lg-4, .col-lg-3, tr, .list-group-item') ||
                btn.closest('.student-subj-card');
            if (!cardCol || seenCards.has(cardCol)) return;
            seenCards.add(cardCol);

            const targetBody = cardCol.querySelector('.card-body, .student-subj-card') || cardCol;
            let badgeWrap = targetBody.querySelector('[data-rbac-subj-creator]');
            if (badgeWrap && badgeWrap.dataset.creatorText === info.text) return;

            if (!badgeWrap) {
                badgeWrap = document.createElement('div');
                badgeWrap.setAttribute('data-rbac-subj-creator', subjKeyNorm);
                badgeWrap.className = 'mt-1 mb-1';
                const btnGroup = btn.closest('.d-flex, .btn-group, .card-footer');
                if (btnGroup && btnGroup.parentElement === targetBody) {
                    targetBody.insertBefore(badgeWrap, btnGroup);
                } else {
                    targetBody.appendChild(badgeWrap);
                }
            }
            badgeWrap.dataset.creatorText = info.text;
            const badgeStyle = info.isExact
                ? 'bg-warning bg-opacity-10 text-warning border border-warning border-opacity-50'
                : 'bg-secondary bg-opacity-25 text-white-50 border border-secondary border-opacity-50';
            badgeWrap.innerHTML = `<span class="badge ${badgeStyle} text-wrap text-start" style="font-size: 0.7rem; line-height: 1.35;"><i class="bi bi-person-workspace me-1"></i>${window._rbacEsc(info.text)}</span>`;
        });
    };

    const renderAdminClassCreatorBadges = (containerEl) => {
        if (!hasFullUserMgmt() || !containerEl) return;
        if (!window._adminCreatorCache) {
            loadAdminCreatorMetadata().then(() => renderAdminClassCreatorBadges(containerEl));
            return;
        }
        const { classCreatorMap } = window._adminCreatorCache;
        const seenCards = new Set();

        containerEl.querySelectorAll('[onclick*="open_edit_class_modal"], [onclick*="remove_class"], [onclick*="open_class_subjects_modal"], [onclick*="export_class_scores_excel"], [onclick*="open_import_class_scores_modal"]').forEach(el => {
            const oc = el.getAttribute('onclick') || '';
            const m = oc.match(/(?:open_edit_class_modal|remove_class|open_class_subjects_modal|export_class_scores_excel|open_import_class_scores_modal)\(\s*['"]([^'"]+)['"]/);
            if (!m || !m[1]) return;

            const codeUpper = m[1].trim().toUpperCase();
            const info = classCreatorMap.get(codeUpper);
            if (!info) return;

            const classCard = el.closest('.col-12, .col-md-6, .col-md-4, .col-lg-4, .card, .accordion-item, .list-group-item, tr, .mb-3, .mb-2') || el.parentElement;
            if (!classCard || classCard.classList.contains('sticky-top') || seenCards.has(classCard)) return;
            seenCards.add(classCard);

            let badgeWrap = classCard.querySelector('[data-rbac-class-creator]');
            if (badgeWrap && badgeWrap.dataset.creatorText === info.text) return;

            if (!badgeWrap) {
                badgeWrap = document.createElement('div');
                badgeWrap.setAttribute('data-rbac-class-creator', codeUpper);
                badgeWrap.className = 'mt-1';
                const headerArea = classCard.querySelector('.card-header, .d-flex.justify-content-between') || classCard;
                if (headerArea.parentElement === classCard && headerArea.nextSibling) {
                    classCard.insertBefore(badgeWrap, headerArea.nextSibling);
                } else {
                    const targetHost = classCard.querySelector('.card-body, td') || classCard;
                    const actionBar = el.closest('.d-flex, .btn-group');
                    if (actionBar && actionBar.parentElement === targetHost) {
                        targetHost.insertBefore(badgeWrap, actionBar);
                    } else {
                        targetHost.appendChild(badgeWrap);
                    }
                }
            }
            badgeWrap.dataset.creatorText = info.text;
            const badgeStyle = info.isExact
                ? 'bg-info bg-opacity-10 text-info border border-info border-opacity-50'
                : 'bg-secondary bg-opacity-25 text-white-50 border border-secondary border-opacity-50';
            badgeWrap.innerHTML = `<span class="badge ${badgeStyle} text-wrap text-start" style="font-size: 0.7rem; line-height: 1.35;"><i class="bi bi-person-badge-fill me-1"></i>${window._rbacEsc(info.text)}</span>`;
        });
    };

    // 3. Lọc chính xác từng thẻ môn (.student-subj-card) & ẩn sạch tiêu đề/khung nhóm (.student-subj-group) khi rỗng
    const filterSubjectCatalogForTeacher = () => {
        // Với Admin / tài khoản có toàn quyền sys_manage_subjects: gắn ghi chú giảng viên tạo môn
        if (hasFullManageSubjects()) {
            renderAdminSubjectCreatorBadges();
            return;
        }

        const allowedKeys = getTeacherOwnedSubjectKeys();
        const allowAll = allowedKeys.has('all') || allowedKeys.has('*');

        const actionEls = Array.from(document.querySelectorAll('[onclick*="open_subject_modal("], [onclick*="remove_subject("]'))
            .filter(el => !el.closest('#rbac_matrix_studio_modal, #class_subjects_config_modal, #create_class_modal'));
        if (actionEls.length === 0) return;

        let visibleCardCount = 0;
        const processedCards = new Set();

        // Bước A: Bắt đúng mã môn từ nút Sửa/Xóa (không phân biệt hoa/thường)
        actionEls.forEach(btn => {
            const oc = btn.getAttribute('onclick') || '';
            const m = oc.match(/(?:open_subject_modal|remove_subject)\(\s*['"]([^'"]+)['"]\s*\)/);
            if (!m || !m[1]) return;

            const subjKeyNorm = m[1].trim().toLowerCase();
            const cardCol =
                btn.closest('.col-12, .col-md-6, .col-md-4, .col-lg-4, .col-lg-3, tr, .list-group-item') ||
                btn.closest('.student-subj-card');

            if (!cardCol || processedCards.has(cardCol)) return;
            if (cardCol.classList.contains('sticky-top') || cardCol.classList.contains('admin-dash-card')) return;
            processedCards.add(cardCol);

            const isAllowed = allowAll || allowedKeys.has(subjKeyNorm);
            setElementVisible(cardCol, isAllowed);
            if (isAllowed) visibleCardCount++;
        });

        // Bước B: Ẩn chính xác các khối/tiêu đề nhóm `.student-subj-group` nếu không còn thẻ môn nào hiển thị
        document.querySelectorAll('.student-subj-group').forEach(groupEl => {
            if (groupEl.closest('#rbac_matrix_studio_modal, #class_subjects_config_modal, #create_class_modal')) return;

            // Trường hợp 1: .student-subj-group bọc bên ngoài các thẻ môn
            const innerCards = Array.from(groupEl.querySelectorAll('.student-subj-card'))
                .map(c => c.closest('.col-12, .col-md-6, .col-md-4, .col-lg-4, .col-lg-3') || c);
            if (innerCards.length > 0) {
                const hasVisible = innerCards.some(c => !c.classList.contains('d-none'));
                setElementVisible(groupEl, hasVisible);
                return;
            }

            // Trường hợp 2: .student-subj-group là tiêu đề nằm ngay trước .row hoặc nằm cùng cấp với các thẻ môn
            let hasVisibleAfter = false;
            let cursor = groupEl.nextElementSibling;
            while (cursor && !cursor.classList.contains('student-subj-group') && !cursor.querySelector('.student-subj-group')) {
                if (processedCards.has(cursor)) {
                    if (!cursor.classList.contains('d-none')) hasVisibleAfter = true;
                } else {
                    const nested = Array.from(cursor.querySelectorAll('.student-subj-card'))
                        .map(c => c.closest('.col-12, .col-md-6, .col-md-4, .col-lg-4, .col-lg-3') || c);
                    if (nested.length > 0) {
                        const rowHasVisible = nested.some(c => !c.classList.contains('d-none'));
                        setElementVisible(cursor, rowHasVisible);
                        if (rowHasVisible) hasVisibleAfter = true;
                    }
                }
                cursor = cursor.nextElementSibling;
            }
            setElementVisible(groupEl, hasVisibleAfter);
            // Nếu .student-subj-group nằm bên trong 1 cột .col-12 riêng của tiêu đề -> ẩn luôn cột bọc ngoài
            const hdrCol = groupEl.parentElement;
            if (hdrCol && hdrCol.classList.contains('col-12') && hdrCol.children.length === 1) {
                setElementVisible(hdrCol, hasVisibleAfter);
            }
        });

        // Bước C: Hiện thông báo gọn khi chưa có môn nào hiển thị
        const firstCard = Array.from(processedCards)[0];
        const hostContainer = firstCard?.closest('.student-subj-group')?.parentElement || firstCard?.closest('.row')?.parentElement || firstCard?.parentElement;
        if (hostContainer) {
            let emptyNotice = hostContainer.querySelector('#teacher_empty_subject_notice');
            if (processedCards.size > 0 && visibleCardCount === 0) {
                if (!emptyNotice) {
                    emptyNotice = document.createElement('div');
                    emptyNotice.id = 'teacher_empty_subject_notice';
                    emptyNotice.className = 'col-12 text-center py-5 text-muted';
                    emptyNotice.innerHTML = '<i class="bi bi-journal-plus fs-1 d-block mb-2 opacity-50"></i><div class="fw-semibold">Bạn chưa có môn học nào được phân công hoặc tự tạo.</div><div class="small mt-1">Nhấn nút <strong>+ Tạo mới</strong> ở góc trên để tạo môn học riêng của bạn.</div>';
                    hostContainer.appendChild(emptyNotice);
                }
                setElementVisible(emptyNotice, true);
            } else if (emptyNotice) {
                setElementVisible(emptyNotice, false);
            }
        }
    };

    // Bọc các hàm thao tác môn (open_subject_modal, save_subject_to_sheet, upload_subject_cover, remove_subject)
    const wrapSubjectCrudFunction = (fnName) => {
        if (typeof window[fnName] !== 'function' || window[fnName]._createSubjCrudWrapped) return;
        const origFn = window[fnName];
        const wrapped = async function(...args) {
            const getOpenSubjectModalScope = () => {
                const skipIds = new Set(['rbac_matrix_studio_modal', 'class_subjects_config_modal', 'create_class_modal', 'edit_class_name_modal']);
                const overlays = Array.from(document.querySelectorAll('div.position-fixed, .modal.show'))
                    .filter(el => !skipIds.has(el.id))
                    .filter(el => {
                        const st = getComputedStyle(el);
                        return st.display !== 'none' && st.visibility !== 'hidden' && el.getClientRects().length > 0;
                    });
                for (let i = overlays.length - 1; i >= 0; i--) {
                    const hasTextInp = overlays[i].querySelector('input:not([type="file"]):not([type="checkbox"]):not([type="radio"]):not([type="search"]):not([type="hidden"])');
                    if (hasTextInp) return overlays[i];
                }
                return document;
            };

            const readModalSubjKey = () => {
                const scope = getOpenSubjectModalScope();
                let keyInput = scope.querySelector('#subject_key, #subj_key, #subj_modal_key, #new_subject_key, #edit_subject_key, #s_key, #subj_code, #subject_code, input[name="subject_key"]');
                if (!keyInput && scope !== document) {
                    keyInput = Array.from(scope.querySelectorAll('input[type="text"], input:not([type])'))
                        .find(el => /key|code|ma_mon|mamon|mã\s*môn/i.test(`${el.id} ${el.name} ${el.placeholder}`));
                }
                return keyInput ? String(keyInput.value || '').trim() : '';
            };

            const readModalSubjName = () => {
                const scope = getOpenSubjectModalScope();
                let nameInput = scope.querySelector('#subject_name, #subj_name, #subj_modal_name, #new_subject_name, #edit_subject_name, #s_name, input[name="subject_name"]');
                if (!nameInput && scope !== document) {
                    nameInput = Array.from(scope.querySelectorAll('input[type="text"], input:not([type])'))
                        .find(el => /name|ten_mon|tenmon|tên\s*môn/i.test(`${el.id} ${el.name} ${el.placeholder}`));
                }
                return nameInput ? String(nameInput.value || '').trim() : '';
            };

            const cfgMap = getSubjectConfigMap();
            const argKey = typeof args[0] === 'string' ? args[0].trim() : '';
            const argName = typeof args[1] === 'string' ? args[1].trim() : '';

            // Đánh dấu đang mở modal Sửa môn cũ hay Tạo môn mới
            let targetKey = argKey;
            if (fnName === 'open_subject_modal') {
                const isEditExisting = Boolean(
                    argKey && Object.keys(cfgMap).some(k => normSubjCode(k) === normSubjCode(argKey))
                );
                window._rbacEditingSubjectKey = isEditExisting ? normSubjCode(argKey) : '';
            } else if (!targetKey) {
                targetKey = readModalSubjKey();
            }
            const targetName = argName || (fnName === 'open_subject_modal' ? '' : readModalSubjName());

            const needTempBypass = !hasFullManageSubjects();
            if (needTempBypass && !window.has_rbac_permission('sys_create_subject')) {
                window.show_toast?.('⛔ Tài khoản của bạn chưa được cấp quyền Tạo/Quản lý môn học!', true);
                return;
            }

            let restoreTrashKey = '';
            let reuseOldQ = null;

            // Khi LƯU môn: kiểm tra trùng ở subjectConfig, Thùng rác VÀ câu hỏi cũ trên Supabase
            if (fnName === 'save_subject_to_sheet') {
                const rawEditingKey = window._rbacEditingSubjectKey || '';
                const editingKey = (rawEditingKey && Object.keys(cfgMap).some(k => normSubjCode(k) === rawEditingKey))
                    ? rawEditingKey
                    : '';

                const dup = findDuplicateSubject(targetKey, targetName, editingKey);
                if (dup?.location === 'active') {
                    await showSubjectDuplicateDialog({ dup, oldQ: null, inputKey: targetKey, inputName: targetName });
                    return;
                }

                const oldQ = await findOldQuestionsInDb(dup?.key || targetKey, targetName, editingKey);
                if (dup?.location === 'trash' || oldQ) {
                    const choice = await showSubjectDuplicateDialog({ dup, oldQ, inputKey: targetKey, inputName: targetName });
                    if (choice !== 'proceed') return;
                    if (dup?.location === 'trash') restoreTrashKey = dup.key;
                    if (oldQ) reuseOldQ = oldQ;
                }
            }

            if (needTempBypass && !canTeacherCreateOrEditSubject(targetKey)) {
                window.show_toast?.('⛔ Bạn chỉ được tạo môn mới hoặc chỉnh sửa/xóa môn do chính mình tạo!', true);
                return;
            }

            const beforeKeys = new Set(Object.keys(cfgMap));
            const sid = String(window.current_rbac_profile?.student_id || window.current_student_id || '').trim().toLowerCase();

            // Chụp lại thông tin môn trước khi xóa (chỉ ghi vào thùng rác nếu xóa xong môn thật sự biến mất)
            const trashSnapshot = (fnName === 'remove_subject' && targetKey)
                ? createSubjectSnapshot(targetKey, sid)
                : null;

            // Mở quyền tạm thời đúng trong lúc thực thi hàm lưu/tạo môn cho GV không có quyền toàn cục
            const prevRole = window.current_user_role;
            if (needTempBypass) {
                window._tempAllowManageSubjects = true;
                if (prevRole && prevRole !== 'admin') window.current_user_role = 'admin';
            }

            try {
                const res = await origFn.apply(this, args);
                const afterCfgKeys = Object.keys(getSubjectConfigMap());
                if (trashSnapshot) {
                    const stillInCfg = afterCfgKeys.some(k => normSubjCode(k) === trashSnapshot.norm);
                    if (!stillInCfg) {
                        saveSubjectSnapshotToTrash(trashSnapshot);
                        window.show_toast?.(`🗑️ Đã chuyển môn "${trashSnapshot.name}" (${trashSnapshot.key}) vào Thùng rác.`);
                    }
                }
                if (restoreTrashKey || reuseOldQ) {
                    const checkNorms = new Set([targetKey, reuseOldQ?.key, restoreTrashKey].map(normSubjCode).filter(Boolean));
                    const createdNow = afterCfgKeys.some(k => !beforeKeys.has(k))
                        || afterCfgKeys.some(k => checkNorms.has(normSubjCode(k)));
                    if (createdNow) {
                        if (restoreTrashKey) removeSubjectFromTrash(restoreTrashKey);
                        if (reuseOldQ) {
                            window.show_toast?.(`✅ Đã tạo môn "${targetName || reuseOldQ.key}" (${reuseOldQ.key}) và nhập ${reuseOldQ.count} câu hỏi cũ!`);
                        }
                    }
                }
                return res;
            } finally {
                if (needTempBypass) {
                    window._tempAllowManageSubjects = false;
                    if (prevRole && prevRole !== 'admin') window.current_user_role = prevRole;
                    if (fnName !== 'remove_subject') {
                        const afterInputKey = readModalSubjKey();
                        await claimNewlyCreatedSubjectsForTeacher([targetKey, afterInputKey], beforeKeys);
                    }
                }
                setTimeout(wrapFunctionsAndButtons, 50);
                setTimeout(wrapFunctionsAndButtons, 350);
            }
        };
        wrapped._createSubjCrudWrapped = true;
        window[fnName] = wrapped;
    };

    // 4. Hàm đồng bộ toàn bộ menu, nút và quyền thực thi
    const wrapFunctionsAndButtons = () => {
        try {
            const canCreateClass = window.has_rbac_permission('sys_create_class');
            const canCreateSubject = window.has_rbac_permission('sys_create_subject');
            const canOpenSubjMgmt = canCreateSubject || hasFullManageSubjects();
            const canOpenUserMgmt = canCreateClass || hasFullUserMgmt();

            // Nối vào window.has_permission (đọc quyền trực tiếp mỗi lần gọi, tránh kẹt giá trị false lúc chưa đăng nhập)
            if (typeof window.has_permission === 'function' && !window.has_permission._createClassSubjWrapped) {
                const origHasPerm = window.has_permission;
                const wrappedHasPerm = function(permKey, ...rest) {
                    if (permKey === 'sys_create_class' || permKey === 'sys_create_subject') {
                        return window.has_rbac_permission(permKey);
                    }
                    const canSubjLive = window.has_rbac_permission('sys_create_subject') || hasFullManageSubjects();
                    const canUserLive = window.has_rbac_permission('sys_create_class') || hasFullUserMgmt();
                    if (canSubjLive && /^(sys_)?(manage|create|add|edit|config|system)_?subjects?$/i.test(String(permKey || ''))) {
                        return true;
                    }
                    if (canUserLive && ['sys_manage_users_classes', 'system_users', 'users', 'classes'].includes(permKey)) {
                        return true;
                    }
                    return origHasPerm.call(this, permKey, ...rest);
                };
                wrappedHasPerm._createClassSubjWrapped = true;
                window.has_permission = wrappedHasPerm;
            }

            // Khi hệ thống dựng lại currentUserPerms -> bơm lại quyền menu ngay (giữ nguyên giá trị trả về đồng bộ/Promise)
            if (typeof window.hydrate_current_user_perms === 'function' && !window.hydrate_current_user_perms._createClassSubjWrapped) {
                const origHydratePerms = window.hydrate_current_user_perms;
                const wrappedHydratePerms = function(...args) {
                    const res = origHydratePerms.apply(this, args);
                    const afterHydrate = () => {
                        syncSystemPermsArray();
                        setTimeout(refreshDashboardIfCardsMissing, 50);
                    };
                    if (res && typeof res.then === 'function') {
                        return res.then(val => { afterHydrate(); return val; });
                    }
                    afterHydrate();
                    return res;
                };
                wrappedHydratePerms._createClassSubjWrapped = true;
                window.hydrate_current_user_perms = wrappedHydratePerms;
            }

            // Cho phép tạo môn mới chưa có trong danh mục hoặc chỉnh sửa môn tự tạo
            if (typeof window.check_subj_perm === 'function' && !window.check_subj_perm._createSubjWrapped) {
                const origCheckSubj = window.check_subj_perm;
                const wrappedCheckSubj = function(subjKey, ...rest) {
                    if (window.has_rbac_permission('sys_create_subject') && canTeacherCreateOrEditSubject(subjKey)) {
                        return true;
                    }
                    return origCheckSubj.call(this, subjKey, ...rest);
                };
                wrappedCheckSubj._createSubjWrapped = true;
                window.check_subj_perm = wrappedCheckSubj;
            }

            if (Array.isArray(window.currentUserPerms?.system)) {
                if (canOpenUserMgmt) {
                    ['system_users', 'users'].forEach(k => {
                        if (!window.currentUserPerms.system.includes(k)) window.currentUserPerms.system.push(k);
                    });
                }
                if (canOpenSubjMgmt) {
                    ['system_subjects', 'subjects'].forEach(k => {
                        if (!window.currentUserPerms.system.includes(k)) window.currentUserPerms.system.push(k);
                    });
                }
            }

            // Bọc các hàm CRUD môn học thật của hệ thống
            ['open_subject_modal', 'save_subject_to_sheet', 'upload_subject_cover', 'remove_subject'].forEach(wrapSubjectCrudFunction);

            // Helper chạy hàm thao tác lớp với quyền tạm thời (chỉ sau khi đã kiểm tra đúng lớp thuộc giáo viên)
            const runWithTempClassPerm = async (fn, ctx, args) => {
                const prevRole = window.current_user_role;
                window._tempAllowManageUsersClasses = true;
                if (prevRole && prevRole !== 'admin') window.current_user_role = 'admin';
                try {
                    return await fn.apply(ctx, args);
                } finally {
                    window._tempAllowManageUsersClasses = false;
                    if (prevRole && prevRole !== 'admin') window.current_user_role = prevRole;
                }
            };

            // Bọc hàm Tạo lớp, kiểm tra trùng mã & Nhập Excel (giữ nguyên Js_shard)
            {
                const isRbacAdminUser = () => {
                    const p = window.current_rbac_profile || {};
                    const r = String(p.role || window.current_user_role || '').trim().toLowerCase();
                    return r === 'admin' || r === 'superadmin';
                };

                const getRbacCurrentSid = () => String(
                    window.current_student_id ||
                    window.current_rbac_profile?.student_id ||
                    window.current_user_obj?.student_id ||
                    localStorage.getItem('student_id') ||
                    ''
                ).trim();

                const getTeacherAssignedClassSet = () => {
                    const raw = window.current_rbac_profile?.assigned_classes;
                    const arr = Array.isArray(raw)
                        ? raw
                        : (typeof raw === 'string' ? raw.split(',') : []);
                    return new Set(arr.map(c => String(c || '').trim().toUpperCase()).filter(Boolean));
                };

                const isProtectedStaffRole = (roleVal) => {
                    const r = String(roleVal || '').trim().toLowerCase();
                    if (!r) return false;
                    if (['admin', 'superadmin', 'teacher', 'gv', 'giangvien', 'ktyh_dean', 'ktyh_academic', 'dean', 'academic', 'staff', 'manager'].includes(r)) {
                        return true;
                    }
                    const preset = window.RBAC_ROLE_PRESETS?.[r];
                    return Boolean(preset && preset.groupType && preset.groupType !== 'student');
                };

                const canTeacherTouchClass = (classCode, clsRow) => {
                    if (isRbacAdminUser()) return true;
                    if (!clsRow) return true;
                    const normCode = String(classCode || '').trim().toUpperCase();
                    const assignedSet = getTeacherAssignedClassSet();
                    if (assignedSet.has('ALL') || assignedSet.has(normCode)) return true;

                    const sid = getRbacCurrentSid().toLowerCase();
                    const creator = ['created_by', 'owner_id', 'teacher_id', 'creator_id']
                        .map(k => clsRow[k])
                        .find(v => v !== undefined && v !== null && String(v).trim() !== '');
                    return Boolean(sid && creator && String(creator).trim().toLowerCase() === sid);
                };

                // 1) Bọc check_class_exist: cảnh báo đỏ nếu Giảng viên nhập trùng mã lớp của người khác
                if (typeof window.check_class_exist === 'function' && !window.check_class_exist._rbacWrapped) {
                    const origCheck = window.check_class_exist;
                    const wrappedCheck = async function(code) {
                        if (isRbacAdminUser()) return origCheck.apply(this, arguments);

                        const warnEl = document.getElementById('class_exist_warning');
                        if (!warnEl) return;
                        const normCode = String(code || '').trim().toUpperCase();
                        if (!normCode) {
                            warnEl.classList.add('d-none');
                            return;
                        }
                        try {
                            const clientDb = typeof db !== 'undefined' ? db : window._supabase;
                            const { data: clsRow } = await clientDb
                                .from('classes')
                                .select('*')
                                .eq('class_code', normCode)
                                .maybeSingle();

                            if (!clsRow) {
                                warnEl.classList.add('d-none');
                                return;
                            }
                            if (canTeacherTouchClass(normCode, clsRow)) {
                                warnEl.className = 'text-warning mt-1 px-1 d-block';
                                warnEl.innerHTML = '<i class="bi bi-exclamation-triangle-fill me-1"></i>Lớp của bạn đã tồn tại — sẽ cập nhật / gộp danh sách.';
                            } else {
                                warnEl.className = 'text-danger fw-bold mt-1 px-1 d-block';
                                warnEl.innerHTML = '<i class="bi bi-shield-lock-fill me-1"></i>Mã lớp này đã thuộc quản lý khác, vui lòng đặt mã lớp khác!';
                            }
                        } catch (_) {
                            return origCheck.apply(this, arguments);
                        }
                    };
                    wrappedCheck._rbacWrapped = true;
                    window.check_class_exist = wrappedCheck;
                }

                // 2) Bọc open_create_class_modal: chống chớp môn + đổi Excel sang tùy chọn + lọc đúng môn của Giảng viên
                if (typeof window.open_create_class_modal === 'function' && !window.open_create_class_modal._rbacWrapped) {
                    const origOpen = window.open_create_class_modal;
                    const wrapped = async function(...args) {
                        if (!window.has_rbac_permission('sys_create_class')) {
                            window.show_toast?.('⛔ Tài khoản của bạn chưa được cấp quyền Tạo lớp học!', true);
                            return;
                        }

                        const isAdmin = isRbacAdminUser();
                        const allowedSubjectKeys = new Set();
                        let hasStrictCreatorData = false;

                        // BƯỚC A: Chuẩn bị danh sách môn hợp lệ TRƯỚC khi mở modal (bao gồm cả môn tự tạo trong localStorage)
                        let allowAllSubjs = isAdmin || hasFullManageSubjects();
                        if (!allowAllSubjs) {
                            const currentSid = getRbacCurrentSid().toLowerCase();

                            // Nguồn 1: Môn được phân công + môn tự tạo lưu tại localStorage / subjectConfig
                            getTeacherOwnedSubjectKeys().forEach(k => {
                                const norm = String(k || '').replace(/_view$/i, '').trim().toLowerCase();
                                if (norm === 'all' || norm === '*') allowAllSubjs = true;
                                else if (norm) allowedSubjectKeys.add(norm);
                            });

                            const collectKeys = (raw) => {
                                const arr = Array.isArray(raw)
                                    ? raw
                                    : (typeof raw === 'string' ? raw.split(',') : []);
                                arr.forEach(k => {
                                    const norm = String(k || '').replace(/_view$/i, '').trim().toLowerCase();
                                    if (norm === 'all' || norm === '*') allowAllSubjs = true;
                                    else if (norm) allowedSubjectKeys.add(norm);
                                });
                            };
                            collectKeys(window.current_rbac_profile?.assigned_subjects);
                            collectKeys(window.current_rbac_profile?.created_subjects);

                            // Nguồn 2: Đối chiếu cột người tạo trên bảng subjects (nếu có)
                            try {
                                const clientDb = typeof db !== 'undefined' ? db : window._supabase;
                                const { data: allSubjects } = await clientDb.from('subjects').select('*');
                                const rows = Array.isArray(allSubjects) ? allSubjects : [];
                                const creatorCols = ['created_by', 'owner_id', 'teacher_id', 'creator_id', 'author_id'];

                                rows.forEach(s => {
                                    const creator = creatorCols
                                        .map(k => s[k])
                                        .find(v => v !== undefined && v !== null && String(v).trim() !== '');
                                    if (creator) {
                                        hasStrictCreatorData = true;
                                        if (currentSid && String(creator).trim().toLowerCase() === currentSid) {
                                            const key = String(s.subject_key || '').trim().toLowerCase();
                                            if (key) allowedSubjectKeys.add(key);
                                        }
                                    }
                                });
                            } catch (err) {
                                console.warn('RBAC đọc bảng subjects trước khi mở modal thất bại:', err);
                            }
                        }

                        // BƯỚC B: Chèn CSS khóa hiển thị tạm thời trước khi origOpen vẽ DOM (chặn 100% chớp hình)
                        let antiFlashStyle = null;
                        if (!isAdmin) {
                            document.getElementById('rbac_create_class_antiflash')?.remove();
                            antiFlashStyle = document.createElement('style');
                            antiFlashStyle.id = 'rbac_create_class_antiflash';
                            antiFlashStyle.textContent = '#create_class_modal { opacity: 0 !important; visibility: hidden !important; }';
                            document.head.appendChild(antiFlashStyle);
                        }

                        let res;
                        try {
                            res = await runWithTempClassPerm(origOpen, this, args);
                            const modal = document.getElementById('create_class_modal');
                            if (!modal) return res;

                            // Bỏ dấu * bắt buộc ở ô Excel & thêm ghi chú hướng dẫn
                            const excelInput = modal.querySelector('#new_class_excel');
                            if (excelInput) {
                                const excelWrap = excelInput.parentElement;
                                const excelLabel = excelWrap?.querySelector('label');
                                if (excelLabel) {
                                    excelLabel.innerHTML = 'File Excel nhà trường cấp <span class="badge bg-info bg-opacity-25 text-info ms-1">Tùy chọn • Bổ sung sau</span>';
                                }
                                if (excelWrap && !excelWrap.querySelector('#rbac_excel_optional_note')) {
                                    const note = document.createElement('div');
                                    note.id = 'rbac_excel_optional_note';
                                    note.className = 'text-white-50 mt-1 px-1';
                                    note.style.fontSize = '0.76rem';
                                    note.innerHTML = '<i class="bi bi-lightbulb text-warning me-1"></i>Chưa có file Excel từ trường? Để trống và bấm <b>Tạo lớp &amp; Lưu</b> để lấy mã lớp tạo đề thi trước.';
                                    excelWrap.appendChild(note);
                                }
                            }

                            if (!isAdmin) {
                                // Ẩn Role admin & Khác...
                                const roleSel = modal.querySelector('#new_class_role');
                                if (roleSel) {
                                    Array.from(roleSel.options).forEach(opt => {
                                        const v = String(opt.value || '').trim().toLowerCase();
                                        if (v === 'admin' || v === 'superadmin' || v === 'other') opt.remove();
                                    });
                                    modal.querySelector('#new_class_role_custom')?.remove();
                                }

                                // Lọc đồng bộ ngay lập tức (0ms) + bổ sung môn mới tạo nếu modal gốc chưa kịp vẽ
                                const permContainer = modal.querySelector('#class_permissions_container');
                                if (permContainer) {
                                    const renderedKeys = new Set();
                                    let keptCount = 0;

                                    Array.from(permContainer.querySelectorAll('.chk-class-perm')).forEach(chk => {
                                        const key = String(chk.value || '').replace(/_view$/i, '').trim().toLowerCase();
                                        if (allowAllSubjs || allowedSubjectKeys.has(key)) {
                                            renderedKeys.add(key);
                                            keptCount++;
                                        } else {
                                            chk.checked = false;
                                            (chk.closest('[class*="col-"]') || chk.parentElement)?.remove();
                                        }
                                    });

                                    // Nếu giảng viên vừa tạo môn mới nhưng danh sách gốc chưa render ô tích của môn đó -> tự chèn thêm
                                    const cfgMap = getSubjectConfigMap();
                                    Object.entries(cfgMap).forEach(([rawKey, cfg]) => {
                                        const normKey = String(rawKey || '').trim().toLowerCase();
                                        if (!normKey || renderedKeys.has(normKey)) return;
                                        if (!allowAllSubjs && !allowedSubjectKeys.has(normKey)) return;

                                        const colDiv = document.createElement('div');
                                        colDiv.className = 'col-6 col-md-4';
                                        const safeVal = window._rbacEsc(`${rawKey}_view`);
                                        const safeName = window._rbacEsc(cfg?.name || rawKey);
                                        colDiv.innerHTML = `
                                            <label class="d-flex align-items-center gap-2 p-2 rounded-2 bg-dark border border-secondary border-opacity-50 text-white small" style="cursor:pointer;">
                                                <input type="checkbox" class="form-check-input m-0 chk-class-perm" value="${safeVal}">
                                                <span class="text-truncate">${safeName}</span>
                                            </label>`;
                                        permContainer.appendChild(colDiv);
                                        renderedKeys.add(normKey);
                                        keptCount++;
                                    });

                                    const permLabel = permContainer.parentElement?.querySelector('label');
                                    if (permLabel) {
                                        const badgeTxt = hasStrictCreatorData ? 'Môn của bạn' : 'Môn phụ trách';
                                        permLabel.innerHTML = `<i class="bi bi-shield-check me-1"></i>GÁN QUYỀN MÔN HỌC CỦA BẠN CHO LỚP NÀY <span class="badge bg-secondary bg-opacity-50 text-white-50 ms-1">${badgeTxt}</span>`;
                                    }

                                    if (keptCount === 0) {
                                        permContainer.innerHTML = `
                                            <div class="col-12 text-white-50 small py-1">
                                                <i class="bi bi-info-circle text-info me-1"></i>
                                                Bạn chưa có môn học riêng nào. Bạn vẫn có thể tạo lớp ngay bây giờ và gán môn học sau.
                                            </div>`;
                                    }
                                }
                            }
                        } finally {
                            // BƯỚC C: Gỡ khóa ẩn -> modal xuất hiện mượt mà với đúng danh sách môn đã lọc
                            antiFlashStyle?.remove();
                        }

                        return res;
                    };
                    wrapped._rbacWrapped = true;
                    window.open_create_class_modal = wrapped;
                }

                // 2B) Bọc open_class_subjects_modal (Gán môn học cho lớp đã tạo): mở quyền tạm + chỉ hiện môn của Giảng viên
                if (typeof window.open_class_subjects_modal === 'function' && !window.open_class_subjects_modal._rbacWrapped) {
                    const origOpenClsSubj = window.open_class_subjects_modal;
                    const wrappedOpenClsSubj = async function(...args) {
                        const clsCode = typeof args[0] === 'string' ? args[0].trim() : '';
                        if (!canTeacherManageClass(clsCode, false)) {
                            window.show_toast?.('⛔ Bạn chỉ được gán môn cho lớp do mình tạo hoặc được phân công!', true);
                            return;
                        }
                        const res = await runWithTempClassPerm(origOpenClsSubj, this, args);
                        if (!hasFullManageSubjects()) {
                            const allowedSubjs = getTeacherOwnedSubjectKeys();
                            const allowAll = allowedSubjs.has('all') || allowedSubjs.has('*');
                            const modal = document.getElementById('class_subjects_config_modal');
                            if (modal && !allowAll) {
                                modal.querySelectorAll('input[type="checkbox"]').forEach(chk => {
                                    const val = String(chk.value || chk.dataset.subject || '').replace(/_view$/i, '').trim().toLowerCase();
                                    if (!val || val === 'all') return;
                                    if (!allowedSubjs.has(val)) {
                                        chk.checked = false;
                                        (chk.closest('[class*="col-"], .form-check, label, tr, .list-group-item') || chk.parentElement)?.remove();
                                    }
                                });
                            }
                        }
                        return res;
                    };
                    wrappedOpenClsSubj._rbacWrapped = true;
                    window.open_class_subjects_modal = wrappedOpenClsSubj;
                }

                // 3) Bọc submit_create_class: cho phép tạo lớp không cần Excel + chống ghi đè cho Giảng viên
                if (typeof window.submit_create_class === 'function' && !window.submit_create_class._rbacWrapped) {
                    const origSubmit = window.submit_create_class;
                    const wrapped = async function(...args) {
                        if (!window.has_rbac_permission('sys_create_class')) {
                            window.show_toast?.('⛔ Tài khoản của bạn chưa được cấp quyền Tạo lớp học!', true);
                            return;
                        }

                        const btn = args[0] || document.querySelector('#create_class_modal [onclick*="submit_create_class"]');
                        const code = (document.getElementById('new_class_code')?.value || '').trim().toUpperCase();
                        const name = (document.getElementById('new_class_name')?.value || '').trim();
                        const roleSelect = document.getElementById('new_class_role')?.value || 'medical';
                        const customRole = (document.getElementById('new_class_role_custom')?.value || '').trim();
                        const finalRole = (roleSelect === 'other' && customRole) ? customRole : roleSelect;
                        const passType = document.getElementById('new_class_password_type')?.value || 'id_class';
                        const file = document.getElementById('new_class_excel')?.files?.[0] || null;

                        if (!code) {
                            return window.show_toast?.('⚠️ Vui lòng nhập Mã lớp học!', true);
                        }

                        const isAdmin = isRbacAdminUser();

                        // Admin có chọn file Excel -> chạy 100% logic gốc của Js_shard
                        if (isAdmin && file) {
                            const res = await runWithTempClassPerm(origSubmit, this, args);
                            scheduleUiSync();
                            return res;
                        }

                        if (!isAdmin && isProtectedStaffRole(finalRole)) {
                            return window.show_toast?.('⛔ Bạn chỉ được tạo tài khoản nhóm sinh viên/học viên!', true);
                        }

                        const originalHtml = btn ? btn.innerHTML : '';
                        if (btn) {
                            btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> Đang xử lý...`;
                            btn.classList.add('disabled');
                            btn.disabled = true;
                        }
                        const restoreBtn = () => {
                            if (!btn) return;
                            btn.innerHTML = originalHtml;
                            btn.classList.remove('disabled');
                            btn.disabled = false;
                        };

                        try {
                            const clientDb = typeof db !== 'undefined' ? db : window._supabase;
                            if (!clientDb) throw new Error('Chưa kết nối được cơ sở dữ liệu.');

                            if (!isAdmin) {
                                const { data: existingCls } = await clientDb
                                    .from('classes')
                                    .select('*')
                                    .eq('class_code', code)
                                    .maybeSingle();

                                if (existingCls && !canTeacherTouchClass(code, existingCls)) {
                                    throw new Error(`Mã lớp "${code}" đã tồn tại thuộc quản lý khác. Vui lòng đặt mã lớp khác!`);
                                }
                            }

                            const creatorSid = getRbacCurrentSid();
                            if (!isAdmin && !creatorSid) {
                                throw new Error('Không xác định được mã tài khoản giảng viên hiện tại để ghi nhận người tạo lớp. Vui lòng đăng nhập lại!');
                            }
                            const { error: classErr } = await clientDb
                                .from('classes')
                                .upsert(
                                    [{ class_code: code, class_name: name || ('Lớp ' + code), ...(creatorSid ? { created_by: creatorSid } : {}) }],
                                    { onConflict: 'class_code' }
                                );
                            if (classErr) throw classErr;

                            // Chỉ gán lớp vào quyền Giảng viên SAU KHI lưu bảng classes thành công
                            if (!isAdmin) {
                                await rememberCreatedClassForTeacher(code);
                            }

                            // Không có file Excel -> hoàn tất tạo lớp ngay
                            if (!file) {
                                window.show_toast?.(`✅ Đã tạo lớp ${code} (chưa có danh sách SV — có thể tạo đề ngay và nhập Excel sau)!`);
                                window.close_create_class_modal?.();
                                if (isAdmin && typeof window.render_user_management === 'function') {
                                    window.render_user_management();
                                }
                                scheduleUiSync();
                                return;
                            }

                            // Giảng viên có file Excel -> đọc và nhập an toàn (không đè Admin/GV, gộp quyền môn)
                            if (typeof XLSX === 'undefined') {
                                throw new Error('Chưa tải thư viện đọc Excel (XLSX).');
                            }

                            const selectedPerms = [];
                            document.querySelectorAll('#create_class_modal .chk-class-perm:checked').forEach(c => {
                                if (c.value) selectedPerms.push(String(c.value).trim());
                            });

                            const buffer = await new Promise((resolve, reject) => {
                                const reader = new FileReader();
                                reader.onload = (ev) => resolve(ev.target.result);
                                reader.onerror = () => reject(new Error('Không đọc được file Excel đã chọn.'));
                                reader.readAsArrayBuffer(file);
                            });

                            const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
                            const jsonData = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);

                            const parsedRows = [];
                            for (const row of jsonData) {
                                const maSV = row['Mã sinh viên'];
                                if (!maSV) continue;
                                const strMaSV = String(maSV).trim();
                                if (!strMaSV) continue;
                                const ho = String(row['Họ'] || '').trim();
                                const ten = String(row['Tên'] || '').trim();
                                parsedRows.push({
                                    student_id: strMaSV,
                                    full_name: `${ho} ${ten}`.trim(),
                                    ngay_sinh: String(row['Ngày sinh'] || '').trim(),
                                    khoa_hoc: String(row['Khóa học'] || '').trim(),
                                    nganh_hoc: String(row['Ngành học'] || '').trim(),
                                    thoi_diem_dang_ky: String(row['Thời điểm đăng ký'] || '').trim()
                                });
                            }

                            if (parsedRows.length === 0) {
                                throw new Error("Không tìm thấy sinh viên có cột 'Mã sinh viên'");
                            }

                            const allIds = [...new Set(parsedRows.map(r => r.student_id))];
                            const existingMap = new Map();
                            for (let i = 0; i < allIds.length; i += 100) {
                                const chunk = allIds.slice(i, i + 100);
                                const { data: existRows } = await clientDb
                                    .from('users')
                                    .select('student_id, password, role, permissions')
                                    .in('student_id', chunk);
                                (existRows || []).forEach(r => {
                                    existingMap.set(String(r.student_id).trim().toLowerCase(), r);
                                });
                            }

                            const upsertUsers = [];
                            let skippedProtected = 0;

                            for (const item of parsedRows) {
                                const prev = existingMap.get(item.student_id.toLowerCase());
                                if (prev && isProtectedStaffRole(prev.role)) {
                                    skippedProtected++;
                                    continue;
                                }

                                let userPass = prev?.password;
                                if (!userPass) {
                                    if (passType === 'id_class') userPass = `${item.student_id}_${code}`;
                                    else if (passType === 'id_only') userPass = item.student_id;
                                    else userPass = Math.random().toString(36).slice(-6);
                                }

                                const oldPerms = String(prev?.permissions || '')
                                    .split(',')
                                    .map(s => s.trim())
                                    .filter(Boolean);
                                const mergedPerms = [...new Set([...oldPerms, ...selectedPerms])].join(', ');

                                upsertUsers.push({
                                    student_id: item.student_id,
                                    password: userPass,
                                    full_name: item.full_name,
                                    role: prev?.role || finalRole,
                                    permissions: mergedPerms,
                                    class_code: code,
                                    ngay_sinh: item.ngay_sinh,
                                    khoa_hoc: item.khoa_hoc,
                                    nganh_hoc: item.nganh_hoc,
                                    thoi_diem_dang_ky: item.thoi_diem_dang_ky
                                });
                            }

                            if (upsertUsers.length === 0) {
                                throw new Error('Không có tài khoản sinh viên hợp lệ để nhập (các mã trong file thuộc tài khoản quản trị/giảng viên được bảo vệ).');
                            }

                            const { error: userErr } = await clientDb
                                .from('users')
                                .upsert(upsertUsers, { onConflict: 'student_id' });
                            if (userErr) throw userErr;

                            const skipNote = skippedProtected > 0 ? ` (đã bỏ qua ${skippedProtected} TK quản trị/GV)` : '';
                            window.show_toast?.(`✅ Đã tạo lớp ${code} và cập nhật ${upsertUsers.length} sinh viên${skipNote}!`);
                            window.close_create_class_modal?.();
                            scheduleUiSync();
                        } catch (err) {
                            console.error('Lỗi tạo lớp (RBAC):', err);
                            window.show_toast?.('❌ Lỗi: ' + (err.message || err), true);
                            restoreBtn();
                        }
                    };
                    wrapped._rbacWrapped = true;
                    window.submit_create_class = wrapped;
                }
            }

            // Bọc hàm Sửa lớp / Thêm học viên trong lớp: cho phép trên lớp của mình, chặn trên lớp Admin
            if (typeof window.open_edit_class_modal === 'function' && !window.open_edit_class_modal._rbacWrapped) {
                const origEdit = window.open_edit_class_modal;
                const wrappedEdit = async function(...args) {
                    const clsCode = typeof args[0] === 'string' ? args[0].trim() : '';
                    if (!canTeacherManageClass(clsCode, false)) {
                        window.show_toast?.('⛔ Bạn chỉ được quản lý lớp do mình tạo hoặc được phân công!', true);
                        return;
                    }
                    const res = await runWithTempClassPerm(origEdit, this, args);
                    setTimeout(scheduleUiSync, 80);
                    return res;
                };
                wrappedEdit._rbacWrapped = true;
                window.open_edit_class_modal = wrappedEdit;
            }

            // Bọc hàm Xóa lớp: chỉ cho phép xóa lớp do chính giáo viên tự tạo (không cho xóa lớp Admin phân công)
            if (typeof window.remove_class === 'function' && !window.remove_class._rbacWrapped) {
                const origRemove = window.remove_class;
                const wrappedRemove = async function(...args) {
                    const clsCode = typeof args[0] === 'string' ? args[0].trim().toUpperCase() : '';
                    if (!clsCode) {
                        window.show_toast?.('⚠️ Mã lớp không hợp lệ!', true);
                        return false;
                    }
                    if (!canTeacherManageClass(clsCode, true)) {
                        window.show_toast?.('⛔ Bạn chỉ được xóa lớp do chính mình tạo!', true);
                        return false;
                    }
                    const ok = await origRemove.apply(this, args);
                    if (ok) {
                        window._adminCreatorCacheTs = 0;
                        setTimeout(scheduleUiSync, 100);
                    }
                    return ok;
                };
                wrappedRemove._rbacWrapped = true;
                window.remove_class = wrappedRemove;
            }

            // Bọc lưu lớp mới (save_new_class) & đổi tên lớp (submit_edit_class_name)
            if (typeof window.save_new_class === 'function' && !window.save_new_class._rbacWrapped) {
                const origSaveNewClass = window.save_new_class;
                const wrappedSaveNew = async function(...args) {
                    if (!window.has_rbac_permission('sys_create_class')) {
                        window.show_toast?.('⛔ Tài khoản của bạn chưa được cấp quyền Tạo lớp học!', true);
                        return;
                    }
                    const newCode = (typeof args[0] === 'string' && args[0].trim())
                        || (document.getElementById('new_class_code')?.value || '').trim().toUpperCase();
                    const res = await runWithTempClassPerm(origSaveNewClass, this, args);
                    if (newCode) {
                        const clientDb = typeof db !== 'undefined' ? db : window._supabase;
                        const { data: savedCls } = await clientDb
                            .from('classes')
                            .select('class_code, created_by')
                            .eq('class_code', newCode)
                            .maybeSingle();
                        if (savedCls) {
                            const sid = String(window.current_rbac_profile?.student_id || window.current_student_id || '').trim();
                            if (!savedCls.created_by && sid && !hasFullUserMgmt()) {
                                await clientDb.from('classes').update({ created_by: sid }).eq('class_code', newCode);
                            }
                            await rememberCreatedClassForTeacher(newCode);
                        }
                    }
                    setTimeout(scheduleUiSync, 150);
                    return res;
                };
                wrappedSaveNew._rbacWrapped = true;
                window.save_new_class = wrappedSaveNew;
            }

            if (typeof window.submit_edit_class_name === 'function' && !window.submit_edit_class_name._rbacWrapped) {
                const origEditName = window.submit_edit_class_name;
                const wrappedEditName = async function(...args) {
                    const targetCode = (typeof args[0] === 'string' && args[0].trim())
                        || (document.querySelector('#edit_class_old_code, #edit_class_code, [id*="edit_class"][id*="code"]')?.value || '').trim();
                    if (!canTeacherManageClass(targetCode, false)) {
                        window.show_toast?.('⛔ Bạn chỉ được chỉnh sửa lớp do mình tạo hoặc được phân công!', true);
                        return;
                    }
                    const res = await runWithTempClassPerm(origEditName, this, args);
                    const updatedCode = (document.querySelector('#edit_class_new_code, #edit_class_name_input')?.value || '').trim().toUpperCase();
                    if (updatedCode && targetCode && updatedCode !== targetCode.toUpperCase()) {
                        await rememberCreatedClassForTeacher(updatedCode);
                    }
                    setTimeout(scheduleUiSync, 150);
                    return res;
                };
                wrappedEditName._rbacWrapped = true;
                window.submit_edit_class_name = wrappedEditName;
            }

            // Đồng bộ lớp tự tạo vào các hàm kiểm tra phạm vi lớp gốc của hệ thống
            ['get_assigned_classes', 'get_user_class_scope'].forEach(fnName => {
                if (typeof window[fnName] === 'function' && !window[fnName]._createClassScopeWrapped) {
                    const origFn = window[fnName];
                    const wrapped = function(...args) {
                        const res = origFn.apply(this, args);
                        // Chỉ mở rộng khi gọi cho đúng user hiện tại (không can thiệp khi Admin xem user khác)
                        const argUser = args[0];
                        const curSid = String(window.current_rbac_profile?.student_id || window.current_student_id || '').trim().toLowerCase();
                        const isOtherUser = argUser && typeof argUser === 'object' && argUser.student_id && String(argUser.student_id).trim().toLowerCase() !== curSid;
                        if (isOtherUser || hasFullUserMgmt() || !window.has_rbac_permission('sys_create_class')) {
                            return res;
                        }
                        const owned = Array.from(getTeacherOwnedClassCodes());
                        if (Array.isArray(res)) {
                            const merged = new Set(res.map(c => String(c).trim().toUpperCase()));
                            owned.forEach(c => merged.add(c));
                            return Array.from(merged);
                        }
                        return res;
                    };
                    wrapped._createClassScopeWrapped = true;
                    window[fnName] = wrapped;
                }
            });

            ['is_class_in_scope', 'can_manage_class', 'check_class_perm'].forEach(fnName => {
                if (typeof window[fnName] === 'function' && !window[fnName]._createClassScopeWrapped) {
                    const origFn = window[fnName];
                    const wrapped = function(classCode, ...rest) {
                        if (!hasFullUserMgmt() && window.has_rbac_permission('sys_create_class') && typeof classCode === 'string') {
                            return canTeacherManageClass(classCode, false);
                        }
                        return origFn.call(this, classCode, ...rest);
                    };
                    wrapped._createClassScopeWrapped = true;
                    window[fnName] = wrapped;
                }
            });

            // Helper đọc mã lớp đang chọn trong form Thêm/Sửa học viên hoặc Nhập Excel
            const readActiveClassInput = (fallbackArg) => {
                if (typeof fallbackArg === 'string' && fallbackArg.trim()) return fallbackArg.trim().toUpperCase();
                const visibleModal = Array.from(document.querySelectorAll('.modal.show')).find(m => m.id !== 'rbac_matrix_studio_modal');
                const scopeRoot = visibleModal || document;
                const el = scopeRoot.querySelector(
                    '#new_class_code, #edit_user_class, #user_class, #u_class, #student_class, #import_class_code, select[id*="class"], input[id*="class"]'
                );
                return String(el?.value || '').trim().toUpperCase();
            };

            // Bọc Thêm/Sửa học viên (save_user_to_sheet): chỉ cho lưu học viên trong lớp của giáo viên, chặn nâng quyền Admin/GV
            if (typeof window.save_user_to_sheet === 'function' && !window.save_user_to_sheet._rbacWrapped) {
                const origSaveUser = window.save_user_to_sheet;
                const wrappedSaveUser = async function(...args) {
                    if (hasFullUserMgmt()) return origSaveUser.apply(this, args);
                    if (!window.has_rbac_permission('sys_create_class')) {
                        window.show_toast?.('⛔ Bạn chưa được cấp quyền thêm/sửa học viên!', true);
                        return;
                    }

                    const visibleModal = Array.from(document.querySelectorAll('.modal.show')).find(m => m.id !== 'rbac_matrix_studio_modal');
                    const scopeRoot = visibleModal || document;
                    const targetClass = readActiveClassInput(args[1]);
                    const roleEl = scopeRoot.querySelector('#edit_user_role, #user_role, #u_role, select[id*="role"]');
                    const targetRole = String(roleEl?.value || '').trim().toLowerCase();

                    if (targetRole && !['student', 'hoc_vien', 'sv', ''].includes(targetRole)) {
                        window.show_toast?.('⛔ Bạn chỉ được tạo hoặc chỉnh sửa tài khoản Học viên!', true);
                        return;
                    }
                    if (!targetClass || !canTeacherManageClass(targetClass, false)) {
                        window.show_toast?.('⛔ Bạn chỉ được thêm/sửa học viên thuộc lớp mình quản lý!', true);
                        return;
                    }

                    // Nếu đang sửa tài khoản đã có sẵn -> kiểm tra tài khoản đó có thuộc lớp mình không (tránh ghi đè Admin/lớp khác)
                    const sidEl = scopeRoot.querySelector('#edit_user_id, #user_id, #u_id, #student_id, input[id*="student_id"]');
                    const targetSid = String((typeof args[0] === 'string' ? args[0] : '') || sidEl?.value || '').trim().toLowerCase();
                    if (targetSid) {
                        try {
                            const clientDb = typeof db !== 'undefined' ? db : window._supabase;
                            if (clientDb) {
                                const { data: existing } = await clientDb.from('users').select('*').ilike('student_id', targetSid).maybeSingle();
                                if (existing) {
                                    const exRole = String(existing.role || 'student').trim().toLowerCase();
                                    const exClass = String(existing.class_code || existing.class_name || existing.class || existing.lop || '').trim().toUpperCase();
                                    if (exRole !== 'student' || (exClass && !canTeacherManageClass(exClass, false))) {
                                        window.show_toast?.('⛔ Tài khoản này thuộc quyền quản lý của Admin hoặc lớp khác!', true);
                                        return;
                                    }
                                }
                            }
                        } catch (_) {}
                    }

                    const res = await runWithTempClassPerm(origSaveUser, this, args);
                    setTimeout(scheduleUiSync, 150);
                    return res;
                };
                wrappedSaveUser._rbacWrapped = true;
                window.save_user_to_sheet = wrappedSaveUser;
            }

            // Bọc Xóa học viên (remove_user): chỉ cho xóa học viên thuộc lớp của giáo viên
            if (typeof window.remove_user === 'function' && !window.remove_user._rbacWrapped) {
                const origRemoveUser = window.remove_user;
                const wrappedRemoveUser = async function(...args) {
                    if (hasFullUserMgmt()) return origRemoveUser.apply(this, args);
                    if (!window.has_rbac_permission('sys_create_class')) {
                        window.show_toast?.('⛔ Bạn chưa được cấp quyền xóa học viên!', true);
                        return;
                    }

                    const targetSid = String(args[0] || '').trim().toLowerCase();
                    if (targetSid) {
                        try {
                            const clientDb = typeof db !== 'undefined' ? db : window._supabase;
                            if (clientDb) {
                                const { data: existing } = await clientDb.from('users').select('*').ilike('student_id', targetSid).maybeSingle();
                                if (existing) {
                                    const exRole = String(existing.role || 'student').trim().toLowerCase();
                                    const exClass = String(existing.class_code || existing.class_name || existing.class || existing.lop || '').trim().toUpperCase();
                                    if (exRole !== 'student' || !exClass || !canTeacherManageClass(exClass, false)) {
                                        window.show_toast?.('⛔ Bạn chỉ được xóa học viên thuộc lớp mình quản lý!', true);
                                        return;
                                    }
                                }
                            }
                        } catch (_) {}
                    }

                    const res = await runWithTempClassPerm(origRemoveUser, this, args);
                    setTimeout(scheduleUiSync, 150);
                    return res;
                };
                wrappedRemoveUser._rbacWrapped = true;
                window.remove_user = wrappedRemoveUser;
            }

            // Bọc Nhập học viên từ Excel (import_excel_students, process_excel_import, process_excel_file)
            ['import_excel_students', 'process_excel_import', 'process_excel_file'].forEach(fnName => {
                if (typeof window[fnName] === 'function' && !window[fnName]._rbacWrapped) {
                    const origExcelFn = window[fnName];
                    const wrappedExcel = async function(...args) {
                        if (hasFullUserMgmt()) return origExcelFn.apply(this, args);
                        if (!window.has_rbac_permission('sys_create_class')) {
                            window.show_toast?.('⛔ Bạn chưa được cấp quyền nhập danh sách học viên!', true);
                            return;
                        }
                        const newClsInput = (document.getElementById('new_class_code')?.value || '').trim().toUpperCase();
                        if (newClsInput) {
                            await rememberCreatedClassForTeacher(newClsInput);
                        } else {
                            const targetCls = readActiveClassInput(args[0]);
                            if (targetCls && !canTeacherManageClass(targetCls, false)) {
                                window.show_toast?.('⛔ Bạn chỉ được nhập học viên vào lớp do mình quản lý!', true);
                                return;
                            }
                        }
                        const res = await runWithTempClassPerm(origExcelFn, this, args);
                        setTimeout(scheduleUiSync, 200);
                        return res;
                    };
                    wrappedExcel._rbacWrapped = true;
                    window[fnName] = wrappedExcel;
                }
            });

            // Bọc render_user_management & filter_user_management để lọc lại mỗi khi mở hoặc tìm kiếm
            if (typeof window.render_user_management === 'function' && !window.render_user_management._rbacWrapped) {
                const origRenderUserMgmt = window.render_user_management;
                const wrappedRender = async function(...args) {
                    window._adminCreatorCacheTs = 0;
                    const res = await origRenderUserMgmt.apply(this, args);
                    setTimeout(scheduleUiSync, 60);
                    setTimeout(scheduleUiSync, 350);
                    return res;
                };
                wrappedRender._rbacWrapped = true;
                window.render_user_management = wrappedRender;
            }

            if (typeof window.filter_user_management === 'function' && !window.filter_user_management._rbacWrapped) {
                const origFilterUserMgmt = window.filter_user_management;
                const wrappedFilter = function(...args) {
                    const res = origFilterUserMgmt.apply(this, args);
                    setTimeout(scheduleUiSync, 30);
                    return res;
                };
                wrappedFilter._rbacWrapped = true;
                window.filter_user_management = wrappedFilter;
            }

            if (typeof window.render_subject_management === 'function' && !window.render_subject_management._rbacWrapped) {
                const origRenderSubjMgmt = window.render_subject_management;
                const wrappedSubjRender = async function(...args) {
                    window._adminCreatorCacheTs = 0;
                    const res = await origRenderSubjMgmt.apply(this, args);
                    setTimeout(wrapFunctionsAndButtons, 50);
                    setTimeout(wrapFunctionsAndButtons, 300);
                    setTimeout(wrapFunctionsAndButtons, 800);
                    return res;
                };
                wrappedSubjRender._rbacWrapped = true;
                window.render_subject_management = wrappedSubjRender;
            }

            // Hiển thị lại các menu DANH MỤC MÔN & Quản lý Lớp/Người dùng
            document.querySelectorAll('button, a.btn, [onclick]').forEach(btn => {
                if (btn.closest('#create_class_modal, #rbac_matrix_studio_modal, #class_subjects_config_modal')) return;
                const onclickAttr = btn.getAttribute('onclick') || '';
                const text = (btn.textContent || '').replace(/\s+/g, ' ').trim();

                if (onclickAttr.includes('render_user_management') || /quản lý\s*(lớp|người dùng|danh bạ)/i.test(text)) {
                    setElementVisible(btn, canOpenUserMgmt);
                    const colWrap = btn.closest('[class*="col-"]') || btn.parentElement;
                    if (colWrap && !colWrap.classList.contains('row')) setElementVisible(colWrap, canOpenUserMgmt);
                    return;
                }
                if (
                    onclickAttr.includes('render_subject_management') ||
                    (!onclickAttr.includes('open_class_subjects_modal') && /subject/i.test(onclickAttr) && /(manage|config|admin|open|render|show|modal|tab)/i.test(onclickAttr)) ||
                    /(quản lý|danh mục)\s*(danh mục\s*)?môn/i.test(text)
                ) {
                    setElementVisible(btn, canOpenSubjMgmt);
                    const colWrap = btn.closest('[class*="col-"]') || btn.parentElement;
                    if (colWrap && !colWrap.classList.contains('row')) setElementVisible(colWrap, canOpenSubjMgmt);
                    return;
                }
                if (onclickAttr.includes('open_create_class_modal') || /^(\+\s*)?(tạo|thêm)\s*lớp(\s*(học|mới))?(\s*&.*)?$/i.test(text)) {
                    setElementVisible(btn, canCreateClass);
                    return;
                }
                if (onclickAttr.includes('open_subject_modal') || /^(\+\s*)?(tạo|thêm)\s*môn(\s*(học|mới))?$/i.test(text)) {
                    setElementVisible(btn, canCreateSubject);
                }
            });

            // Nút Tạo lớp bên trong màn hình Quản lý Lớp, Người dùng
            const userMgmtMarkers = Array.from(document.querySelectorAll('[onclick*="open_edit_class_modal"], [onclick*="remove_class"], h1, h2, h3, h4, h5, h6, .fw-bold'))
                .filter(el => {
                    if (el.offsetParent === null) return false;
                    if (el.closest('#create_class_modal, #rbac_matrix_studio_modal, #class_subjects_config_modal')) return false;
                    const oc = el.getAttribute('onclick') || '';
                    const tx = (el.textContent || '').replace(/\s+/g, ' ').trim();
                    return oc.includes('open_edit_class_modal') || oc.includes('remove_class') || /quản lý\s*(lớp|người dùng|danh bạ)/i.test(tx);
                });

            if (userMgmtMarkers.length > 0) {
                const userMgmtContainer =
                    userMgmtMarkers[0].closest('.modal, .tab-pane, section, .card, .container, .container-fluid') ||
                    document.body;

                if (canCreateClass) {
                    const existingCreateBtns = Array.from(userMgmtContainer.querySelectorAll('[onclick*="open_create_class_modal"], [data-user-mgmt-create-class="1"]'))
                        .filter(el => !el.closest('#create_class_modal') && el.offsetParent !== null);

                    if (existingCreateBtns.length === 0) {
                        const toolbar =
                            userMgmtContainer.querySelector('.d-flex.justify-content-between, .card-header, .border-bottom') ||
                            userMgmtMarkers[0].parentElement;
                        if (toolbar && !toolbar.querySelector('[data-user-mgmt-create-class="1"]')) {
                            const createClassBtn = document.createElement('button');
                            createClassBtn.type = 'button';
                            createClassBtn.setAttribute('data-user-mgmt-create-class', '1');
                            createClassBtn.className = 'btn btn-sm btn-success fw-bold ms-2 shadow-sm';
                            createClassBtn.innerHTML = '<i class="bi bi-building-add me-1"></i>Tạo lớp & Nhập Excel';
                            createClassBtn.onclick = () => window.open_create_class_modal();
                            toolbar.appendChild(createClassBtn);
                        }
                    }
                } else {
                    userMgmtContainer.querySelectorAll('[data-user-mgmt-create-class="1"]').forEach(el => el.remove());
                }

                if (hasFullUserMgmt()) {
                    renderAdminClassCreatorBadges(userMgmtContainer);
                }

                if (!hasFullUserMgmt() && canCreateClass) {
                    const allowedClasses = getTeacherOwnedClassCodes();
                    const allowAllClasses = allowedClasses.has('ALL') || allowedClasses.has('*');
                    const sid = String(window.current_rbac_profile?.student_id || window.current_student_id || '').trim().toLowerCase();
                    const selfCreatedClasses = getSelfCreatedClassCodes(sid);

                    // A. Ẩn toàn bộ thẻ/dòng lớp không thuộc quyền giáo viên; với lớp Admin phân công thì ẩn nút Xóa lớp
                    const disallowedClasses = new Set();
                    userMgmtContainer.querySelectorAll('[onclick*="open_edit_class_modal"], [onclick*="remove_class"], [onclick*="open_class_subjects_modal"], [onclick*="export_class_scores_excel"], [onclick*="open_import_class_scores_modal"]').forEach(el => {
                        const oc = el.getAttribute('onclick') || '';
                        const m = oc.match(/(?:open_edit_class_modal|remove_class|open_class_subjects_modal|export_class_scores_excel|open_import_class_scores_modal)\(\s*['"]([^'"]+)['"]/);
                        if (!m || !m[1]) return;
                        const codeUpper = m[1].trim().toUpperCase();
                        const isAllowed = allowAllClasses || allowedClasses.has(codeUpper);

                        if (!isAllowed) {
                            disallowedClasses.add(codeUpper);
                            const classCard = el.closest('.col-12, .col-md-6, .col-md-4, .col-lg-4, .card, .accordion-item, .list-group-item, tr, .mb-3, .mb-2') || el.parentElement;
                            if (classCard && !classCard.classList.contains('sticky-top')) {
                                setElementVisible(classCard, false);
                            }
                        } else if (oc.includes('remove_class') && !selfCreatedClasses.has(codeUpper)) {
                            setElementVisible(el, false);
                        }
                    });

                    // B. Lọc các ô chọn lớp (<select>) & tự chuyển lựa chọn sang lớp hợp lệ đầu tiên nếu đang chọn lớp khác
                    if (!allowAllClasses) {
                        document.querySelectorAll('select[id*="class"], select[name*="class"]').forEach(sel => {
                            if (sel.closest('#rbac_matrix_studio_modal')) return;
                            let firstAllowedVal = null;
                            Array.from(sel.options).forEach(opt => {
                                const val = String(opt.value || '').trim().toUpperCase();
                                if (!val || val === 'ALL') return;
                                const ok = allowedClasses.has(val);
                                opt.hidden = !ok;
                                opt.disabled = !ok;
                                if (ok && firstAllowedVal === null) firstAllowedVal = opt.value;
                            });
                            const curVal = String(sel.value || '').trim().toUpperCase();
                            if (curVal && curVal !== 'ALL' && !allowedClasses.has(curVal)) {
                                sel.value = firstAllowedVal !== null ? firstAllowedVal : '';
                            }
                        });

                        // Ẩn dòng học viên trong bảng nếu thuộc lớp không phải của giáo viên (hoặc là tài khoản Admin/GV)
                        userMgmtContainer.querySelectorAll('tr, .list-group-item').forEach(row => {
                            if (!row.querySelector('[onclick*="remove_user("], [onclick*="save_user_to_sheet"]')) return;
                            const badges = Array.from(row.querySelectorAll('.badge, td, code, small')).map(n => n.textContent.trim().toUpperCase());
                            const hasAllowedBadge = badges.some(b => allowedClasses.has(b));
                            if (hasAllowedBadge) return;
                            const hasDisallowedBadge = badges.some(b => disallowedClasses.has(b) || b === 'ADMIN' || b === 'QUẢN TRỊ');
                            if (hasDisallowedBadge) setElementVisible(row, false);
                        });
                    }

                    // C. Khóa chọn vai trò Admin/Giáo viên trong modal thêm/sửa học viên
                    document.querySelectorAll('#edit_user_role, #user_role, #u_role, select[id*="role"]').forEach(roleSel => {
                        if (roleSel.closest('#rbac_matrix_studio_modal')) return;
                        Array.from(roleSel.options).forEach(opt => {
                            const v = String(opt.value || '').trim().toLowerCase();
                            const isStudentOpt = !v || v === 'student' || v === 'hoc_vien' || v === 'sv';
                            opt.hidden = !isStudentOpt;
                            opt.disabled = !isStudentOpt;
                        });
                    });
                }
            }

            filterSubjectCatalogForTeacher();
        } catch (err) {
            console.error('[RBAC Class/Subject Hook]', err);
        }
    };

    if (typeof window.sync_rbac_role_templates_from_cloud === 'function') {
        const origSync = window.sync_rbac_role_templates_from_cloud;
        window.sync_rbac_role_templates_from_cloud = async function(...args) {
            const res = await origSync.apply(this, args);
            ensureDefaults();
            wrapFunctionsAndButtons();
            return res;
        };
    }

    if (typeof window.normalize_user_row_for_rbac === 'function' && !window.normalize_user_row_for_rbac._createSubjHooked) {
        const origNorm = window.normalize_user_row_for_rbac;
        const wrappedNorm = function(...args) {
            const res = origNorm.apply(this, args);
            setTimeout(wrapFunctionsAndButtons, 0);
            setTimeout(wrapFunctionsAndButtons, 200);
            return res;
        };
        wrappedNorm._createSubjHooked = true;
        window.normalize_user_row_for_rbac = wrappedNorm;
    }

    let _isSyncingUi = false;
    let _rafScheduled = false;
    const scheduleUiSync = () => {
        if (_isSyncingUi || _rafScheduled) return;
        _rafScheduled = true;
        requestAnimationFrame(() => {
            _rafScheduled = false;
            if (_isSyncingUi) return;
            _isSyncingUi = true;
            try {
                wrapFunctionsAndButtons();
            } finally {
                _isSyncingUi = false;
            }
        });
    };

    function syncSystemPermsArray() {
        if (!Array.isArray(window.currentUserPerms?.system)) return;
        const canSubjLive = window.has_rbac_permission('sys_create_subject') || hasFullManageSubjects();
        const canUserLive = window.has_rbac_permission('sys_create_class') || hasFullUserMgmt();
        if (canUserLive) {
            ['system_users', 'users'].forEach(k => {
                if (!window.currentUserPerms.system.includes(k)) window.currentUserPerms.system.push(k);
            });
        }
        if (canSubjLive) {
            ['system_subjects', 'subjects'].forEach(k => {
                if (!window.currentUserPerms.system.includes(k)) window.currentUserPerms.system.push(k);
            });
        }
    }

    // Chỉ vẽ lại dashboard đúng 1 lần khi đang đứng ở màn hình chính, không mở modal và thiếu thẻ menu được cấp quyền
    function refreshDashboardIfCardsMissing() {
        if (document.querySelector('.modal.show')) return;
        const dashBox = document.getElementById('dash_subject_cards_container');
        if (!dashBox || dashBox.offsetParent === null) return;
        if (!dashBox.querySelector('.admin-dash-card')) return;

        const needSubjCard = (window.has_rbac_permission('sys_create_subject') || hasFullManageSubjects())
            && !dashBox.querySelector('[onclick*="render_subject_management"]');
        const needUserCard = (window.has_rbac_permission('sys_create_class') || hasFullUserMgmt())
            && !dashBox.querySelector('[onclick*="render_user_management"]');

        if (!needSubjCard && !needUserCard) return;

        const sid = String(window.current_rbac_profile?.student_id || window.current_student_id || '').trim().toLowerCase();
        if (!sid || refreshDashboardIfCardsMissing._lastSid === sid) return;
        refreshDashboardIfCardsMissing._lastSid = sid;

        syncSystemPermsArray();
        if (typeof window.back_to_subject_select === 'function') {
            window.back_to_subject_select();
        } else if (typeof window.loadAndRenderStudentDashboard === 'function') {
            window.loadAndRenderStudentDashboard();
        }
        setTimeout(scheduleUiSync, 80);
    }

    // Tự động nạp hồ sơ RBAC (permissions, assigned_subjects, assigned_classes) từ Supabase ngay khi đăng nhập / vừa F5
    let _hydratedRbacSid = '';
    let _hydratingRbac = false;
    const hydrateRbacProfileOnBoot = async (force = false) => {
        const sid = String(
            window.current_student_id ||
            window.current_rbac_profile?.student_id ||
            window.current_user_obj?.student_id ||
            window.currentUser?.student_id ||
            localStorage.getItem('student_id') ||
            ''
        ).trim().toLowerCase();

        if (!sid || _hydratingRbac) return;
        if (!force && _hydratedRbacSid === sid && window.current_rbac_profile?._hydratedFromUsers) return;

        const clientDb = typeof db !== 'undefined' ? db : window._supabase;
        if (!clientDb) return;

        _hydratingRbac = true;
        try {
            const { data: userRow } = await clientDb
                .from('users')
                .select('*')
                .ilike('student_id', sid)
                .maybeSingle();

            if (userRow) {
                const normalized = typeof window.normalize_user_row_for_rbac === 'function'
                    ? window.normalize_user_row_for_rbac(userRow)
                    : {
                        student_id: userRow.student_id,
                        full_name: userRow.full_name,
                        role: userRow.role,
                        permissions: userRow.rbac_config?.permissions || userRow.permissions || {},
                        overrides: userRow.rbac_config?.overrides || {},
                        assigned_subjects: userRow.rbac_config?.assigned_subjects || userRow.assigned_subjects || [],
                        assigned_classes: userRow.rbac_config?.assigned_classes || userRow.assigned_classes || []
                    };
                normalized._hydratedFromUsers = true;
                window.current_rbac_profile = normalized;
                _hydratedRbacSid = sid;
                syncSystemPermsArray();
                scheduleUiSync();
                refreshDashboardIfCardsMissing();
            }
        } catch (e) {
            console.warn('[RBAC Auto-Hydrate]', e);
        } finally {
            _hydratingRbac = false;
        }
    };

    // Bọc apply_login_success (không làm trễ origLogin, giữ nguyên sync/Promise)
    const hookApplyLogin = () => {
        if (typeof window.apply_login_success === 'function' && !window.apply_login_success._rbacHydrateWrapped) {
            const origLogin = window.apply_login_success;
            const wrappedLogin = function(...args) {
                _hydratedRbacSid = '';
                refreshDashboardIfCardsMissing._lastSid = '';
                const res = origLogin.apply(this, args);
                const afterLogin = () => {
                    hydrateRbacProfileOnBoot(true).then(() => {
                        syncSystemPermsArray();
                        scheduleUiSync();
                        refreshDashboardIfCardsMissing();
                    });
                };
                if (res && typeof res.then === 'function') {
                    return res.then(val => { afterLogin(); return val; });
                }
                afterLogin();
                return res;
            };
            wrappedLogin._rbacHydrateWrapped = true;
            window.apply_login_success = wrappedLogin;
        }
    };

    const startObserver = () => {
        hookApplyLogin();
        hydrateRbacProfileOnBoot();
        scheduleUiSync();
        [250, 700, 1400, 2500].forEach(ms => setTimeout(() => {
            hookApplyLogin();
            hydrateRbacProfileOnBoot();
            scheduleUiSync();
            refreshDashboardIfCardsMissing();
        }, ms));
        if (document.body) {
            new MutationObserver(scheduleUiSync).observe(document.body, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['class', 'style', 'hidden']
            });
        }
    };

    if (document.body) {
        startObserver();
    } else {
        window.addEventListener('DOMContentLoaded', startObserver);
    }
})();

window.is_rbac_admin_role = function(roleKey) {
    let rk = String(roleKey || '').trim().toLowerCase();
    return rk === 'admin' || rk === 'all';
};

window.get_rbac_preset_for_role = function(roleKey) {
    let rk = String(roleKey || '').trim().toLowerCase();
    let presets = window.RBAC_ROLE_PRESETS || {};
    if (rk === 'all' && !presets.all && presets.admin) return presets.admin;
    return presets[roleKey] || presets[rk] || presets.k12 || { label: roleKey || 'k12', groupType: 'student', permissions: {}, badgeClass: 'bg-secondary' };
};

window.is_rbac_student_role = function(roleKey) {
    if (window.is_rbac_admin_role(roleKey)) return false;
    let rk = String(roleKey || '').trim().toLowerCase();
    if (rk === 'k12' || rk === 'medical') return true;
    let preset = window.get_rbac_preset_for_role(rk);
    return preset?.groupType === 'student';
};

window.get_rbac_group_token_blacklist = function() {
    let bl = new Set([
        'all', 'k12', 'medical', 'khac', 'khác', 'other',
        'teacher', 'admin', 'ktyh_dean', 'ktyh_head', 'ktyh_academic',
        'ktyh_specialist', 'timekeeper', 'proctor',
        'banks', 'exams', 'subjects', 'users', 'admissions', 'stats', 'system'
    ]);
    Object.values(window.subjectConfig || {}).forEach(cfg => {
        if (cfg && cfg.role) {
            bl.add(String(cfg.role).trim().toLowerCase());
        }
    });
    return bl;
};

window.extract_student_view_keys = function(permStr) {
    if (typeof permStr !== 'string') return [];
    let blacklist = window.get_rbac_group_token_blacklist();
    let keys = [];
    permStr.split(',').forEach(raw => {
        let tok = raw.trim().toLowerCase();
        if (!tok || !tok.endsWith('_view')) return;
        let base = tok.slice(0, -5).trim();
        if (!base || blacklist.has(base)) return;
        keys.push(base);
    });
    return [...new Set(keys)].sort();
};

window.sanitize_student_view_perms = function(permStr) {
    return window.extract_student_view_keys(permStr).map(k => k + '_view').join(',');
};

window.compute_legacy_perm_string = function(roleKey, permsObj, existingPermStr = '') {
    if (window.is_rbac_admin_role(roleKey)) return 'all';
    if (window.is_rbac_student_role(roleKey)) {
        return window.sanitize_student_view_perms(existingPermStr);
    }
    let p = permsObj || {};
    let tags = [];
    if (p.bank_view_questions || p.bank_add_edit_questions || p.bank_import_export_tsv) tags.push('banks');
    if (p.exam_create_and_config || p.exam_monitor_live_radar || p.exam_export_word_pdf) tags.push('exams');
    if (p.sys_manage_subjects) tags.push('subjects');
    if (p.sys_manage_users_classes || p.sys_manage_rbac) tags.push('users');
    if (p.sys_manage_admissions) tags.push('admissions');
    if (p.exam_view_stats) tags.push('stats');
    return tags.join(',');
};

// 3. NHẬN DIỆN VAI TRÒ CHÍNH XÁC TỪ DÒNG DỮ LIỆU BẢNG public.users
window.detect_accurate_user_role = function(row) {
    if (!row) return 'k12';
    let r = String(row.role || '').trim();
    let rLow = r.toLowerCase();
    let p = String(row.permissions || '').trim().toLowerCase();
    let sid = String(row.student_id || '').trim().toLowerCase();

    let pTokens = (p && !p.startsWith('{'))
        ? p.split(',').map(s => s.trim()).filter(Boolean)
        : [];

    let parsedRbac = {};
    if (row.rbac_config && typeof row.rbac_config === 'object') {
        parsedRbac = row.rbac_config;
    } else if (typeof row.rbac_config === 'string' && row.rbac_config.trim().startsWith('{')) {
        try { parsedRbac = JSON.parse(row.rbac_config); } catch (e) {}
    }

    let rbacRole = parsedRbac.role ? String(parsedRbac.role).trim() : '';
    let rbacRoleLow = rbacRole.toLowerCase();
    let presets = window.RBAC_ROLE_PRESETS || {};

    if (rbacRole && presets[rbacRole]) return rbacRole;
    if (rbacRoleLow && presets[rbacRoleLow]) return rbacRoleLow;
    if (r && presets[r] && rLow !== 'k12') return r;
    if (rLow && presets[rLow] && rLow !== 'k12') return rLow;

    if (
        rbacRoleLow === 'all' || rLow === 'all' ||
        rbacRoleLow === 'super_admin' || rLow === 'super_admin' ||
        rbacRoleLow.includes('admin') || rLow.includes('admin') ||
        rLow === 'quan_tri' || rLow === 'root' ||
        sid === 'admin' || sid.startsWith('admin_') ||
        pTokens.includes('all') ||
        (pTokens.includes('users') && pTokens.includes('subjects'))
    ) {
        return 'admin';
    }

    // Bảo vệ các role KTYH / chấm công / giám thị ngay cả khi gọi sớm trước register_ktyh_roles_to_rbac()
    const knownStaffRoles = ['ktyh_dean', 'ktyh_head', 'ktyh_academic', 'ktyh_specialist', 'timekeeper', 'proctor'];
    if (knownStaffRoles.includes(rbacRoleLow)) return rbacRoleLow;
    if (knownStaffRoles.includes(rLow)) return rLow;

    if (rLow.includes('proctor') || rLow.includes('coithi') || rLow.includes('coi_thi') || rLow.includes('tro_giang')) {
        return 'proctor';
    }

    const legacyStaffTokens = new Set([
        'banks', 'bank', 'exams', 'exam', 'stats', 'stat', 'admissions', 'admission'
    ]);
    const hasStaffPermToken = pTokens.some(t =>
        legacyStaffTokens.has(t) ||
        t.endsWith('_edit') ||
        t.endsWith('_stats') ||
        t.startsWith('system_')
    );

    if (
        rLow.includes('teacher') || rLow.includes('gv') || rLow.includes('giang') || rLow.includes('lecturer') || rLow.includes('mod') || rLow.includes('sub') ||
        sid.startsWith('gv') ||
        hasStaffPermToken
    ) {
        return 'teacher';
    }

    if (rLow === 'medical' || rbacRoleLow === 'medical') return 'medical';
    return 'k12';
};

window.normalize_user_row_for_rbac = function(row) {
    if (!row) return null;
    let normRole = window.detect_accurate_user_role(row);
    let preset = typeof window.get_rbac_preset_for_role === 'function'
        ? window.get_rbac_preset_for_role(normRole)
        : (window.RBAC_ROLE_PRESETS[normRole] || window.RBAC_ROLE_PRESETS.k12);
    let isAdmin = typeof window.is_rbac_admin_role === 'function'
        ? window.is_rbac_admin_role(normRole)
        : (normRole === 'admin' || normRole === 'all');
    let isStudent = typeof window.is_rbac_student_role === 'function'
        ? window.is_rbac_student_role(normRole)
        : (normRole === 'k12' || normRole === 'medical');
    let baseRolePerms = preset.permissions || {};

    let parsedRbac = {};
    if (row.rbac_config && typeof row.rbac_config === 'object') {
        parsedRbac = row.rbac_config;
    } else if (typeof row.rbac_config === 'string' && row.rbac_config.trim().startsWith('{')) {
        try { parsedRbac = JSON.parse(row.rbac_config); } catch (e) {}
    }

    let rawOverrides = (parsedRbac.overrides && typeof parsedRbac.overrides === 'object') ? parsedRbac.overrides : {};
    let cleanOverrides = {};
    Object.keys(rawOverrides).forEach(k => {
        let val = Boolean(rawOverrides[k]);
        let inBase = (k in baseRolePerms);
        if (inBase ? (val !== Boolean(baseRolePerms[k])) : val === true) {
            cleanOverrides[k] = val;
        }
    });

    let hasCustomOverrides = Object.keys(cleanOverrides).length > 0;
    let savedCloudPerms = (parsedRbac.permissions && typeof parsedRbac.permissions === 'object') ? parsedRbac.permissions : null;
    let finalPerms = savedCloudPerms
        ? Object.assign({}, baseRolePerms, savedCloudPerms, cleanOverrides)
        : Object.assign({}, baseRolePerms, cleanOverrides);

    let defaultSubjs = isAdmin ? ['ALL'] : [];
    let rawSubjs = Array.isArray(row.assigned_subjects)
        ? row.assigned_subjects
        : (Array.isArray(parsedRbac.assigned_subjects) ? parsedRbac.assigned_subjects : defaultSubjs);

    rawSubjs = [...new Set(
        (rawSubjs || [])
            .map(s => String(s || '').trim())
            .filter(Boolean)
            .map(s => s.toUpperCase() === 'ALL' ? 'ALL' : s.toLowerCase())
    )];

    if (isStudent && rawSubjs.length === 1 && rawSubjs[0] === 'ALL' && !parsedRbac.explicit_student_all) {
        rawSubjs = [];
    }

    let defaultClasses = isAdmin ? ['ALL'] : [];
    let rawClasses = Array.isArray(row.assigned_classes)
        ? row.assigned_classes
        : (Array.isArray(parsedRbac.assigned_classes) ? parsedRbac.assigned_classes : defaultClasses);

    rawClasses = [...new Set(
        (rawClasses || [])
            .map(c => String(c || '').trim().toUpperCase())
            .filter(Boolean)
    )];

    if (isStudent) {
        rawClasses = [];
    }

    let rawMatrix = (row.class_subject_matrix && typeof row.class_subject_matrix === 'object')
        ? row.class_subject_matrix
        : ((row.rbac_class_subject_matrix && typeof row.rbac_class_subject_matrix === 'object')
            ? row.rbac_class_subject_matrix
            : ((parsedRbac.class_subject_matrix && typeof parsedRbac.class_subject_matrix === 'object') ? parsedRbac.class_subject_matrix : {}));
    let cleanMatrix = {};
    if (!isStudent) {
        Object.keys(rawMatrix).forEach(clsKey => {
            let normCls = String(clsKey || '').trim().toUpperCase();
            if (!normCls || normCls === 'ALL') return;
            let list = Array.isArray(rawMatrix[clsKey]) ? rawMatrix[clsKey] : [];
            let normList = [...new Set(
                list.map(s => String(s || '').trim())
                    .filter(Boolean)
                    .map(s => s.toUpperCase() === 'ALL' ? 'ALL' : s.toLowerCase())
            )];
            if (normList.length > 0 && !normList.includes('ALL')) {
                cleanMatrix[normCls] = normList;
            }
        });
    }

    let hasRawPermText = typeof row.permissions === 'string' && !row.permissions.trim().startsWith('{');
    let permText = isAdmin
        ? 'all'
        : (isStudent
            ? (hasRawPermText
                ? (typeof window.sanitize_student_view_perms === 'function'
                    ? window.sanitize_student_view_perms(row.permissions)
                    : row.permissions)
                : '')
            : (hasRawPermText ? row.permissions : (preset.legacyPermText || '')));

    return {
        student_id: String(row.student_id || '').trim(),
        password: row.password || '',
        full_name: row.full_name || '',
        role: normRole,
        class_code: row.class_code || '',
        nganh_hoc: row.nganh_hoc || '',
        khoa_hoc: row.khoa_hoc || '',
        inventory: row.inventory || 0,
        status: row.status || parsedRbac.status || 'active',
        permissions_text: permText,
        assigned_subjects: rawSubjs,
        assigned_classes: rawClasses,
        class_subject_matrix: cleanMatrix,
        overrides: cleanOverrides,
        hasCustomOverrides: hasCustomOverrides,
        permissions: finalPerms,
        _raw_rbac_config: parsedRbac
    };
};

// 4. HÀM KIỂM TRA QUYỀN TOÀN CỤC & BẢO VỆ ĐIỂM THI THẬT
window.has_permission = function(permKey, subjectKey = null, silent = false) {
    let roleLow = String(window.current_user_role || '').trim().toLowerCase();
    if (roleLow === 'admin' || roleLow === 'all') return true;

    let curUser = window.current_rbac_profile || null;
    if (!curUser) {
        let fallbackPreset = window.RBAC_ROLE_PRESETS[roleLow] || window.RBAC_ROLE_PRESETS.k12;
        if (!fallbackPreset?.permissions?.[permKey]) {
            if (!silent && typeof window.show_toast === 'function') {
                window.show_toast("⛔ Tài khoản của bạn chưa được cấp quyền thực hiện thao tác này!", true);
            }
            return false;
        }
        return true;
    }

    if (curUser.status === 'locked') {
        if (!silent && typeof window.show_toast === 'function') {
            window.show_toast("🔒 Tài khoản của bạn đang tạm khóa!", true);
        }
        return false;
    }
    if (curUser.role === 'admin' || curUser.role === 'all') return true;

    if (subjectKey && Array.isArray(curUser.assigned_subjects)) {
        let cleanSubj = String(subjectKey).trim().toLowerCase();
        let normList = curUser.assigned_subjects.map(s => String(s).trim().toLowerCase());
        if (!normList.includes('all') && !normList.includes(cleanSubj)) {
            if (!silent && typeof window.show_toast === 'function') {
                window.show_toast(`⛔ Bạn không được phân quyền phụ trách học phần "${subjectKey}"!`, true);
            }
            return false;
        }
    }

    let rolePreset = window.RBAC_ROLE_PRESETS[curUser.role] || window.RBAC_ROLE_PRESETS.k12;
    let effectivePerms = Object.assign({}, rolePreset.permissions, curUser.permissions || {}, curUser.overrides || {});

    if (effectivePerms[permKey] !== true) {
        if (!silent && typeof window.show_toast === 'function') {
            window.show_toast("⛔ Tài khoản của bạn chưa được cấp quyền thực hiện thao tác này!", true);
        }
        return false;
    }
    return true;
};

window.can_student_view_result_after_submit = function(isOfficialExam = false, examRoomConfig = null) {
    if (!isOfficialExam) {
        return { showScore: true, showExplain: true };
    }

    let curUser = window.current_rbac_profile || null;
    if (curUser && ['admin', 'all', 'teacher', 'ktyh_dean', 'ktyh_head'].includes(curUser.role)) {
        return { showScore: true, showExplain: true };
    }

    let rolePreset = window.RBAC_ROLE_PRESETS[curUser?.role || 'k12'] || window.RBAC_ROLE_PRESETS.k12;
    let effectivePerms = Object.assign({}, rolePreset.permissions, curUser?.permissions || {}, curUser?.overrides || {});

    let roomAllowScore = examRoomConfig && (examRoomConfig.show_score === true || examRoomConfig.allow_view_score === true);
    let roomAllowExplain = examRoomConfig && (examRoomConfig.show_explain === true || examRoomConfig.allow_review === true);

    return {
        showScore: Boolean(roomAllowScore || effectivePerms.student_view_exam_score === true),
        showExplain: Boolean(roomAllowExplain || effectivePerms.student_view_exam_explain === true)
    };
};

// 4B. BỘ HÀM KIỂM TRA & LỌC PHẠM VI LỚP HỌC -> PHÒNG THI CHO TỪNG GIẢNG VIÊN
window.get_assigned_classes = function() {
    let roleLow = String(window.current_user_role || window.current_rbac_profile?.role || '').trim().toLowerCase();
    if (roleLow === 'admin' || roleLow === 'all') return ['ALL'];

    let cur = window.current_rbac_profile || {};
    let cfg = cur.rbac_config;
    if (typeof cfg === 'string' && cfg.trim().startsWith('{')) {
        try { cfg = JSON.parse(cfg); } catch (e) { cfg = {}; }
    }

    let raw = Array.isArray(cur.assigned_classes)
        ? cur.assigned_classes
        : (Array.isArray(cfg?.assigned_classes) ? cfg.assigned_classes : []);

    return [...new Set(raw.map(c => String(c || '').trim().toUpperCase()).filter(Boolean))];
};

window.is_class_in_scope = function(classCode) {
    let roleLow = String(window.current_user_role || window.current_rbac_profile?.role || '').trim().toLowerCase();
    if (roleLow === 'admin' || roleLow === 'all') return true;

    let assigned = window.get_assigned_classes();
    if (assigned.includes('ALL')) return true;

    let target = String(classCode || '').trim().toUpperCase();
    if (!target) return false;
    return assigned.includes(target);
};

window.can_manage_class = function(classCode = null, silent = false) {
    if (!window.has_permission('sys_manage_users_classes', null, silent)) return false;
    if (!classCode) return true;

    if (window.is_class_in_scope(classCode)) return true;

    if (!silent && typeof window.show_toast === 'function') {
        window.show_toast(`⛔ Bạn không được phân công quản lý lớp "${classCode}"!`, true);
    }
    return false;
};

// Lọc danh sách lớp (hỗ trợ cả mảng chuỗi ["XN_K21"] hoặc mảng object [{ class_code / code / name }])
window.filter_classes_by_rbac = function(classList = []) {
    if (!Array.isArray(classList)) return [];
    let roleLow = String(window.current_user_role || window.current_rbac_profile?.role || '').trim().toLowerCase();
    if (roleLow === 'admin' || roleLow === 'all') return classList;

    let assigned = window.get_assigned_classes();
    if (assigned.includes('ALL')) return classList;

    return classList.filter(item => {
        let code = typeof item === 'string'
            ? item
            : (item?.class_code || item?.code || item?.lop || item?.name || '');
        return assigned.includes(String(code).trim().toUpperCase());
    });
};

// Đọc Ma trận Lớp × Học phần (Mức 2) của tài khoản đang đăng nhập
window.get_class_subject_matrix = function() {
    let roleLow = String(window.current_user_role || window.current_rbac_profile?.role || '').trim().toLowerCase();
    if (roleLow === 'admin' || roleLow === 'all') return {};

    let cur = window.current_rbac_profile || {};
    let cfg = cur.rbac_config;
    if (typeof cfg === 'string' && cfg.trim().startsWith('{')) {
        try { cfg = JSON.parse(cfg); } catch (e) { cfg = {}; }
    }

    let raw = (cur.class_subject_matrix && typeof cur.class_subject_matrix === 'object')
        ? cur.class_subject_matrix
        : ((cfg?.class_subject_matrix && typeof cfg.class_subject_matrix === 'object') ? cfg.class_subject_matrix : {});

    let out = {};
    Object.keys(raw).forEach(cls => {
        let normCls = String(cls || '').trim().toUpperCase();
        if (!normCls || normCls === 'ALL' || !Array.isArray(raw[cls])) return;
        let list = [...new Set(raw[cls].map(s => String(s || '').trim().toLowerCase()).filter(Boolean))];
        if (list.length > 0 && !list.includes('all')) out[normCls] = list;
    });
    return out;
};

// Kiểm tra 1 cặp (Lớp, Học phần) có nằm trong phạm vi phụ trách hay không (Mức 2 -> fallback Mức 1)
window.is_class_subject_in_scope = function(classCode, subjectKey = '') {
    let roleLow = String(window.current_user_role || window.current_rbac_profile?.role || '').trim().toLowerCase();
    if (roleLow === 'admin' || roleLow === 'all') return true;

    let normCls = String(classCode || '').trim().toUpperCase();
    let normSubj = String(subjectKey || '').trim().toLowerCase();
    if (!normCls) return false;

    let assignedClasses = window.get_assigned_classes();
    let hasAllClasses = assignedClasses.includes('ALL');
    let matrix = window.get_class_subject_matrix();

    // Nếu lớp không nằm trong assigned_classes (và cũng không có ALL)
    if (!hasAllClasses && !assignedClasses.includes(normCls)) return false;

    // Ưu tiên Mức 2: lớp này có cấu hình danh sách môn riêng trong class_subject_matrix
    if (Array.isArray(matrix[normCls]) && matrix[normCls].length > 0) {
        return !normSubj || matrix[normCls].includes(normSubj);
    }

    // Fallback Mức 1: khớp Học phần phụ trách chung
    let cur = window.current_rbac_profile || {};
    let assignedSubjs = (Array.isArray(cur.assigned_subjects) ? cur.assigned_subjects : [])
        .map(s => String(s || '').trim().toLowerCase())
        .filter(Boolean);
    if (assignedSubjs.length === 0 || assignedSubjs.includes('all') || !normSubj) return true;
    return assignedSubjs.includes(normSubj);
};

// Trả về danh sách lớp được phép chọn cho 1 học phần (dùng cho Form Tạo & Sửa Phòng thi)
window.filter_classes_by_rbac_subject = function(classList = [], subjectKey = '') {
    if (!Array.isArray(classList)) return [];
    let roleLow = String(window.current_user_role || window.current_rbac_profile?.role || '').trim().toLowerCase();
    if (roleLow === 'admin' || roleLow === 'all') return classList;

    return classList.filter(item => {
        let code = typeof item === 'string'
            ? item
            : (item?.class_code || item?.code || item?.lop || item?.name || '');
        return window.is_class_subject_in_scope(code, subjectKey);
    });
};

// Từ Lớp học & Ma trận Lớp × Học phần -> xác định phạm vi Phòng thi được phép quản lý
window.is_exam_room_in_scope = function(room) {
    if (!room) return true;
    let roleLow = String(window.current_user_role || window.current_rbac_profile?.role || '').trim().toLowerCase();
    if (roleLow === 'admin' || roleLow === 'all') return true;

    let cur = window.current_rbac_profile || {};
    let myId = String(cur.student_id || window.current_student_id || '').trim().toLowerCase();

    // 1. Phòng thi do chính giảng viên này tạo luôn thuộc phạm vi quản lý
    let creatorId = String(
        room.created_by || room.teacher_id || room.owner_id || room.creator_id || ''
    ).trim().toLowerCase();
    if (myId && creatorId && myId === creatorId) return true;

    let assignedClasses = window.get_assigned_classes();
    let assignedSubjs = (Array.isArray(cur.assigned_subjects) ? cur.assigned_subjects : [])
        .map(s => String(s || '').trim().toLowerCase())
        .filter(Boolean);

    let hasAllClasses = assignedClasses.includes('ALL');
    let hasAllSubjs = assignedSubjs.includes('all');

    let rawRoomClasses = room.class_code ?? room.target_class ?? room.allowed_classes ?? room.class_codes ?? room.classes ?? room.lop ?? '';
    let roomClasses = [];
    if (Array.isArray(rawRoomClasses)) {
        roomClasses = rawRoomClasses.map(c => String(c || '').trim().toUpperCase()).filter(Boolean);
    } else if (typeof rawRoomClasses === 'string' && rawRoomClasses.trim()) {
        roomClasses = rawRoomClasses.split(/[,;|]+/).map(c => c.trim().toUpperCase()).filter(Boolean);
    }

    let roomSubj = String(
        room.subject_key || room.subject || room.subject_code || room.mon_hoc || ''
    ).trim().toLowerCase();

    let isOpenAllClasses = roomClasses.length === 0 || roomClasses.includes('ALL') || roomClasses.includes('TẤT CẢ');
    let subjMatched = hasAllSubjs ? true : (roomSubj ? assignedSubjs.includes(roomSubj) : true);

    // Phòng thi gắn lớp cụ thể: kiểm tra từng cặp (Lớp, Học phần) theo Mức 2 -> fallback Mức 1
    if (!isOpenAllClasses) {
        return roomClasses.some(c => window.is_class_subject_in_scope(c, roomSubj));
    }

    // Phòng thi không gắn lớp cụ thể: hiện khi có ALL lớp hoặc khớp Học phần phụ trách
    return hasAllClasses || (roomSubj !== '' && subjMatched);
};

window.can_manage_exam_room = function(room = null, permKey = 'exam_monitor_live_radar', silent = false) {
    if (!window.has_permission(permKey, null, silent)) return false;
    if (!room) return true;

    if (window.is_exam_room_in_scope(room)) return true;

    if (!silent && typeof window.show_toast === 'function') {
        window.show_toast("⛔ Phòng thi này không thuộc lớp học / học phần bạn phụ trách!", true);
    }
    return false;
};

window.filter_exam_rooms_by_rbac = function(rooms = []) {
    if (!Array.isArray(rooms)) return [];
    return rooms.filter(r => window.is_exam_room_in_scope(r));
};

// 5. MỞ GIAO DIỆN TRUNG TÂM PHÂN QUYỀN (RBAC STUDIO V3)
window.open_rbac_permission_studio = async function() {
    if (!window.has_permission('sys_manage_rbac')) return;

    window.load_rbac_role_templates();
    await window.sync_rbac_role_templates_from_cloud();

    let modalId = 'rbac_permission_studio_modal';
    let old = document.getElementById(modalId);
    if (old) old.remove();

    let html = `
    <style>
        #${modalId}, #${modalId} * {
            scrollbar-width: none !important;
            -ms-overflow-style: none !important;
            -webkit-overflow-scrolling: touch !important;
        }
        #${modalId}::-webkit-scrollbar, #${modalId} *::-webkit-scrollbar {
            display: none !important;
            width: 0 !important;
            height: 0 !important;
        }
        #rbac_users_list_box, #rbac_detail_editor_box, #rbac_role_templates_list_box, #rbac_role_template_editor_box, .rbac-subj-grid {
            min-height: 0 !important;
            overscroll-behavior-y: contain !important;
            touch-action: pan-y !important;
        }
        .rbac-user-row, .rbac-user-row *, .rbac-perm-compact-card, .rbac-perm-compact-card *, .rbac-subj-pill, .rbac-subj-pill * {
            touch-action: pan-y manipulation !important;
        }
        @media (max-width: 991.98px) {
            #rbac_view_users_container:not(.d-none), #rbac_view_roles_container:not(.d-none) {
                height: auto !important;
                display: block !important;
                max-width: 100% !important;
                overflow-x: hidden !important;
                padding-bottom: 24px !important;
            }
            #rbac_view_roles_container > .row,
            #rbac_view_users_container > .row {
                height: auto !important;
            }
            #rbac_view_roles_container [class*="col-"],
            #rbac_view_users_container [class*="col-"] {
                min-width: 0 !important;
                max-width: 100% !important;
            }
            #rbac_users_list_box {
                max-height: 30dvh !important;
                overscroll-behavior-y: auto !important;
            }
            #rbac_role_templates_list_box {
                max-height: 26dvh !important;
                overflow-y: auto !important;
                overscroll-behavior-y: auto !important;
            }
            #rbac_detail_editor_box, #rbac_role_template_editor_box, .rbac-subj-grid {
                max-height: none !important;
                overflow-y: visible !important;
                overflow-x: hidden !important;
                overscroll-behavior-y: auto !important;
                width: 100% !important;
                max-width: 100% !important;
            }
            .rbac-perm-grid {
                grid-template-columns: minmax(0, 1fr) !important;
            }
            #rbac_role_template_editor_box .text-nowrap,
            #rbac_detail_editor_box .text-nowrap {
                white-space: normal !important;
            }
            #rbac_role_template_editor_box .d-flex,
            #rbac_detail_editor_box .d-flex {
                min-width: 0 !important;
                max-width: 100% !important;
            }
        }
        .rbac-card {
            background: #181b1f;
            border: 1px solid #2b3035;
            border-radius: 12px;
            padding: 10px 12px;
        }
        .rbac-mode-btn {
            border-radius: 8px;
            padding: 5px 12px;
            font-size: 0.78rem;
            font-weight: 700;
            border: 1px solid #2b3035;
            background: #121417;
            color: #94a3b8;
            cursor: pointer;
            transition: 0.15s;
            white-space: nowrap;
        }
        .rbac-mode-btn.active {
            background: #38bdf8;
            color: #0f172a;
            border-color: #38bdf8;
        }
        .rbac-input-sm {
            background: #101214 !important;
            border: 1px solid #2b3035 !important;
            color: #f8fafc !important;
            border-radius: 8px !important;
            font-size: 0.8rem !important;
            font-weight: 600 !important;
            padding: 5px 9px !important;
            height: 32px !important;
        }
        .rbac-input-sm:focus {
            border-color: #38bdf8 !important;
            box-shadow: none !important;
        }
        .rbac-user-row {
            background: #121417;
            border: 1px solid #24292e;
            border-radius: 9px;
            padding: 7px 10px;
            margin-bottom: 6px;
            cursor: pointer;
            transition: 0.15s;
        }
        .rbac-user-row:hover {
            border-color: #475569;
            background: #1a1d22;
        }
        .rbac-user-row.active {
            border-color: #38bdf8;
            background: rgba(56, 189, 248, 0.1);
        }
        .rbac-perm-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(min(255px, 100%), 1fr));
            gap: 6px;
            width: 100%;
            max-width: 100%;
        }
        .rbac-perm-compact-card {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            width: 100%;
            max-width: 100%;
            min-width: 0;
            box-sizing: border-box;
            padding: 7px 10px;
            border-radius: 8px;
            background: #101214;
            border: 1px solid #22262b;
            transition: 0.15s;
        }
        .rbac-perm-compact-card > div:not(.form-check):not(.form-switch),
        .rbac-perm-compact-card > span:not(.badge),
        .rbac-perm-compact-card > label:not(.form-check-label) {
            flex: 1 1 auto;
            min-width: 0;
            white-space: normal !important;
            overflow-wrap: break-word;
            word-break: break-word;
        }
        .rbac-perm-compact-card > div:not(.form-check):not(.form-switch) * {
            white-space: normal !important;
            overflow-wrap: break-word;
        }
        #rbac_role_template_editor_box .form-switch,
        #rbac_detail_editor_box .form-switch {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: flex-end !important;
            gap: 8px !important;
            margin: 0 !important;
            padding: 0 !important;
            min-height: 0 !important;
            max-width: 100% !important;
            flex: 0 1 auto !important;
        }
        #rbac_role_template_editor_box .form-switch .form-check-input,
        #rbac_detail_editor_box .form-switch .form-check-input,
        .rbac-perm-compact-card > .form-check-input {
            margin: 0 !important;
            float: none !important;
            flex-shrink: 0 !important;
            width: 2.25rem !important;
            height: 1.15rem !important;
            cursor: pointer;
        }
        .rbac-perm-compact-card:hover {
            border-color: #38bdf8;
        }
        .rbac-perm-compact-card.is-overridden {
            border-color: rgba(245, 158, 11, 0.55);
            background: rgba(245, 158, 11, 0.06);
        }
        .rbac-subj-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
            gap: 5px;
            max-height: 115px;
            overflow-y: auto;
        }
        .rbac-subj-pill {
            display: flex;
            align-items: center;
            gap: 6px;
            padding: 4px 8px;
            border-radius: 7px;
            background: #101214;
            border: 1px solid #262b31;
            color: #cbd5e1;
            font-size: 0.74rem;
            font-weight: 600;
            cursor: pointer;
            user-select: none;
            overflow: hidden;
        }
        .rbac-subj-pill input:checked + span {
            color: #38bdf8;
            font-weight: 700;
        }
    </style>

    <div id="${modalId}" class="position-fixed top-0 start-0 w-100 h-100 d-flex flex-column animate__animated animate__fadeInUp" style="background: #212529; z-index: 9999999; height: 100dvh; max-height: 100dvh; overflow: hidden;">
        
        <div class="d-flex justify-content-between align-items-center py-2 px-3 border-bottom border-secondary bg-dark flex-shrink-0 flex-wrap gap-2" style="margin-left: -0.5px; margin-right: -0.5px;">
            <button type="button" class="btn btn-sm text-light fw-bold d-flex align-items-center p-1 shadow-none bg-transparent border-0" onclick="document.getElementById('${modalId}').remove()">
                <i class="bi bi-chevron-left fs-5"></i><span class="ms-1">Thoát</span>
            </button>

            <div class="d-flex align-items-center gap-1 bg-black bg-opacity-50 p-1 rounded-3 border border-secondary border-opacity-50">
                <button type="button" id="btn_rbac_mode_roles" class="rbac-mode-btn active" onclick="window.switch_rbac_studio_mode('roles')">
                    <i class="bi bi-sliders2-vertical me-1"></i> 1. Quyền theo Vai trò
                </button>
                <button type="button" id="btn_rbac_mode_users" class="rbac-mode-btn" onclick="window.switch_rbac_studio_mode('users')">
                    <i class="bi bi-person-gear me-1"></i> 2. Tinh chỉnh từng Người (<span id="hdr_cnt_users">0</span>)
                </button>
            </div>

            <button type="button" id="btn_rbac_top_bulk_excel" class="btn btn-sm btn-outline-info fw-bold rounded-pill px-3 py-1 d-none" style="font-size: 0.76rem;" onclick="window.open_rbac_bulk_import_modal()">
                <i class="bi bi-file-earmark-spreadsheet-fill me-1"></i> Nhập lô Excel
            </button>
        </div>

        <div class="flex-grow-1 overflow-auto p-2" style="min-height: 0;">
            
            <!-- MÀN HÌNH 1: CẤU HÌNH ROLE GỐC -->
            <div id="rbac_view_roles_container" class="h-100 mx-auto" style="max-width: 1380px;">
                <div class="row g-2 h-100">
                    <div class="col-12 col-lg-4 d-flex flex-column">
                        <div class="rbac-card d-flex flex-column flex-grow-1">
                            <div class="d-flex justify-content-between align-items-center pb-2 mb-2 border-bottom border-secondary border-opacity-25">
                                <span class="fw-bold text-warning small text-uppercase"><i class="bi bi-layers-fill me-1"></i> Danh mục Role hệ thống</span>
                                <button class="btn btn-sm btn-info fw-bold text-dark py-0 px-2" style="font-size: 0.74rem;" onclick="window.prompt_create_new_role_template()">
                                    <i class="bi bi-plus-lg"></i> Thêm Role mới
                                </button>
                            </div>
                            <div class="small text-white-50 mb-2" style="font-size: 0.73rem;">
                                💡 Chọn một Role bên dưới để thiết lập <b>khung quyền cơ bản</b>. Toàn bộ tài khoản thuộc Role đó sẽ tự động áp dụng theo khung này.
                            </div>
                            <div id="rbac_role_templates_list_box" class="flex-grow-1 overflow-auto"></div>
                        </div>
                    </div>

                    <div class="col-12 col-lg-8 d-flex flex-column">
                        <div id="rbac_role_template_editor_box" class="rbac-card flex-grow-1 overflow-auto" style="max-height: 81dvh;"></div>
                    </div>
                </div>
            </div>

            <!-- MÀN HÌNH 2: TINH CHỈNH CÁ NHÂN -->
            <div id="rbac_view_users_container" class="h-100 mx-auto d-none flex-column gap-2" style="max-width: 1380px;">
                
                <div class="rbac-card py-2 px-2 flex-shrink-0">
                    <div class="row g-1 align-items-center">
                        <div class="col-6 col-md-2">
                            <select id="rbac_filter_role_select" class="form-select rbac-input-sm text-warning" onchange="window.on_change_tier1_role_filter()">
                                <option value="all">⚡ Tất cả Role (0)</option>
                            </select>
                        </div>
                        <div class="col-6 col-md-2">
                            <select id="rbac_filter_dept_select" class="form-select rbac-input-sm text-info" onchange="window.render_rbac_user_list()">
                                <option value="all">🏢 Tất cả Lớp/Đơn vị</option>
                            </select>
                        </div>
                        <div class="col-6 col-md-2">
                            <select id="rbac_filter_status_select" class="form-select rbac-input-sm" onchange="window.render_rbac_user_list()">
                                <option value="all">🟢 Mọi trạng thái</option>
                                <option value="custom_only">✨ Có quyền riêng</option>
                                <option value="locked">🔒 Đang bị khóa</option>
                            </select>
                        </div>
                        <div class="col-6 col-md-4">
                            <div class="position-relative">
                                <input type="text" id="rbac_search_input" class="form-control rbac-input-sm ps-4" placeholder="Tìm nhanh Mã ID, Họ tên, Lớp, Ngành..." oninput="window.render_rbac_user_list()">
                                <i class="bi bi-search position-absolute top-50 start-0 translate-middle-y ms-2 text-white-50" style="font-size: 0.75rem;"></i>
                            </div>
                        </div>
                        <div class="col-12 col-md-2 text-end">
                            <button class="btn btn-info fw-bold text-dark w-100 py-1 rounded-2" style="font-size: 0.78rem; height: 32px;" onclick="window.create_new_rbac_user_draft()">
                                <i class="bi bi-person-plus-fill me-1"></i> Thêm Tài Khoản
                            </button>
                        </div>
                    </div>
                </div>

                <div class="row g-2 flex-grow-1" style="min-height: 0;">
                    <div class="col-12 col-lg-4 d-flex flex-column" style="min-height: 0;">
                        <div class="rbac-card d-flex flex-column flex-grow-1 p-2" style="min-height: 0;">
                            <div id="rbac_users_list_box" class="flex-grow-1 overflow-auto" style="max-height: 71dvh;">
                                <div class="text-center text-white-50 py-5 small">⏳ Đang tải danh sách tài khoản...</div>
                            </div>
                        </div>
                    </div>

                    <div class="col-12 col-lg-8 d-flex flex-column" style="min-height: 0;">
                        <div id="rbac_detail_editor_box" class="rbac-card flex-grow-1 overflow-auto p-2 px-3" style="max-height: 71dvh;"></div>
                    </div>
                </div>

            </div>

        </div>

        <div class="border-top border-secondary bg-dark flex-shrink-0 d-flex w-100 mt-auto" style="margin-left: -0.5px; margin-right: -0.5px;">
            <button type="button" class="btn fw-bold py-2 flex-grow-1 d-flex justify-content-center align-items-center text-white-50 bg-transparent border-0 border-end border-secondary" style="border-radius: 0; font-size: 0.85rem;" onclick="document.getElementById('${modalId}').remove()">
                <i class="bi bi-x-lg me-2"></i><span>ĐÓNG</span>
            </button>
            <button type="button" class="btn fw-bold py-2 flex-grow-1 d-flex justify-content-center align-items-center text-warning bg-transparent border-0 border-end border-secondary" style="border-radius: 0; font-size: 0.85rem;" onclick="window.load_rbac_users_from_db()">
                <i class="bi bi-arrow-clockwise me-2"></i><span>LÀM MỚI</span>
            </button>
            <button type="button" id="btn_rbac_primary_save" class="btn fw-bold py-2 flex-grow-1 d-flex justify-content-center align-items-center text-info bg-transparent border-0" style="border-radius: 0; font-size: 0.85rem;" onclick="window.handle_rbac_footer_save()">
                <i class="bi bi-layers-fill me-2"></i><span>LƯU QUYỀN GỐC CHO ROLE &amp; ÁP DỤNG ĐỒNG BỘ</span>
            </button>
        </div>

    </div>`;

    document.body.insertAdjacentHTML('beforeend', html);

    const roleListEl = document.getElementById('rbac_role_templates_list_box');
    if (roleListEl) {
        roleListEl.addEventListener('click', (e) => {
            if (window.innerWidth >= 992) return;
            if (e.target.closest('button')) return;
            if (!e.target.closest('.rbac-user-row, [onclick]')) return;
            setTimeout(() => {
                document.getElementById('rbac_role_template_editor_box')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 80);
        });
    }

    await window.load_rbac_users_from_db();
    window.switch_rbac_studio_mode('roles');
};

window.switch_rbac_studio_mode = function(mode) {
    window._rbacStudioMode = mode;
    document.getElementById('btn_rbac_mode_roles')?.classList.toggle('active', mode === 'roles');
    document.getElementById('btn_rbac_mode_users')?.classList.toggle('active', mode === 'users');

    let rolesView = document.getElementById('rbac_view_roles_container');
    let usersView = document.getElementById('rbac_view_users_container');
    let bulkBtn = document.getElementById('btn_rbac_top_bulk_excel');
    let saveBtn = document.getElementById('btn_rbac_primary_save');

    if (mode === 'roles') {
        if (rolesView) {
            rolesView.classList.remove('d-none');
            rolesView.style.display = 'block';
        }
        if (usersView) {
            usersView.classList.remove('d-flex');
            usersView.classList.add('d-none');
            usersView.style.display = 'none';
        }
        if (bulkBtn) bulkBtn.classList.add('d-none');
        if (saveBtn) saveBtn.innerHTML = `<i class="bi bi-layers-fill me-2"></i><span>LƯU QUYỀN GỐC CHO ROLE &amp; ÁP DỤNG ĐỒNG BỘ</span>`;
        window.render_rbac_role_templates_list();
        window.render_rbac_role_template_editor(window._rbacSelectedRoleKey || 'teacher');
    } else {
        if (rolesView) {
            rolesView.classList.add('d-none');
            rolesView.style.display = 'none';
        }
        if (usersView) {
            usersView.classList.remove('d-none');
            usersView.classList.add('d-flex');
            usersView.style.display = 'flex';
        }
        if (bulkBtn) bulkBtn.classList.remove('d-none');
        if (saveBtn) saveBtn.innerHTML = `<i class="bi bi-floppy-fill me-2"></i><span>LƯU PHÂN QUYỀN CÁ NHÂN VÀO BẢNG USERS</span>`;
        window.populate_tier_filter_dropdowns();
        window.render_rbac_user_list();
        window.render_rbac_detail_editor();
    }
};

window.handle_rbac_footer_save = function() {
    if (window._rbacStudioMode === 'roles') {
        window.save_current_role_template();
    } else {
        window.save_current_rbac_user();
    }
};

// =========================================================================
// PHẦN A: QUẢN LÝ QUYỀN GỐC CHO ROLE (ROLE TEMPLATES) & TẠO ROLE MỚI
// =========================================================================
window.render_rbac_role_templates_list = function() {
    let box = document.getElementById('rbac_role_templates_list_box');
    if (!box) return;

    let rolesObj = window.RBAC_ROLE_PRESETS || {};
    let keys = Object.keys(rolesObj);

    box.innerHTML = keys.map(rKey => {
        let r = rolesObj[rKey];
        let countUsers = (window._rbacUsersCache || []).filter(u => u.role === rKey).length;
        let isActive = (window._rbacSelectedRoleKey === rKey) ? 'active' : '';
        let isStudentTpl = (rKey === 'k12' || rKey === 'medical' || r.groupType === 'student');
        let applicableKeys = Object.entries(window.RBAC_PERMISSION_DEFINITIONS || {})
            .filter(([gKey]) => isStudentTpl ? gKey === 'student_group' : gKey !== 'student_group')
            .flatMap(([, grp]) => (grp.items || []).map(it => it.key));
        let totalPerms = applicableKeys.length;
        let enabledCount = applicableKeys.filter(k => Boolean(r.permissions?.[k])).length;

        return `
        <div class="rbac-user-row ${isActive}" onclick="window.render_rbac_role_template_editor('${window._rbacEsc(rKey)}')">
            <div class="d-flex justify-content-between align-items-center">
                <span class="badge ${window._rbacEsc(r.badgeClass || 'bg-info text-dark')} fw-bold" style="font-size: 0.75rem;">${window._rbacEsc(r.label)}</span>
                <span class="text-white-50 small font-monospace" style="font-size: 0.72rem;">Mã: <b>${window._rbacEsc(rKey)}</b></span>
            </div>
            <div class="d-flex justify-content-between align-items-center mt-1 small" style="font-size: 0.73rem;">
                <span class="text-info"><i class="bi bi-people-fill me-1"></i><b>${countUsers}</b> tài khoản đang dùng</span>
                <span class="text-warning"><i class="bi bi-check2-circle me-1"></i>Bật <b>${enabledCount}/${totalPerms}</b> quyền</span>
            </div>
        </div>`;
    }).join('');
};

window.render_rbac_role_template_editor = function(roleKey) {
    window._rbacSelectedRoleKey = roleKey;
    window.render_rbac_role_templates_list();

    let box = document.getElementById('rbac_role_template_editor_box');
    let roleData = window.RBAC_ROLE_PRESETS[roleKey];
    if (!box || !roleData) return;

    let isCoreRole = (window.CORE_RBAC_ROLE_KEYS || []).includes(roleKey);
    let perms = roleData.permissions || {};
    let isStudentRole = (roleKey === 'k12' || roleKey === 'medical' || roleData.groupType === 'student');

    const buildRoleGroupHtml = (groupKey) => {
        let grp = window.RBAC_PERMISSION_DEFINITIONS[groupKey];
        if (!grp) return '';
        if (isStudentRole && groupKey !== 'student_group') return '';
        if (!isStudentRole && groupKey === 'student_group') return '';

        let cardsHtml = grp.items.map(item => {
            let checked = Boolean(perms[item.key]);
            return `
            <div class="rbac-perm-compact-card" title="${window._rbacEsc(item.desc)}">
                <div class="text-truncate pe-2">
                    <div class="fw-bold text-white text-truncate" style="font-size: 0.78rem;">
                        <i class="bi ${window._rbacEsc(item.icon)} me-1"></i>${window._rbacEsc(item.title)}
                    </div>
                    <div class="text-white-50 text-truncate" style="font-size: 0.67rem;">${window._rbacEsc(item.desc)}</div>
                </div>
                <div class="form-check form-switch m-0 flex-shrink-0">
                    <input class="form-check-input role-tpl-perm-switch" type="checkbox" data-group="${groupKey}" data-perm-key="${item.key}" style="width: 36px; height: 18px; cursor: pointer;" ${checked ? 'checked' : ''}>
                </div>
            </div>`;
        }).join('');

        return `
        <div class="mb-2 p-2 rounded-3" style="background: #121417; border: 1px solid #262b31;">
            <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="fw-bold ${grp.colorClass} small text-uppercase" style="font-size: 0.75rem;">${grp.title}</span>
                <div class="d-flex gap-1">
                    <button type="button" class="btn btn-sm py-0 px-2 btn-outline-info fw-bold" style="font-size: 0.65rem;" onclick="document.querySelectorAll('.role-tpl-perm-switch[data-group=\\'${groupKey}\\']').forEach(el=>el.checked=true)">Bật hết</button>
                    <button type="button" class="btn btn-sm py-0 px-2 btn-outline-secondary fw-bold" style="font-size: 0.65rem;" onclick="document.querySelectorAll('.role-tpl-perm-switch[data-group=\\'${groupKey}\\']').forEach(el=>el.checked=false)">Tắt hết</button>
                </div>
            </div>
            <div class="rbac-perm-grid">${cardsHtml}</div>
        </div>`;
    };

    box.innerHTML = `
        <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 pb-2 mb-2 border-bottom border-secondary">
            <div class="d-flex align-items-center gap-2">
                <span class="badge ${window._rbacEsc(roleData.badgeClass || 'bg-info text-dark')} fs-6">${window._rbacEsc(roleData.label)}</span>
                <span class="text-white-50 small">(Mã Role: <code>${window._rbacEsc(roleKey)}</code>)</span>
            </div>
            <div class="d-flex gap-2">
                ${!isCoreRole ? `<button class="btn btn-sm btn-outline-danger fw-bold py-1 px-2" style="font-size: 0.74rem;" onclick="window.delete_custom_role_template('${window._rbacEsc(roleKey)}')"><i class="bi bi-trash3 me-1"></i>Xóa Role này</button>` : ''}
                <button class="btn btn-sm btn-info fw-bold text-dark py-1 px-3" style="font-size: 0.76rem;" onclick="window.save_current_role_template()">
                    <i class="bi bi-check2-circle me-1"></i> Lưu Khung Quyền Role "${window._rbacEsc(roleKey)}"
                </button>
            </div>
        </div>

        <div class="row g-2 mb-2">
            <div class="col-6 col-md-5">
                <label class="text-white-50 small fw-bold" style="font-size: 0.7rem;">Tên hiển thị của Role</label>
                <input type="text" id="tpl_role_label" class="form-control rbac-input-sm" value="${window._rbacEsc(roleData.label)}">
            </div>
            <div class="col-6 col-md-4">
                <label class="text-white-50 small fw-bold" style="font-size: 0.7rem;">Nhóm giao diện quyền</label>
                <select id="tpl_role_group_type" class="form-select rbac-input-sm text-warning" onchange="window.RBAC_ROLE_PRESETS['${window._rbacEsc(roleKey)}'].groupType = this.value; window.render_rbac_role_template_editor('${window._rbacEsc(roleKey)}')">
                    <option value="staff" ${roleData.groupType !== 'student' ? 'selected' : ''}>👨‍🏫 Nhóm Cán bộ / Giảng viên / Coi thi</option>
                    <option value="student" ${roleData.groupType === 'student' ? 'selected' : ''}>🎓 Nhóm Sinh viên / Học viên</option>
                </select>
            </div>
            <div class="col-12 col-md-3">
                <label class="text-white-50 small fw-bold" style="font-size: 0.7rem;">Màu huy hiệu (Badge)</label>
                <select id="tpl_role_badge" class="form-select rbac-input-sm">
                    <option value="bg-danger text-white" ${roleData.badgeClass?.includes('bg-danger') ? 'selected' : ''}>Đỏ (Quản trị)</option>
                    <option value="bg-info text-dark" ${roleData.badgeClass?.includes('bg-info') ? 'selected' : ''}>Xanh dương (Giảng viên)</option>
                    <option value="bg-warning text-dark" ${roleData.badgeClass?.includes('bg-warning') ? 'selected' : ''}>Vàng (Coi thi / Giáo vụ)</option>
                    <option value="bg-primary text-white" ${roleData.badgeClass?.includes('bg-primary') ? 'selected' : ''}>Xanh đậm (Trưởng BM)</option>
                    <option value="bg-success text-white" ${roleData.badgeClass?.includes('bg-success') ? 'selected' : ''}>Xanh lá (Sinh viên)</option>
                </select>
            </div>
        </div>

        ${buildRoleGroupHtml('ktyh_group')}
        ${buildRoleGroupHtml('bank_group')}
        ${buildRoleGroupHtml('exam_group')}
        ${buildRoleGroupHtml('system_group')}
        ${buildRoleGroupHtml('student_group')}
    `;
};

window.save_current_role_template = async function() {
    let roleKey = window._rbacSelectedRoleKey;
    if (!roleKey || !window.RBAC_ROLE_PRESETS[roleKey]) return;

    let r = window.RBAC_ROLE_PRESETS[roleKey];
    r.label = document.getElementById('tpl_role_label')?.value?.trim() || r.label;
    r.groupType = document.getElementById('tpl_role_group_type')?.value || r.groupType;
    r.badgeClass = document.getElementById('tpl_role_badge')?.value || r.badgeClass;

    let isAdminTpl = window.is_rbac_admin_role(roleKey);
    let isStudentTpl = !isAdminTpl && (roleKey === 'k12' || roleKey === 'medical' || r.groupType === 'student');
    if (!isStudentTpl && window.RBAC_PERMISSION_DEFINITIONS?.student_group?.items) {
        window.RBAC_PERMISSION_DEFINITIONS.student_group.items.forEach(it => {
            r.permissions[it.key] = false;
        });
    }
    document.querySelectorAll('.role-tpl-perm-switch').forEach(sw => {
        r.permissions[sw.getAttribute('data-perm-key')] = sw.checked;
    });
    r.legacyPermText = isStudentTpl ? '' : window.compute_legacy_perm_string(roleKey, r.permissions);

    window.save_rbac_role_templates_to_storage();

    const clientDb = typeof db !== 'undefined' ? db : window._supabase;
    if (clientDb) {
        try {
            await clientDb.from('rbac_role_templates').upsert({
                role_key: roleKey,
                label: r.label,
                badge_class: r.badgeClass,
                group_type: r.groupType,
                legacy_perm_text: r.legacyPermText,
                permissions: r.permissions,
                updated_at: new Date().toISOString()
            }, { onConflict: 'role_key' });
        } catch (tplErr) {
            console.warn('Lưu rbac_role_templates lên Cloud:', tplErr.message);
        }
    }

    let usersOfRole = (window._rbacUsersCache || []).filter(u => u.role === roleKey);
    let affectedCount = usersOfRole.length;
    let existingMap = {};

    if (clientDb && usersOfRole.length > 0) {
        let ids = usersOfRole.map(u => u.student_id).filter(Boolean);
        for (let i = 0; i < ids.length; i += 200) {
            let chunk = ids.slice(i, i + 200);
            try {
                let { data: exRows } = await clientDb
                    .from('users')
                    .select('student_id, permissions, rbac_config')
                    .in('student_id', chunk);
                (exRows || []).forEach(row => { existingMap[row.student_id] = row; });
            } catch (readErr) {
                console.warn('Không đọc được rbac_config hiện có trước khi đồng bộ:', readErr.message);
            }
        }
    }

    usersOfRole.forEach(u => {
        let updatedOverrides = {};
        Object.keys(u.overrides || {}).forEach(k => {
            if (Boolean(u.overrides[k]) !== Boolean(r.permissions[k])) {
                updatedOverrides[k] = Boolean(u.overrides[k]);
            }
        });
        u.overrides = updatedOverrides;
        u.hasCustomOverrides = Object.keys(updatedOverrides).length > 0;
        u.permissions = Object.assign({}, r.permissions, updatedOverrides);

        let exRow = existingMap[u.student_id];
        if (isStudentTpl) {
            if (exRow && typeof exRow.permissions === 'string') {
                u.permissions_text = exRow.permissions;
            }
        } else {
            u.permissions_text = window.compute_legacy_perm_string(roleKey, u.permissions);
        }
    });

    let failCount = 0;
    try {
        if (clientDb && usersOfRole.length > 0) {
            for (let i = 0; i < usersOfRole.length; i += 25) {
                let batch = usersOfRole.slice(i, i + 25);
                let results = await Promise.all(batch.map(u => {
                    let exCfg = (existingMap[u.student_id]?.rbac_config && typeof existingMap[u.student_id].rbac_config === 'object')
                        ? existingMap[u.student_id].rbac_config
                        : (u._raw_rbac_config && typeof u._raw_rbac_config === 'object' ? u._raw_rbac_config : {});
                    let newCfg = {
                        ...exCfg,
                        role: u.role,
                        status: u.status || exCfg.status || 'active',
                        assigned_subjects: Array.isArray(u.assigned_subjects) ? u.assigned_subjects : (exCfg.assigned_subjects || []),
                        assigned_classes: Array.isArray(u.assigned_classes) ? u.assigned_classes : (exCfg.assigned_classes || []),
                        class_subject_matrix: u.class_subject_matrix || exCfg.class_subject_matrix || {},
                        overrides: u.overrides || {},
                        permissions: u.permissions || {},
                        updated_at: new Date().toISOString()
                    };
                    u._raw_rbac_config = newCfg;
                    // Sinh viên: TUYỆT ĐỐI không chạm cột permissions để bảo toàn <môn>_view
                    let updatePayload = isStudentTpl
                        ? { rbac_config: newCfg }
                        : { permissions: u.permissions_text || '', rbac_config: newCfg };
                    return clientDb.from('users').update(updatePayload).eq('student_id', u.student_id);
                }));
                results.forEach(res => { if (res && res.error) failCount++; });
            }
        }
    } catch (syncErr) {
        console.warn("Lỗi đồng bộ Role lên Supabase:", syncErr.message);
        failCount++;
    }

    if (window._rbacSelectedUser && window._rbacSelectedUser.role === roleKey) {
        let found = window._rbacUsersCache.find(u => u.student_id === window._rbacSelectedUser.student_id);
        if (found) window._rbacSelectedUser = JSON.parse(JSON.stringify(found));
    }

    window.render_rbac_role_templates_list();
    if (failCount === 0) {
        window.show_toast(`✅ Đã lưu chuẩn Role "${r.label}" lên Supabase cho ${affectedCount} tài khoản!`);
    } else {
        window.show_toast(`⚠️ Đã lưu Role "${r.label}", nhưng có ${failCount} lô/tài khoản lỗi đồng bộ!`, true);
    }
};

window.prompt_create_new_role_template = async function() {
    let rawCode = prompt("Nhập mã Role mới viết liền không dấu (VD: truong_bm, giao_vu, co_van):", "truong_bm");
    if (!rawCode) return;
    let roleKey = rawCode.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    if (window.RBAC_ROLE_PRESETS[roleKey]) {
        return window.show_toast("⚠️ Mã Role này đã tồn tại!", true);
    }
    let roleLabel = prompt("Nhập tên hiển thị cho Role mới:", "🏛️ Trưởng Bộ Môn");
    if (!roleLabel) return;

    let newPreset = {
        roleKey: roleKey,
        label: roleLabel.trim(),
        badgeClass: 'bg-primary text-white',
        groupType: 'staff',
        legacyPermText: 'banks,exams,stats',
        permissions: { ...window.DEFAULT_RBAC_ROLE_TEMPLATES.teacher.permissions }
    };
    window.RBAC_ROLE_PRESETS[roleKey] = newPreset;
    window.save_rbac_role_templates_to_storage();

    try {
        const clientDb = typeof db !== 'undefined' ? db : window._supabase;
        if (clientDb) {
            await clientDb.from('rbac_role_templates').upsert({
                role_key: roleKey,
                label: newPreset.label,
                badge_class: newPreset.badgeClass,
                group_type: newPreset.groupType,
                legacy_perm_text: newPreset.legacyPermText,
                permissions: newPreset.permissions,
                updated_at: new Date().toISOString()
            }, { onConflict: 'role_key' });
        }
    } catch (e) {}

    window.render_rbac_role_template_editor(roleKey);
    window.show_toast(`🎉 Đã tạo Role mới: ${roleLabel} (${roleKey})!`);
};

window.delete_custom_role_template = async function(roleKey) {
    if ((window.CORE_RBAC_ROLE_KEYS || []).includes(roleKey)) return;
    if (!confirm(`Xóa Role "${roleKey}"? Các tài khoản đang giữ Role này sẽ chuyển về Giảng viên.`)) return;

    delete window.RBAC_ROLE_PRESETS[roleKey];
    window.save_rbac_role_templates_to_storage();

    try {
        const clientDb = typeof db !== 'undefined' ? db : window._supabase;
        if (clientDb) {
            await clientDb.from('rbac_role_templates').delete().eq('role_key', roleKey);
        }
    } catch (e) {}

    window.render_rbac_role_template_editor('teacher');
};

// =========================================================================
// PHẦN B: BỘ LỌC TẦNG 1 HÀNG & TINH CHỈNH TỪNG NGƯỜI
// =========================================================================
window.load_rbac_users_from_db = async function() {
    try {
        const clientDb = typeof db !== 'undefined' ? db : window._supabase;
        const SAFE_USER_COLS = 'student_id, full_name, role, class_code, nganh_hoc, khoa_hoc, inventory, status, permissions, assigned_subjects, rbac_config';
        let data = [];
        let from = 0;
        const pageSize = 1000;

        while (true) {
            const { data: chunk, error } = await clientDb
                .from('users')
                .select(SAFE_USER_COLS)
                .order('student_id', { ascending: true })
                .range(from, from + pageSize - 1);
            if (error) throw error;
            if (!chunk || chunk.length === 0) break;
            data = data.concat(chunk);
            if (chunk.length < pageSize) break;
            from += pageSize;
        }

        const rolePriority = { admin: 1, ktyh_dean: 2, ktyh_head: 3, ktyh_academic: 4, ktyh_specialist: 5, timekeeper: 6, teacher: 7, proctor: 8, medical: 9, k12: 10 };
        window._rbacUsersCache = (data || [])
            .map(row => window.normalize_user_row_for_rbac(row))
            .sort((a, b) => {
                let pa = rolePriority[a.role] || 6;
                let pb = rolePriority[b.role] || 6;
                if (pa !== pb) return pa - pb;
                return String(a.student_id).localeCompare(String(b.student_id));
            });

        // Gom danh mục lớp học từ bảng classes (nếu có) + cột class_code trong users
        let clsCountMap = {};
        window._rbacUsersCache.forEach(u => {
            let c = String(u.class_code || '').trim().toUpperCase();
            if (c) clsCountMap[c] = (clsCountMap[c] || 0) + 1;
            (u.assigned_classes || []).forEach(ac => {
                let norm = String(ac || '').trim().toUpperCase();
                if (norm && norm !== 'ALL' && !(norm in clsCountMap)) clsCountMap[norm] = 0;
            });
        });

        try {
            const { data: clsRows } = await clientDb.from('classes').select('*');
            if (Array.isArray(clsRows)) {
                clsRows.forEach(r => {
                    let c = String(r.class_code || r.code || r.name || '').trim().toUpperCase();
                    if (c && !(c in clsCountMap)) clsCountMap[c] = 0;
                });
            }
        } catch (clsErr) {}

        window._rbacClassesCache = Object.keys(clsCountMap)
            .sort()
            .map(code => ({ code, count: clsCountMap[code] }));
    } catch (e) {
        console.error("Lỗi đọc bảng public.users:", e);
        window._rbacUsersCache = [];
        window._rbacClassesCache = [];
    }

    let hdrCnt = document.getElementById('hdr_cnt_users');
    if (hdrCnt) hdrCnt.innerText = window._rbacUsersCache.length;

    window.populate_tier_filter_dropdowns();
    window.render_rbac_user_list();
    if (window._rbacUsersCache.length > 0 && !window._rbacSelectedUser) {
        window.select_rbac_user_for_edit(window._rbacUsersCache[0].student_id);
    }
};

window.populate_tier_filter_dropdowns = function() {
    let list = window._rbacUsersCache || [];
    let roleSelect = document.getElementById('rbac_filter_role_select');
    if (!roleSelect) return;

    let curRoleVal = roleSelect.value || 'all';
    let roleOptsHtml = `<option value="all">⚡ Tất cả Role (${list.length})</option>`;

    Object.keys(window.RBAC_ROLE_PRESETS).forEach(rKey => {
        let cnt = list.filter(u => u.role === rKey).length;
        let rInfo = window.RBAC_ROLE_PRESETS[rKey];
        roleOptsHtml += `<option value="${window._rbacEsc(rKey)}" ${curRoleVal === rKey ? 'selected' : ''}>${window._rbacEsc(rInfo.label)} (${cnt})</option>`;
    });
    roleSelect.innerHTML = roleOptsHtml;
    window.populate_tier2_dept_dropdown();
};

window.on_change_tier1_role_filter = function() {
    window.populate_tier2_dept_dropdown();
    window.render_rbac_user_list();
};

window.populate_tier2_dept_dropdown = function() {
    let list = window._rbacUsersCache || [];
    let roleVal = document.getElementById('rbac_filter_role_select')?.value || 'all';
    let deptSelect = document.getElementById('rbac_filter_dept_select');
    if (!deptSelect) return;

    let subset = roleVal === 'all' ? list : list.filter(u => u.role === roleVal);
    let deptCounts = {};
    subset.forEach(u => {
        let d = (u.class_code || u.nganh_hoc || '').trim();
        if (d) deptCounts[d] = (deptCounts[d] || 0) + 1;
    });

    let sortedDepts = Object.keys(deptCounts).sort();
    let html = `<option value="all">🏢 Tất cả Lớp/Đơn vị (${sortedDepts.length})</option>`;
    sortedDepts.forEach(d => {
        html += `<option value="${window._rbacEsc(d)}">${window._rbacEsc(d)} (${deptCounts[d]})</option>`;
    });
    deptSelect.innerHTML = html;
};

window.render_rbac_user_list = function() {
    let list = window._rbacUsersCache || [];
    let roleFilter = document.getElementById('rbac_filter_role_select')?.value || 'all';
    let deptFilter = document.getElementById('rbac_filter_dept_select')?.value || 'all';
    let statusFilter = document.getElementById('rbac_filter_status_select')?.value || 'all';
    let q = (document.getElementById('rbac_search_input')?.value || '').trim().toLowerCase();

    let filtered = list.filter(u => {
        if (roleFilter !== 'all' && u.role !== roleFilter) return false;
        if (deptFilter !== 'all') {
            let d = (u.class_code || u.nganh_hoc || '').trim();
            if (d !== deptFilter) return false;
        }
        if (statusFilter === 'locked' && u.status !== 'locked') return false;
        if (statusFilter === 'custom_only' && !u.hasCustomOverrides) return false;

        if (q) {
            let hay = `${u.student_id || ''} ${u.full_name || ''} ${u.class_code || ''} ${u.nganh_hoc || ''}`.toLowerCase();
            return hay.includes(q);
        }
        return true;
    });

    let box = document.getElementById('rbac_users_list_box');
    if (!box) return;

    if (filtered.length === 0) {
        box.innerHTML = `<div class="text-center text-white-50 py-4 small">Không có tài khoản nào khớp bộ lọc.</div>`;
        return;
    }

    let filterKey = `${roleFilter}|${deptFilter}|${statusFilter}|${q}`;
    if (window._rbacLastFilterKey !== filterKey) {
        window._rbacLastFilterKey = filterKey;
        window._rbacRenderLimit = 150;
    }
    let currentLimit = Number(window._rbacRenderLimit) || 150;

    let selectedId = window._rbacSelectedUser ? window._rbacSelectedUser.student_id : null;
    if (selectedId) {
        let selIdx = filtered.findIndex(u => u.student_id === selectedId);
        if (selIdx >= currentLimit) {
            currentLimit = Math.min(filtered.length, selIdx + 15);
            window._rbacRenderLimit = currentLimit;
        }
    }

    let displaySlice = filtered.slice(0, currentLimit);
    let remaining = filtered.length - displaySlice.length;

    let footerMoreHtml = remaining > 0 ? `
        <div class="text-center py-2 mt-1 border-top border-secondary border-opacity-50">
            <div class="text-white-50 mb-1" style="font-size: 0.7rem;">
                Đang hiển thị <strong class="text-info">${displaySlice.length}</strong> / <strong>${filtered.length}</strong> tài khoản (đang ẩn ${remaining})
            </div>
            <div class="d-flex justify-content-center gap-2">
                <button type="button" class="btn btn-sm btn-outline-info py-0 px-2 fw-bold" style="font-size: 0.68rem;" onclick="window._rbacRenderLimit = ${(currentLimit + 150)}; window.render_rbac_user_list();">
                    Xem thêm ${Math.min(150, remaining)}
                </button>
                <button type="button" class="btn btn-sm btn-outline-warning py-0 px-2 fw-bold" style="font-size: 0.68rem;" onclick="window._rbacRenderLimit = ${filtered.length}; window.render_rbac_user_list();">
                    Hiện tất cả (${filtered.length})
                </button>
            </div>
        </div>` : `
        <div class="text-center text-white-50 py-1 mt-1" style="font-size: 0.66rem;">
            Đã hiển thị đủ ${filtered.length} tài khoản
        </div>`;

    box.innerHTML = displaySlice.map(u => {
        let preset = window.RBAC_ROLE_PRESETS[u.role] || window.RBAC_ROLE_PRESETS.k12;
        let isLocked = u.status === 'locked';
        let isActiveCard = (u.student_id === selectedId) ? 'active' : '';
        let metaInfo = [u.class_code, u.nganh_hoc].filter(Boolean).join(' • ') || (u.role === 'admin' ? 'Ban Quản Trị' : 'Chưa gán đơn vị');

        let modeBadge = u.hasCustomOverrides
            ? `<span class="badge bg-warning bg-opacity-25 text-warning border border-warning border-opacity-50" style="font-size: 0.62rem;">✨ Tinh chỉnh riêng</span>`
            : `<span class="text-white-50" style="font-size: 0.66rem;">Theo Role gốc</span>`;

        return `
        <div class="rbac-user-row ${isActiveCard}" onclick="window.select_rbac_user_for_edit('${window._rbacEsc(u.student_id)}')">
            <div class="d-flex justify-content-between align-items-center">
                <div class="text-truncate pe-2">
                    <span class="fw-bold text-info" style="font-size: 0.82rem;">${window._rbacEsc(u.student_id)}</span>
                    <span class="text-white fw-bold ms-1" style="font-size: 0.82rem;">— ${window._rbacEsc(u.full_name || 'Chưa có tên')}</span>
                </div>
                <span class="badge ${isLocked ? 'bg-secondary text-light' : window._rbacEsc(preset.badgeClass)} flex-shrink-0" style="font-size: 0.64rem;">
                    ${isLocked ? '🔒 Khóa' : window._rbacEsc(preset.label)}
                </span>
            </div>
            <div class="d-flex justify-content-between align-items-center mt-1" style="font-size: 0.7rem;">
                <span class="text-white-50 text-truncate pe-2"><i class="bi bi-building me-1"></i>${window._rbacEsc(metaInfo)}</span>
                ${modeBadge}
            </div>
        </div>`;
    }).join('') + footerMoreHtml;
};

// 6. HIỂN THỊ BẢNG QUYỀN CHI TIẾT CỦA CÁ NHÂN
window.select_rbac_user_for_edit = function(studentId) {
    let found = (window._rbacUsersCache || []).find(u => u.student_id === studentId);
    if (!found) return;

    window._rbacSelectedUser = JSON.parse(JSON.stringify(found));
    window.render_rbac_user_list();
    window.render_rbac_detail_editor();
};

window.create_new_rbac_user_draft = function() {
    let filterRole = document.getElementById('rbac_filter_role_select')?.value;
    let defaultRole = (filterRole && filterRole !== 'all') ? filterRole : 'teacher';
    let preset = window.RBAC_ROLE_PRESETS[defaultRole] || window.RBAC_ROLE_PRESETS.teacher;
    let isStudentDef = (defaultRole === 'k12' || defaultRole === 'medical' || preset.groupType === 'student');

    let randPwd = (typeof window.generate_random_password === 'function')
        ? window.generate_random_password(8)
        : Math.random().toString(36).slice(-8);

    window._rbacSelectedUser = {
        student_id: '',
        password: randPwd,
        full_name: '',
        role: defaultRole,
        class_code: '',
        nganh_hoc: isStudentDef ? 'KTXN' : 'BM KTXN',
        status: 'active',
        permissions_text: preset.legacyPermText || '',
        assigned_subjects: defaultRole === 'admin' ? ['ALL'] : [],
        assigned_classes: defaultRole === 'admin' ? ['ALL'] : [],
        class_subject_matrix: {},
        overrides: {},
        hasCustomOverrides: false,
        permissions: { ...preset.permissions },
        _isNew: true
    };
    window.render_rbac_detail_editor();
    setTimeout(() => { document.getElementById('edit_rbac_student_id')?.focus(); }, 80);
};

window.toggle_rbac_student_group = function(grpIdx, checked) {
    let box = document.getElementById('rbac_student_subjects_box');
    if (!box) return;
    box.querySelectorAll(`.rbac-stu-subj-chk[data-stu-grp-idx="${grpIdx}"]`).forEach(chk => {
        chk.checked = Boolean(checked);
    });
    window.update_rbac_student_subject_summary(true);
};

window.filter_rbac_student_subjects = function(keyword) {
    let q = String(keyword || '').trim().toLowerCase();
    let box = document.getElementById('rbac_student_subjects_box');
    if (!box) return;
    box.querySelectorAll('.rbac-stu-subj-row').forEach(row => {
        let hay = row.dataset.subjSearch || '';
        row.style.display = (!q || hay.includes(q)) ? '' : 'none';
    });
    box.querySelectorAll('.rbac-stu-grp-block').forEach(grp => {
        let hasVisible = Array.from(grp.querySelectorAll('.rbac-stu-subj-row')).some(r => r.style.display !== 'none');
        grp.style.display = hasVisible ? '' : 'none';
    });
};

window.update_rbac_student_subject_summary = function(markDirty = false) {
    let box = document.getElementById('rbac_student_subjects_box');
    if (!box) return;
    if (markDirty) box.dataset.dirty = '1';
    let tokens = [];
    box.querySelectorAll('.rbac-stu-subj-chk:checked').forEach(chk => {
        let k = String(chk.value || '').trim().toLowerCase();
        if (k) tokens.push(k + '_view');
    });
    tokens = [...new Set(tokens)].sort();
    let countEl = document.getElementById('rbac_stu_subj_count_label');
    if (countEl) {
        countEl.innerHTML = `<i class="bi bi-journal-check me-1"></i>MÔN HỌC ĐƯỢC XEM (${tokens.length} môn — chỉ lưu &lt;môn&gt;_view):`;
    }
    let hiddenEl = document.getElementById('edit_rbac_legacy_perm');
    if (hiddenEl && (markDirty || box.dataset.loaded === '1')) {
        hiddenEl.value = tokens.join(',');
    }
    let previewEl = document.getElementById('rbac_stu_subj_preview');
    if (previewEl) {
        previewEl.textContent = tokens.length ? tokens.join(',') : '(Chưa cấp môn nào)';
    }
};

window.append_rbac_orphan_student_subjects = function(orphanKeys) {
    let listBox = document.getElementById('rbac_student_groups_container');
    if (!listBox || !Array.isArray(orphanKeys) || orphanKeys.length === 0) return;
    let existing = document.getElementById('rbac_stu_orphan_grp');
    if (existing) existing.remove();

    let rowsHtml = orphanKeys.map(k => {
        let ek = window._rbacEsc(k);
        return `
        <label class="rbac-subj-pill rbac-stu-subj-row" data-subj-search="${ek}" title="Mã môn đang có trong DB: ${ek}_view">
            <input type="checkbox" class="form-check-input m-0 flex-shrink-0 rbac-stu-subj-chk" data-stu-grp-idx="orphan" value="${ek}" checked onchange="window.update_rbac_student_subject_summary(true)">
            <span class="text-truncate text-warning">${ek} <span class="text-white-50">(ngoài cấu hình)</span></span>
        </label>`;
    }).join('');

    listBox.insertAdjacentHTML('beforeend', `
        <div id="rbac_stu_orphan_grp" class="mb-2 rbac-stu-grp-block">
            <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="text-warning fw-bold text-uppercase" style="font-size: 0.68rem;">Mã môn khác đang có trong DB</span>
                <div class="d-flex gap-1">
                    <button type="button" class="btn btn-sm py-0 px-2 btn-outline-success fw-bold" style="font-size: 0.62rem;" onclick="window.toggle_rbac_student_group('orphan', true)">Bật nhóm</button>
                    <button type="button" class="btn btn-sm py-0 px-2 btn-outline-secondary fw-bold" style="font-size: 0.62rem;" onclick="window.toggle_rbac_student_group('orphan', false)">Tắt nhóm</button>
                </div>
            </div>
            <div class="rbac-subj-grid">${rowsHtml}</div>
        </div>
    `);
};

window.render_rbac_detail_editor = function() {
    let u = window._rbacSelectedUser;
    let box = document.getElementById('rbac_detail_editor_box');
    if (!box || !u) return;

    let currentRole = u.role || 'k12';
    let isAdminRole = window.is_rbac_admin_role(currentRole);
    let rolePreset = window.get_rbac_preset_for_role(currentRole);
    let baseRolePerms = rolePreset.permissions || {};
    let perms = u.permissions || {};
    let assignedSubjs = Array.isArray(u.assigned_subjects) ? u.assigned_subjects : [];
    let assignedLower = assignedSubjs.map(s => String(s).trim().toLowerCase());
    let isAllSubjects = assignedLower.includes('all');
    let isStudentRole = window.is_rbac_student_role(currentRole);

    let roleOptionsHtml = Object.keys(window.RBAC_ROLE_PRESETS).map(rKey => {
        let rInfo = window.RBAC_ROLE_PRESETS[rKey];
        return `<option value="${window._rbacEsc(rKey)}" ${currentRole === rKey ? 'selected' : ''}>${window._rbacEsc(rInfo.label)}</option>`;
    }).join('');
    if (currentRole === 'all' && !window.RBAC_ROLE_PRESETS.all) {
        roleOptionsHtml = `<option value="all" selected>Admin tối cao (all)</option>` + roleOptionsHtml;
    }

    let subjectSectionHtml = '';
    if (!isStudentRole) {
        let subjectList = [];
        if (window.subjectConfig && typeof window.subjectConfig === 'object') {
            Object.keys(window.subjectConfig).forEach(k => {
                subjectList.push({ key: k, name: window.subjectConfig[k].name || k });
            });
        }

        let subjPills = `
            <label class="rbac-subj-pill" title="Quản lý tất cả các học phần">
                <input type="checkbox" class="form-check-input m-0 flex-shrink-0" id="chk_subj_ALL" ${isAllSubjects ? 'checked' : ''} onchange="window.toggle_rbac_subject_chip('ALL', this.checked)">
                <span class="text-truncate">🌟 Tất cả môn (ALL)</span>
            </label>
            ${subjectList.map(s => `
            <label class="rbac-subj-pill" title="${window._rbacEsc(s.name)} (${window._rbacEsc(s.key)})">
                <input type="checkbox" class="form-check-input m-0 flex-shrink-0 rbac-subj-item-chk" value="${window._rbacEsc(s.key)}" ${(isAllSubjects || assignedLower.includes(String(s.key).trim().toLowerCase())) ? 'checked' : ''} onchange="window.toggle_rbac_subject_chip('${window._rbacEsc(s.key)}', this.checked)">
                <span class="text-truncate">${window._rbacEsc(s.name)}</span>
            </label>`).join('')}
        `;

        subjectSectionHtml = `
        <div class="mb-2 p-2 rounded-3" style="background: #121417; border: 1px solid #262b31;">
            <div class="d-flex justify-content-between align-items-center mb-1">
                <span id="rbac_subj_count_label" class="fw-bold text-warning" style="font-size: 0.74rem;"><i class="bi bi-journal-bookmark-fill me-1"></i>PHÂN CÔNG HỌC PHẦN PHỤ TRÁCH (${isAllSubjects ? 'Tất cả' : assignedSubjs.length + ' môn'}):</span>
                <span class="text-white-50" style="font-size: 0.66rem;">Di chuột vào tên môn để xem đầy đủ</span>
            </div>
            <div class="rbac-subj-grid">${subjPills}</div>
        </div>`;

        // Khung PHÂN CÔNG QUẢN LÝ LỚP HỌC & PHÒNG THI (tương tự Học phần phụ trách)
        let assignedClasses = Array.isArray(u.assigned_classes)
            ? u.assigned_classes.map(c => String(c || '').trim().toUpperCase())
            : [];
        let isAllClasses = assignedClasses.includes('ALL');
        let classList = Array.isArray(window._rbacClassesCache) ? window._rbacClassesCache : [];

        let clsPills = `
            <label class="rbac-subj-pill" title="Quản lý tất cả lớp học và phòng thi">
                <input type="checkbox" class="form-check-input m-0 flex-shrink-0" id="chk_cls_ALL" ${isAllClasses ? 'checked' : ''} onchange="window.toggle_rbac_class_chip('ALL', this.checked)">
                <span class="text-truncate">🌟 Tất cả lớp (ALL)</span>
            </label>
            ${classList.map(cls => `
            <label class="rbac-subj-pill rbac-cls-pill" data-cls-code="${window._rbacEsc(cls.code.toLowerCase())}" title="Lớp ${window._rbacEsc(cls.code)} (${cls.count} tài khoản)">
                <input type="checkbox" class="form-check-input m-0 flex-shrink-0 rbac-cls-item-chk" value="${window._rbacEsc(cls.code)}" ${(isAllClasses || assignedClasses.includes(String(cls.code || '').trim().toUpperCase())) ? 'checked' : ''} onchange="window.toggle_rbac_class_chip('${window._rbacEsc(cls.code)}', this.checked)">
                <span class="text-truncate">${window._rbacEsc(cls.code)}${cls.count ? ` (${cls.count})` : ''}</span>
            </label>`).join('')}
        `;

        subjectSectionHtml += `
        <div class="mb-2 p-2 rounded-3" style="background: #121417; border: 1px solid #262b31;">
            <div class="d-flex justify-content-between align-items-center flex-wrap gap-1 mb-1">
                <span id="rbac_cls_count_label" class="fw-bold text-success" style="font-size: 0.74rem;">
                    <i class="bi bi-people-fill me-1"></i>PHÂN CÔNG QUẢN LÝ LỚP HỌC &amp; PHÒNG THI (${isAllClasses ? 'Tất cả lớp' : assignedClasses.length + ' lớp'}):
                </span>
                <div class="d-flex align-items-center gap-2">
                    <input type="text" id="rbac_cls_filter_input" class="form-control rbac-input-sm py-0 px-2" style="width: 145px; height: 24px !important; font-size: 0.7rem !important;" placeholder="Lọc nhanh mã lớp..." oninput="window.filter_rbac_class_chips(this.value)">
                </div>
            </div>
            <div class="text-white-50 mb-1" style="font-size: 0.66rem;">
                💡 Lớp được chọn sẽ giới hạn danh sách hiển thị ở cả <b>Quản lý Lớp học</b> và <b>Quản lý Phòng thi</b> của giảng viên này.
            </div>
            <div class="rbac-subj-grid">${clsPills}</div>
        </div>
        <div id="rbac_class_subject_matrix_box" class="mb-2"></div>`;
    } else {
        let currentViewKeys = window.extract_student_view_keys(String(u.permissions_text || ''));
        let currentViewSet = new Set(currentViewKeys);
        let grouped = {};
        let knownKeySet = new Set();

        Object.keys(window.subjectConfig || {}).forEach(rawKey => {
            let cfg = window.subjectConfig[rawKey] || {};
            let grpName = String(cfg.role || 'Khác').trim() || 'Khác';
            let keyLower = String(rawKey).trim().toLowerCase();
            if (!keyLower) return;
            knownKeySet.add(keyLower);
            if (!grouped[grpName]) grouped[grpName] = [];
            grouped[grpName].push({
                key: keyLower,
                name: cfg.name || (window.subjectNames && window.subjectNames[rawKey]) || rawKey
            });
        });

        let groupsHtml = Object.keys(grouped).map((grpName, grpIdx) => {
            let itemsHtml = grouped[grpName].map(item => {
                let ek = window._rbacEsc(item.key);
                let en = window._rbacEsc(item.name);
                let searchStr = window._rbacEsc((item.key + ' ' + item.name).toLowerCase());
                return `
                <label class="rbac-subj-pill rbac-stu-subj-row" data-subj-search="${searchStr}" title="${en} (${ek}_view)">
                    <input type="checkbox" class="form-check-input m-0 flex-shrink-0 rbac-stu-subj-chk" data-stu-grp-idx="${grpIdx}" value="${ek}" ${currentViewSet.has(item.key) ? 'checked' : ''} onchange="window.update_rbac_student_subject_summary(true)">
                    <span class="text-truncate">${en}</span>
                </label>`;
            }).join('');

            return `
            <div class="mb-2 rbac-stu-grp-block">
                <div class="d-flex justify-content-between align-items-center mb-1">
                    <span class="text-info fw-bold text-uppercase" style="font-size: 0.68rem;"><i class="bi bi-folder2-open me-1"></i>${window._rbacEsc(grpName)}</span>
                    <div class="d-flex gap-1">
                        <button type="button" class="btn btn-sm py-0 px-2 btn-outline-success fw-bold" style="font-size: 0.62rem;" onclick="window.toggle_rbac_student_group(${grpIdx}, true)">Bật cả nhóm</button>
                        <button type="button" class="btn btn-sm py-0 px-2 btn-outline-secondary fw-bold" style="font-size: 0.62rem;" onclick="window.toggle_rbac_student_group(${grpIdx}, false)">Tắt cả nhóm</button>
                    </div>
                </div>
                <div class="rbac-subj-grid">${itemsHtml}</div>
            </div>`;
        }).join('');

        let orphanKeys = currentViewKeys.filter(k => !knownKeySet.has(k));
        if (orphanKeys.length > 0) {
            let orphanItems = orphanKeys.map(k => {
                let ek = window._rbacEsc(k);
                return `
                <label class="rbac-subj-pill rbac-stu-subj-row" data-subj-search="${ek}" title="Mã môn đang có trong DB: ${ek}_view">
                    <input type="checkbox" class="form-check-input m-0 flex-shrink-0 rbac-stu-subj-chk" data-stu-grp-idx="orphan" value="${ek}" checked onchange="window.update_rbac_student_subject_summary(true)">
                    <span class="text-truncate text-warning">${ek} <span class="text-white-50">(ngoài cấu hình)</span></span>
                </label>`;
            }).join('');
            groupsHtml += `
            <div id="rbac_stu_orphan_grp" class="mb-2 rbac-stu-grp-block">
                <div class="d-flex justify-content-between align-items-center mb-1">
                    <span class="text-warning fw-bold text-uppercase" style="font-size: 0.68rem;">Mã môn khác đang có trong DB</span>
                    <div class="d-flex gap-1">
                        <button type="button" class="btn btn-sm py-0 px-2 btn-outline-success fw-bold" style="font-size: 0.62rem;" onclick="window.toggle_rbac_student_group('orphan', true)">Bật nhóm</button>
                        <button type="button" class="btn btn-sm py-0 px-2 btn-outline-secondary fw-bold" style="font-size: 0.62rem;" onclick="window.toggle_rbac_student_group('orphan', false)">Tắt nhóm</button>
                    </div>
                </div>
                <div class="rbac-subj-grid">${orphanItems}</div>
            </div>`;
        }

        subjectSectionHtml = `
        <div id="rbac_student_subjects_box" class="mb-2 p-2 rounded-3" data-student-id="${window._rbacEsc(u.student_id || '')}" data-loaded="${u._isNew ? '1' : '0'}" data-dirty="0" style="background: #121417; border: 1px solid #262b31; ${u._isNew ? '' : 'opacity: 0.72; pointer-events: none;'}">
            <div class="d-flex justify-content-between align-items-center flex-wrap gap-1 mb-1">
                <span id="rbac_stu_subj_count_label" class="fw-bold text-success" style="font-size: 0.74rem;">
                    <i class="bi bi-journal-check me-1"></i>MÔN HỌC ĐƯỢC XEM (${currentViewKeys.length} môn — chỉ lưu &lt;môn&gt;_view):
                </span>
                <div class="d-flex align-items-center gap-2">
                    <span id="rbac_stu_subj_status" class="text-white-50" style="font-size: 0.64rem;">${u._isNew ? 'Tài khoản mới' : 'Đang đồng bộ DB...'}</span>
                    <input type="text" class="form-control rbac-input-sm py-0 px-2" style="width: 150px; height: 24px !important; font-size: 0.7rem !important;" placeholder="Lọc mã/tên môn..." oninput="window.filter_rbac_student_subjects(this.value)">
                </div>
            </div>
            <div class="text-white-50 mb-2" style="font-size: 0.66rem;">
                💡 Nút "Bật cả nhóm" chỉ tích nhanh các môn con trên giao diện — DB chỉ lưu từng mã môn cụ thể (<code>&lt;môn&gt;_view</code>), không bao giờ lưu token nhóm <code>k12_view</code> / <code>medical_view</code>.
            </div>
            <div id="rbac_student_groups_container">${groupsHtml || '<div class="text-white-50 small">Chưa có danh sách môn trong subjectConfig.</div>'}</div>
            <div class="mt-1 pt-1 border-top border-secondary border-opacity-50 text-white-50 text-truncate" style="font-size: 0.64rem;">
                Sẽ lưu vào <code>users.permissions</code>: <span id="rbac_stu_subj_preview" class="text-info">${window._rbacEsc(currentViewKeys.map(k => k + '_view').join(',') || '(Chưa cấp môn nào)')}</span>
            </div>
        </div>`;
    }

    const buildCompactGroupHtml = (groupKey) => {
        let grp = window.RBAC_PERMISSION_DEFINITIONS[groupKey];
        if (!grp) return '';
        if (isStudentRole && groupKey !== 'student_group') return '';
        if (!isStudentRole && groupKey === 'student_group') return '';
        if (currentRole === 'proctor' && groupKey !== 'exam_group') return '';

        let cardsHtml = grp.items.map(item => {
            let checked = Boolean(perms[item.key]);
            let baseVal = Boolean(baseRolePerms[item.key]);
            let isDiffFromRole = (checked !== baseVal);

            return `
            <div class="rbac-perm-compact-card ${isDiffFromRole ? 'is-overridden' : ''}" title="${window._rbacEsc(item.desc)}">
                <div class="text-truncate pe-2">
                    <div class="fw-bold text-white text-truncate" style="font-size: 0.78rem;">
                        <i class="bi ${window._rbacEsc(item.icon)} me-1"></i>${window._rbacEsc(item.title)}
                        ${isDiffFromRole ? `<span class="badge bg-warning text-dark ms-1" style="font-size:0.58rem;">Riêng</span>` : ''}
                    </div>
                    <div class="text-white-50 text-truncate" style="font-size: 0.67rem;">${window._rbacEsc(item.desc)}</div>
                </div>
                <div class="form-check form-switch m-0 flex-shrink-0">
                    <input class="form-check-input rbac-perm-switch" type="checkbox" role="switch" data-group="${groupKey}" data-perm-key="${item.key}" style="width: 36px; height: 18px; cursor: pointer;" ${checked ? 'checked' : ''} onchange="window.sync_legacy_perm_from_switches()">
                </div>
            </div>`;
        }).join('');

        return `
        <div class="mb-2 p-2 rounded-3" style="background: #121417; border: 1px solid #262b31;">
            <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="fw-bold ${grp.colorClass} text-uppercase" style="font-size: 0.74rem;">${grp.title}</span>
                <div class="d-flex gap-1">
                    <button type="button" class="btn btn-sm py-0 px-2 btn-outline-info fw-bold" style="font-size: 0.65rem;" onclick="window.toggle_all_group_switches('${groupKey}', true)">Bật hết</button>
                    <button type="button" class="btn btn-sm py-0 px-2 btn-outline-secondary fw-bold" style="font-size: 0.65rem;" onclick="window.toggle_all_group_switches('${groupKey}', false)">Tắt hết</button>
                </div>
            </div>
            <div class="rbac-perm-grid">${cardsHtml}</div>
        </div>`;
    };

    box.innerHTML = `
        <div class="d-flex justify-content-between align-items-center flex-wrap gap-1 pb-2 mb-2 border-bottom border-secondary">
            <div class="d-flex align-items-center gap-2">
                <span class="badge ${window._rbacEsc(rolePreset.badgeClass || 'bg-info text-dark')} fw-bold">${window._rbacEsc(rolePreset.label)}</span>
                <span class="fw-bold text-white" style="font-size: 0.92rem;">${window._rbacEsc(u.full_name || u.student_id || 'Tài khoản mới')}</span>
                ${u.hasCustomOverrides ? `<span class="badge bg-warning text-dark" style="font-size:0.65rem;">✨ Đang có quyền tinh chỉnh riêng</span>` : `<span class="badge bg-dark border border-secondary text-white-50" style="font-size:0.65rem;">Đang kế thừa chuẩn Role</span>`}
            </div>
            <div class="d-flex gap-1 flex-wrap">
                ${!u._isNew ? `
                <button type="button" class="btn btn-sm btn-outline-info py-0 px-2 fw-bold" style="font-size: 0.7rem;" onclick="window.open_rbac_copy_perm_modal()" title="Sao chép cấu hình quyền của tài khoản này sang một hoặc nhiều người khác">
                    <i class="bi bi-copy me-1"></i>Copy quyền
                </button>` : ''}
                <button type="button" class="btn btn-sm btn-outline-warning py-0 px-2 fw-bold" style="font-size: 0.7rem;" onclick="window.reset_user_to_role_default()" title="Xóa các tinh chỉnh riêng, đưa người này về đúng quyền chuẩn của Role">
                    <i class="bi bi-arrow-counterclockwise me-1"></i>Đưa về chuẩn Role
                </button>
                ${!u._isNew ? `
                <button type="button" class="btn btn-sm btn-outline-danger py-0 px-2 fw-bold" style="font-size: 0.7rem;" onclick="window.delete_rbac_user('${window._rbacEsc(u.student_id)}')">
                    <i class="bi bi-trash3"></i>
                </button>` : ''}
            </div>
        </div>

        <div class="row g-1 mb-2">
            <div class="col-4 col-md-2">
                <label class="text-white-50 fw-bold" style="font-size: 0.66rem;">Mã ID *</label>
                <input type="text" id="edit_rbac_student_id" class="form-control rbac-input-sm text-info" value="${window._rbacEsc(u.student_id || '')}" ${!u._isNew ? 'readonly' : ''}>
            </div>
            <div class="col-4 col-md-2">
                <label class="text-white-50 fw-bold" style="font-size: 0.66rem;">Mật khẩu *</label>
                <input type="text" id="edit_rbac_password" class="form-control rbac-input-sm text-warning" value="${window._rbacEsc(u.password || '')}" placeholder="${u._isNew ? 'Bắt buộc nhập' : 'Trống = giữ cũ'}">
            </div>
            <div class="col-4 col-md-3">
                <label class="text-white-50 fw-bold" style="font-size: 0.66rem;">Họ và tên *</label>
                <input type="text" id="edit_rbac_full_name" class="form-control rbac-input-sm" value="${window._rbacEsc(u.full_name || '')}">
            </div>
            <div class="col-4 col-md-2">
                <label class="text-white-50 fw-bold" style="font-size: 0.66rem;">Vai trò (Role)</label>
                <select id="edit_rbac_role" class="form-select rbac-input-sm text-warning" onchange="window.on_change_rbac_role_dropdown(this.value)">
                    ${roleOptionsHtml}
                </select>
            </div>
            <div class="col-3 col-md-1">
                <label class="text-white-50 fw-bold" style="font-size: 0.66rem;">Lớp</label>
                <input type="text" id="edit_rbac_class_code" class="form-control rbac-input-sm px-1" value="${window._rbacEsc(u.class_code || '')}" placeholder="XN_K21">
            </div>
            <div class="col-3 col-md-1">
                <label class="text-white-50 fw-bold" style="font-size: 0.66rem;">Đơn vị</label>
                <input type="text" id="edit_rbac_nganh_hoc" class="form-control rbac-input-sm px-1" value="${window._rbacEsc(u.nganh_hoc || '')}" placeholder="BM/Ngành">
            </div>
            <div class="col-2 col-md-1">
                <label class="text-white-50 fw-bold" style="font-size: 0.66rem;">TT</label>
                <select id="edit_rbac_status" class="form-select rbac-input-sm ${u.status === 'locked' ? 'text-danger' : 'text-success'} px-1">
                    <option value="active" ${u.status !== 'locked' ? 'selected' : ''}>Mở</option>
                    <option value="locked" ${u.status === 'locked' ? 'selected' : ''}>Khóa</option>
                </select>
            </div>
            <input type="hidden" id="edit_rbac_legacy_perm" value="${window._rbacEsc(u.permissions_text || '')}">
        </div>

        ${buildCompactGroupHtml('ktyh_group')}
        ${buildCompactGroupHtml('bank_group')}
        ${buildCompactGroupHtml('exam_group')}
        ${buildCompactGroupHtml('system_group')}
        ${buildCompactGroupHtml('student_group')}

        ${subjectSectionHtml}
    `;

    if (!isStudentRole) {
        window.render_rbac_class_subject_matrix_box();
    } else if (!u._isNew && u.student_id) {
        const targetStuId = u.student_id;
        const clientDb = typeof db !== 'undefined' ? db : window._supabase;
        if (clientDb) {
            clientDb.from('users').select('permissions').eq('student_id', targetStuId).maybeSingle()
                .then(({ data, error }) => {
                    const liveBox = document.getElementById('rbac_student_subjects_box');
                    if (!liveBox || liveBox.dataset.studentId !== targetStuId) return;
                    if (window._rbacSelectedUser?.student_id !== targetStuId) return;
                    liveBox.style.opacity = '';
                    liveBox.style.pointerEvents = '';
                    const badge = document.getElementById('rbac_stu_subj_status');
                    if (error || !data) {
                        liveBox.dataset.loaded = '0';
                        if (badge) badge.textContent = '⚠️ Chưa tải được DB (Lưu sẽ giữ quyền cũ)';
                        return;
                    }
                    const freshPermStr = String(data.permissions || '');
                    u.permissions_text = freshPermStr;
                    const freshKeys = window.extract_student_view_keys(freshPermStr);
                    const freshSet = new Set(freshKeys);
                    const knownSet = new Set();
                    liveBox.querySelectorAll('.rbac-stu-subj-chk').forEach(chk => {
                        const k = String(chk.value || '').trim().toLowerCase();
                        knownSet.add(k);
                        chk.checked = freshSet.has(k);
                    });
                    const orphanKeys = freshKeys.filter(k => !knownSet.has(k));
                    if (orphanKeys.length > 0) {
                        window.append_rbac_orphan_student_subjects(orphanKeys);
                    }
                    liveBox.dataset.loaded = '1';
                    window.update_rbac_student_subject_summary(false);
                    if (badge) badge.textContent = '✓ Đã đồng bộ DB';
                })
                .catch(() => {
                    const liveBox = document.getElementById('rbac_student_subjects_box');
                    if (liveBox && liveBox.dataset.studentId === targetStuId) {
                        liveBox.style.opacity = '';
                        liveBox.style.pointerEvents = '';
                        liveBox.dataset.loaded = '0';
                        const badge = document.getElementById('rbac_stu_subj_status');
                        if (badge) badge.textContent = '⚠️ Lỗi mạng (Lưu sẽ giữ quyền cũ)';
                    }
                });
        }
    }
};

window.reset_user_to_role_default = function() {
    if (!window._rbacSelectedUser) return;
    let roleKey = document.getElementById('edit_rbac_role')?.value || window._rbacSelectedUser.role || 'k12';
    let preset = window.RBAC_ROLE_PRESETS[roleKey] || window.RBAC_ROLE_PRESETS.k12;
    window._rbacSelectedUser.overrides = {};
    window._rbacSelectedUser.hasCustomOverrides = false;
    window._rbacSelectedUser.permissions = { ...preset.permissions };
    window._rbacSelectedUser.permissions_text = preset.legacyPermText || '';
    window.render_rbac_detail_editor();
    window.show_toast(`🔄 Đã đưa quyền của tài khoản về chuẩn gốc của Role "${preset.label}"!`);
};

window.on_change_rbac_role_dropdown = function(newRoleKey) {
    if (!window._rbacSelectedUser) return;
    let u = window._rbacSelectedUser;
    u.student_id = document.getElementById('edit_rbac_student_id')?.value?.trim() || u.student_id;
    u.password = document.getElementById('edit_rbac_password')?.value?.trim() || u.password;
    u.full_name = document.getElementById('edit_rbac_full_name')?.value?.trim() || u.full_name;
    u.class_code = document.getElementById('edit_rbac_class_code')?.value?.trim() || u.class_code;
    u.nganh_hoc = document.getElementById('edit_rbac_nganh_hoc')?.value?.trim() || u.nganh_hoc;
    u.status = document.getElementById('edit_rbac_status')?.value || u.status;

    let preset = window.RBAC_ROLE_PRESETS[newRoleKey] || window.RBAC_ROLE_PRESETS.k12;
    u.role = newRoleKey;
    u.overrides = {};
    u.hasCustomOverrides = false;
    u.permissions = { ...preset.permissions };
    u.permissions_text = preset.legacyPermText || '';
    if (newRoleKey === 'admin') {
        u.assigned_subjects = ['ALL'];
        u.assigned_classes = ['ALL'];
        u.class_subject_matrix = {};
    } else if (newRoleKey === 'k12' || newRoleKey === 'medical') {
        u.assigned_subjects = [];
        u.assigned_classes = [];
        u.class_subject_matrix = {};
    }

    window.render_rbac_detail_editor();
};

window.toggle_all_group_switches = function(groupKey, state) {
    document.querySelectorAll(`.rbac-perm-switch[data-group="${groupKey}"]`).forEach(sw => {
        sw.checked = Boolean(state);
    });
    window.sync_legacy_perm_from_switches();
};

window.sync_legacy_perm_from_switches = function() {
    let role = document.getElementById('edit_rbac_role')?.value || 'k12';
    let legacyInput = document.getElementById('edit_rbac_legacy_perm');
    if (!legacyInput) return;

    let currentPerms = {};
    document.querySelectorAll('.rbac-perm-switch').forEach(sw => {
        currentPerms[sw.getAttribute('data-perm-key')] = sw.checked;
    });
    legacyInput.value = window.compute_legacy_perm_string(role, currentPerms);
};

window.toggle_rbac_subject_chip = function(key, isChecked) {
    let allChk = document.getElementById('chk_subj_ALL');
    let itemChks = Array.from(document.querySelectorAll('.rbac-subj-item-chk'));

    if (key === 'ALL') {
        itemChks.forEach(chk => { chk.checked = Boolean(isChecked); });
    } else {
        if (!isChecked && allChk) {
            allChk.checked = false;
        } else if (isChecked && allChk && itemChks.length > 0 && itemChks.every(chk => chk.checked)) {
            allChk.checked = true;
        }
    }

    let countLabel = document.getElementById('rbac_subj_count_label');
    if (countLabel) {
        let isAllNow = Boolean(allChk && allChk.checked);
        let checkedCount = itemChks.filter(chk => chk.checked).length;
        countLabel.innerHTML = `<i class="bi bi-journal-bookmark-fill me-1"></i>PHÂN CÔNG HỌC PHẦN PHỤ TRÁCH (${isAllNow ? 'Tất cả' : checkedCount + ' môn'}):`;
    }
    window.render_rbac_class_subject_matrix_box();
};

window.toggle_rbac_class_chip = function(key, isChecked) {
    let allChk = document.getElementById('chk_cls_ALL');
    let itemChks = Array.from(document.querySelectorAll('.rbac-cls-item-chk'));

    if (key === 'ALL') {
        itemChks.forEach(chk => { chk.checked = Boolean(isChecked); });
    } else {
        if (!isChecked && allChk) {
            allChk.checked = false;
        } else if (isChecked && allChk && itemChks.length > 0 && itemChks.every(chk => chk.checked)) {
            allChk.checked = true;
        }
    }

    let countLabel = document.getElementById('rbac_cls_count_label');
    if (countLabel) {
        let isAllNow = Boolean(allChk && allChk.checked);
        let checkedCount = itemChks.filter(chk => chk.checked).length;
        countLabel.innerHTML = `<i class="bi bi-people-fill me-1"></i>PHÂN CÔNG QUẢN LÝ LỚP HỌC &amp; PHÒNG THI (${isAllNow ? 'Tất cả lớp' : checkedCount + ' lớp'}):`;
    }
    window.render_rbac_class_subject_matrix_box();
};

window.filter_rbac_class_chips = function(keyword) {
    let q = String(keyword || '').trim().toLowerCase();
    document.querySelectorAll('.rbac-cls-pill').forEach(pill => {
        let code = pill.getAttribute('data-cls-code') || '';
        pill.style.display = (!q || code.includes(q)) ? '' : 'none';
    });
};

// MỨC 2: Vẽ Ma trận khóa chéo Lớp × Học phần ngay trong trình chỉnh sửa cá nhân
window.render_rbac_class_subject_matrix_box = function() {
    let container = document.getElementById('rbac_class_subject_matrix_box');
    let u = window._rbacSelectedUser;
    if (!container || !u) return;

    if (!u.class_subject_matrix || typeof u.class_subject_matrix !== 'object') {
        u.class_subject_matrix = {};
    }

    let isAllClasses = Boolean(document.getElementById('chk_cls_ALL')?.checked);
    let selectedClasses = Array.from(document.querySelectorAll('.rbac-cls-item-chk:checked'))
        .map(chk => String(chk.value || '').trim().toUpperCase())
        .filter(Boolean);

    let isAllSubjects = Boolean(document.getElementById('chk_subj_ALL')?.checked);
    let allSubjectMap = {};
    if (window.subjectConfig && typeof window.subjectConfig === 'object') {
        Object.keys(window.subjectConfig).forEach(k => {
            allSubjectMap[String(k).trim().toLowerCase()] = {
                key: String(k).trim().toLowerCase(),
                name: window.subjectConfig[k].name || k
            };
        });
    }

    let selectedSubjects = isAllSubjects
        ? Object.values(allSubjectMap)
        : Array.from(document.querySelectorAll('.rbac-subj-item-chk:checked'))
            .map(chk => {
                let k = String(chk.value || '').trim().toLowerCase();
                return allSubjectMap[k] || { key: k, name: k };
            });

    if (isAllClasses || selectedClasses.length === 0 || selectedSubjects.length <= 1) {
        let hint = isAllClasses
            ? 'Đang bật <b>Tất cả lớp (ALL)</b> — bỏ chọn ALL và chọn từng lớp cụ thể nếu cần khóa chéo Lớp × Học phần.'
            : (selectedClasses.length === 0
                ? 'Chọn từ 1 lớp trở lên ở khung trên để cấu hình Ma trận Lớp × Học phần.'
                : 'Chỉ áp dụng khi giảng viên phụ trách từ 2 học phần trở lên (hiện đang có ' + selectedSubjects.length + ' học phần).');
        container.innerHTML = `
            <div class="p-2 rounded-3" style="background: #121417; border: 1px dashed #2d343c;">
                <div class="fw-bold text-info" style="font-size: 0.72rem;"><i class="bi bi-grid-3x3-gap-fill me-1"></i>MA TRẬN LỚP × HỌC PHẦN (MỨC 2 - KHÓA CHÉO):</div>
                <div class="text-white-50 mt-1" style="font-size: 0.67rem;">💡 ${hint}</div>
            </div>`;
        return;
    }

    let matrix = u.class_subject_matrix;
    let customCount = selectedClasses.filter(c => Array.isArray(matrix[c]) && matrix[c].length > 0).length;

    let rowsHtml = selectedClasses.map(cls => {
        let clsRules = Array.isArray(matrix[cls]) ? matrix[cls] : [];
        let isDefaultAll = clsRules.length === 0;

        let subjChips = `
            <label class="rbac-subj-pill py-0 px-2" style="font-size: 0.68rem;" title="Áp dụng toàn bộ học phần giảng viên phụ trách cho lớp này">
                <input type="checkbox" class="form-check-input m-0 flex-shrink-0" data-cls="${window._rbacEsc(cls)}" data-subj="__DEFAULT__" ${isDefaultAll ? 'checked' : ''} onchange="window.toggle_rbac_matrix_subject(this)">
                <span class="text-warning">Mặc định (Tất cả môn trên)</span>
            </label>
            ${selectedSubjects.map(s => {
                let isTicked = !isDefaultAll && clsRules.includes(s.key);
                return `
                <label class="rbac-subj-pill py-0 px-2" style="font-size: 0.68rem;" title="Chỉ cho phép quản lý ${window._rbacEsc(s.name)} ở lớp ${window._rbacEsc(cls)}">
                    <input type="checkbox" class="form-check-input m-0 flex-shrink-0" data-cls="${window._rbacEsc(cls)}" data-subj="${window._rbacEsc(s.key)}" ${isTicked ? 'checked' : ''} onchange="window.toggle_rbac_matrix_subject(this)">
                    <span class="text-truncate">${window._rbacEsc(s.name)}</span>
                </label>`;
            }).join('')}
        `;

        return `
        <div class="d-flex flex-wrap align-items-center gap-1 py-1 border-bottom border-secondary border-opacity-25">
            <span class="badge ${isDefaultAll ? 'bg-secondary text-light' : 'bg-info text-dark'} fw-bold flex-shrink-0" style="min-width: 78px; font-size: 0.68rem;">${window._rbacEsc(cls)}</span>
            <div class="d-flex flex-wrap gap-1 flex-grow-1">${subjChips}</div>
        </div>`;
    }).join('');

    container.innerHTML = `
        <div class="p-2 rounded-3" style="background: #121417; border: 1px solid #262b31;">
            <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="fw-bold text-info" style="font-size: 0.74rem;">
                    <i class="bi bi-grid-3x3-gap-fill me-1"></i>MA TRẬN LỚP × HỌC PHẦN (MỨC 2 — ${customCount}/${selectedClasses.length} lớp có giới hạn riêng):
                </span>
            </div>
            <div class="text-white-50 mb-1" style="font-size: 0.66rem;">
                💡 Để <b>Mặc định</b> = quản lý mọi học phần đã tick ở trên. Tick từng môn cụ thể để khóa chéo (VD: Lớp XN_K21 chỉ dạy Vi sinh, Lớp XN_K22 chỉ dạy Hóa sinh).
            </div>
            <div style="max-height: 150px; overflow-y: auto;">${rowsHtml}</div>
        </div>`;
};

window.toggle_rbac_matrix_subject = function(inputEl) {
    let u = window._rbacSelectedUser;
    if (!u || !inputEl) return;
    if (!u.class_subject_matrix || typeof u.class_subject_matrix !== 'object') {
        u.class_subject_matrix = {};
    }

    let cls = String(inputEl.dataset.cls || '').trim().toUpperCase();
    let subj = String(inputEl.dataset.subj || '').trim();
    if (!cls) return;

    if (subj === '__DEFAULT__') {
        delete u.class_subject_matrix[cls];
    } else {
        let curList = Array.isArray(u.class_subject_matrix[cls]) ? [...u.class_subject_matrix[cls]] : [];
        let normSubj = subj.toLowerCase();
        if (inputEl.checked) {
            if (!curList.includes(normSubj)) curList.push(normSubj);
        } else {
            curList = curList.filter(s => s !== normSubj);
        }
        if (curList.length === 0) delete u.class_subject_matrix[cls];
        else u.class_subject_matrix[cls] = curList;
    }

    window.render_rbac_class_subject_matrix_box();
};

// 7. LƯU TÀI KHOẢN CÁ NHÂN
window.save_current_rbac_user = async function() {
    if (!window._rbacSelectedUser) return;

    let isNewUser = Boolean(window._rbacSelectedUser._isNew);
    let studentId = document.getElementById('edit_rbac_student_id')?.value?.trim();
    let rawPassInput = document.getElementById('edit_rbac_password')?.value?.trim() || '';
    let password = isNewUser
        ? (rawPassInput || (typeof window.generate_random_password === 'function' ? window.generate_random_password(8) : Math.random().toString(36).slice(-8)))
        : rawPassInput;
    let fullName = document.getElementById('edit_rbac_full_name')?.value?.trim();
    let role = document.getElementById('edit_rbac_role')?.value || 'k12';
    let classCode = document.getElementById('edit_rbac_class_code')?.value?.trim().toUpperCase() || null;
    let nganhHoc = document.getElementById('edit_rbac_nganh_hoc')?.value?.trim() || null;
    let status = document.getElementById('edit_rbac_status')?.value || 'active';

    if (!studentId) return window.show_toast("⚠️ Vui lòng nhập Mã ID!", true);
    if (!fullName) return window.show_toast("⚠️ Vui lòng nhập Họ và tên!", true);

    let isAdminRole = window.is_rbac_admin_role(role);
    let rolePreset = window.get_rbac_preset_for_role(role);
    let isStudentRole = window.is_rbac_student_role(role);

    const clientDb = typeof db !== 'undefined' ? db : window._supabase;

    try {
        // Đọc bản ghi hiện có để giữ lại created_subjects và các khóa mở rộng trong rbac_config
        let existingRow = null;
        if (!isNewUser && clientDb) {
            let { data: exData } = await clientDb
                .from('users')
                .select('permissions, assigned_subjects, rbac_config')
                .eq('student_id', studentId)
                .maybeSingle();
            existingRow = exData || null;
        }
        let exCfg = (existingRow?.rbac_config && typeof existingRow.rbac_config === 'object')
            ? existingRow.rbac_config
            : (window._rbacSelectedUser?._raw_rbac_config && typeof window._rbacSelectedUser._raw_rbac_config === 'object'
                ? window._rbacSelectedUser._raw_rbac_config
                : {});

        let assignedSubjects = [];
        let assignedClasses = [];
        if (isAdminRole) {
            assignedSubjects = ['ALL'];
            if (document.getElementById('chk_cls_ALL')?.checked) {
                assignedClasses = ['ALL'];
            } else {
                document.querySelectorAll('.rbac-cls-item-chk:checked').forEach(chk => {
                    assignedClasses.push(String(chk.value || '').trim().toUpperCase());
                });
            }
        } else if (!isStudentRole) {
            if (document.getElementById('chk_subj_ALL')?.checked) {
                assignedSubjects = ['ALL'];
            } else {
                document.querySelectorAll('.rbac-subj-item-chk:checked').forEach(chk => {
                    assignedSubjects.push(chk.value);
                });
            }

            if (document.getElementById('chk_cls_ALL')?.checked) {
                assignedClasses = ['ALL'];
            } else {
                document.querySelectorAll('.rbac-cls-item-chk:checked').forEach(chk => {
                    assignedClasses.push(String(chk.value || '').trim().toUpperCase());
                });
            }
        }

        let basePerms = rolePreset.permissions || {};
        let fullPermsObj = { ...basePerms };
        let overridesObj = {};

        document.querySelectorAll('.rbac-perm-switch').forEach(sw => {
            let k = sw.getAttribute('data-perm-key');
            let val = sw.checked;
            fullPermsObj[k] = val;
            if (Boolean(basePerms[k]) !== val) {
                overridesObj[k] = val;
            }
        });

        let legacyPerm = '';
        if (isAdminRole) {
            legacyPerm = 'all';
        } else if (isStudentRole) {
            let subjBox = document.getElementById('rbac_student_subjects_box');
            if (subjBox && subjBox.dataset.loaded === '1') {
                let checkedTokens = [];
                subjBox.querySelectorAll('.rbac-stu-subj-chk:checked').forEach(chk => {
                    let k = String(chk.value || '').trim().toLowerCase();
                    if (k) checkedTokens.push(k + '_view');
                });
                legacyPerm = [...new Set(checkedTokens)].sort().join(',');
            } else if (existingRow) {
                legacyPerm = window.sanitize_student_view_perms(String(existingRow.permissions || ''));
            } else if (isNewUser) {
                legacyPerm = '';
            } else {
                throw new Error('Chưa tải xong quyền môn học từ DB, hủy lưu để tránh mất quyền!');
            }
        } else {
            legacyPerm = window.compute_legacy_perm_string(role, fullPermsObj);
        }

        let cleanMatrixToSave = {};
        if (!isStudentRole && !assignedClasses.includes('ALL') && window._rbacSelectedUser?.class_subject_matrix) {
            let allowedSubjSet = new Set(assignedSubjects.map(s => String(s || '').trim().toLowerCase()));
            let isAllSubjSave = allowedSubjSet.has('all');
            Object.keys(window._rbacSelectedUser.class_subject_matrix).forEach(cls => {
                let normCls = String(cls || '').trim().toUpperCase();
                if (!assignedClasses.includes(normCls)) return;
                let rawList = Array.isArray(window._rbacSelectedUser.class_subject_matrix[cls])
                    ? window._rbacSelectedUser.class_subject_matrix[cls]
                    : [];
                let validList = [...new Set(
                    rawList.map(s => String(s || '').trim().toLowerCase())
                        .filter(s => s && s !== 'all' && (isAllSubjSave || allowedSubjSet.has(s)))
                )];
                if (validList.length > 0) cleanMatrixToSave[normCls] = validList;
            });
        }

        let mergedRbacConfig = {
            ...exCfg,
            role: role,
            status: status,
            assigned_subjects: assignedSubjects,
            assigned_classes: assignedClasses,
            class_subject_matrix: cleanMatrixToSave,
            overrides: overridesObj,
            permissions: fullPermsObj,
            updated_at: new Date().toISOString()
        };

        let dbRowPayload = {
            student_id: studentId,
            full_name: fullName,
            role: role,
            class_code: classCode,
            nganh_hoc: nganhHoc,
            permissions: legacyPerm,
            status: status,
            assigned_subjects: assignedSubjects,
            rbac_class_subject_matrix: cleanMatrixToSave,
            rbac_config: mergedRbacConfig
        };
        if (password) dbRowPayload.password = password;

        let res = isNewUser
            ? await clientDb.from('users').upsert(dbRowPayload, { onConflict: 'student_id' })
            : await clientDb.from('users').update(dbRowPayload).eq('student_id', studentId);

        if (res.error) {
            console.warn("Update đầy đủ lỗi, thử fallback vẫn giữ rbac_config:", res.error.message);
            let safePayload = {
                student_id: studentId,
                full_name: fullName,
                role: role,
                class_code: classCode,
                permissions: legacyPerm,
                assigned_subjects: assignedSubjects,
                rbac_config: mergedRbacConfig
            };
            if (password) safePayload.password = password;
            let retry = isNewUser
                ? await clientDb.from('users').upsert(safePayload, { onConflict: 'student_id' })
                : await clientDb.from('users').update(safePayload).eq('student_id', studentId);
            if (retry.error) throw retry.error;
        }
        delete dbRowPayload.password;

        if (['ktyh_dean', 'ktyh_head', 'ktyh_academic', 'ktyh_specialist', 'timekeeper', 'teacher'].includes(role)) {
            try {
                await clientDb.from('staff_profiles').update({ ktyh_role: role }).eq('staff_code', studentId);
            } catch (e) {}
        }

        let normalized = window.normalize_user_row_for_rbac(dbRowPayload);
        if (normalized) {
            normalized.permissions_text = legacyPerm;
            normalized._raw_rbac_config = mergedRbacConfig;
        }
        let idx = window._rbacUsersCache.findIndex(u => u.student_id === studentId);
        if (idx !== -1) window._rbacUsersCache[idx] = normalized;
        else window._rbacUsersCache.unshift(normalized);

        if (String(window.current_student_id || '').trim().toLowerCase() === studentId.toLowerCase()) {
            window.current_rbac_profile = normalized;
            if (typeof window.hydrate_current_user_perms === 'function') {
                window.hydrate_current_user_perms(dbRowPayload);
            }
            if (typeof window.render_admin_hub === 'function') {
                window.render_admin_hub();
            }
        }

        window._rbacSelectedUser = normalized;
        window.populate_tier_filter_dropdowns();
        window.render_rbac_user_list();
        window.render_rbac_detail_editor();
        window.show_toast(`✅ Đã lưu phân quyền cho ${fullName} (${studentId})!`);
    } catch (err) {
        window.show_toast("❌ Lỗi lưu vào bảng users: " + err.message, true);
    }
};

window.delete_rbac_user = async function(studentId) {
    if (!studentId || !confirm(`Xóa tài khoản "${studentId}" khỏi bảng users?`)) return;
    try {
        const clientDb = typeof db !== 'undefined' ? db : window._supabase;
        const { error } = await clientDb.from('users').delete().eq('student_id', studentId);
        if (error) throw error;

        window._rbacUsersCache = (window._rbacUsersCache || []).filter(u => u.student_id !== studentId);
        window._rbacSelectedUser = window._rbacUsersCache[0] || null;
        window.populate_tier_filter_dropdowns();
        window.render_rbac_user_list();
        window.render_rbac_detail_editor();
        window.show_toast(`🗑️ Đã xóa tài khoản ${studentId}`);
    } catch (e) {
        window.show_toast("❌ Lỗi xóa tài khoản: " + e.message, true);
    }
};

// 8. SAO CHÉP PHÂN QUYỀN TỪ NGƯỜI ĐANG CHỌN SANG 1 HOẶC NHIỀU NGƯỜI KHÁC (SUPER APP TRÀN VIỀN)
window.open_rbac_copy_perm_modal = function() {
    let u = window._rbacSelectedUser;
    if (!u || u._isNew) {
        return window.show_toast("⚠️ Vui lòng chọn một tài khoản đã lưu để sao chép quyền!", true);
    }

    // Đọc đúng cấu hình đang hiển thị trên màn hình chỉnh sửa (giữ nguyên 100% logic cũ)
    let role = document.getElementById('edit_rbac_role')?.value || u.role || 'k12';
    let rolePreset = window.RBAC_ROLE_PRESETS[role] || window.RBAC_ROLE_PRESETS.k12;
    let isStudentSource = (role === 'k12' || role === 'medical' || rolePreset.groupType === 'student');

    let assignedSubjects = [];
    let assignedClasses = [];
    if (!isStudentSource) {
        if (document.getElementById('chk_subj_ALL')?.checked) {
            assignedSubjects = ['ALL'];
        } else {
            document.querySelectorAll('.rbac-subj-item-chk:checked').forEach(chk => assignedSubjects.push(chk.value));
        }
        if (document.getElementById('chk_cls_ALL')?.checked) {
            assignedClasses = ['ALL'];
        } else {
            document.querySelectorAll('.rbac-cls-item-chk:checked').forEach(chk => {
                assignedClasses.push(String(chk.value || '').trim().toUpperCase());
            });
        }
    }

    let basePerms = rolePreset.permissions || {};
    let fullPermsObj = { ...basePerms };
    let overridesObj = {};
    document.querySelectorAll('.rbac-perm-switch').forEach(sw => {
        let k = sw.getAttribute('data-perm-key');
        let val = sw.checked;
        fullPermsObj[k] = val;
        if (Boolean(basePerms[k]) !== val) overridesObj[k] = val;
    });

    window._rbacCopySourceSnapshot = {
        student_id: u.student_id,
        full_name: u.full_name || u.student_id,
        role: role,
        roleLabel: rolePreset.label || role,
        isStudentSource: isStudentSource,
        permissions: fullPermsObj,
        overrides: overridesObj,
        assigned_subjects: assignedSubjects,
        assigned_classes: assignedClasses,
        class_subject_matrix: JSON.parse(JSON.stringify(u.class_subject_matrix || {}))
    };
    window._rbacCopySelectedIds = new Set();

    let modalId = 'rbac_copy_perm_modal';
    document.getElementById(modalId)?.remove();

    let roleFilterOptions = Object.keys(window.RBAC_ROLE_PRESETS || {})
        .filter(rKey => rKey !== 'admin' && rKey !== 'superadmin')
        .map(rKey => `<option value="${window._rbacEsc(rKey)}">${window._rbacEsc(window.RBAC_ROLE_PRESETS[rKey].label)}</option>`)
        .join('');

    let subjCountLabel = assignedSubjects.includes('ALL') ? 'Tất cả môn' : `${assignedSubjects.length} môn`;
    let clsCountLabel = assignedClasses.includes('ALL') ? 'Tất cả lớp' : `${assignedClasses.length} lớp`;
    let overrideCount = Object.keys(overridesObj).length;

    let html = `
    <div id="${modalId}" class="position-fixed top-0 start-0 w-100 h-100 d-flex flex-column animate__animated animate__fadeInUp" style="background: #212529; z-index: 10000000; height: 100dvh; max-height: 100dvh; overflow: hidden;">
        <style>
            @media (max-width: 767.98px) {
                #${modalId} .mobile-px-half { padding-left: 0.5px !important; padding-right: 0.5px !important; }
                #${modalId} .mobile-margin-0 { margin-left: 0 !important; margin-right: 0 !important; }
            }
            #${modalId} .unified-input {
                padding: 10px 15px !important;
                border-radius: 12px !important;
                font-size: 0.95rem !important;
                height: 48px !important;
                line-height: 1.5 !important;
                box-shadow: 0 2px 5px rgba(0,0,0,0.1) !important;
                background: #1a1d20 !important;
                border: 1px solid #2b3035 !important;
                color: #fff !important;
            }
            #${modalId} .unified-input:focus {
                border-color: #0ea5e9 !important;
                box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.15) !important;
                outline: none;
            }
            #${modalId} select.unified-input {
                padding-right: 36px !important;
            }
            #${modalId} .dark-label {
                font-size: 0.75rem;
                font-weight: 700;
                color: #adb5bd;
                margin-bottom: 4px;
                letter-spacing: 0.5px;
                display: block;
            }
        </style>

        <!-- HEADER -->
        <div class="d-flex justify-content-between align-items-center p-3 border-bottom border-secondary bg-dark flex-shrink-0" style="margin-left: -0.5px; margin-right: -0.5px;">
            <button type="button" class="btn btn-sm text-light fw-bold d-flex align-items-center p-0 shadow-none bg-transparent border-0" style="min-width: 72px;" onclick="if(!window._rbacCopySaving) document.getElementById('${modalId}')?.remove()">
                <i class="bi bi-chevron-left fs-5"></i><span class="ms-1">Thoát</span>
            </button>
            <div class="fw-bold text-white text-center text-truncate px-2" style="font-size: 0.98rem;">
                <i class="bi bi-copy me-1 text-info"></i>Sao Chép Phân Quyền
            </div>
            <div style="min-width: 72px;"></div>
        </div>

        <!-- BODY (TRƯỢT TỰ DO) -->
        <div class="flex-grow-1 overflow-auto custom-scrollbar p-0 p-md-3" style="min-height: 0;">
            <div class="mx-auto mobile-px-half py-2 py-md-1" style="max-width: 760px;">

                <!-- KHỐI NGUỒN SAO CHÉP -->
                <div class="rounded-4 p-3 mb-2 border border-secondary border-opacity-25" style="background: rgba(0,0,0,0.15);">
                    <div class="dark-label text-uppercase mb-1">Tài khoản nguồn sao chép</div>
                    <div class="d-flex align-items-center justify-content-between flex-wrap gap-2">
                        <div class="d-flex align-items-center flex-wrap gap-2">
                            <span class="fw-bold text-white" style="font-size: 1rem;">${window._rbacEsc(window._rbacCopySourceSnapshot.full_name)}</span>
                            <span class="badge bg-info bg-opacity-25 text-info border border-info border-opacity-50 px-2 py-1" style="font-size: 0.76rem;">ID: ${window._rbacEsc(u.student_id)}</span>
                        </div>
                        <span class="badge ${window._rbacEsc(rolePreset.badgeClass || 'bg-warning text-dark')} px-2 py-1" style="font-size: 0.76rem;">${window._rbacEsc(rolePreset.label)}</span>
                    </div>
                </div>

                <!-- KHỐI 1: CHỌN PHẦN MUỐN SAO CHÉP -->
                <div class="rounded-4 p-3 mb-2 border border-secondary border-opacity-25" style="background: rgba(0,0,0,0.15);">
                    <div class="dark-label text-uppercase text-warning mb-2">1. Chọn phần muốn sao chép</div>
                    <div class="d-flex flex-column gap-2" style="font-size: 0.9rem;">
                        <label class="d-flex align-items-center gap-3 p-2 px-3 rounded-3 text-white border border-secondary border-opacity-25" style="background: #1a1d20; cursor: pointer;">
                            <input type="checkbox" id="chk_rbac_copy_role_perms" class="form-check-input m-0 flex-shrink-0" checked>
                            <span>Vai trò (<b>${window._rbacEsc(rolePreset.label)}</b>) &amp; các công tắc quyền${overrideCount > 0 ? ` <span class="text-warning">(+${overrideCount} quyền riêng)</span>` : ''}</span>
                        </label>
                        ${!isStudentSource ? `
                        <label class="d-flex align-items-center gap-3 p-2 px-3 rounded-3 text-white border border-secondary border-opacity-25" style="background: #1a1d20; cursor: pointer;">
                            <input type="checkbox" id="chk_rbac_copy_subjects" class="form-check-input m-0 flex-shrink-0" checked>
                            <span>Học phần phụ trách (<b class="text-warning">${subjCountLabel}</b>)</span>
                        </label>
                        <label class="d-flex align-items-center gap-3 p-2 px-3 rounded-3 text-white border border-secondary border-opacity-25" style="background: #1a1d20; cursor: pointer;">
                            <input type="checkbox" id="chk_rbac_copy_classes" class="form-check-input m-0 flex-shrink-0" checked>
                            <span>Lớp quản lý &amp; Ma trận Lớp–Môn (<b class="text-success">${clsCountLabel}</b>)</span>
                        </label>` : ''}
                    </div>
                </div>

                <!-- KHỐI 2: CHỌN NGƯỜI NHẬN -->
                <div class="rounded-4 p-3 mb-2 border border-secondary border-opacity-25" style="background: rgba(0,0,0,0.15);">
                    <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
                        <div class="dark-label text-uppercase text-info mb-0">
                            2. Chọn người nhận (<span id="rbac_copy_sel_count" class="text-warning">0</span> đã chọn)
                        </div>
                        <div class="d-flex gap-2">
                            <button type="button" class="btn btn-sm btn-outline-info rounded-pill px-3 py-1 fw-bold" style="font-size: 0.74rem;" onclick="window.select_all_rbac_copy_targets(true)">Chọn lọc</button>
                            <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3 py-1 fw-bold" style="font-size: 0.74rem;" onclick="window.select_all_rbac_copy_targets(false)">Bỏ chọn</button>
                        </div>
                    </div>

                    <div class="row g-2 mobile-margin-0 mb-3">
                        <div class="col-12 col-md-5 px-0 px-md-1">
                            <label class="dark-label" for="rbac_copy_filter_role">Lọc theo Vai trò</label>
                            <select id="rbac_copy_filter_role" class="form-select unified-input text-warning" onchange="window.render_rbac_copy_target_list()">
                                <option value="all">Tất cả Role</option>
                                ${roleFilterOptions}
                            </select>
                        </div>
                        <div class="col-12 col-md-7 px-0 px-md-1">
                            <label class="dark-label" for="rbac_copy_search_input">Tìm kiếm tài khoản</label>
                            <input type="text" id="rbac_copy_search_input" class="form-control unified-input" placeholder="Tìm mã ID, họ tên, lớp, đơn vị..." oninput="window.render_rbac_copy_target_list()">
                        </div>
                    </div>

                    <div id="rbac_copy_targets_list" class="d-flex flex-column gap-2"></div>

                    <div class="text-white-50 mt-3 pt-2 border-top border-secondary border-opacity-25" style="font-size: 0.76rem;">
                        🛡️ Tài khoản Admin được bảo vệ và không hiển thị. Mật khẩu, họ tên, lớp của người nhận được giữ nguyên.
                    </div>
                </div>

            </div>
        </div>

        <!-- FOOTER (CHỐT ĐÁY) -->
        <div class="border-top border-secondary bg-dark flex-shrink-0 d-flex w-100 mt-auto" style="margin-left: -0.5px; margin-right: -0.5px;">
            <button type="button" class="btn fw-bold py-3 flex-grow-1 d-flex justify-content-center align-items-center text-white-50 bg-transparent border-0 border-end border-secondary" style="border-radius: 0; font-size: 0.9rem;" onclick="if(!window._rbacCopySaving) document.getElementById('${modalId}')?.remove()">
                <i class="bi bi-x-lg me-2"></i><span>HỦY</span>
            </button>
            <button type="button" id="btn_rbac_confirm_copy" class="btn fw-bold py-3 flex-grow-1 d-flex justify-content-center align-items-center text-info bg-transparent border-0" style="border-radius: 0; font-size: 0.9rem;" onclick="window.execute_rbac_copy_permissions()">
                <i class="bi bi-check2-circle me-2"></i><span>ÁP DỤNG CHO 0 NGƯỜI</span>
            </button>
        </div>

    </div>`;

    document.body.insertAdjacentHTML('beforeend', html);
    window.render_rbac_copy_target_list();
};

window.get_filtered_rbac_copy_targets = function() {
    let srcId = String(window._rbacCopySourceSnapshot?.student_id || '').trim().toLowerCase();
    let roleFilter = document.getElementById('rbac_copy_filter_role')?.value || 'all';
    let q = (document.getElementById('rbac_copy_search_input')?.value || '').trim().toLowerCase();

    return (window._rbacUsersCache || []).filter(item => {
        let sid = String(item.student_id || '').trim().toLowerCase();
        let r = String(item.role || '').trim().toLowerCase();
        if (!sid || sid === srcId) return false;
        if (r === 'admin' || r === 'superadmin') return false;
        if (roleFilter !== 'all' && r !== roleFilter) return false;
        if (q) {
            let hay = `${item.student_id || ''} ${item.full_name || ''} ${item.class_code || ''} ${item.nganh_hoc || ''}`.toLowerCase();
            if (!hay.includes(q)) return false;
        }
        return true;
    });
};



window.update_rbac_copy_counter = function() {
    let cnt = window._rbacCopySelectedIds ? window._rbacCopySelectedIds.size : 0;
    let cntEl = document.getElementById('rbac_copy_sel_count');
    let btnEl = document.getElementById('btn_rbac_confirm_copy');
    if (cntEl) cntEl.textContent = cnt;
    if (btnEl && !window._rbacCopySaving) {
        btnEl.innerHTML = `<i class="bi bi-check2-circle me-2"></i><span>ÁP DỤNG CHO ${cnt} NGƯỜI</span>`;
    }
};

window.render_rbac_copy_target_list = function() {
    let box = document.getElementById('rbac_copy_targets_list');
    if (!box) return;
    let list = window.get_filtered_rbac_copy_targets();
    let selectedSet = window._rbacCopySelectedIds || new Set();

    if (list.length === 0) {
        box.innerHTML = `<div class="text-center text-white-50 py-4 rounded-3 border border-secondary border-opacity-25" style="background: #1a1d20; font-size: 0.86rem;">Không tìm thấy tài khoản phù hợp.</div>`;
        window.update_rbac_copy_counter();
        return;
    }

    box.innerHTML = list.map(item => {
        let checked = selectedSet.has(item.student_id);
        let rInfo = window.RBAC_ROLE_PRESETS[item.role] || { label: item.role || 'k12', badgeClass: 'bg-secondary' };
        let meta = [item.class_code, item.nganh_hoc].filter(Boolean).join(' • ');
        return `
        <label class="d-flex align-items-center justify-content-between gap-2 p-2 px-3 rounded-3" style="background: ${checked ? 'rgba(14,165,233,0.14)' : '#1a1d20'}; border: 1px solid ${checked ? '#0ea5e9' : '#2b3035'}; cursor: pointer; transition: 0.15s;">
            <div class="d-flex align-items-center gap-3" style="min-width: 0; flex: 1;">
                <input type="checkbox" class="form-check-input m-0 flex-shrink-0" value="${window._rbacEsc(item.student_id)}" ${checked ? 'checked' : ''} onchange="window.toggle_rbac_copy_target(this.value, this.checked)">
                <div style="min-width: 0;">
                    <div class="fw-bold text-white text-truncate" style="font-size: 0.9rem;">${window._rbacEsc(item.full_name || item.student_id)}</div>
                    <div class="text-white-50 text-truncate" style="font-size: 0.76rem;">${window._rbacEsc(item.student_id)}${meta ? ' • ' + window._rbacEsc(meta) : ''}</div>
                </div>
            </div>
            <span class="badge ${window._rbacEsc(rInfo.badgeClass || 'bg-secondary')} flex-shrink-0 px-2 py-1" style="font-size: 0.7rem;">${window._rbacEsc(rInfo.label)}</span>
        </label>`;
    }).join('');

    window.update_rbac_copy_counter();
};

window.toggle_rbac_copy_target = function(studentId, checked) {
    if (!window._rbacCopySelectedIds) window._rbacCopySelectedIds = new Set();
    if (checked) window._rbacCopySelectedIds.add(studentId);
    else window._rbacCopySelectedIds.delete(studentId);
    window.render_rbac_copy_target_list();
};

window.select_all_rbac_copy_targets = function(selectAll) {
    if (!window._rbacCopySelectedIds) window._rbacCopySelectedIds = new Set();
    if (selectAll) {
        window.get_filtered_rbac_copy_targets().forEach(item => window._rbacCopySelectedIds.add(item.student_id));
    } else {
        window._rbacCopySelectedIds.clear();
    }
    window.render_rbac_copy_target_list();
};

window.execute_rbac_copy_permissions = async function(skipConfirm = false) {
    if (window._rbacCopySaving) return;
    let src = window._rbacCopySourceSnapshot;
    let targetIds = Array.from(window._rbacCopySelectedIds || []);

    let copyRolePerms = Boolean(document.getElementById('chk_rbac_copy_role_perms')?.checked);
    let copySubjects = !src?.isStudentSource && Boolean(document.getElementById('chk_rbac_copy_subjects')?.checked);
    let copyClasses = !src?.isStudentSource && Boolean(document.getElementById('chk_rbac_copy_classes')?.checked);

    if (!copyRolePerms && !copySubjects && !copyClasses) {
        return window.show_toast("⚠️ Vui lòng chọn ít nhất 1 mục cần sao chép!", true);
    }
    if (targetIds.length === 0) {
        return window.show_toast("⚠️ Vui lòng chọn ít nhất 1 người nhận!", true);
    }

    let parts = [];
    if (copyRolePerms) parts.push('Vai trò & Công tắc quyền');
    if (copySubjects) parts.push('Học phần phụ trách');
    if (copyClasses) parts.push('Lớp quản lý & Ma trận Lớp–Môn');

    // Hiện hộp thoại xác nhận nền tối đồng bộ với RBAC Studio thay cho confirm() mặc định của trình duyệt
    if (!skipConfirm) {
        document.getElementById('rbac_copy_confirm_overlay')?.remove();
        let targetNames = targetIds.map(id => {
            let found = (window._rbacUsersCache || []).find(x => x.student_id === id);
            return found ? `${found.full_name || id} (${id})` : id;
        });
        let previewNames = targetNames.slice(0, 5).map(n => `<div>• ${window._rbacEsc(n)}</div>`).join('');
        let moreHtml = targetNames.length > 5 ? `<div class="text-white-50 fst-italic">... và ${targetNames.length - 5} tài khoản khác</div>` : '';

        let confirmHtml = `
        <div id="rbac_copy_confirm_overlay" class="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3" style="background: rgba(0,0,0,0.72); z-index: 10000001;" onclick="if(event.target.id==='rbac_copy_confirm_overlay') this.remove()">
            <div class="rounded-3 border border-info border-opacity-50 shadow-lg w-100" style="max-width: 430px; background: #181b1f; overflow: hidden;">
                <div class="px-3 py-2 border-bottom border-secondary bg-dark d-flex align-items-center justify-content-between">
                    <span class="fw-bold text-warning" style="font-size: 0.86rem;"><i class="bi bi-exclamation-triangle-fill me-1"></i>Xác nhận sao chép quyền</span>
                    <button type="button" class="btn btn-sm text-white-50 border-0 p-0 shadow-none" onclick="document.getElementById('rbac_copy_confirm_overlay')?.remove()"><i class="bi bi-x-lg"></i></button>
                </div>
                <div class="p-3 d-flex flex-column gap-2" style="font-size: 0.8rem;">
                    <div class="text-white-50">Sao chép từ: <b class="text-white">${window._rbacEsc(src.full_name)}</b> <span class="text-info">(${window._rbacEsc(src.student_id)})</span></div>
                    <div class="p-2 rounded-2" style="background: #121417; border: 1px solid #262b31;">
                        <div class="fw-bold text-warning mb-1" style="font-size: 0.72rem;">NỘI DUNG ÁP DỤNG:</div>
                        <div class="d-flex flex-wrap gap-1">
                            ${parts.map(p => `<span class="badge bg-info bg-opacity-25 text-info border border-info border-opacity-50" style="font-size: 0.7rem;">${window._rbacEsc(p)}</span>`).join('')}
                        </div>
                    </div>
                    <div class="p-2 rounded-2" style="background: #121417; border: 1px solid #262b31;">
                        <div class="fw-bold text-success mb-1" style="font-size: 0.72rem;">NGƯỜI NHẬN (${targetIds.length} tài khoản):</div>
                        <div class="text-white" style="font-size: 0.75rem; max-height: 120px; overflow-y: auto;">
                            ${previewNames}${moreHtml}
                        </div>
                    </div>
                </div>
                <div class="d-flex gap-2 px-3 py-2 border-top border-secondary bg-dark">
                    <button type="button" class="btn btn-sm btn-outline-secondary fw-bold flex-grow-1" onclick="document.getElementById('rbac_copy_confirm_overlay')?.remove()">Quay lại</button>
                    <button type="button" class="btn btn-sm btn-info text-dark fw-bold flex-grow-1" onclick="document.getElementById('rbac_copy_confirm_overlay')?.remove(); window.execute_rbac_copy_permissions(true);">
                        <i class="bi bi-check2-circle me-1"></i>Xác nhận áp dụng
                    </button>
                </div>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', confirmHtml);
        return;
    }

    const clientDb = typeof db !== 'undefined' ? db : window._supabase;
    let btnEl = document.getElementById('btn_rbac_confirm_copy');
    window._rbacCopySaving = true;
    if (btnEl) {
        btnEl.disabled = true;
        btnEl.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span>Đang áp dụng...`;
    }

    let okCount = 0;
    let failList = [];

    try {
        let existingMap = {};
        if (clientDb && targetIds.length > 0) {
            for (let i = 0; i < targetIds.length; i += 200) {
                let chunk = targetIds.slice(i, i + 200);
                try {
                    let { data: exRows } = await clientDb
                        .from('users')
                        .select('student_id, permissions, rbac_config')
                        .in('student_id', chunk);
                    (exRows || []).forEach(row => { existingMap[row.student_id] = row; });
                } catch (_) {}
            }
        }

        for (let targetId of targetIds) {
            let t = (window._rbacUsersCache || []).find(x => x.student_id === targetId);
            if (!t) continue;

            let exRow = existingMap[t.student_id] || {};
            let exCfg = (exRow.rbac_config && typeof exRow.rbac_config === 'object')
                ? exRow.rbac_config
                : (t._raw_rbac_config && typeof t._raw_rbac_config === 'object' ? t._raw_rbac_config : {});
            let existingPermStr = String(exRow.permissions ?? t.permissions_text ?? '');

            let finalRole = copyRolePerms ? src.role : (t.role || 'k12');
            let finalIsAdmin = window.is_rbac_admin_role(finalRole);
            let finalPreset = window.get_rbac_preset_for_role(finalRole);
            let finalIsStudent = window.is_rbac_student_role(finalRole);

            let finalPerms = copyRolePerms ? { ...src.permissions } : { ...(t.permissions || finalPreset.permissions || {}) };
            let finalOverrides = copyRolePerms ? { ...src.overrides } : { ...(t.overrides || {}) };
            let finalLegacyPerm = finalIsAdmin
                ? 'all'
                : (finalIsStudent
                    ? window.sanitize_student_view_perms(existingPermStr)
                    : window.compute_legacy_perm_string(finalRole, finalPerms));

            let finalSubjects = finalIsAdmin
                ? ['ALL']
                : (finalIsStudent ? [] : (copySubjects ? [...src.assigned_subjects] : [...(t.assigned_subjects || [])]));
            let finalClasses = finalIsStudent ? [] : (copyClasses ? [...src.assigned_classes] : [...(t.assigned_classes || [])]);

            let rawMatrix = finalIsStudent
                ? {}
                : (copyClasses ? JSON.parse(JSON.stringify(src.class_subject_matrix || {})) : JSON.parse(JSON.stringify(t.class_subject_matrix || {})));

            let cleanMatrix = {};
            if (!finalIsStudent && !finalClasses.includes('ALL') && rawMatrix) {
                let allowedSubjSet = new Set(finalSubjects.map(s => String(s || '').trim().toLowerCase()));
                let isAllSubj = allowedSubjSet.has('all');
                Object.keys(rawMatrix).forEach(cls => {
                    let normCls = String(cls || '').trim().toUpperCase();
                    if (!finalClasses.includes(normCls)) return;
                    let rawList = Array.isArray(rawMatrix[cls]) ? rawMatrix[cls] : [];
                    let validList = [...new Set(
                        rawList.map(s => String(s || '').trim().toLowerCase())
                            .filter(s => s && s !== 'all' && (isAllSubj || allowedSubjSet.has(s)))
                    )];
                    if (validList.length > 0) cleanMatrix[normCls] = validList;
                });
            }

            let targetStatus = t.status || exCfg.status || 'active';
            let rbacConfig = {
                ...exCfg,
                role: finalRole,
                status: targetStatus,
                assigned_subjects: finalSubjects,
                assigned_classes: finalClasses,
                class_subject_matrix: cleanMatrix,
                overrides: finalOverrides,
                permissions: finalPerms,
                updated_at: new Date().toISOString()
            };

            let updatePayload = {
                role: finalRole,
                permissions: finalLegacyPerm,
                assigned_subjects: finalSubjects,
                rbac_config: rbacConfig
            };

            try {
                let res = await clientDb.from('users').update(updatePayload).eq('student_id', t.student_id);
                if (res.error) {
                    let safePayload = {
                        role: finalRole,
                        permissions: finalLegacyPerm,
                        rbac_config: rbacConfig
                    };
                    let retry = await clientDb.from('users').update(safePayload).eq('student_id', t.student_id);
                    if (retry.error) throw retry.error;
                }

                if (copyRolePerms && ['ktyh_dean', 'ktyh_head', 'ktyh_academic', 'ktyh_specialist', 'timekeeper', 'teacher'].includes(finalRole)) {
                    try {
                        await clientDb.from('staff_profiles').update({ ktyh_role: finalRole }).eq('staff_code', t.student_id);
                    } catch (_) {}
                }

                let updatedRowForNorm = {
                    student_id: t.student_id,
                    full_name: t.full_name,
                    role: finalRole,
                    class_code: t.class_code || null,
                    nganh_hoc: t.nganh_hoc || null,
                    permissions: finalLegacyPerm,
                    status: targetStatus,
                    assigned_subjects: finalSubjects,
                    rbac_config: rbacConfig
                };

                let normalized = window.normalize_user_row_for_rbac(updatedRowForNorm);
                if (normalized) {
                    normalized.permissions_text = finalLegacyPerm;
                    normalized._raw_rbac_config = rbacConfig;
                }
                let idx = window._rbacUsersCache.findIndex(x => x.student_id === t.student_id);
                if (idx !== -1) window._rbacUsersCache[idx] = normalized;

                if (String(window.current_student_id || '').trim().toLowerCase() === String(t.student_id).toLowerCase()) {
                    window.current_rbac_profile = normalized;
                    if (typeof window.hydrate_current_user_perms === 'function') {
                        window.hydrate_current_user_perms(updatedRowForNorm);
                    }
                }
                okCount++;
            } catch (e) {
                failList.push(`${t.student_id} (${e.message || 'lỗi'})`);
            }
        }

        document.getElementById('rbac_copy_perm_modal')?.remove();
        window.populate_tier_filter_dropdowns();
        window.render_rbac_user_list();

        if (failList.length === 0) {
            window.show_toast(`✅ Đã sao chép phân quyền thành công cho ${okCount} tài khoản!`);
        } else {
            window.show_toast(`⚠️ Thành công ${okCount}, lỗi ${failList.length}: ${failList.slice(0, 2).join(', ')}`, true);
        }
    } finally {
        window._rbacCopySaving = false;
    }
};

// 8. NHẬP LÔ EXCEL / TSV THEO CHUẨN ROLE GỐC
window.open_rbac_bulk_import_modal = function() {
    let subId = 'rbac_bulk_import_submodal';
    let old = document.getElementById(subId);
    if (old) old.remove();

    let roleOptionsHtml = Object.keys(window.RBAC_ROLE_PRESETS).map(rKey => {
        return `<option value="${window._rbacEsc(rKey)}">${window._rbacEsc(window.RBAC_ROLE_PRESETS[rKey].label)}</option>`;
    }).join('');

    let html = `
    <div id="${subId}" class="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3" style="background: rgba(0,0,0,0.82); z-index: 99999999;">
        <div class="rbac-card w-100" style="max-width: 650px; background: #1a1d20; border: 1px solid #38bdf8;">
            <div class="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom border-secondary">
                <h6 class="fw-bold text-info mb-0"><i class="bi bi-file-earmark-spreadsheet-fill me-1"></i> NHẬP LÔ TÀI KHOẢN THEO ROLE GỐC</h6>
                <button class="btn-close btn-close-white" onclick="document.getElementById('${subId}').remove()"></button>
            </div>
            <div class="row g-2 mb-2">
                <div class="col-4">
                    <label class="text-white-50 small fw-bold">Gán vào Role</label>
                    <select id="bulk_rbac_role" class="form-select rbac-input-sm text-warning">${roleOptionsHtml}</select>
                </div>
                <div class="col-4">
                    <label class="text-white-50 small fw-bold">Mật khẩu (Trống = Ngẫu nhiên)</label>
                    <input type="text" id="bulk_rbac_default_pass" class="form-control rbac-input-sm" value="" placeholder="Tự sinh 8 ký tự">
                </div>
                <div class="col-4">
                    <label class="text-white-50 small fw-bold">Lớp / Bộ môn mặc định</label>
                    <input type="text" id="bulk_rbac_default_dept" class="form-control rbac-input-sm" placeholder="VD: XN_K21, BM KTXN...">
                </div>
            </div>
            <textarea id="bulk_rbac_tsv_text" class="form-control rbac-input-sm font-monospace" style="height: 150px !important;" placeholder="GV_MINH\tThS. Nguyễn Văn Minh\tBM Vi Sinh\n231001\tTrần Thị Ngọc\tXN_K21"></textarea>
            <div class="d-flex justify-content-end gap-2 mt-2">
                <button class="btn btn-sm btn-secondary fw-bold px-3" onclick="document.getElementById('${subId}').remove()">Hủy</button>
                <button class="btn btn-sm btn-info fw-bold text-dark px-4" onclick="window.execute_rbac_bulk_import()">
                    <i class="bi bi-check2-all me-1"></i> Lưu hàng loạt
                </button>
            </div>
        </div>
    </div>`;

    document.body.insertAdjacentHTML('beforeend', html);
};

window.execute_rbac_bulk_import = async function() {
    let raw = document.getElementById('bulk_rbac_tsv_text')?.value || '';
    let role = document.getElementById('bulk_rbac_role')?.value || 'k12';
    let defaultPass = document.getElementById('bulk_rbac_default_pass')?.value?.trim() || '';
    let defaultDept = document.getElementById('bulk_rbac_default_dept')?.value?.trim() || '';
    let lines = raw.split(/\r?\n/).map(l => l.trim()).filter(l => l !== '');

    if (lines.length === 0) return window.show_toast("⚠️ Vui lòng dán dữ liệu từ Excel!", true);

    let preset = window.RBAC_ROLE_PRESETS[role] || window.RBAC_ROLE_PRESETS.k12;
    let isStudentRole = (role === 'k12' || role === 'medical' || preset.groupType === 'student');
    let records = [];

    lines.forEach(line => {
        let parts = line.includes('\t') ? line.split('\t') : line.split(',');
        let uid = (parts[0] || '').trim();
        let name = (parts[1] || '').trim() || uid;
        let dept = (parts[2] || '').trim() || defaultDept;
        if (!uid) return;

        let itemPass = defaultPass || (typeof window.generate_random_password === 'function'
            ? window.generate_random_password(8)
            : Math.random().toString(36).slice(-8));

        records.push({
            student_id: uid,
            password: itemPass,
            full_name: name,
            role: role,
            class_code: isStudentRole ? dept.toUpperCase() : null,
            nganh_hoc: dept,
            permissions: isStudentRole ? '' : (preset.legacyPermText || ''),
            status: 'active',
            assigned_subjects: role === 'admin' ? ['ALL'] : [],
            rbac_config: {
                role: role,
                status: 'active',
                assigned_subjects: role === 'admin' ? ['ALL'] : [],
                assigned_classes: role === 'admin' ? ['ALL'] : [],
                class_subject_matrix: {},
                overrides: {},
                permissions: { ...preset.permissions }
            }
        });
    });

    try {
        const clientDb = typeof db !== 'undefined' ? db : window._supabase;
        let { error } = await clientDb.from('users').upsert(records, { onConflict: 'student_id' });
        if (error) {
            let safeRecords = records.map(r => ({
                student_id: r.student_id, password: r.password, full_name: r.full_name,
                role: r.role, class_code: r.class_code, nganh_hoc: r.nganh_hoc, permissions: r.permissions
            }));
            let retry = await clientDb.from('users').upsert(safeRecords, { onConflict: 'student_id' });
            if (retry.error) throw retry.error;
        }
        if (!defaultPass && typeof XLSX !== 'undefined' && records.length > 0) {
            const credRows = records.map((r, i) => ({
                "STT": i + 1, "Mã ID": r.student_id, "Họ và tên": r.full_name,
                "Mật khẩu ngẫu nhiên": r.password, "Role": r.role, "Lớp / Đơn vị": r.nganh_hoc
            }));
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(credRows), "MatKhau_NhapLo");
            XLSX.writeFile(wb, `Mat_Khau_Nhap_Lo_${role}_${new Date().toISOString().slice(0, 10)}.xlsx`);
        }
        document.getElementById('rbac_bulk_import_submodal')?.remove();
        await window.load_rbac_users_from_db();
        window.show_toast(`✅ Đã nhập ${records.length} tài khoản theo chuẩn Role "${preset.label}"!`);
    } catch (e) {
        window.show_toast("❌ Lỗi nhập hàng loạt: " + e.message, true);
    }
};

// 9. LỚP BẢO VỆ THỰC THI QUYỀN TỰ ĐỘNG CHO TOÀN HỆ THỐNG
window.install_rbac_runtime_guards = function() {
    if (window._rbacGuardsInstalled) return;
    window._rbacGuardsInstalled = true;

    const wrapGuard = (fnName, checkFn) => {
        const orig = window[fnName];
        if (typeof orig !== 'function') return;
        window[fnName] = function(...args) {
            if (!checkFn(...args)) return;
            return orig.apply(this, args);
        };
    };

    wrapGuard('open_subject_modal', () => window.has_permission('sys_manage_subjects'));
    wrapGuard('remove_subject', () => window.has_permission('sys_manage_subjects'));
    wrapGuard('open_create_class_modal', () => window.has_permission('sys_manage_users_classes'));
    wrapGuard('remove_class', (classCode) => window.can_manage_class(classCode));
    wrapGuard('remove_user', () => window.has_permission('sys_manage_users_classes'));
    wrapGuard('open_admin_history_modal', () => window.has_permission('sys_view_server_logs'));
    wrapGuard('render_result_management', () => window.has_permission('exam_export_score_excel'));
    wrapGuard('delete_entire_lesson', () => window.has_permission('bank_delete_questions', window.current_subject));
    wrapGuard('quick_start_lesson', () => window.has_permission('student_can_practice'));
    wrapGuard('toggle_inventory_popover', () => window.has_permission('student_use_gift_shop'));
};

window.addEventListener('load', () => {
    window.sync_rbac_role_templates_from_cloud();
    window.install_rbac_runtime_guards();
});

// 📊 Tách riêng quyền "Xem Thống kê (Biểu đồ)" (exam_view_stats) cho menu render_result_management (chống chớp 0ms)
(function initViewStatsPermission() {
    const PERM_KEY = 'exam_view_stats';

    // Chèn CSS ẩn tức thì ở 0ms trước khi trình duyệt kịp vẽ khung hình (triệt tiêu 100% hiện tượng chớp thẻ)
    const ensureAntiFlashCss = () => {
        if (document.getElementById('rbac_stats_antiflash_css')) return;
        const st = document.createElement('style');
        st.id = 'rbac_stats_antiflash_css';
        st.textContent = `
            html.rbac-hide-stats-menu [onclick*="render_result_management"] {
                display: none !important;
            }
            html.rbac-hide-stats-menu #rbac_permission_studio_modal [onclick*="render_result_management"],
            html.rbac-hide-stats-menu #rbac_matrix_studio_modal [onclick*="render_result_management"] {
                display: revert !important;
            }
            html.rbac-hide-stats-menu [class*="col-"]:has(> [onclick*="render_result_management"]):not(:has(#dash_subject_cards_container)) {
                display: none !important;
            }
        `;
        (document.head || document.documentElement).appendChild(st);
    };
    ensureAntiFlashCss();

    // 1. Đăng ký công tắc vào RBAC Studio (nhóm Phòng thi) & đặt mặc định cho các Role
    const registerStatsPermDef = () => {
        const examItems = window.RBAC_PERMISSION_DEFINITIONS?.exam_group?.items;
        if (Array.isArray(examItems) && !examItems.some(i => i.key === PERM_KEY)) {
            examItems.push({
                key: PERM_KEY,
                title: 'Xem Thống kê (Biểu đồ)',
                desc: 'Hiển thị menu Thống kê phân tích phổ điểm, tỷ lệ đúng/sai',
                icon: 'bi-bar-chart-line-fill'
            });
        }
        [window.RBAC_ROLE_PRESETS, window.DEFAULT_RBAC_ROLE_TEMPLATES].forEach(presets => {
            if (!presets || typeof presets !== 'object') return;
            Object.keys(presets).forEach(rKey => {
                const perms = presets[rKey]?.permissions;
                if (perms && typeof perms[PERM_KEY] === 'undefined') {
                    perms[PERM_KEY] = (rKey === 'admin' || rKey === 'superadmin');
                }
            });
        });
    };

    // 2. Kiểm tra quyền hiện tại (chỉ mở cho Admin hoặc tài khoản đã bật exam_view_stats)
    const canViewStatsMenu = () => {
        const profile = window.current_rbac_profile || {};
        const u = window.current_user_obj || window.currentUser || {};
        const role = String(profile.role || u.role || window.current_user_role || '').trim().toLowerCase();
        if (role === 'admin' || role === 'superadmin') return true;

        if (typeof window.has_rbac_permission === 'function') {
            return Boolean(window.has_rbac_permission(PERM_KEY));
        }
        if (profile.overrides && typeof profile.overrides[PERM_KEY] === 'boolean') return profile.overrides[PERM_KEY];
        if (profile.permissions && typeof profile.permissions[PERM_KEY] === 'boolean') return profile.permissions[PERM_KEY];
        return false;
    };

    // 3. Đồng bộ legacyPerms.stats + bật/tắt cờ CSS + ẩn cột bọc ngoài ngay lập tức (không dùng setTimeout trễ)
    const syncStatsMenuVisibility = () => {
        ensureAntiFlashCss();
        registerStatsPermDef();

        const hasSession = Boolean(
            window.current_rbac_profile ||
            window.current_student_id ||
            window.current_user_role ||
            localStorage.getItem('student_id')
        );
        if (!hasSession) {
            document.documentElement.classList.remove('rbac-hide-stats-menu');
            return;
        }

        const allowStats = canViewStatsMenu();
        document.documentElement.classList.toggle('rbac-hide-stats-menu', !allowStats);

        if (window.currentUserPerms && Array.isArray(window.currentUserPerms.stats)) {
            if (!allowStats && window.currentUserPerms.stats.length > 0) {
                window.currentUserPerms.stats = [];
            } else if (allowStats && window.currentUserPerms.stats.length === 0) {
                window.currentUserPerms.stats = ['all'];
            }
        }

        document.querySelectorAll('[onclick*="render_result_management"]').forEach(el => {
            if (el.closest('#rbac_permission_studio_modal, #rbac_matrix_studio_modal')) return;
            let target = el;
            const colWrap = el.closest('.col-12, .col-sm-6, .col-md-6, .col-md-4, .col-lg-4, .col-lg-3');
            if (
                colWrap &&
                !colWrap.contains(document.getElementById('dash_subject_cards_container')) &&
                colWrap.querySelectorAll('.admin-dash-card').length <= 1
            ) {
                target = colWrap;
            }
            target.classList.toggle('d-none', !allowStats);
        });

        // Bọc các hàm nạp quyền & vẽ màn hình chính để xóa currentUserPerms.stats TRƯỚC KHI render DOM
        ['hydrate_current_user_perms', 'back_to_subject_select', 'render_admin_hub'].forEach(fnName => {
            if (typeof window[fnName] === 'function' && !window[fnName]._statsBeforeRenderWrapped) {
                const origFn = window[fnName];
                const wrapped = function(...args) {
                    if (!canViewStatsMenu() && window.currentUserPerms && Array.isArray(window.currentUserPerms.stats)) {
                        window.currentUserPerms.stats = [];
                    }
                    const res = origFn.apply(this, args);
                    if (res && typeof res.then === 'function') {
                        return res.then(val => { syncStatsMenuVisibility(); return val; });
                    }
                    syncStatsMenuVisibility();
                    return res;
                };
                wrapped._statsBeforeRenderWrapped = true;
                window[fnName] = wrapped;
            }
        });

        if (typeof window.render_result_management === 'function' && !window.render_result_management._statsPermWrapped) {
            const origFn = window.render_result_management;
            const wrapped = function(...args) {
                if (!canViewStatsMenu()) {
                    window.show_toast?.('⛔ Tài khoản của bạn chưa được cấp quyền Xem Thống kê (Biểu đồ)!', true);
                    return;
                }
                return origFn.apply(this, args);
            };
            wrapped._statsPermWrapped = true;
            window.render_result_management = wrapped;
        }
    };

    const boot = () => {
        syncStatsMenuVisibility();
        [150, 500, 1200].forEach(ms => setTimeout(syncStatsMenuVisibility, ms));
        if (document.body) {
            new MutationObserver(syncStatsMenuVisibility).observe(document.body, { childList: true, subtree: true });
        }
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();


// =========================================================================
// 🔐 QUẢN LÝ MẬT KHẨU: TỰ ĐỔI MẬT KHẨU (MỌI USER) & RESET TOÀN BỘ (ADMIN)
// UI/UX: Chuẩn Super App Tràn Viền (3 phân khu + Unified Design)
// =========================================================================
(function initPasswordManagementModule() {
    if (window._pwdMgmtModuleInitialized) return;
    window._pwdMgmtModuleInitialized = true;

    const esc = (str) => String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const getDb = () => (typeof db !== 'undefined' ? db : window._supabase);

    const getCurrentSid = () => String(
        window.current_student_id ||
        window.current_rbac_profile?.student_id ||
        window.current_user_obj?.student_id ||
        window.currentUser?.student_id ||
        localStorage.getItem('student_id') ||
        ''
    ).trim();

    const isAdminUser = () => {
        const profile = window.current_rbac_profile || {};
        const u = window.current_user_obj || window.currentUser || {};
        const role = String(profile.role || u.role || window.current_user_role || '').trim().toLowerCase();
        return role === 'admin' || role === 'superadmin';
    };

    const makeRandomPwd = (len = 8) => {
        if (typeof window.generate_random_password === 'function') {
            return window.generate_random_password(len);
        }
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
        let out = '';
        for (let i = 0; i < len; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
        return out;
    };

    // CSS lõi Unified Design + Nút tròn trong suốt ngoài thanh công cụ
    const ensurePasswordUiCss = () => {
        if (document.getElementById('pwd_unified_superapp_css')) return;
        const st = document.createElement('style');
        st.id = 'pwd_unified_superapp_css';
        st.textContent = `
            @media (max-width: 767.98px) {
                .mobile-px-half { padding-left: 0.5px !important; padding-right: 0.5px !important; }
                .mobile-margin-0 { margin-left: 0 !important; margin-right: 0 !important; }
            }
            .unified-input {
                padding: 10px 15px !important;
                border-radius: 12px !important;
                font-size: 0.95rem !important;
                height: 48px !important;
                line-height: 1.5 !important;
                box-shadow: 0 2px 5px rgba(0,0,0,0.1) !important;
                background: #1a1d20 !important;
                border: 1px solid #2b3035 !important;
                color: #fff !important;
            }
            .unified-input:focus {
                border-color: #0ea5e9 !important;
                box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.15) !important;
                outline: none;
            }
            select.unified-input {
                padding-right: 36px !important;
            }
            .dark-label {
                font-size: 0.75rem;
                font-weight: 700;
                color: #adb5bd;
                margin-bottom: 4px;
                letter-spacing: 0.5px;
                display: block;
            }
            .pwd-eye-toggle-btn {
                position: absolute;
                top: 50%;
                right: 10px;
                transform: translateY(-50%);
                width: 32px;
                height: 32px;
                padding: 0;
                border-radius: 50%;
                background: transparent;
                border: 1px solid rgba(255, 255, 255, 0.25);
                color: rgba(255, 255, 255, 0.8);
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                transition: 0.15s;
            }
            .pwd-eye-toggle-btn:hover {
                border-color: #ffffff;
                color: #ffffff;
            }
            .btn-tiktok-outline-circle {
                width: 36px;
                height: 36px;
                padding: 0 !important;
                border-radius: 50% !important;
                background: transparent !important;
                border: 1px solid rgba(255, 255, 255, 0.72) !important;
                color: #ffffff !important;
                display: inline-flex !important;
                align-items: center !important;
                justify-content: center !important;
                box-shadow: 0 2px 8px rgba(0, 0, 0, 0.38) !important;
                transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease !important;
                flex-shrink: 0;
                cursor: pointer;
                outline: none !important;
            }
            .btn-tiktok-outline-circle.btn-tiktok-sm {
                width: 30px;
                height: 30px;
            }
            .btn-tiktok-outline-circle i {
                font-size: 0.98rem;
                line-height: 1;
                filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.7));
            }
            .btn-tiktok-outline-circle.btn-tiktok-sm i {
                font-size: 0.82rem;
            }
            .btn-tiktok-outline-circle:hover,
            .btn-tiktok-outline-circle:focus-visible {
                background: transparent !important;
                border-color: #ffffff !important;
                transform: scale(1.06);
                box-shadow: 0 3px 12px rgba(0, 0, 0, 0.5) !important;
            }
            .btn-tiktok-outline-circle:active {
                transform: scale(0.94);
            }
        `;
        document.head.appendChild(st);
    };

    window.toggle_pwd_eye_input = function(inputId, btnEl) {
        const inp = document.getElementById(inputId);
        if (!inp) return;
        const isPass = inp.type === 'password';
        inp.type = isPass ? 'text' : 'password';
        const icon = btnEl?.querySelector('i');
        if (icon) icon.className = isPass ? 'bi bi-eye-slash' : 'bi bi-eye';
    };

    // ---------------------------------------------------------------------
    // PHẦN 1: TỰ ĐỔI MẬT KHẨU CHO CHÍNH MÌNH (SUPER APP TRÀN VIỀN)
    // ---------------------------------------------------------------------
    window.open_self_change_password_modal = function() {
        ensurePasswordUiCss();
        const sid = getCurrentSid();
        if (!sid) {
            return window.show_toast?.('⚠️ Vui lòng đăng nhập trước khi đổi mật khẩu!', true);
        }

        const fullName = window.current_rbac_profile?.full_name
            || window.current_user_obj?.full_name
            || window.currentUser?.full_name
            || sid;

        const modalId = 'self_change_password_modal';
        document.getElementById(modalId)?.remove();

        const html = `
        <div id="${modalId}" class="position-fixed top-0 start-0 w-100 h-100 d-flex flex-column animate__animated animate__fadeInUp" style="background: #212529; z-index: 10000005; height: 100dvh; max-height: 100dvh; overflow: hidden;">
            
            <!-- HEADER -->
            <div class="d-flex justify-content-between align-items-center p-3 border-bottom border-secondary bg-dark flex-shrink-0" style="margin-left: -0.5px; margin-right: -0.5px;">
                <button type="button" class="btn btn-sm text-light fw-bold d-flex align-items-center p-0 shadow-none bg-transparent border-0" style="min-width: 72px;" onclick="if(!window._selfChangingPwd) document.getElementById('${modalId}')?.remove()">
                    <i class="bi bi-chevron-left fs-5"></i><span class="ms-1">Thoát</span>
                </button>
                <div class="fw-bold text-white text-center text-truncate px-2" style="font-size: 0.98rem;">
                    <i class="bi bi-key me-1 text-info"></i>Đổi Mật Khẩu Cá Nhân
                </div>
                <div style="min-width: 72px;"></div>
            </div>

            <!-- FORM BỌC BODY + FOOTER -->
            <form id="form_self_change_pwd" class="d-flex flex-column flex-grow-1" style="min-height: 0; overflow: hidden;" onsubmit="event.preventDefault(); window.submit_self_change_password();">
                
                <!-- BODY (TRƯỢT TỰ DO) -->
                <div class="flex-grow-1 overflow-auto custom-scrollbar p-0 p-md-3" style="min-height: 0;">
                    <div class="mx-auto mobile-px-half py-2 py-md-1" style="max-width: 620px;">
                        
                        <div class="rounded-4 p-3 mb-2 border border-secondary border-opacity-25" style="background: rgba(0,0,0,0.15);">
                            <div class="dark-label text-uppercase mb-1">Tài khoản đang đăng nhập</div>
                            <div class="d-flex align-items-center justify-content-between flex-wrap gap-2">
                                <div class="fw-bold text-white" style="font-size: 1rem;">${esc(fullName)}</div>
                                <span class="badge bg-info bg-opacity-25 text-info border border-info border-opacity-50 px-2 py-1" style="font-size: 0.78rem;">ID: ${esc(sid)}</span>
                            </div>
                        </div>

                        <div class="rounded-4 p-3 mb-2 border border-secondary border-opacity-25" style="background: rgba(0,0,0,0.15);">
                            <div class="row g-3 mobile-margin-0">
                                <div class="col-12 px-0 px-md-2">
                                    <label class="dark-label text-uppercase" for="self_pwd_old">Mật khẩu hiện tại *</label>
                                    <div class="position-relative">
                                        <input type="password" id="self_pwd_old" class="form-control unified-input" style="padding-right: 48px !important;" placeholder="Nhập mật khẩu đang sử dụng..." autocomplete="current-password" required>
                                        <button type="button" class="pwd-eye-toggle-btn" title="Hiện/ẩn mật khẩu" onclick="window.toggle_pwd_eye_input('self_pwd_old', this)">
                                            <i class="bi bi-eye"></i>
                                        </button>
                                    </div>
                                </div>

                                <div class="col-12 px-0 px-md-2">
                                    <label class="dark-label text-uppercase" for="self_pwd_new">Mật khẩu mới * (Tối thiểu 4 ký tự)</label>
                                    <div class="position-relative">
                                        <input type="password" id="self_pwd_new" class="form-control unified-input" style="padding-right: 48px !important;" placeholder="Nhập mật khẩu mới..." autocomplete="new-password" required>
                                        <button type="button" class="pwd-eye-toggle-btn" title="Hiện/ẩn mật khẩu" onclick="window.toggle_pwd_eye_input('self_pwd_new', this)">
                                            <i class="bi bi-eye"></i>
                                        </button>
                                    </div>
                                </div>

                                <div class="col-12 px-0 px-md-2">
                                    <label class="dark-label text-uppercase" for="self_pwd_confirm">Xác nhận mật khẩu mới *</label>
                                    <div class="position-relative">
                                        <input type="password" id="self_pwd_confirm" class="form-control unified-input" style="padding-right: 48px !important;" placeholder="Nhập lại mật khẩu mới..." autocomplete="new-password" required>
                                        <button type="button" class="pwd-eye-toggle-btn" title="Hiện/ẩn mật khẩu" onclick="window.toggle_pwd_eye_input('self_pwd_confirm', this)">
                                            <i class="bi bi-eye"></i>
                                        </button>
                                    </div>
                                </div>

                                <div class="col-12 px-0 px-md-2">
                                    <div id="self_pwd_error_box" class="alert alert-danger py-2 px-3 mb-0 d-none rounded-3" style="font-size: 0.84rem;"></div>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>

                <!-- FOOTER (CHỐT ĐÁY) -->
                <div class="border-top border-secondary bg-dark flex-shrink-0 d-flex w-100 mt-auto" style="margin-left: -0.5px; margin-right: -0.5px;">
                    <button type="button" class="btn fw-bold py-3 flex-grow-1 d-flex justify-content-center align-items-center text-white-50 bg-transparent border-0 border-end border-secondary" style="border-radius: 0; font-size: 0.9rem;" onclick="if(!window._selfChangingPwd) document.getElementById('${modalId}')?.remove()">
                        <i class="bi bi-x-lg me-2"></i><span>HỦY</span>
                    </button>
                    <button type="submit" id="btn_submit_self_pwd" class="btn fw-bold py-3 flex-grow-1 d-flex justify-content-center align-items-center text-info bg-transparent border-0" style="border-radius: 0; font-size: 0.9rem;">
                        <i class="bi bi-check2-circle me-2"></i><span>LƯU MẬT KHẨU MỚI</span>
                    </button>
                </div>

            </form>
        </div>`;

        document.body.insertAdjacentHTML('beforeend', html);
        setTimeout(() => document.getElementById('self_pwd_old')?.focus(), 80);
    };

    window.submit_self_change_password = async function() {
        if (window._selfChangingPwd) return;
        const sid = getCurrentSid();
        const clientDb = getDb();
        const errBox = document.getElementById('self_pwd_error_box');
        const showErr = (msg) => {
            if (errBox) {
                errBox.textContent = msg;
                errBox.classList.remove('d-none');
            } else {
                window.show_toast?.(msg, true);
            }
        };
        if (errBox) errBox.classList.add('d-none');

        const oldPwd = (document.getElementById('self_pwd_old')?.value || '').trim();
        const newPwd = (document.getElementById('self_pwd_new')?.value || '').trim();
        const confirmPwd = (document.getElementById('self_pwd_confirm')?.value || '').trim();

        if (!sid || !clientDb) return showErr('Không xác định được phiên đăng nhập hoặc kết nối dữ liệu.');
        if (!oldPwd) return showErr('Vui lòng nhập mật khẩu hiện tại.');
        if (newPwd.length < 4) return showErr('Mật khẩu mới phải có ít nhất 4 ký tự.');
        if (/\s/.test(newPwd)) return showErr('Mật khẩu mới không được chứa khoảng trắng.');
        if (newPwd !== confirmPwd) return showErr('Mật khẩu xác nhận không khớp.');
        if (newPwd === oldPwd) return showErr('Mật khẩu mới phải khác mật khẩu hiện tại.');

        const btn = document.getElementById('btn_submit_self_pwd');
        window._selfChangingPwd = true;
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span><span>ĐANG CẬP NHẬT...</span>`;
        }

        try {
            const { data: userRow, error: fetchErr } = await clientDb
                .from('users')
                .select('student_id, password')
                .ilike('student_id', sid)
                .maybeSingle();

            if (fetchErr || !userRow) {
                throw new Error(fetchErr?.message || 'Không tìm thấy tài khoản trên hệ thống.');
            }

            const currentDbPwd = String(userRow.password ?? '').trim();
            if (currentDbPwd && oldPwd !== currentDbPwd) {
                showErr('Mật khẩu hiện tại không đúng. Vui lòng kiểm tra lại!');
                return;
            }

            const { error: updErr } = await clientDb
                .from('users')
                .update({ password: newPwd })
                .eq('student_id', userRow.student_id);

            if (updErr) throw updErr;

            if (window.current_user_obj && typeof window.current_user_obj === 'object') {
                window.current_user_obj.password = newPwd;
            }
            if (window.currentUser && typeof window.currentUser === 'object') {
                window.currentUser.password = newPwd;
            }
            if (Array.isArray(window._rbacUsersCache)) {
                const cached = window._rbacUsersCache.find(u => String(u.student_id).toLowerCase() === String(userRow.student_id).toLowerCase());
                if (cached) cached.password = newPwd;
            }

            document.getElementById('self_change_password_modal')?.remove();
            window.show_toast?.('✅ Đổi mật khẩu thành công! Hãy dùng mật khẩu mới cho lần đăng nhập tiếp theo.');
        } catch (err) {
            showErr('Lỗi cập nhật mật khẩu: ' + (err.message || err));
        } finally {
            window._selfChangingPwd = false;
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = `<i class="bi bi-check2-circle me-2"></i><span>LƯU MẬT KHẨU MỚI</span>`;
            }
        }
    };

    // ---------------------------------------------------------------------
    // PHẦN 2: ADMIN RESET MẬT KHẨU TOÀN BỘ / HÀNG LOẠT (SUPER APP TRÀN VIỀN)
    // ---------------------------------------------------------------------
    let _bulkResetAllUsers = [];
    let _bulkResetLastExportRows = [];

    window.open_admin_bulk_reset_password_modal = async function() {
        ensurePasswordUiCss();
        if (!isAdminUser()) {
            return window.show_toast?.('⛔ Chỉ tài khoản Quản trị viên (Admin) mới được dùng chức năng này!', true);
        }

        const clientDb = getDb();
        if (!clientDb) return window.show_toast?.('❌ Chưa kết nối được cơ sở dữ liệu.', true);

        const modalId = 'admin_bulk_reset_pwd_modal';
        document.getElementById(modalId)?.remove();

        const html = `
        <div id="${modalId}" class="position-fixed top-0 start-0 w-100 h-100 d-flex flex-column animate__animated animate__fadeInUp" style="background: #212529; z-index: 10000006; height: 100dvh; max-height: 100dvh; overflow: hidden;">
            
            <!-- HEADER -->
            <div class="d-flex justify-content-between align-items-center p-3 border-bottom border-secondary bg-dark flex-shrink-0" style="margin-left: -0.5px; margin-right: -0.5px;">
                <button type="button" class="btn btn-sm text-light fw-bold d-flex align-items-center p-0 shadow-none bg-transparent border-0" style="min-width: 72px;" onclick="if(!window._bulkResetRunning) document.getElementById('${modalId}')?.remove()">
                    <i class="bi bi-chevron-left fs-5"></i><span class="ms-1">Thoát</span>
                </button>
                <div class="fw-bold text-white text-center text-truncate px-2" style="font-size: 0.98rem;">
                    <i class="bi bi-shield-exclamation me-1 text-danger"></i>Reset Mật Khẩu Hàng Loạt
                </div>
                <div style="min-width: 72px;"></div>
            </div>

            <!-- BODY (TRƯỢT TỰ DO) -->
            <div class="flex-grow-1 overflow-auto custom-scrollbar p-0 p-md-3" style="min-height: 0;">
                <div id="bulk_reset_body" class="mx-auto mobile-px-half py-2 py-md-1" style="max-width: 720px;">
                    <div class="rounded-4 p-4 text-center text-white-50 border border-secondary border-opacity-25" style="background: rgba(0,0,0,0.15);">
                        <span class="spinner-border spinner-border-sm me-2"></span>Đang tải danh sách tài khoản...
                    </div>
                </div>
            </div>

            <!-- FOOTER (CHỐT ĐÁY) -->
            <div id="bulk_reset_footer" class="border-top border-secondary bg-dark flex-shrink-0 d-flex w-100 mt-auto" style="margin-left: -0.5px; margin-right: -0.5px;">
                <button type="button" class="btn fw-bold py-3 flex-grow-1 d-flex justify-content-center align-items-center text-white-50 bg-transparent border-0 border-end border-secondary" style="border-radius: 0; font-size: 0.9rem;" onclick="if(!window._bulkResetRunning) document.getElementById('${modalId}')?.remove()">
                    <i class="bi bi-x-lg me-2"></i><span>HỦY</span>
                </button>
                <button type="button" id="btn_exec_bulk_reset" class="btn fw-bold py-3 flex-grow-1 d-flex justify-content-center align-items-center text-danger bg-transparent border-0" style="border-radius: 0; font-size: 0.9rem;" disabled onclick="window.execute_admin_bulk_reset_password()">
                    <i class="bi bi-arrow-repeat me-2"></i><span>THỰC HIỆN RESET</span>
                </button>
            </div>

        </div>`;

        document.body.insertAdjacentHTML('beforeend', html);

        try {
            const { data, error } = await clientDb
                .from('users')
                .select('student_id, full_name, role, class_code, nganh_hoc');
            if (error) throw error;

            const curAdminSid = getCurrentSid().toLowerCase();
            // Bảo vệ toàn bộ tài khoản Admin và chính tài khoản đang thao tác
            _bulkResetAllUsers = (data || []).filter(u => {
                const r = String(u.role || '').trim().toLowerCase();
                const sid = String(u.student_id || '').trim().toLowerCase();
                if (!sid || sid === curAdminSid) return false;
                if (r === 'admin' || r === 'superadmin') return false;
                return true;
            });

            const roleSet = [...new Set(_bulkResetAllUsers.map(u => String(u.role || 'k12').trim().toLowerCase()))].sort();
            const classSet = [...new Set(_bulkResetAllUsers.map(u => String(u.class_code || '').trim().toUpperCase()).filter(Boolean))].sort();

            const roleOpts = roleSet.map(r => {
                const lbl = window.RBAC_ROLE_PRESETS?.[r]?.label || r;
                const cnt = _bulkResetAllUsers.filter(u => String(u.role || 'k12').trim().toLowerCase() === r).length;
                return `<option value="${esc(r)}">${esc(lbl)} (${cnt} TK)</option>`;
            }).join('');

            const classOpts = classSet.map(c => {
                const cnt = _bulkResetAllUsers.filter(u => String(u.class_code || '').trim().toUpperCase() === c).length;
                return `<option value="${esc(c)}">${esc(c)} (${cnt} TK)</option>`;
            }).join('');

            const body = document.getElementById('bulk_reset_body');
            if (!body) return;

            body.innerHTML = `
                <div class="rounded-4 p-3 mb-2 border border-danger border-opacity-50" style="background: rgba(220,53,69,0.1);">
                    <div class="fw-bold text-warning mb-1" style="font-size: 0.82rem;"><i class="bi bi-shield-lock-fill me-1"></i>Bảo vệ tài khoản Quản trị</div>
                    <div class="text-white-50" style="font-size: 0.8rem;">Toàn bộ tài khoản có vai trò <b>Admin</b> và tài khoản bạn đang đăng nhập sẽ <b>tự động được bỏ qua</b> để tránh khóa quyền quản trị.</div>
                </div>

                <div class="rounded-4 p-3 mb-2 border border-secondary border-opacity-25" style="background: rgba(0,0,0,0.15);">
                    <div class="dark-label text-uppercase text-info mb-2">1. Phạm vi tài khoản cần reset</div>
                    <div class="row g-2 mobile-margin-0">
                        <div class="col-12 col-md-6 px-0 px-md-1">
                            <label class="dark-label" for="bulk_reset_role">Lọc theo Vai trò (Role)</label>
                            <select id="bulk_reset_role" class="form-select unified-input text-warning" onchange="window.update_bulk_reset_preview()">
                                <option value="all">⚡ Toàn bộ hệ thống (${_bulkResetAllUsers.length} TK)</option>
                                ${roleOpts}
                            </select>
                        </div>
                        <div class="col-12 col-md-6 px-0 px-md-1">
                            <label class="dark-label" for="bulk_reset_class">Lọc theo Lớp (tùy chọn)</label>
                            <select id="bulk_reset_class" class="form-select unified-input text-info" onchange="window.update_bulk_reset_preview()">
                                <option value="all">🏫 Tất cả các lớp</option>
                                ${classOpts}
                            </select>
                        </div>
                    </div>
                    <div id="bulk_reset_target_summary" class="mt-3 p-2 rounded-3 text-center fw-bold" style="background: rgba(14,165,233,0.08); border: 1px dashed #0ea5e9; color: #38bdf8; font-size: 0.88rem;"></div>
                </div>

                <div class="rounded-4 p-3 mb-2 border border-secondary border-opacity-25" style="background: rgba(0,0,0,0.15);">
                    <div class="dark-label text-uppercase text-warning mb-2">2. Chọn quy tắc mật khẩu mới</div>
                    <div class="d-flex flex-column gap-2" style="font-size: 0.9rem;">
                        <label class="d-flex align-items-center gap-2 p-2 rounded-3 text-white border border-secondary border-opacity-25" style="background: #1a1d20; cursor: pointer;">
                            <input type="radio" name="bulk_reset_mode" value="same_id" class="form-check-input m-0 flex-shrink-0" checked onchange="window.update_bulk_reset_preview()">
                            <span>Đặt giống <b>Mã ID (student_id)</b> của từng tài khoản</span>
                        </label>
                        <label class="d-flex align-items-center gap-2 p-2 rounded-3 text-white border border-secondary border-opacity-25" style="background: #1a1d20; cursor: pointer;">
                            <input type="radio" name="bulk_reset_mode" value="fixed" class="form-check-input m-0 flex-shrink-0" onchange="window.update_bulk_reset_preview()">
                            <span>Đặt về <b>1 mật khẩu chung cố định</b></span>
                        </label>
                        <div id="bulk_reset_fixed_wrap" class="d-none pt-1">
                            <label class="dark-label" for="bulk_reset_fixed_pwd">Mật khẩu chung áp dụng</label>
                            <input type="text" id="bulk_reset_fixed_pwd" class="form-control unified-input text-warning" value="123456" placeholder="Nhập mật khẩu chung (VD: 123456)">
                        </div>
                        <label class="d-flex align-items-center gap-2 p-2 rounded-3 text-white border border-secondary border-opacity-25" style="background: #1a1d20; cursor: pointer;">
                            <input type="radio" name="bulk_reset_mode" value="random" class="form-check-input m-0 flex-shrink-0" onchange="window.update_bulk_reset_preview()">
                            <span>Sinh <b>mật khẩu ngẫu nhiên 8 ký tự</b> cho từng người (xuất file Excel)</span>
                        </label>
                    </div>
                </div>

                <div class="rounded-4 p-3 mb-2 border border-secondary border-opacity-25" style="background: rgba(0,0,0,0.15);">
                    <label class="dark-label text-uppercase text-danger mb-2" for="bulk_reset_confirm_text">3. Xác nhận an toàn: Nhập chữ <code class="text-warning">RESET</code> để mở khóa</label>
                    <input type="text" id="bulk_reset_confirm_text" class="form-control unified-input text-uppercase" placeholder="Gõ RESET vào đây..." oninput="window.update_bulk_reset_preview()">
                </div>

                <div id="bulk_reset_progress_box" class="d-none rounded-4 p-3 mb-2 border border-info border-opacity-50" style="background: rgba(0,0,0,0.15);">
                    <div class="d-flex justify-content-between small mb-2">
                        <span id="bulk_reset_progress_label" class="text-info fw-bold">Đang xử lý...</span>
                        <span id="bulk_reset_progress_pct" class="text-warning fw-bold">0%</span>
                    </div>
                    <div class="progress rounded-pill" style="height: 10px; background: #1a1d20;">
                        <div id="bulk_reset_progress_bar" class="progress-bar bg-info progress-bar-striped progress-bar-animated" style="width: 0%;"></div>
                    </div>
                </div>
            `;

            window.update_bulk_reset_preview();
        } catch (err) {
            const body = document.getElementById('bulk_reset_body');
            if (body) body.innerHTML = `<div class="rounded-4 p-3 alert alert-danger mb-0">❌ Không tải được danh sách tài khoản: ${esc(err.message || err)}</div>`;
        }
    };

    const getBulkResetTargets = () => {
        const roleVal = document.getElementById('bulk_reset_role')?.value || 'all';
        const classVal = document.getElementById('bulk_reset_class')?.value || 'all';
        return _bulkResetAllUsers.filter(u => {
            const r = String(u.role || 'k12').trim().toLowerCase();
            const c = String(u.class_code || '').trim().toUpperCase();
            if (roleVal !== 'all' && r !== roleVal) return false;
            if (classVal !== 'all' && c !== classVal) return false;
            return true;
        });
    };

    window.update_bulk_reset_preview = function() {
        const targets = getBulkResetTargets();
        const mode = document.querySelector('input[name="bulk_reset_mode"]:checked')?.value || 'same_id';
        const fixedWrap = document.getElementById('bulk_reset_fixed_wrap');
        if (fixedWrap) fixedWrap.classList.toggle('d-none', mode !== 'fixed');

        const summary = document.getElementById('bulk_reset_target_summary');
        if (summary) {
            summary.innerHTML = `Đối tượng bị ảnh hưởng: <span class="text-warning fs-5">${targets.length}</span> tài khoản`;
        }

        const confirmText = (document.getElementById('bulk_reset_confirm_text')?.value || '').trim().toUpperCase();
        const btn = document.getElementById('btn_exec_bulk_reset');
        if (btn && !window._bulkResetRunning) {
            btn.disabled = (targets.length === 0 || confirmText !== 'RESET');
            btn.innerHTML = `<i class="bi bi-arrow-repeat me-2"></i><span>RESET ${targets.length} TÀI KHOẢN</span>`;
        }
    };

    window.export_bulk_reset_csv = function() {
        if (!_bulkResetLastExportRows.length) return;
        const header = ['Ma_ID', 'Ho_va_Ten', 'Vai_tro', 'Lop', 'Mat_khau_moi'];
        const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const lines = [
            header.join(','),
            ..._bulkResetLastExportRows.map(r => [r.student_id, r.full_name, r.role, r.class_code || '', r.new_password].map(csvCell).join(','))
        ];
        const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `reset_mat_khau_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    };

    window.execute_admin_bulk_reset_password = async function() {
        if (window._bulkResetRunning || !isAdminUser()) return;
        const targets = getBulkResetTargets();
        if (!targets.length) return window.show_toast?.('⚠️ Không có tài khoản nào thuộc phạm vi đã chọn!', true);

        const mode = document.querySelector('input[name="bulk_reset_mode"]:checked')?.value || 'same_id';
        const fixedPwd = (document.getElementById('bulk_reset_fixed_pwd')?.value || '').trim();
        if (mode === 'fixed' && (fixedPwd.length < 4 || /\s/.test(fixedPwd))) {
            return window.show_toast?.('⚠️ Mật khẩu chung phải tối thiểu 4 ký tự và không chứa khoảng trắng!', true);
        }

        const clientDb = getDb();
        const btn = document.getElementById('btn_exec_bulk_reset');
        const pBox = document.getElementById('bulk_reset_progress_box');
        const pBar = document.getElementById('bulk_reset_progress_bar');
        const pLbl = document.getElementById('bulk_reset_progress_label');
        const pPct = document.getElementById('bulk_reset_progress_pct');

        window._bulkResetRunning = true;
        _bulkResetLastExportRows = [];
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span><span>ĐANG RESET...</span>`;
        }
        if (pBox) pBox.classList.remove('d-none');

        const setProgress = (done, total) => {
            const pct = total ? Math.round((done / total) * 100) : 100;
            if (pBar) pBar.style.width = `${pct}%`;
            if (pPct) pPct.textContent = `${pct}%`;
            if (pLbl) pLbl.textContent = `Đã xử lý ${done} / ${total} tài khoản...`;
        };

        let okCount = 0;
        let failList = [];

        try {
            if (mode === 'fixed') {
                const batchSize = 100;
                for (let i = 0; i < targets.length; i += batchSize) {
                    const chunk = targets.slice(i, i + batchSize);
                    const ids = chunk.map(u => u.student_id);
                    const { error } = await clientDb
                        .from('users')
                        .update({ password: fixedPwd })
                        .in('student_id', ids);

                    if (error) {
                        chunk.forEach(u => failList.push(u.student_id));
                    } else {
                        okCount += chunk.length;
                        chunk.forEach(u => _bulkResetLastExportRows.push({
                            student_id: u.student_id,
                            full_name: u.full_name || '',
                            role: u.role || '',
                            class_code: u.class_code || '',
                            new_password: fixedPwd
                        }));
                    }
                    setProgress(Math.min(i + batchSize, targets.length), targets.length);
                }
            } else {
                const concurrency = 12;
                let done = 0;
                for (let i = 0; i < targets.length; i += concurrency) {
                    const chunk = targets.slice(i, i + concurrency);
                    await Promise.all(chunk.map(async (u) => {
                        const newPwd = mode === 'same_id' ? String(u.student_id).trim() : makeRandomPwd(8);
                        try {
                            const { error } = await clientDb
                                .from('users')
                                .update({ password: newPwd })
                                .eq('student_id', u.student_id);
                            if (error) throw error;
                            okCount++;
                            _bulkResetLastExportRows.push({
                                student_id: u.student_id,
                                full_name: u.full_name || '',
                                role: u.role || '',
                                class_code: u.class_code || '',
                                new_password: newPwd
                            });
                        } catch (_) {
                            failList.push(u.student_id);
                        } finally {
                            done++;
                        }
                    }));
                    setProgress(done, targets.length);
                }
            }

            if (typeof window.load_rbac_users_from_db === 'function' && document.getElementById('rbac_permission_studio_modal')) {
                window.load_rbac_users_from_db();
            }

            const body = document.getElementById('bulk_reset_body');
            const footer = document.getElementById('bulk_reset_footer');
            if (body) {
                body.innerHTML = `
                    <div class="rounded-4 p-4 mb-2 text-center border border-success border-opacity-50" style="background: rgba(0,0,0,0.15);">
                        <i class="bi bi-check-circle-fill text-success" style="font-size: 2.6rem;"></i>
                        <div class="fw-bold text-white fs-5 mt-2">Hoàn tất Reset mật khẩu!</div>
                        <div class="text-white-50 mt-1" style="font-size: 0.92rem;">
                            Thành công: <b class="text-success">${okCount}</b> tài khoản
                            ${failList.length ? ` • Lỗi: <b class="text-danger">${failList.length}</b>` : ''}
                        </div>
                    </div>
                    ${_bulkResetLastExportRows.length ? `
                    <div class="rounded-4 p-3 text-center border border-secondary border-opacity-25" style="background: rgba(0,0,0,0.15);">
                        <div class="text-white-50 mb-3" style="font-size: 0.85rem;">Tải về danh sách tài khoản kèm mật khẩu mới để gửi cho giảng viên / sinh viên:</div>
                        <button type="button" class="btn btn-success fw-bold px-4 py-2 rounded-3" onclick="window.export_bulk_reset_csv()">
                            <i class="bi bi-file-earmark-excel-fill me-2"></i>Tải file Excel danh sách mật khẩu (.csv)
                        </button>
                    </div>` : ''}
                `;
            }
            if (footer) {
                footer.innerHTML = `
                    <button type="button" class="btn fw-bold py-3 flex-grow-1 d-flex justify-content-center align-items-center text-info bg-transparent border-0" style="border-radius: 0; font-size: 0.9rem;" onclick="document.getElementById('admin_bulk_reset_pwd_modal')?.remove()">
                        <i class="bi bi-check-lg me-2"></i><span>HOÀN TẤT &amp; ĐÓNG</span>
                    </button>
                `;
            }
            window.show_toast?.(`✅ Đã reset mật khẩu thành công cho ${okCount} tài khoản!`);
        } catch (err) {
            window.show_toast?.('❌ Lỗi reset hàng loạt: ' + (err.message || err), true);
        } finally {
            window._bulkResetRunning = false;
        }
    };

    // ---------------------------------------------------------------------
    // PHẦN 3: TỰ ĐỘNG GẮN NÚT VÀO GIAO DIỆN (KHÔNG SỬA CODE CŨ)
    // ---------------------------------------------------------------------
    const injectPasswordButtons = () => {
        ensurePasswordUiCss();
        const sid = getCurrentSid();

        // 1. Gắn nút tròn trong suốt (icon chìa khóa nét thanh) ngay cạnh nút Đăng xuất
        if (sid) {
            document.querySelectorAll('[onclick*="logout_user"]').forEach(logoutBtn => {
                const parent = logoutBtn.parentElement;
                if (!parent || parent.querySelector('.btn-self-change-pwd-auto')) return;

                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'btn-tiktok-outline-circle me-2 btn-self-change-pwd-auto';
                const refSize = Math.round(logoutBtn.offsetHeight || 0);
                if (refSize >= 28 && refSize <= 46) {
                    btn.style.width = `${refSize}px`;
                    btn.style.height = `${refSize}px`;
                }
                btn.title = 'Đổi mật khẩu';
                btn.setAttribute('aria-label', 'Đổi mật khẩu');
                btn.innerHTML = '<i class="bi bi-key"></i>';
                btn.onclick = () => window.open_self_change_password_modal();
                parent.insertBefore(btn, logoutBtn);
            });
        } else {
            document.querySelectorAll('.btn-self-change-pwd-auto').forEach(el => el.remove());
        }

        // 2. Gắn nút tròn trong suốt Reset MK toàn bộ trên thanh tiêu đề của RBAC Studio (chỉ hiện với Admin)
        const rbacModal = document.getElementById('rbac_permission_studio_modal');
        if (rbacModal && isAdminUser() && !rbacModal.querySelector('#btn_rbac_bulk_reset_pwd')) {
            const excelBtn = rbacModal.querySelector('#btn_rbac_top_bulk_excel');
            if (excelBtn && excelBtn.parentElement) {
                const resetBtn = document.createElement('button');
                resetBtn.type = 'button';
                resetBtn.id = 'btn_rbac_bulk_reset_pwd';
                resetBtn.className = 'btn-tiktok-outline-circle btn-tiktok-sm';
                resetBtn.title = 'Reset mật khẩu toàn bộ / hàng loạt';
                resetBtn.setAttribute('aria-label', 'Reset mật khẩu toàn bộ');
                resetBtn.innerHTML = '<i class="bi bi-key"></i>';
                resetBtn.onclick = () => window.open_admin_bulk_reset_password_modal();
                excelBtn.parentElement.insertBefore(resetBtn, excelBtn);
            }
        }
    };

    let _t = null;
    const scheduleInject = () => {
        if (_t) clearTimeout(_t);
        _t = setTimeout(injectPasswordButtons, 120);
    };

    const boot = () => {
        injectPasswordButtons();
        [300, 900, 1800].forEach(ms => setTimeout(injectPasswordButtons, ms));
        if (document.body) {
            new MutationObserver(scheduleInject).observe(document.body, { childList: true, subtree: true });
        }
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();

// =========================================================================
// 🔒 BỘ LỌC CHẶT: LỚP QUẢN LÝ & SINH VIÊN ĐƯỢC THI / ĐẶC CÁCH DO MÌNH TẠO
// =========================================================================
(function enforceStrictTeacherExamAndStudentFilter() {
    if (window._strictTeacherExamFilterLoaded) return;
    window._strictTeacherExamFilterLoaded = true;

    const getDb = () => (typeof db !== 'undefined' ? db : window._supabase);
    const normKey = (v) => String(v || '').trim().toUpperCase();
    const normId = (v) => String(v || '').trim().toLowerCase();
    const escHtml = (s) => String(s ?? '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

    let _scopeCache = null;
    let _scopeCacheAt = 0;
    let _teacherStudentsCache = null; // Map<student_id_lower, studentObj>
    let _usersKnownColumns = null;

    // ---------------------------------------------------------------------
    // 1. LẤY HỒ SƠ QUYỀN CỦA GIẢNG VIÊN ĐANG ĐĂNG NHẬP
    //    (Lớp quản lý = class_subjects theo teacher_id ∪ rbac_class_subject_matrix ∪ allowed_classes)
    // ---------------------------------------------------------------------
    window.get_strict_teacher_scope = async function(force = false) {
        const now = Date.now();
        if (!force && _scopeCache && (now - _scopeCacheAt < 15000)) {
            return _scopeCache;
        }

        const clientDb = getDb();
        const localU = window.current_user_obj || window.currentUser || {};
        const teacherId = typeof window.get_current_teacher_rbac_id === 'function'
            ? await window.get_current_teacher_rbac_id(clientDb)
            : normId(localU.student_id || window.current_student_id);

        let userRow = { ...localU };
        const managedClasses = new Set();
        const matrix = {};

        if (clientDb && teacherId && teacherId !== 'global') {
            // 1A. Lấy thông tin role + ma trận RBAC từ bảng users
            try {
                const { data: uData } = await clientDb
                    .from('users')
                    .select('student_id, full_name, role, rbac_class_subject_matrix, allowed_classes, allowed_subjects')
                    .ilike('student_id', teacherId)
                    .maybeSingle();
                if (uData) {
                    userRow = { ...userRow, ...uData };
                    if (window.current_user_obj) Object.assign(window.current_user_obj, uData);
                }
            } catch (e) {
                console.warn('Lỗi đọc quyền user:', e);
            }

            // 1B. Lấy các lớp do chính giảng viên này quản lý trong class_subjects
            try {
                const { data: csRows } = await clientDb
                    .from('class_subjects')
                    .select('class_name, subjects')
                    .eq('teacher_id', teacherId);

                (csRows || []).forEach(r => {
                    const cls = normKey(r.class_name);
                    if (!cls) return;
                    managedClasses.add(cls);
                    let subjs = r.subjects;
                    if (typeof subjs === 'string') {
                        try { subjs = JSON.parse(subjs); } catch (_) { subjs = subjs.split(','); }
                    }
                    if (Array.isArray(subjs) && subjs.length > 0) {
                        matrix[cls] = Array.from(new Set([...(matrix[cls] || []), ...subjs.map(s => String(s).trim()).filter(Boolean)]));
                    }
                });
            } catch (e) {
                console.warn('Lỗi đọc class_subjects của giảng viên:', e);
            }
        }

        const role = normId(userRow.role || window.current_user_role);
        const isAdmin = (role === 'admin' || role === 'superadmin');

        // 1C. Hợp nhất thêm lớp từ rbac_class_subject_matrix
        let rawMatrix = userRow.rbac_class_subject_matrix;
        if (typeof rawMatrix === 'string') {
            try { rawMatrix = JSON.parse(rawMatrix); } catch (_) { rawMatrix = {}; }
        }
        if (rawMatrix && typeof rawMatrix === 'object' && !Array.isArray(rawMatrix)) {
            Object.keys(rawMatrix).forEach(cls => {
                const k = normKey(cls);
                const subjs = Array.isArray(rawMatrix[cls]) ? rawMatrix[cls].map(s => String(s).trim()).filter(Boolean) : [];
                if (k && subjs.length > 0) {
                    managedClasses.add(k);
                    matrix[k] = Array.from(new Set([...(matrix[k] || []), ...subjs]));
                }
            });
        }

        // 1D. Hợp nhất thêm từ allowed_classes (nếu có)
        let rawAllowedCls = userRow.allowed_classes;
        if (typeof rawAllowedCls === 'string') {
            try { rawAllowedCls = JSON.parse(rawAllowedCls); } catch (_) { rawAllowedCls = rawAllowedCls.split(','); }
        }
        if (Array.isArray(rawAllowedCls)) {
            rawAllowedCls.map(normKey).filter(c => c && c !== 'ALL' && c !== 'TẤT CẢ').forEach(c => managedClasses.add(c));
        }

        _scopeCache = {
            teacherId,
            role,
            isAdmin,
            managedClasses,
            matrix
        };
        _scopeCacheAt = now;
        return _scopeCache;
    };

    window.reset_strict_teacher_scope_cache = function() {
        _scopeCache = null;
        _scopeCacheAt = 0;
        _teacherStudentsCache = null;
    };

    // Kiểm tra 1 bản ghi sinh viên có thuộc quyền tạo/quản lý của giảng viên hay không
    function isStudentOwnedOrManagedByTeacher(stuRow, scope) {
        if (!stuRow) return false;
        if (scope.isAdmin) return true;

        const creatorField = stuRow.created_by ?? stuRow.teacher_id ?? stuRow.added_by ?? stuRow.owner_id ?? '';
        const cleanCreator = normId(creatorField);

        // Nếu sinh viên có gắn rõ người tạo -> bắt buộc khớp đúng giảng viên hiện tại
        if (cleanCreator) {
            return cleanCreator === scope.teacherId;
        }

        // Nếu bảng users chưa lưu cột người tạo -> sinh viên phải thuộc lớp do giảng viên quản lý
        const stuClass = normKey(stuRow.class_name || stuRow.className);
        return Boolean(stuClass && scope.managedClasses.has(stuClass));
    }

    // ---------------------------------------------------------------------
    // 2. TẢI DANH SÁCH SINH VIÊN DO MÌNH TẠO / QUẢN LÝ
    // ---------------------------------------------------------------------
    window.get_my_managed_students = async function(force = false) {
        const scope = await window.get_strict_teacher_scope(force);
        if (!force && _teacherStudentsCache) {
            return Array.from(_teacherStudentsCache.values());
        }

        const clientDb = getDb();
        if (!clientDb) return [];

        if (!scope.isAdmin && scope.managedClasses.size === 0 && (!scope.teacherId || scope.teacherId === 'global')) {
            _teacherStudentsCache = new Map();
            return [];
        }

        const { data, error } = await clientDb
            .from('users')
            .select('*')
            .eq('role', 'student');

        if (error || !Array.isArray(data)) return [];

        if (data.length > 0 && !_usersKnownColumns) {
            _usersKnownColumns = new Set(Object.keys(data[0]));
        }

        const map = new Map();
        data.forEach(stu => {
            if (!isStudentOwnedOrManagedByTeacher(stu, scope)) return;
            const sid = String(stu.student_id || '').trim();
            if (!sid) return;
            map.set(normId(sid), {
                student_id: sid,
                full_name: stu.full_name || sid,
                class_name: normKey(stu.class_name),
                created_by: stu.created_by || stu.teacher_id || stu.added_by || ''
            });
        });

        _teacherStudentsCache = map;
        return Array.from(map.values());
    };

    // Tự động gắn dấu người tạo khi giảng viên thêm/import sinh viên mới
    window.attach_creator_to_new_student_payload = async function(studentPayload) {
        const scope = await window.get_strict_teacher_scope();
        if (!studentPayload || typeof studentPayload !== 'object') return studentPayload;

        if (!_usersKnownColumns) {
            await window.get_my_managed_students(false);
        }
        const copy = { ...studentPayload };
        if (_usersKnownColumns) {
            if (_usersKnownColumns.has('created_by') && !copy.created_by) copy.created_by = scope.teacherId;
            if (_usersKnownColumns.has('teacher_id') && !copy.teacher_id) copy.teacher_id = scope.teacherId;
            if (_usersKnownColumns.has('added_by') && !copy.added_by) copy.added_by = scope.teacherId;
        }
        return copy;
    };

    // ---------------------------------------------------------------------
    // 3. BỘ CHỌN "CHỌN LỚP ĐƯỢC THI" — CHỈ HIỆN CÁC LỚP CỦA MÌNH QUẢN LÝ
    // ---------------------------------------------------------------------
    window.render_exam_class_picker_with_guard = async function({
        containerId,
        warningBoxId,
        subjectKey,
        allClasses = [],
        selectedClasses = [],
        onChange = null
    }) {
        await window.load_class_subjects_map?.(true);
        const scope = await window.get_strict_teacher_scope(true);
        const container = document.getElementById(containerId);
        if (!container) return;

        const cleanSubj = String(subjectKey || '').trim();
        const subjName = (window.subjectConfig && window.subjectConfig[cleanSubj]?.name) || cleanSubj || 'môn này';

        // Hợp nhất danh sách lớp từ tham số truyền vào và lớp quản lý của giảng viên
        const combinedPool = Array.from(new Set([
            ...(allClasses || []).map(normKey),
            ...Array.from(scope.managedClasses)
        ])).filter(c => c && c !== 'ALL' && c !== 'TẤT CẢ').sort();

        // GIẢNG VIÊN CHỈ THẤY ĐÚNG CÁC LỚP DO MÌNH QUẢN LÝ
        const allowedList = scope.isAdmin
            ? combinedPool
            : combinedPool.filter(cls => scope.managedClasses.has(cls));

        const selectedSet = new Set(
            (selectedClasses || []).map(normKey).filter(cls => scope.isAdmin || scope.managedClasses.has(cls))
        );

        if (!scope.isAdmin && allowedList.length === 0) {
            container.innerHTML = `
                <div class="p-3 rounded-3 text-warning small" style="background:rgba(245,158,11,0.12); border:1px solid rgba(245,158,11,0.45);">
                    <i class="bi bi-shield-lock-fill me-1"></i>
                    Bạn chưa có lớp nào thuộc phạm vi quản lý. Vui lòng thêm lớp trong <b>Quản lý Lớp</b> hoặc liên hệ Admin phân quyền.
                </div>`;
            return;
        }

        // Chia 2 nhóm trong chính các lớp của giảng viên:
        // - Sáng rõ: Lớp của giảng viên được gán dạy môn đang tạo đề
        // - Làm mờ: Lớp khác cũng do giảng viên này quản lý (dạy môn khác -> tích khi thi ghép/thi lại)
        const matchingClasses = [];
        const otherOwnedClasses = [];

        allowedList.forEach(cls => {
            const subjsInClass = scope.matrix[cls] || window.get_subjects_of_class?.(cls) || [];
            if (!cleanSubj || subjsInClass.includes(cleanSubj)) {
                matchingClasses.push({ cls, subjsInClass, isMismatch: false });
            } else {
                otherOwnedClasses.push({ cls, subjsInClass, isMismatch: true });
            }
        });

        const buildClassCard = ({ cls, subjsInClass, isMismatch }) => {
            const checked = selectedSet.has(cls);
            let pillHtml = '';
            if (isMismatch) {
                pillHtml = checked
                    ? `<span class="pick-pill-tag pick-pill-exception">⚠️ Thi ghép</span>`
                    : `<span class="pick-pill-tag pick-pill-muted">${subjsInClass.length === 0 ? 'Chưa gán môn' : 'Lớp khác của bạn'}</span>`;
            } else {
                pillHtml = `<span class="badge bg-success bg-opacity-20 text-success border border-success border-opacity-25 rounded-pill" style="font-size:0.68rem;">Lớp của bạn</span>`;
            }

            return `
            <div class="col-12 col-sm-6">
                <label class="smart-pick-card d-flex align-items-center justify-content-between gap-2 h-100 ${isMismatch ? 'is-out-of-plan' : ''} ${checked ? 'is-checked' : ''}">
                    <div class="d-flex align-items-center gap-2 min-w-0">
                        <input type="checkbox" class="form-check-input m-0 flex-shrink-0 exam-target-cls-chk"
                               value="${escHtml(cls)}"
                               data-mismatch="${isMismatch ? '1' : '0'}"
                               data-no-plan="${subjsInClass.length === 0 ? '1' : '0'}"
                               ${checked ? 'checked' : ''} style="width:17px; height:17px;">
                        <span class="fw-bold text-white text-truncate" style="font-size:0.86rem;">${escHtml(cls)}</span>
                    </div>
                    <span class="flex-shrink-0 exam-cls-tag-slot">${pillHtml}</span>
                </label>
            </div>`;
        };

        let html = '';
        if (matchingClasses.length > 0) {
            html += `
            <div class="text-info small fw-bold text-uppercase mb-1" style="font-size:0.72rem;">
                Lớp của bạn học môn ${escHtml(subjName)} (${matchingClasses.length})
            </div>
            <div class="row g-2 mb-2">${matchingClasses.map(buildClassCard).join('')}</div>`;
        }

        if (otherOwnedClasses.length > 0) {
            html += `
            <div class="text-white-50 small fw-bold text-uppercase mt-2 mb-1 pt-2 border-top border-secondary border-opacity-25" style="font-size:0.72rem;">
                Lớp khác bạn quản lý (Làm mờ — tích nếu cho thi ghép / thi lại)
            </div>
            <div class="row g-2">${otherOwnedClasses.map(buildClassCard).join('')}</div>`;
        }

        container.innerHTML = html;

        const updateState = () => {
            const chosenAll = [];
            const chosenMismatch = [];
            container.querySelectorAll('.exam-target-cls-chk:checked').forEach(chk => {
                chosenAll.push(chk.value);
                if (chk.dataset.mismatch === '1') chosenMismatch.push(chk.value);
            });

            const warnBox = warningBoxId ? document.getElementById(warningBoxId) : null;
            if (warnBox) {
                if (chosenMismatch.length > 0) {
                    warnBox.style.display = 'block';
                    warnBox.innerHTML = `
                        <div class="p-2 px-3 rounded-3 d-flex align-items-start gap-2"
                             style="background: rgba(245, 158, 11, 0.14); border: 1px solid #f59e0b; font-size: 0.82rem;">
                            <input type="checkbox" id="${escHtml(warningBoxId)}_confirm_chk"
                                   class="form-check-input mt-1 flex-shrink-0" style="width:17px; height:17px;">
                            <label for="${escHtml(warningBoxId)}_confirm_chk" class="text-warning mb-0" style="cursor:pointer;">
                                <b>Xác nhận thi ghép:</b> Lớp <b>${escHtml(chosenMismatch.join(', '))}</b> không thuộc môn <b>${escHtml(subjName)}</b>.
                                Tích vào ô này để xác nhận cho thi ghép / thi lại.
                            </label>
                        </div>`;
                } else {
                    warnBox.style.display = 'none';
                    warnBox.innerHTML = '';
                }
            }

            if (typeof onChange === 'function') onChange(chosenAll, chosenMismatch);
        };

        container.querySelectorAll('.exam-target-cls-chk').forEach(chk => {
            chk.onchange = () => {
                const isMismatch = chk.dataset.mismatch === '1';
                const noPlan = chk.dataset.noPlan === '1';
                const card = chk.closest('.smart-pick-card');
                card?.classList.toggle('is-checked', chk.checked);

                if (isMismatch) {
                    const slot = card?.querySelector('.exam-cls-tag-slot');
                    if (slot) {
                        slot.innerHTML = chk.checked
                            ? `<span class="pick-pill-tag pick-pill-exception">⚠️ Thi ghép</span>`
                            : `<span class="pick-pill-tag pick-pill-muted">${noPlan ? 'Chưa gán môn' : 'Lớp khác của bạn'}</span>`;
                    }
                }
                updateState();
            };
        });

        updateState();
    };

    // ---------------------------------------------------------------------
    // 4. BỘ LỌC "SINH VIÊN ĐƯỢC THI" & "ĐẶC CÁCH SV DO MÌNH TẠO"
    // ---------------------------------------------------------------------

    /**
     * Trả về danh sách sinh viên ĐƯỢC THI của phòng thi:
     * = (SV thuộc các lớp đã tích chọn của giảng viên) ∪ (SV đặc cách hợp lệ do giảng viên tạo)
     */
    window.get_eligible_students_for_exam = async function(selectedClasses = [], specialStudentIds = []) {
        const scope = await window.get_strict_teacher_scope();
        const myStudents = await window.get_my_managed_students();

        const validSelectedClasses = new Set(
            (selectedClasses || []).map(normKey).filter(cls => scope.isAdmin || scope.managedClasses.has(cls))
        );
        const validSpecialSet = new Set(
            (specialStudentIds || []).map(normId).filter(id => _teacherStudentsCache?.has(id))
        );

        return myStudents.filter(stu => {
            const inSelectedClass = validSelectedClasses.has(stu.class_name);
            const inSpecialList = validSpecialSet.has(normId(stu.student_id));
            return inSelectedClass || inSpecialList;
        });
    };

    /**
     * Tìm kiếm sinh viên để THÊM ĐẶC CÁCH / THI BÙ:
     * Chỉ trả về sinh viên DO MÌNH TẠO / QUẢN LÝ (loại bỏ toàn bộ SV của giảng viên khác)
     */
    window.search_my_students_for_special_exam = async function(keyword = '', excludeClasses = [], alreadySpecialIds = []) {
        const myStudents = await window.get_my_managed_students();
        const kw = normId(keyword);
        const excludeClsSet = new Set((excludeClasses || []).map(normKey));
        const alreadySet = new Set((alreadySpecialIds || []).map(normId));

        return myStudents.filter(stu => {
            const sidLow = normId(stu.student_id);
            if (alreadySet.has(sidLow)) return false;
            if (excludeClsSet.has(stu.class_name)) return false; // Đã nằm trong lớp được thi rồi
            if (!kw) return true;
            return sidLow.includes(kw) || normId(stu.full_name).includes(kw) || normId(stu.class_name).includes(kw);
        });
    };

    /**
     * Kiểm tra hợp lệ trước khi LƯU phòng thi (Chặn tuyệt đối dữ liệu vượt quyền)
     */
    window.validate_exam_before_save_strict = async function({
        selectedClasses = [],
        specialStudentIds = [],
        warningBoxId = null
    }) {
        const scope = await window.get_strict_teacher_scope();
        await window.get_my_managed_students();

        // 1. Kiểm tra xác nhận thi ghép (nếu có)
        if (warningBoxId) {
            const confirmChk = document.getElementById(`${warningBoxId}_confirm_chk`);
            if (confirmChk && !confirmChk.checked) {
                window.show_toast?.('⚠️ Vui lòng tích ô xác nhận thi ghép ở dòng cảnh báo màu vàng!', true);
                confirmChk.focus();
                return { valid: false };
            }
        }

        const cleanClasses = (selectedClasses || []).map(normKey).filter(Boolean);
        const cleanSpecialIds = (specialStudentIds || []).map(x => String(x || '').trim()).filter(Boolean);

        // 2. Chặn tạo phòng thi rỗng hoặc chọn ALL cho giảng viên
        if (!scope.isAdmin) {
            if (cleanClasses.includes('ALL') || cleanClasses.includes('TẤT CẢ')) {
                window.show_toast?.('⛔ Giảng viên không được phép mở phòng thi cho Tất cả (ALL) lớp!', true);
                return { valid: false };
            }
            if (cleanClasses.length === 0 && cleanSpecialIds.length === 0) {
                window.show_toast?.('⚠️ Vui lòng chọn ít nhất 1 lớp của bạn hoặc 1 sinh viên đặc cách!', true);
                return { valid: false };
            }

            // 3. Chặn lớp không thuộc giảng viên quản lý
            const invalidClasses = cleanClasses.filter(c => !scope.managedClasses.has(c));
            if (invalidClasses.length > 0) {
                window.show_toast?.(`⛔ Lớp ${invalidClasses.join(', ')} không thuộc quyền quản lý của bạn!`, true);
                return { valid: false };
            }

            // 4. Chặn sinh viên đặc cách không phải do giảng viên tạo/quản lý
            const invalidStudents = cleanSpecialIds.filter(id => !_teacherStudentsCache?.has(normId(id)));
            if (invalidStudents.length > 0) {
                window.show_toast?.(`⛔ Sinh viên ${invalidStudents.join(', ')} không do bạn tạo hoặc không thuộc lớp bạn quản lý!`, true);
                return { valid: false };
            }
        }

        return {
            valid: true,
            allowedClasses: cleanClasses,
            specialStudentIds: cleanSpecialIds
        };
    };

    // ---------------------------------------------------------------------
    // 5. LỚP BẢO VỆ TỰ ĐỘNG TRÊN DOM MODAL TẠO / SỬA PHÒNG THI
    //    (Tự động ẩn lớp của GV khác, SV không thuộc lớp được thi & SV đặc cách của GV khác)
    // ---------------------------------------------------------------------
    async function enforceDomExamModalIsolation(modalEl) {
        if (!modalEl) return;
        const scope = await window.get_strict_teacher_scope();
        if (scope.isAdmin) return;

        await window.get_my_managed_students();

        // A. Ẩn tất cả ô chọn lớp không thuộc giảng viên & ẩn tùy chọn ALL
        const checkedClasses = new Set();
        modalEl.querySelectorAll('input[type="checkbox"], input[type="radio"], option').forEach(el => {
            const val = normKey(el.value);
            if (!val) return;

            const isClassField =
                el.classList.contains('exam-target-cls-chk') ||
                el.name?.toLowerCase().includes('class') ||
                el.name?.toLowerCase().includes('allowed') ||
                el.closest('[id*="class" i], [id*="target" i], [id*="allowed" i]');

            if (!isClassField) return;

            if (val === 'ALL' || val === 'TẤT CẢ' || !scope.managedClasses.has(val)) {
                if (el.tagName === 'OPTION') {
                    el.disabled = true;
                    el.hidden = true;
                } else {
                    el.checked = false;
                    const box = el.closest('label, .form-check, .col-6, .col-12, .col-sm-6, .col-md-4, div');
                    if (box && box !== modalEl) box.style.display = 'none';
                    else el.style.display = 'none';
                }
            } else if (el.checked) {
                checkedClasses.add(val);
            }
        });

        // B. Lọc danh sách "Sinh viên được thi" -> Chỉ hiện SV thuộc các lớp đang được tích chọn
        modalEl.querySelectorAll('[data-eligible-student], .eligible-student-row').forEach(row => {
            const sid = normId(row.dataset.studentId || row.dataset.sid);
            const cls = normKey(row.dataset.class || row.dataset.className);
            const isSpecial = row.dataset.isSpecial === '1';

            const owned = _teacherStudentsCache?.has(sid);
            const isEligible = owned && (isSpecial || checkedClasses.has(cls));
            row.style.display = isEligible ? '' : 'none';
        });

        // C. Lọc danh sách tìm kiếm/chọn "Đặc cách sinh viên" -> Chỉ hiện SV do giảng viên tạo/quản lý
        modalEl.querySelectorAll('[data-special-student], [data-student-id], .special-student-item, .makeup-student-item').forEach(item => {
            if (item.hasAttribute('data-eligible-student') || item.classList.contains('eligible-student-row')) return;
            const sid = normId(item.dataset.studentId || item.dataset.sid);
            if (!sid) return;

            const owned = _teacherStudentsCache?.has(sid);
            if (!owned) {
                const chk = item.querySelector('input[type="checkbox"]');
                if (chk) chk.checked = false;
                item.style.display = 'none';
            }
        });
    }

    const observer = new MutationObserver((mutations) => {
        for (const m of mutations) {
            const target = m.target instanceof Element ? m.target : null;
            if (!target) continue;
            const modal = target.closest('#create_exam_modal, #edit_exam_modal, [id*="exam_modal" i]')
                || (target.matches?.('#create_exam_modal, #edit_exam_modal, [id*="exam_modal" i]') ? target : null);
            if (modal) {
                enforceDomExamModalIsolation(modal);
                break;
            }
        }
    });

    if (document.body) {
        observer.observe(document.body, { childList: true, subtree: true });
    } else {
        window.addEventListener('DOMContentLoaded', () => observer.observe(document.body, { childList: true, subtree: true }));
    }
})();