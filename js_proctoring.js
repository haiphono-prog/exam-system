// =========================================================================
// 🛡️ BỘ CÔNG CỤ BẢO MẬT & CHỐNG GIAN LẬN (PROCTORING ENGINE)
// =========================================================================

window.proctoring_state = {
    is_active: false,
    exam_code: null
};

// 1. ÉP VÀO CHẾ ĐỘ TOÀN MÀN HÌNH (FULLSCREEN)
window.enable_fullscreen = function() {
    let elem = document.documentElement;
    if (elem.requestFullscreen) { elem.requestFullscreen().catch(err => console.log(err)); } 
    else if (elem.webkitRequestFullscreen) { elem.webkitRequestFullscreen().catch(err => console.log(err)); } 
    else if (elem.msRequestFullscreen) { elem.msRequestFullscreen().catch(err => console.log(err)); }
};

// 2. LẮNG NGHE SỰ KIỆN THOÁT TOÀN MÀN HÌNH
document.addEventListener('fullscreenchange', check_fullscreen);
document.addEventListener('webkitfullscreenchange', check_fullscreen);
document.addEventListener('mozfullscreenchange', check_fullscreen);
document.addEventListener('MSFullscreenChange', check_fullscreen);

function check_fullscreen() {
    if (!window.proctoring_state.is_active) return; // Chỉ giám sát khi đang thi thật

    let isFull = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement;
    
    if (!isFull) {
        window.offense_count = (window.offense_count || 0) + 1;
        if (typeof window.play_sound === 'function') window.play_sound('error');
        
        let msg = `CẢNH BÁO VI PHẠM LẦN ${window.offense_count}: Bạn vừa thoát chế độ Toàn màn hình! Yêu cầu quay lại bài thi ngay lập tức.`;
        window.show_alert("⛔ VI PHẠM QUY CHẾ THI", msg, function() {
            window.enable_fullscreen();
        });
        
        // 🌟 ĐÃ XÓA LUẬT TỰ ĐỘNG THU BÀI SAU 3 LẦN THOÁT FULLSCREEN
    }
}

// =========================================================================
// 💾 CƠ CHẾ LƯU NHÁP TỰ ĐỘNG HỢP NHẤT (LOCAL 0ms + CLOUD 25s) & HỒI SINH
// =========================================================================
window.auto_save_exam_draft = async function(forceCloud = false) {
    if (window._is_exam_submitting_or_done || window.is_force_submitting || document.getElementById('glass_result_overlay')) return;
    if (window.is_study_mode !== false || !window.is_exam_started) return;
    if (!window.proctoring_state || !window.proctoring_state.exam_code) return;
    if (!Array.isArray(window.questions) || window.questions.length === 0) return;

    let examCode = window.proctoring_state.exam_code;
    let studentId = String(window.current_student_id || 'guest').trim() || 'guest';
    let draftKey = `exam_draft_${studentId}_${examCode}`;

    let rawQuestions = window.questions;
    let hasAnswerKey = rawQuestions.length > 0 && rawQuestions.every(q =>
        q && (
            (q.a !== undefined && q.a !== null && String(q.a).trim() !== '') ||
            (q.answer !== undefined && q.answer !== null && String(q.answer).trim() !== '')
        )
    );
    let hasEval = hasAnswerKey && typeof window.evaluate_single_exam_question === 'function';
    let totalQ = rawQuestions.length;
    let doneQ = 0;
    let correctQ = 0;
    let qs = [];
    let questionsState = [];

    rawQuestions.forEach(q => {
        let ev = hasEval ? window.evaluate_single_exam_question(q, null) : null;
        let isDone = ev
            ? Boolean(ev.isDone)
            : Boolean(q.done || (Array.isArray(q.ans_user) ? q.ans_user.some(x => x !== undefined && x !== null && String(x).trim() !== '') : (q.ans_user !== undefined && q.ans_user !== null && String(q.ans_user).trim() !== '')));

        let item = {
            id: q.id,
            q: q.q,
            type: q.type,
            opts: q.opts,
            a: q.a,
            answer: q.answer,
            image: q.image,
            multimedia: q.multimedia,
            hint: q.hint,
            level: q.level,
            done: isDone,
            ans_user: q.ans_user
        };

        if (ev) {
            item.is_correct = Boolean(ev.isCorrect);
            if (ev.isDone) doneQ++;
            if (ev.isCorrect) correctQ++;
        } else if (isDone) {
            doneQ++;
        }

        qs.push(item);
        questionsState.push({
            id: q.id,
            ans_user: q.ans_user,
            done: isDone,
            is_correct: ev ? Boolean(ev.isCorrect) : q.is_correct
        });
    });

    let remainingCount = Math.max(0, totalQ - doneQ);
    let nowMs = Date.now();

    // Dữ liệu đẩy lên Supabase (giữ đủ key gốc + thống kê live_score, không nhân đôi dữ liệu)
    let draftPayload = {
        examCode: examCode,
        studentId: studentId,
        deadline: window.exam_deadline_time || (nowMs + (window.time_left || 600) * 1000),
        timeLeft: window.time_left || 0,
        time_left: window.time_left || 0,
        offenseCount: window.offense_count || 0,
        awayTimeTotal: window.away_time_total || 0,
        updatedAt: nowMs,
        updated_at: new Date(nowMs).toISOString(),
        total_questions: totalQ,
        answered_count: doneQ,
        unanswered_count: remainingCount,
        questions: qs
    };

    if (hasEval) {
        let earnedScore = totalQ > 0 ? parseFloat(((correctQ / totalQ) * 10).toFixed(2)) : 0;
        let remainingPotential = totalQ > 0 ? parseFloat(((remainingCount / totalQ) * 10).toFixed(2)) : 0;
        draftPayload.correct_count = correctQ;
        draftPayload.live_score = earnedScore;
        draftPayload.potential_add_score = remainingPotential;
        draftPayload.max_possible_score = parseFloat((earnedScore + remainingPotential).toFixed(2));
    }

    const bypassCtxKey = `${String(examCode).trim().toLowerCase()}__${studentId.toLowerCase()}`;
    if (window._studentSensorBypassKey === bypassCtxKey || (window._studentSensorBypassed === true && !window._studentSensorBypassKey)) {
        draftPayload.bypass_sensor = true;
    }

    // Tầng 1: Lưu tức thì vào LocalStorage (giữ nguyên saved_at & questions_state cho restore_exam_draft)
    try {
        const localPayload = {
            ...draftPayload,
            saved_at: nowMs,
            questions_state: questionsState
        };
        const serialized = JSON.stringify(localPayload);
        localStorage.setItem(draftKey, serialized);
        localStorage.setItem('exam_draft_' + examCode, serialized);
    } catch (e) {}

    // Tầng 2: Đồng bộ đám mây (chỉ 1 lệnh UPDATE duy nhất mỗi 25s, bỏ qua nếu đáp án không đổi)
    const CLOUD_MIN_INTERVAL = 25000;
    const FORCE_DEDUP_INTERVAL = 1500;
    const ctxKey = `${examCode}__${studentId}`;
    const stateSig = JSON.stringify({
        e: examCode,
        s: studentId,
        o: draftPayload.offenseCount,
        w: draftPayload.awayTimeTotal,
        q: qs.map(item => [
            item.id,
            item.done ? 1 : 0,
            typeof item.is_correct === 'boolean' ? (item.is_correct ? 1 : 0) : -1,
            item.ans_user ?? null
        ])
    });
    const isNewContext = window._lastCloudDraftKey !== ctxKey;

    if (!isNewContext && window._lastCloudDraftSig === stateSig) {
        if (window._cloudDraftTimer) {
            clearTimeout(window._cloudDraftTimer);
            window._cloudDraftTimer = null;
            window._cloudDraftTimerAt = 0;
        }
        window._pendingCloudDraft = null;
        return;
    }

    const pushDraftToCloud = async (targetExam, targetStudent, payload, sig, targetCtx) => {
        if (window._is_exam_submitting_or_done || window.is_force_submitting || document.getElementById('glass_result_overlay')) return;
        if (window.is_study_mode !== false || !window.is_exam_started) return;
        if (!window.proctoring_state || window.proctoring_state.exam_code !== targetExam) return;
        if (window._lastCloudDraftKey === targetCtx && window._lastCloudDraftSig === sig) return;

        if (window._lastCloudDraftKey !== targetCtx) {
            window._lastCloudDraftKey = targetCtx;
            window._lastCloudDraftSig = null;
        }
        window._lastCloudDraftSave = Date.now();

        try {
            const clientDb = typeof db !== 'undefined' ? db : window._supabase;
            if (!clientDb) return;
            const { error } = await clientDb.from('exam_results')
                .update({ draft_data: payload })
                .eq('exam_code', targetExam)
                .ilike('student_id', targetStudent)
                .or('is_submitted.is.null,is_submitted.eq.false');
            if (error) {
                console.warn("[Cloud Draft] Bỏ qua đồng bộ đám mây:", error.message);
                return;
            }
            window._lastCloudDraftSig = sig;
        } catch (err) {
            console.warn("[Cloud Draft] Bỏ qua đồng bộ đám mây:", err.message);
        }
    };

    const elapsed = (!isNewContext && window._lastCloudDraftSave) ? (nowMs - window._lastCloudDraftSave) : Infinity;
    const minWait = forceCloud ? FORCE_DEDUP_INTERVAL : CLOUD_MIN_INTERVAL;

    window._pendingCloudDraft = { examCode, studentId, payload: draftPayload, sig: stateSig, ctxKey };

    if (elapsed >= minWait) {
        if (window._cloudDraftTimer) {
            clearTimeout(window._cloudDraftTimer);
            window._cloudDraftTimer = null;
            window._cloudDraftTimerAt = 0;
        }
        const pending = window._pendingCloudDraft;
        window._pendingCloudDraft = null;
        await pushDraftToCloud(pending.examCode, pending.studentId, pending.payload, pending.sig, pending.ctxKey);
        return;
    }

    const waitMs = Math.max(300, minWait - elapsed);
    const targetAt = nowMs + waitMs;
    if (!window._cloudDraftTimer || (forceCloud && (!window._cloudDraftTimerAt || targetAt < window._cloudDraftTimerAt))) {
        if (window._cloudDraftTimer) clearTimeout(window._cloudDraftTimer);
        window._cloudDraftTimerAt = targetAt;
        window._cloudDraftTimer = setTimeout(() => {
            window._cloudDraftTimer = null;
            window._cloudDraftTimerAt = 0;
            const pending = window._pendingCloudDraft;
            window._pendingCloudDraft = null;
            if (pending) {
                pushDraftToCloud(pending.examCode, pending.studentId, pending.payload, pending.sig, pending.ctxKey);
            }
        }, waitMs);
    }
};
window.auto_save_exam_draft._hasLiveStatsPatch = true;

window.restore_exam_draft = function(examCode) {
    let savedDraft = localStorage.getItem('exam_draft_' + examCode);
    if (!savedDraft) return false;

    try {
        let draftData = JSON.parse(savedDraft);
        let draftList = Array.isArray(draftData.questions_state)
            ? draftData.questions_state
            : (Array.isArray(draftData.questions) ? draftData.questions : []);

        draftList.forEach(draftQ => {
            let realQ = window.questions.find(q => q.id === draftQ.id);
            if (realQ) {
                realQ.ans_user = draftQ.ans_user;
                realQ.done = draftQ.done;
                realQ.is_correct = draftQ.is_correct;
            }
        });

        // 🌟 TÍNH TOÁN LẠI SỐ GIÂY ĐÃ TRÔI QUA KHI SINH VIÊN Ở NGOÀI MENU
        let now = new Date().getTime();
        let savedTime = draftData.saved_at || draftData.updatedAt || now;
        let elapsedSeconds = Math.floor((now - savedTime) / 1000);
        let baseTimeLeft = (draftData.time_left !== undefined) ? draftData.time_left : draftData.timeLeft;

        // Trừ đúng số giây đã trốn ra ngoài + 5 giây hình phạt
        if (baseTimeLeft !== undefined && !isNaN(Number(baseTimeLeft))) {
            window.time_left = Number(baseTimeLeft) - elapsedSeconds - 5;
        }
        window.is_resumed_exam = true; // 🌟 Gắn cờ báo hiệu đây là bài thi khôi phục
        
        return true;
    } catch(e) {
        return false;
    }
};

// 🌟 HÀM MỚI: PHỤC HỒI MÀU SẮC GIAO DIỆN SAU KHI VẼ CÂU HỎI
window.re_apply_visual_answers = function() {
    if (!window.questions) return;
    window.questions.forEach((q, i) => {
        if (!q.done || !q.ans_user) return;
        
        let card = document.querySelector(`.question-card-tracker[data-q-idx="${i}"]`);
        if (!card) return;
        
        let cType = q.type ? String(q.type).toLowerCase().trim() : '';
        
        // 1. Dạng Trắc nghiệm / Đúng sai
        if (cType === 'single' || cType === 'mcq' || cType === 'true_false' || cType === 'tf' || cType === 'đúng sai') {
            let btns = card.querySelectorAll('.option-btn, .glass-option-btn, .ui1-option-btn, .ui2-option-btn, .ui3-option-btn');
            let uAns = String(q.ans_user).trim().toLowerCase();
            
            btns.forEach(b => {
                let match = (b.getAttribute('onclick')||"").match(/set_ans\([^,]+,\s*(?:decodeURIComponent\()?['"]([^'"]+)['"]/);
                let bVal = match ? decodeURIComponent(match[1]).trim().toLowerCase() : b.innerText.trim().toLowerCase();
                if (bVal === uAns) {
                    b.classList.add('selected'); // 🌟 TÔ LẠI MÀU CHO NÚT ĐÁP ÁN
                }
            });
        } 
        // 2. Dạng Điền khuyết
        else if (cType === 'fill' || cType === 'short' || cType === 'điền khuyết') {
            let inputs = card.querySelectorAll('input[type="text"]');
            if (Array.isArray(q.ans_user)) {
                inputs.forEach((inp, idx) => {
                    if (q.ans_user[idx]) {
                        inp.value = q.ans_user[idx];
                        inp.style.width = ((inp.value.length + 1) * 10) + 'px'; // Kéo dài ô nháp
                    }
                });
            }
        } 
        // 3. Dạng Hotspot (Tìm vị trí trên ảnh)
        else if (cType === 'hotspot') {
            let container = card.querySelector('.position-relative');
            if (container && typeof q.ans_user === 'string') {
                let taps = q.ans_user.split('|').filter(a => a.trim() !== '');
                taps.forEach(tap => {
                    let parts = tap.split(',');
                    let x = parts[0], y = parts[1];
                    let tapHtml = `<div class="position-absolute translate-middle" style="left:${x}%; top:${y}%; width:24px; height:24px; background:radial-gradient(circle, #3b82f6 40%, transparent 60%); border:2px solid #fff; border-radius:50%; box-shadow:0 0 10px rgba(59,130,246,0.8); pointer-events:none; z-index:10;"></div>`;
                    container.insertAdjacentHTML('beforeend', tapHtml);
                });
            }
        }
        // 4. Dạng Sắp xếp quy trình
        else if (cType === 'arrange' || cType === 'sắp xếp') {
            if (Array.isArray(q.ans_user)) {
                let resBox = document.getElementById(`arrange_result_${i}`);
                if (resBox) {
                    q.ans_user.forEach(val => {
                        let badge = document.createElement('span');
                        badge.className = "badge bg-info text-dark me-1 mb-1 shadow-sm";
                        badge.innerText = val;
                        resBox.appendChild(badge);
                    });
                }
                let poolBtns = card.querySelectorAll(`[id^="arrange_pool_"] button`);
                poolBtns.forEach(btn => {
                    let badgeVal = btn.querySelector('.badge') ? btn.querySelector('.badge').innerText : '';
                    if (q.ans_user.includes(badgeVal)) {
                        btn.style.opacity = '0.2'; 
                        btn.style.pointerEvents = 'none';
                    }
                });
            }
        }
    });
    
    if (typeof window.update_progress_bar === 'function') window.update_progress_bar();
};

window.clear_exam_draft = function() {
    if (window._cloudDraftTimer) {
        clearTimeout(window._cloudDraftTimer);
        window._cloudDraftTimer = null;
        window._cloudDraftTimerAt = 0;
    }
    window._pendingCloudDraft = null;
    window._lastCloudDraftSig = null;
    window._lastCloudDraftKey = null;
    window._lastCloudDraftSave = 0;

    if (window.proctoring_state && window.proctoring_state.exam_code) {
        let examCode = window.proctoring_state.exam_code;
        let studentId = String(window.current_student_id || 'guest').trim() || 'guest';
        localStorage.removeItem('exam_draft_' + examCode);
        localStorage.removeItem(`exam_draft_${studentId}_${examCode}`);
    }
    if (window.proctoring_state) {
        window.proctoring_state.is_active = false;
    }
};