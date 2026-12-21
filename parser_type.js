// =========================================================================
// 🧩 GIAO DIỆN NHẬP THEO TỪNG LOẠI CÂU + AI SINH CÂU HỎI TỪ WORD / PDF (V2)
// =========================================================================
window.close_type_import_modal = function() {
    document.body.style.overflow = ''; 
    let modal = document.getElementById('type_import_modal');
    if(modal) modal.remove();
};

// =========================================================================
// 🔑 HỆ THỐNG QUẢN LÝ KHO API KEY & TỰ ĐỘNG CHUYỂN ĐỔI KHI HẾT DUNG LƯỢNG
// =========================================================================
window.get_gemini_key_pool = function() {
    let pool = [];
    try {
        let raw = localStorage.getItem('gemini_api_keys_pool');
        if (raw) pool = JSON.parse(raw);
    } catch (e) { pool = []; }

    // Tương thích ngược: chuyển key đơn cũ (nếu có) sang kho đa key
    let legacyKey = localStorage.getItem('gemini_api_key');
    if (legacyKey && legacyKey.trim()) {
        let exists = pool.some(item => item.key === legacyKey.trim());
        if (!exists) {
            pool.unshift({
                id: 'key_' + Date.now(),
                name: 'API Key mặc định',
                key: legacyKey.trim(),
                status: 'ready', // ready | exhausted | invalid
                updatedAt: new Date().toLocaleString('vi-VN')
            });
            localStorage.setItem('gemini_api_keys_pool', JSON.stringify(pool));
        }
    }
    return Array.isArray(pool) ? pool : [];
};

window.save_gemini_key_pool = function(pool) {
    localStorage.setItem('gemini_api_keys_pool', JSON.stringify(pool));
    let active = pool.find(k => k.status === 'ready') || pool[0];
    if (active) {
        localStorage.setItem('gemini_api_key', active.key);
    } else {
        localStorage.removeItem('gemini_api_key');
    }
    window.update_api_key_badge();
};

window.mark_gemini_key_status = function(keyStr, status, note = '') {
    let pool = window.get_gemini_key_pool();
    let target = pool.find(k => k.key === keyStr);
    if (target) {
        target.status = status;
        target.note = note;
        target.updatedAt = new Date().toLocaleString('vi-VN');
        window.save_gemini_key_pool(pool);
    }
};

window.update_api_key_badge = function() {
    let badge = document.getElementById('api_pool_badge');
    if (!badge) return;
    let pool = window.get_gemini_key_pool();
    let readyCount = pool.filter(k => k.status === 'ready').length;
    if (pool.length === 0) {
        badge.innerHTML = `<i class="bi bi-key-fill text-danger"></i> Chưa có API`;
        badge.className = "btn btn-sm btn-outline-danger fw-bold px-2";
    } else if (readyCount === 0) {
        badge.innerHTML = `<i class="bi bi-exclamation-triangle-fill text-warning"></i> Hết API (0/${pool.length})`;
        badge.className = "btn btn-sm btn-outline-warning fw-bold px-2";
    } else {
        badge.innerHTML = `<i class="bi bi-key-fill text-success"></i> API (${readyCount}/${pool.length})`;
        badge.className = "btn btn-sm btn-outline-success fw-bold px-2";
    }
};

// Bảng thông báo & Quản lý API Key (Mở khi hết dung lượng hoặc thầy bấm nút 🔑)
window.open_gemini_api_manager_modal = function(alertMessage = "", retryCallback = null) {
    let old = document.getElementById('gemini_api_manager_modal');
    if (old) old.remove();

    window._gemini_retry_callback = typeof retryCallback === 'function' ? retryCallback : null;
    let pool = window.get_gemini_key_pool();

    let alertHtml = alertMessage ? `
        <div class="alert alert-warning d-flex align-items-start gap-2 py-2 px-3 mb-3" style="background: rgba(245, 158, 11, 0.18); border: 1px solid #f59e0b; color: #fde68a; font-size: 0.85rem;">
            <i class="bi bi-exclamation-octagon-fill fs-5 text-warning mt-1"></i>
            <div>
                <div class="fw-bold text-white">Thông báo trạng thái API Key:</div>
                <div>${alertMessage}</div>
            </div>
        </div>` : '';

    let rowsHtml = pool.length === 0
        ? `<tr><td colspan="4" class="text-center text-white-50 py-3">Chưa có API Key nào trong kho. Thầy hãy dán Key vào ô bên dưới!</td></tr>`
        : pool.map((item, idx) => {
            let masked = item.key.length > 12 ? (item.key.substring(0, 8) + '••••••••' + item.key.slice(-4)) : '••••••••';
            let statusBadge = item.status === 'ready'
                ? `<span class="badge bg-success">Sẵn sàng</span>`
                : (item.status === 'exhausted'
                    ? `<span class="badge bg-warning text-dark">Hết dung lượng (429)</span>`
                    : `<span class="badge bg-danger">Key lỗi / Vô hiệu</span>`);
            return `
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.08);">
                <td class="py-2 px-2 text-white fw-bold" style="font-size: 0.8rem;">#${idx + 1} ${item.name || 'Gemini Key'}</td>
                <td class="py-2 px-2 font-monospace text-info" style="font-size: 0.8rem;">${masked}</td>
                <td class="py-2 px-2">${statusBadge}<div class="text-white-50" style="font-size: 0.68rem;">${item.updatedAt || ''}</div></td>
                <td class="py-2 px-2 text-end">
                    <button type="button" class="btn btn-xs btn-outline-info py-0 px-2 me-1" style="font-size: 0.72rem;" onclick="window.activate_single_gemini_key('${item.id}')" title="Đặt làm Key sẵn sàng ưu tiên">Dùng</button>
                    <button type="button" class="btn btn-xs btn-outline-danger py-0 px-2" style="font-size: 0.72rem;" onclick="window.delete_single_gemini_key('${item.id}')" title="Xóa Key này"><i class="bi bi-trash"></i></button>
                </td>
            </tr>`;
        }).join('');

    let preferredModel = localStorage.getItem('gemini_preferred_model') || 'Tự động (gemini-3.5-flash-lite → mới nhất)';

    let modalHtml = `
    <div id="gemini_api_manager_modal" class="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center" style="background: rgba(2, 6, 23, 0.88); z-index: 29500; backdrop-filter: blur(10px);">
        <div class="p-3 rounded-4 shadow-lg text-white d-flex flex-column" style="width: 95vw; max-width: 680px; background: #1e293b; border: 1px solid rgba(56, 189, 248, 0.35);">
            <div class="d-flex justify-content-between align-items-center pb-2 mb-3 border-bottom border-secondary">
                <h6 class="m-0 fw-bold text-warning"><i class="bi bi-key-fill me-2"></i>QUẢN LÝ KHO GEMINI API KEY & TỰ ĐỘNG CHUYỂN ĐỔI</h6>
                <button type="button" class="btn-close btn-close-white" onclick="document.getElementById('gemini_api_manager_modal').remove()"></button>
            </div>

            ${alertHtml}

            <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="small text-info fw-bold"><i class="bi bi-list-check me-1"></i>Danh sách API Key dự phòng (${pool.length} key):</span>
                <button type="button" class="btn btn-sm btn-outline-success py-0 px-2" style="font-size: 0.75rem;" onclick="window.reset_all_gemini_keys_ready()">
                    <i class="bi bi-arrow-clockwise me-1"></i>Khôi phục tất cả sang "Sẵn sàng"
                </button>
            </div>

            <div class="table-responsive rounded mb-3" style="max-height: 190px; background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.1);">
                <table class="table table-dark table-borderless m-0 align-middle">
                    <thead style="background: rgba(255,255,255,0.06); font-size: 0.75rem;">
                        <tr>
                            <th class="py-1 px-2">Tên / STT</th>
                            <th class="py-1 px-2">Mã Key</th>
                            <th class="py-1 px-2">Trạng thái</th>
                            <th class="py-1 px-2 text-end">Thao tác</th>
                        </tr>
                    </thead>
                    <tbody>${rowsHtml}</tbody>
                </table>
            </div>

            <div class="mb-2">
                <label class="form-label small fw-bold text-white mb-1">
                    <i class="bi bi-plus-circle text-warning me-1"></i>Thêm mới / Cập nhật API Key (Có thể dán nhiều Key, mỗi dòng 1 Key):
                </label>
                <textarea id="new_gemini_keys_input" rows="3" class="form-control bg-dark text-white border-secondary font-monospace" style="font-size: 0.82rem;" placeholder="Dán chuỗi AIzaSy... vào đây (mỗi dòng 1 key để hệ thống tự động xoay vòng khi hết dung lượng)..."></textarea>
                <div class="d-flex justify-content-between align-items-center mt-1">
                    <span class="text-white-50" style="font-size: 0.72rem;">Lấy Key miễn phí tại: <a href="https://aistudio.google.com/apikey" target="_blank" class="text-info text-decoration-underline">aistudio.google.com</a></span>
                    <span class="text-white-50" style="font-size: 0.72rem;">Model hiện tại: <b class="text-warning">${preferredModel}</b></span>
                </div>
            </div>

            <div class="d-flex justify-content-end gap-2 mt-3 pt-2 border-top border-secondary">
                <button type="button" class="btn btn-sm btn-secondary px-3" onclick="document.getElementById('gemini_api_manager_modal').remove()">Đóng</button>
                <button type="button" class="btn btn-sm btn-info fw-bold px-3 text-dark" onclick="window.add_gemini_keys_from_modal(false)">
                    <i class="bi bi-save me-1"></i>Lưu vào kho
                </button>
                ${window._gemini_retry_callback ? `
                <button type="button" class="btn btn-sm btn-warning fw-bold px-3 text-dark" onclick="window.add_gemini_keys_from_modal(true)">
                    <i class="bi bi-lightning-charge-fill me-1"></i>Lưu & Chạy tiếp AI ngay
                </button>` : ''}
            </div>
        </div>
    </div>`;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
};

window.add_gemini_keys_from_modal = function(runRetry = false) {
    let rawInput = (document.getElementById('new_gemini_keys_input')?.value || '').trim();
    let pool = window.get_gemini_key_pool();

    if (rawInput) {
        let lines = rawInput.split(/[\r\n,;]+/).map(s => s.trim()).filter(Boolean);
        let added = 0;
        lines.forEach((kStr) => {
            if (!kStr.startsWith('AIza') && kStr.length < 20) return;
            let existing = pool.find(item => item.key === kStr);
            if (existing) {
                existing.status = 'ready';
                existing.updatedAt = new Date().toLocaleString('vi-VN');
            } else {
                pool.unshift({
                    id: 'key_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
                    name: 'Key #' + (pool.length + 1),
                    key: kStr,
                    status: 'ready',
                    updatedAt: new Date().toLocaleString('vi-VN')
                });
                added++;
            }
        });
        window.save_gemini_key_pool(pool);
        if (typeof show_toast === 'function') show_toast(`✅ Đã cập nhật kho API Key (${added} key mới)!`);
    }

    let modal = document.getElementById('gemini_api_manager_modal');
    if (modal) modal.remove();

    if (runRetry && typeof window._gemini_retry_callback === 'function') {
        let cb = window._gemini_retry_callback;
        window._gemini_retry_callback = null;
        cb();
    } else if (!rawInput && document.getElementById('type_import_modal')) {
        window.open_gemini_api_manager_modal();
    }
};

window.activate_single_gemini_key = function(id) {
    let pool = window.get_gemini_key_pool();
    let idx = pool.findIndex(k => k.id === id);
    if (idx !== -1) {
        let [item] = pool.splice(idx, 1);
        item.status = 'ready';
        item.updatedAt = new Date().toLocaleString('vi-VN');
        pool.unshift(item); // Đưa lên đầu danh sách ưu tiên
        window.save_gemini_key_pool(pool);
        if (typeof show_toast === 'function') show_toast(`✅ Đã kích hoạt ưu tiên ${item.name}!`);
        window.open_gemini_api_manager_modal("", window._gemini_retry_callback);
    }
};

window.delete_single_gemini_key = function(id) {
    let pool = window.get_gemini_key_pool().filter(k => k.id !== id);
    window.save_gemini_key_pool(pool);
    window.open_gemini_api_manager_modal("", window._gemini_retry_callback);
};

window.reset_all_gemini_keys_ready = function() {
    let pool = window.get_gemini_key_pool();
    pool.forEach(k => {
        k.status = 'ready';
        k.updatedAt = new Date().toLocaleString('vi-VN');
    });
    window.save_gemini_key_pool(pool);
    if (typeof show_toast === 'function') show_toast("✅ Đã khôi phục trạng thái Sẵn sàng cho toàn bộ Key!");
    window.open_gemini_api_manager_modal("", window._gemini_retry_callback);
};

// =========================================================================
// 🤖 BỘ GỌI GEMINI THÔNG MINH: TỰ ĐỘNG CHUYỂN KEY + TỰ ĐỘNG NÂNG CẤP MODEL
// =========================================================================
window.discover_latest_gemini_model = async function(apiKey) {
    try {
        let resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
        if (!resp.ok) return null;
        let data = await resp.json();
        let models = (data.models || []).filter(m =>
            Array.isArray(m.supportedGenerationMethods) &&
            m.supportedGenerationMethods.includes('generateContent') &&
            /gemini/i.test(m.name) &&
            !/embedding|imagen|veo|tts|audio|robotics|computer-use/i.test(m.name)
        );
        if (models.length === 0) return null;

        // Ưu tiên dòng flash mới nhất (ví dụ gemini-3.8-flash, gemini-3.5-flash-lite, gemini-4.0-flash...)
        models.sort((a, b) => {
            let aFlash = /flash/i.test(a.name) ? 1 : 0;
            let bFlash = /flash/i.test(b.name) ? 1 : 0;
            if (aFlash !== bFlash) return bFlash - aFlash;
            return b.name.localeCompare(a.name);
        });
        let best = models[0].name.replace(/^models\//, '');
        localStorage.setItem('gemini_preferred_model', best);
        return best;
    } catch (e) {
        return null;
    }
};

window.call_gemini_with_auto_failover = async function(promptText, onProgressStatus) {
    let pool = window.get_gemini_key_pool();
    if (pool.length === 0) {
        throw { code: 'NO_KEYS', message: 'Chưa có API Key nào được cấu hình trong hệ thống.' };
    }

    // Lọc danh sách Key sẵn sàng; nếu tất cả đều exhausted thì thử lại 1 vòng đề phòng Google vừa reset quota
    let candidateKeys = pool.filter(k => k.status === 'ready');
    if (candidateKeys.length === 0) {
        throw { code: 'ALL_EXHAUSTED', message: 'Tất cả API Key trong kho đều đã hết dung lượng (Quota) hoặc bị vô hiệu hóa.' };
    }

    // Danh sách model tự động chuyển đổi khi Google ngừng hỗ trợ model cũ
    let savedModel = localStorage.getItem('gemini_preferred_model');
    let modelCandidates = [
        savedModel,
        'gemini-3.5-flash-lite',
        'gemini-3.8-flash',
        'gemini-3-flash',
        'gemini-2.5-flash'
    ].filter((v, i, arr) => v && arr.indexOf(v) === i);

    let lastErrorMsg = "";

    for (let kIdx = 0; kIdx < candidateKeys.length; kIdx++) {
        let keyObj = candidateKeys[kIdx];
        if (onProgressStatus) {
            onProgressStatus(`Đang dùng <b>${keyObj.name}</b> (${kIdx + 1}/${candidateKeys.length})...`);
        }

        let modelIdx = 0;
        let discoveredDone = false;

        while (modelIdx < modelCandidates.length) {
            let modelName = modelCandidates[modelIdx];
            let endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(keyObj.key)}`;

            try {
                let response = await fetch(endpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: promptText }] }],
                        generationConfig: {
                            responseMimeType: "application/json"
                        }
                    })
                });

                let data = await response.json();

                if (response.ok) {
                    localStorage.setItem('gemini_preferred_model', modelName);
                    let rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
                    if (!rawText) throw new Error("AI trả về nội dung rỗng.");
                    return { text: rawText, usedKey: keyObj.name, usedModel: modelName };
                }

                let errMsg = data.error?.message || `HTTP ${response.status}`;
                lastErrorMsg = errMsg;

                // 1. Lỗi Model bị Google ngừng hỗ trợ / không tồn tại -> Tự động chuyển sang model cao hơn
                let isModelDeprecated = response.status === 404 ||
                    /no longer available|not found|not supported for generateContent|deprecated/i.test(errMsg);

                if (isModelDeprecated) {
                    console.warn(`[Auto-Model] Model ${modelName} không khả dụng (${errMsg}), đang chuyển model...`);
                    if (onProgressStatus) {
                        onProgressStatus(`Model <b>${modelName}</b> đã ngừng cấp, đang tự động chuyển sang model mới hơn...`);
                    }
                    modelIdx++;
                    // Nếu hết danh sách cứng, tự động dò trực tiếp từ API của Google
                    if (modelIdx >= modelCandidates.length && !discoveredDone) {
                        discoveredDone = true;
                        let newestModel = await window.discover_latest_gemini_model(keyObj.key);
                        if (newestModel && !modelCandidates.includes(newestModel)) {
                            modelCandidates.push(newestModel);
                        }
                    }
                    continue;
                }

                // 2. Lỗi hết dung lượng / Quota (429) -> Đánh dấu Key hết dung lượng & tự nhảy sang Key tiếp theo
                let isQuotaError = response.status === 429 ||
                    /quota|rate limit|resource_exhausted|exceeded|too many requests/i.test(errMsg);

                if (isQuotaError) {
                    console.warn(`[Auto-Key] ${keyObj.name} đã hết dung lượng (${errMsg}), tự động chuyển Key...`);
                    window.mark_gemini_key_status(keyObj.key, 'exhausted', 'Hết dung lượng');
                    if (typeof show_toast === 'function') {
                        show_toast(`⚠️ ${keyObj.name} hết dung lượng, đang tự động chuyển sang Key dự phòng...`, true);
                    }
                    break; // Thoát vòng lặp model để nhảy sang Key tiếp theo
                }

                // 3. Lỗi Key sai / bị khóa (400 / 403) -> Đánh dấu Key lỗi & nhảy sang Key tiếp theo
                let isInvalidKey = response.status === 400 || response.status === 403 ||
                    /api key not valid|api_key_invalid|permission denied|suspended/i.test(errMsg);

                if (isInvalidKey) {
                    window.mark_gemini_key_status(keyObj.key, 'invalid', 'Key không hợp lệ');
                    break;
                }

                // Lỗi khác (mạng / server Google tạm nghẽn)
                throw new Error(errMsg);

            } catch (networkErr) {
                lastErrorMsg = networkErr.message;
                throw networkErr;
            }
        }
    }

    // Nếu chạy hết tất cả Key mà đều hết dung lượng/lỗi
    throw {
        code: 'ALL_EXHAUSTED',
        message: `Đã thử toàn bộ API Key nhưng đều hết dung lượng hoặc gặp lỗi. Chi tiết cuối: ${lastErrorMsg}`
    };
};

// =========================================================================
// 📄 BỘ ĐỌC FILE WORD (.DOCX) VÀ PDF (.PDF) TRỰC TIẾP TRÊN TRÌNH DUYỆT
// =========================================================================
window.ensure_doc_parsers_loaded = async function() {
    const loadScript = (src) => new Promise((resolve, reject) => {
        if (document.querySelector(`script[src="${src}"]`)) return resolve();
        let s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = () => reject(new Error('Không tải được thư viện: ' + src));
        document.head.appendChild(s);
    });

    if (typeof window.mammoth === 'undefined') {
        await loadScript('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js');
    }
    if (typeof window.pdfjsLib === 'undefined') {
        await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }
};

window.handle_doc_file_upload = async function(input) {
    let file = input.files[0];
    if (!file) return;

    let msgEl = document.getElementById('type_detect_msg');
    let textarea = document.getElementById('type_input_text');
    let ext = file.name.split('.').pop().toLowerCase();

    if (ext !== 'docx' && ext !== 'pdf') {
        input.value = '';
        return show_toast("⚠️ Chỉ hỗ trợ file Word (.docx) hoặc PDF (.pdf)!", true);
    }

    try {
        if (msgEl) msgEl.innerHTML = `<span class="spinner-border spinner-border-sm text-info me-1"></span> Đang đọc tài liệu <b>${file.name}</b>...`;
        await window.ensure_doc_parsers_loaded();

        let arrayBuffer = await file.arrayBuffer();
        let extractedText = "";

        if (ext === 'docx') {
            let result = await window.mammoth.extractRawText({ arrayBuffer: arrayBuffer });
            extractedText = result.value || "";
        } else if (ext === 'pdf') {
            let pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            let pagesText = [];
            for (let p = 1; p <= pdf.numPages; p++) {
                if (msgEl) msgEl.innerHTML = `<span class="spinner-border spinner-border-sm text-info me-1"></span> Đang đọc PDF trang ${p}/${pdf.numPages}...`;
                let page = await pdf.getPage(p);
                let textContent = await page.getTextContent();
                let pageStr = textContent.items.map(item => item.str).join(' ');
                pagesText.push(pageStr);
            }
            extractedText = pagesText.join('\n\n');
        }

        extractedText = extractedText.replace(/\n{3,}/g, '\n\n').trim();

        if (!extractedText || extractedText.length < 30) {
            if (msgEl) msgEl.innerHTML = `<span class="text-warning"><i class="bi bi-exclamation-triangle me-1"></i> File trống hoặc là PDF ảnh scan (không có chữ).</span>`;
            show_toast("⚠️ Không trích xuất được chữ từ file (có thể là PDF ảnh scan)!", true);
            input.value = '';
            return;
        }

        textarea.value = extractedText;
        if (msgEl) msgEl.innerHTML = `✅ Đã nạp <b>${file.name}</b> (${extractedText.length.toLocaleString()} ký tự). Chỉnh số câu & tỷ lệ Bloom rồi bấm <b class="text-warning">✨ AI SINH CÂU HỎI</b>!`;
        show_toast(`📄 Đã đọc xong file ${file.name}!`);
    } catch (err) {
        console.error(err);
        if (msgEl) msgEl.innerHTML = `<span class="text-danger">❌ Lỗi đọc file: ${err.message}</span>`;
        show_toast("❌ Lỗi đọc file: " + err.message, true);
    } finally {
        input.value = '';
    }
};

// =========================================================================
// 🎛️ BỘ ĐIỀU KHIỂN SỐ CÂU THEO LOẠI & TỶ LỆ BLOOM 4 MỨC
// =========================================================================
window.sync_ai_question_counts = function(source = 'types') {
    let elSingle = document.getElementById('ai_cnt_single');
    let elTf = document.getElementById('ai_cnt_tf');
    let elFill = document.getElementById('ai_cnt_fill');
    let elTotal = document.getElementById('ai_cnt_total');
    if (!elSingle || !elTf || !elFill || !elTotal) return;

    if (source === 'total') {
        let total = Math.max(1, Math.min(60, parseInt(elTotal.value, 10) || 10));
        elTotal.value = total;
        let activeTab = document.querySelector('input[name="parse_type_stream"]:checked')?.value || 'auto';
        if (activeTab === 'single') {
            elSingle.value = total; elTf.value = 0; elFill.value = 0;
        } else if (activeTab === 'tf') {
            elSingle.value = 0; elTf.value = total; elFill.value = 0;
        } else if (activeTab === 'fill') {
            elSingle.value = 0; elTf.value = 0; elFill.value = total;
        } else {
            // Chia mặc định 60% Đúng nhất - 20% Đúng/Sai - 20% Điền khuyết
            let cTf = Math.round(total * 0.2);
            let cFill = Math.round(total * 0.2);
            let cSingle = Math.max(0, total - cTf - cFill);
            elSingle.value = cSingle;
            elTf.value = cTf;
            elFill.value = cFill;
        }
    } else if (source === 'tab') {
        let total = Math.max(1, parseInt(elTotal.value, 10) || 10);
        let activeTab = document.querySelector('input[name="parse_type_stream"]:checked')?.value || 'auto';
        if (activeTab === 'single') {
            elSingle.value = total; elTf.value = 0; elFill.value = 0;
        } else if (activeTab === 'tf') {
            elSingle.value = 0; elTf.value = total; elFill.value = 0;
        } else if (activeTab === 'fill') {
            elSingle.value = 0; elTf.value = 0; elFill.value = total;
        } else {
            let cTf = Math.round(total * 0.2);
            let cFill = Math.round(total * 0.2);
            elSingle.value = Math.max(0, total - cTf - cFill);
            elTf.value = cTf;
            elFill.value = cFill;
        }
    } else {
        let s = Math.max(0, parseInt(elSingle.value, 10) || 0);
        let t = Math.max(0, parseInt(elTf.value, 10) || 0);
        let f = Math.max(0, parseInt(elFill.value, 10) || 0);
        elSingle.value = s; elTf.value = t; elFill.value = f;
        elTotal.value = s + t + f;
    }
};

window.set_bloom_preset = function(m1, m2, m3, m4) {
    let b1 = document.getElementById('bloom_pct_1');
    let b2 = document.getElementById('bloom_pct_2');
    let b3 = document.getElementById('bloom_pct_3');
    let b4 = document.getElementById('bloom_pct_4');
    if (b1) b1.value = m1;
    if (b2) b2.value = m2;
    if (b3) b3.value = m3;
    if (b4) b4.value = m4;
    window.validate_bloom_percentages();
};

window.validate_bloom_percentages = function() {
    let p1 = Math.max(0, parseInt(document.getElementById('bloom_pct_1')?.value, 10) || 0);
    let p2 = Math.max(0, parseInt(document.getElementById('bloom_pct_2')?.value, 10) || 0);
    let p3 = Math.max(0, parseInt(document.getElementById('bloom_pct_3')?.value, 10) || 0);
    let p4 = Math.max(0, parseInt(document.getElementById('bloom_pct_4')?.value, 10) || 0);
    let sum = p1 + p2 + p3 + p4;
    let sumBadge = document.getElementById('bloom_sum_badge');
    if (sumBadge) {
        sumBadge.textContent = `${sum}%`;
        if (sum === 100) {
            sumBadge.className = "badge bg-success";
        } else {
            sumBadge.className = "badge bg-danger";
        }
    }
    return { p1, p2, p3, p4, sum };
};

// Chia số câu nguyên theo tỷ lệ Bloom bằng phương pháp số dư lớn nhất (đảm bảo tổng khớp 100%)
window.calculate_bloom_distribution = function(totalCount, pcts) {
    let sumPct = pcts.reduce((a, b) => a + b, 0);
    if (sumPct <= 0) return [totalCount, 0, 0, 0];
    let exact = pcts.map(p => (totalCount * p) / sumPct);
    let floors = exact.map(v => Math.floor(v));
    let remainder = totalCount - floors.reduce((a, b) => a + b, 0);
    let indices = exact.map((v, i) => ({ i, frac: v - floors[i] }))
                       .sort((a, b) => b.frac - a.frac);
    for (let k = 0; k < remainder; k++) {
        floors[indices[k].i]++;
    }
    return floors; // [c1, c2, c3, c4]
};

// =========================================================================
// ✨ HÀM CHÍNH: AI SINH CÂU HỎI TỪ TÀI LIỆU THEO MA TRẬN LOẠI CÂU & BLOOM
// =========================================================================
window.generate_questions_from_doc_ai = async function() {
    let rawText = document.getElementById('type_input_text').value.trim();
    if (!rawText) {
        return show_toast("⚠️ Vui lòng tải file Word/PDF hoặc dán nội dung tài liệu vào ô trước!", true);
    }

    // Kiểm tra kho API Key
    let pool = window.get_gemini_key_pool();
    if (pool.length === 0) {
        window.open_gemini_api_manager_modal(
            "Chưa có Gemini API Key nào được lưu. Thầy hãy nhập ít nhất 1 API Key miễn phí để bắt đầu sinh câu hỏi.",
            () => window.generate_questions_from_doc_ai()
        );
        return;
    }
    if (pool.filter(k => k.status === 'ready').length === 0) {
        window.open_gemini_api_manager_modal(
            "Tất cả API Key trong kho đều đã hết dung lượng (429) hoặc bị lỗi. Thầy hãy thêm Key mới hoặc bấm 'Khôi phục tất cả sang Sẵn sàng' nếu đã qua ngày mới.",
            () => window.generate_questions_from_doc_ai()
        );
        return;
    }

    // Lấy cấu hình số lượng từng loại câu
    let cntSingle = Math.max(0, parseInt(document.getElementById('ai_cnt_single')?.value, 10) || 0);
    let cntTf = Math.max(0, parseInt(document.getElementById('ai_cnt_tf')?.value, 10) || 0);
    let cntFill = Math.max(0, parseInt(document.getElementById('ai_cnt_fill')?.value, 10) || 0);
    let totalCount = cntSingle + cntTf + cntFill;

    if (totalCount <= 0) {
        return show_toast("⚠️ Tổng số câu hỏi phải lớn hơn 0! Thầy hãy nhập số câu cho ít nhất một dạng.", true);
    }

    // Lấy cấu hình tỷ lệ Bloom 4 mức
    let bloom = window.validate_bloom_percentages();
    if (bloom.sum !== 100) {
        return show_toast(`⚠️ Tổng tỷ lệ 4 mức Bloom hiện là ${bloom.sum}% (phải bằng đúng 100%)!`, true);
    }
    let [b1Count, b2Count, b3Count, b4Count] = window.calculate_bloom_distribution(totalCount, [bloom.p1, bloom.p2, bloom.p3, bloom.p4]);

    let currentLessonID = (typeof selected_lessons_text !== 'undefined' && selected_lessons_text) ? selected_lessons_text : "1";
    let currentLessonName = document.getElementById('new_lesson_name')?.value || "";
    let activeSubj = window.current_subject || window.temp_subject_key || "";
    if (!currentLessonName && activeSubj && window.lessonNames && window.lessonNames[activeSubj]) {
        currentLessonName = window.lessonNames[activeSubj][currentLessonID] || "";
    }

    let msgEl = document.getElementById('type_detect_msg');
    let previewArea = document.getElementById('bulk_preview_area');
    let btnAi = document.getElementById('btn_ai_generate_q');
    let btnSave = document.getElementById('btn_save_bulk');

    if (btnAi) btnAi.disabled = true;
    if (btnSave) btnSave.classList.add('disabled');

    const updateProgress = (statusHtml) => {
        if (msgEl) msgEl.innerHTML = `<span class="spinner-border spinner-border-sm text-warning me-1"></span> <span class="text-warning">${statusHtml}</span>`;
    };

    updateProgress(`AI đang đọc tài liệu và biên soạn <b>${totalCount} câu hỏi</b> (${cntSingle} Đúng nhất, ${cntTf} Đúng/Sai, ${cntFill} Điền khuyết)...`);
    if (previewArea) {
        previewArea.innerHTML = `
            <div class="d-flex flex-column justify-content-center align-items-center h-100 text-white">
                <div class="spinner-grow text-warning mb-3" style="width: 2.8rem; height: 2.8rem;"></div>
                <div class="fw-bold fs-6">AI đang biên soạn ${totalCount} câu hỏi theo ma trận Bloom 4 mức...</div>
                <div class="text-white-50 small mt-1">Đúng nhất: ${cntSingle} | Đúng/Sai: ${cntTf} | Điền khuyết: ${cntFill} &bull; Bloom: ${bloom.p1}% / ${bloom.p2}% / ${bloom.p3}% / ${bloom.p4}%</div>
            </div>`;
    }

    let docContent = rawText.length > 40000 ? rawText.substring(0, 40000) : rawText;

    let promptText = `Bạn là chuyên gia khảo thí và biên soạn ngân hàng đề thi chuẩn sư phạm.
Hãy đọc kỹ TÀI LIỆU NGUỒN dưới đây và tạo CHÍNH XÁC ${totalCount} câu hỏi kiểm tra kiến thức bám sát nội dung tài liệu (tuyệt đối không bịa đặt thông tin ngoài tài liệu).

1. PHÂN BỔ CHÍNH XÁC SỐ LƯỢNG THEO LOẠI CÂU HỎI (Tổng = ${totalCount} câu):
- Dạng "single" (Trắc nghiệm 4 lựa chọn A, B, C, D, chỉ 1 đáp án đúng nhất): ĐÚNG ${cntSingle} câu.
- Dạng "tf" (Nhận định Đúng / Sai): ĐÚNG ${cntTf} câu. (Trường correct_answer chỉ ghi "Đúng" hoặc "Sai", để trống opt_a..opt_d).
- Dạng "fill" (Điền khuyết): ĐÚNG ${cntFill} câu. (Trong câu hỏi q dùng ký hiệu [...] tại chỗ trống cần điền từ/cụm từ khóa ngắn gọn; correct_answer là từ/cụm từ chính xác cần điền; để trống opt_a..opt_d).

2. PHÂN BỔ CHÍNH XÁC THEO 4 MỨC ĐỘ TƯ DUY BLOOM (Tổng = ${totalCount} câu):
- Mức 1 (level = 1 - Nhận biết: nhớ khái niệm, định nghĩa, dữ kiện trực tiếp): ĐÚNG ${b1Count} câu (${bloom.p1}%).
- Mức 2 (level = 2 - Thông hiểu: giải thích, so sánh, phân biệt, hiểu bản chất): ĐÚNG ${b2Count} câu (${bloom.p2}%).
- Mức 3 (level = 3 - Vận dụng: áp dụng kiến thức vào tình huống cụ thể, tính toán/xử lý): ĐÚNG ${b3Count} câu (${bloom.p3}%).
- Mức 4 (level = 4 - Vận dụng cao: phân tích tổng hợp, đánh giá tình huống phức tạp, suy luận sâu): ĐÚNG ${b4Count} câu (${bloom.p4}%).

3. YÊU CẦU CHẤT LƯỢNG & ĐỊNH DẠNG:
- Giữ đúng ngôn ngữ của tài liệu nguồn. Các phương án nhiễu của dạng "single" phải hợp lý, cùng trường nghĩa, không lộ đáp án.
- Trả về DUY NHẤT một mảng JSON hợp lệ (không bọc trong markdown \`\`\`json) gồm đúng ${totalCount} phần tử theo schema:
[
  {
    "type": "single" | "tf" | "fill",
    "level": 1 | 2 | 3 | 4,
    "q": "Nội dung câu hỏi (không ghi tiền tố 'Câu 1:')",
    "opt_a": "Nội dung lựa chọn A (nếu type=single, ngược lại để chuỗi rỗng)",
    "opt_b": "Nội dung lựa chọn B (nếu type=single, ngược lại để chuỗi rỗng)",
    "opt_c": "Nội dung lựa chọn C (nếu type=single, ngược lại để chuỗi rỗng)",
    "opt_d": "Nội dung lựa chọn D (nếu type=single, ngược lại để chuỗi rỗng)",
    "correct_letter": "A" | "B" | "C" | "D" (chỉ dùng khi type=single, ngược lại để rỗng),
    "correct_answer": "Nội dung đáp án đúng (với tf ghi 'Đúng' hoặc 'Sai'; với fill ghi từ cần điền; với single ghi nội dung phương án đúng)",
    "hint": "Giải thích ngắn gọn căn cứ theo tài liệu"
  }
]

TÀI LIỆU NGUỒN:
"""
${docContent}
"""`;

    try {
        let aiResult = await window.call_gemini_with_auto_failover(promptText, updateProgress);
        let cleanJsonStr = aiResult.text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
        let aiItems = JSON.parse(cleanJsonStr);

        if (!Array.isArray(aiItems) || aiItems.length === 0) {
            throw new Error("AI không trả về danh sách câu hỏi hợp lệ.");
        }

        let formattedResults = aiItems.map(item => {
            let t = (item.type || 'single').toLowerCase().trim();
            if (t !== 'single' && t !== 'tf' && t !== 'fill') t = 'single';

            let lvl = parseInt(item.level, 10);
            if (![1, 2, 3, 4].includes(lvl)) lvl = 1;

            let optA = (item.opt_a || '').trim();
            let optB = (item.opt_b || '').trim();
            let optC = (item.opt_c || '').trim();
            let optD = (item.opt_d || '').trim();
            let ans = (item.correct_answer || '').trim();

            if (t === 'single') {
                let letter = (item.correct_letter || '').trim().toUpperCase();
                if (letter === 'A' && optA) ans = optA;
                else if (letter === 'B' && optB) ans = optB;
                else if (letter === 'C' && optC) ans = optC;
                else if (letter === 'D' && optD) ans = optD;
            } else if (t === 'tf') {
                optA = optB = optC = optD = '';
                ans = /^đúng/i.test(ans) ? 'Đúng' : 'Sai';
            } else if (t === 'fill') {
                optA = optB = optC = optD = '';
            }

            let cleanQ = (item.q || '').replace(/^(?:Câu|Bài)\s*\d+[\.\:\s]+/i, '').trim();

            return {
                lesson: currentLessonID,
                type: t,
                level: lvl,
                q: cleanQ,
                opta: optA,
                optb: optB,
                optc: optC,
                optd: optD,
                a: ans,
                answer: ans,
                hint: (item.hint || '').trim(),
                lessonname: currentLessonName,
                image: '',
                multimedia: '',
                original_q: cleanQ
            };
        });

        // Chốt cứng số lượng từng loại câu khớp tuyệt đối với cấu hình thầy đã nhập
        let singleList = formattedResults.filter(x => x.type === 'single').slice(0, cntSingle);
        let tfList = formattedResults.filter(x => x.type === 'tf').slice(0, cntTf);
        let fillList = formattedResults.filter(x => x.type === 'fill').slice(0, cntFill);
        formattedResults = [...singleList, ...tfList, ...fillList];

        window.bulk_parsed_questions = formattedResults;

        if (msgEl) {
            msgEl.innerHTML = `✨ Đã sinh xong <b class="text-warning">${formattedResults.length} câu hỏi</b> (dùng <b>${aiResult.usedKey}</b> &bull; model <code>${aiResult.usedModel}</code>). Kiểm tra bảng và bấm Lưu!`;
        }
        show_toast(`✨ AI đã sinh thành công ${formattedResults.length} câu hỏi!`);
        if (typeof window.render_bulk_preview === 'function') window.render_bulk_preview();

    } catch (err) {
        console.error("AI Generate Error:", err);
        let errText = err.message || String(err);

        if (err.code === 'ALL_EXHAUSTED' || err.code === 'NO_KEYS') {
            if (msgEl) msgEl.innerHTML = `<span class="text-warning"><i class="bi bi-exclamation-triangle-fill me-1"></i> ${errText}</span>`;
            if (previewArea) {
                previewArea.innerHTML = `
                <div class="d-flex flex-column justify-content-center align-items-center h-100 text-warning p-3 text-center">
                    <i class="bi bi-battery-half fs-1 mb-2"></i>
                    <div class="fw-bold fs-6">Kho API Key đã hết dung lượng hoặc chưa có Key sẵn sàng!</div>
                    <div class="small text-white-50 mt-1 mb-3">${errText}</div>
                    <button type="button" class="btn btn-sm btn-warning fw-bold text-dark px-3" onclick="window.open_gemini_api_manager_modal('${errText.replace(/'/g, "\\'")}', () => window.generate_questions_from_doc_ai())">
                        <i class="bi bi-key-fill me-1"></i> Mở Bảng Cập Nhật / Thêm API Key Ngay
                    </button>
                </div>`;
            }
            window.open_gemini_api_manager_modal(errText, () => window.generate_questions_from_doc_ai());
        } else {
            if (msgEl) msgEl.innerHTML = `<span class="text-danger"><i class="bi bi-exclamation-circle me-1"></i> Lỗi AI: ${errText}</span>`;
            if (previewArea) {
                previewArea.innerHTML = `<div class="d-flex flex-column justify-content-center align-items-center h-100 text-danger p-3 text-center">
                    <i class="bi bi-x-octagon fs-2 mb-2"></i>
                    <div class="fw-bold">Không thể sinh câu hỏi: ${errText}</div>
                    <div class="small text-white-50 mt-1">Thầy có thể kiểm tra kết nối mạng hoặc bấm nút 🔑 Kho API để đổi Key khác.</div>
                </div>`;
            }
            show_toast("❌ Lỗi AI: " + errText, true);
        }
    } finally {
        if (btnAi) btnAi.disabled = false;
        window.update_api_key_badge();
    }
};

// =========================================================================
// 🖼️ MỞ GIAO DIỆN NHẬP THEO LOẠI CÂU & AI TẠO ĐỀ
// =========================================================================
window.open_import_by_type_modal = function() {
    document.body.style.overflow = 'hidden'; 
    
    let modalHtml = `
    <div id="type_import_modal" class="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center animate__animated animate__fadeIn" style="background: rgba(15, 23, 42, 0.85); z-index: 27000; backdrop-filter: blur(15px);">
        <style>
            .glass-modal { background: rgba(30, 41, 59, 0.7); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 16px; box-shadow: 0 20px 40px rgba(0,0,0,0.5); backdrop-filter: blur(25px); }
            .glass-tabs { background: rgba(0, 0, 0, 0.3); border-radius: 8px; padding: 3px; }
            .glass-tab-label { color: rgba(255,255,255,0.7); border-radius: 6px; font-size: 0.82rem; padding: 5px 10px; white-space: nowrap; transition: all 0.2s; cursor: pointer; font-weight: 500; }
            
            .glass-tab-input[value="auto"]:checked + .glass-tab-label { background: rgba(255,255,255,0.2); color: #fff; font-weight: bold; border: 1px solid rgba(255,255,255,0.4); }
            .glass-tab-input[value="single"]:checked + .glass-tab-label { background: rgba(56,189,248,0.2); color: #38bdf8; font-weight: bold; border: 1px solid #38bdf8; }
            .glass-tab-input[value="tf"]:checked + .glass-tab-label { background: rgba(74,222,128,0.2); color: #4ade80; font-weight: bold; border: 1px solid #4ade80; }
            .glass-tab-input[value="fill"]:checked + .glass-tab-label { background: rgba(250,204,21,0.2); color: #facc15; font-weight: bold; border: 1px solid #facc15; }
            
            .glass-textarea { background: rgba(0,0,0,0.2) !important; border: 1px solid rgba(255,255,255,0.08) !important; color: #fff !important; border-radius: 10px; resize: none; font-size: 0.92rem; line-height: 1.55; }
            .glass-textarea:focus { border-color: rgba(56, 189, 248, 0.5) !important; box-shadow: inset 0 2px 10px rgba(0,0,0,0.3) !important; outline: none; }
            
            .toggle-btn { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: #cbd5e1; border-radius: 6px; font-size: 0.72rem; padding: 3px 8px; cursor: pointer; transition: 0.2s; font-weight: 500; }
            .toggle-btn.active { background: rgba(56,189,248,0.2); color: #fff; border-color: #38bdf8; }
            .toggle-btn:hover { background: rgba(255,255,255,0.15); color: #fff; }

            .mini-num-input { width: 46px; padding: 2px 4px; font-size: 0.78rem; text-align: center; background: rgba(15,23,42,0.85); color: #fff; border: 1px solid rgba(255,255,255,0.2); border-radius: 5px; font-weight: bold; }
            .mini-num-input:focus { border-color: #f59e0b; outline: none; }
        </style>

        <div class="glass-modal p-0 d-flex flex-column m-2" style="width: 98vw; max-width: 1900px; height: 96vh;">
            <div class="d-flex justify-content-between align-items-center p-2 px-3 border-bottom flex-shrink-0" style="border-color: #2a2a2a !important; background: rgba(0,0,0,0.2); border-radius: 16px 16px 0 0;">
                <h6 class="fw-bold text-white m-0" style="letter-spacing: 0.5px;"><i class="bi bi-layers-half text-info me-2"></i> NHẬP THEO LOẠI CÂU & AI TẠO ĐỀ TỪ WORD / PDF</h6>
                <div class="d-flex align-items-center gap-2">
                    <button type="button" id="api_pool_badge" class="btn btn-sm btn-outline-success fw-bold px-2" style="font-size: 0.76rem;" onclick="window.open_gemini_api_manager_modal()" title="Quản lý danh sách Gemini API Key & Trạng thái dung lượng">
                        <i class="bi bi-key-fill"></i> Kho API
                    </button>
                    <button class="btn-close btn-close-white opacity-75 hover-opacity-100" onclick="close_type_import_modal()"></button>
                </div>
            </div>
            
            <div class="d-flex flex-column flex-grow-1 overflow-hidden p-2">
                <div id="bulk_input_section" class="d-flex flex-column mb-2" style="height: 43%; min-height: 265px;">
                    
                    <!-- HÀNG 1: TABS LOẠI ĐỀ + ẨN/HIỆN CỘT + BÓC TÁCH CÓ SẴN -->
                    <div class="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
                        <div class="glass-tabs d-flex">
                            <div class="text-center pe-1 border-end border-secondary border-opacity-50">
                                <input type="radio" class="btn-check glass-tab-input auto-mode" name="parse_type_stream" id="tstream_auto" value="auto" checked onchange="sync_ai_question_counts('tab')">
                                <label class="glass-tab-label m-0" for="tstream_auto"><i class="bi bi-stars me-1"></i>Auto Detect</label>
                            </div>
                            <div class="text-center ps-1">
                                <input type="radio" class="btn-check glass-tab-input" name="parse_type_stream" id="tstream_single" value="single" onchange="sync_ai_question_counts('tab')">
                                <label class="glass-tab-label m-0" for="tstream_single"><i class="bi bi-ui-radios me-1"></i>Đúng nhất</label>
                            </div>
                            <div class="text-center px-1">
                                <input type="radio" class="btn-check glass-tab-input" name="parse_type_stream" id="tstream_tf" value="tf" onchange="sync_ai_question_counts('tab')">
                                <label class="glass-tab-label m-0" for="tstream_tf"><i class="bi bi-check2-square me-1"></i>Đúng / Sai</label>
                            </div>
                            <div class="text-center">
                                <input type="radio" class="btn-check glass-tab-input" name="parse_type_stream" id="tstream_fill" value="fill" onchange="sync_ai_question_counts('tab')">
                                <label class="glass-tab-label m-0" for="tstream_fill"><i class="bi bi-input-cursor-text me-1"></i>Điền khuyết</label>
                            </div>
                        </div>

                        <div class="d-flex align-items-center gap-1 flex-wrap" id="col_toggles_container" style="opacity: 0.5; pointer-events: none;">
                            <span class="text-info small fw-bold me-1"><i class="bi bi-eye"></i> Cột:</span>
                            <div class="toggle-btn active" onclick="toggle_table_col(2, this)">Bài</div>
                            <div class="toggle-btn active" onclick="toggle_table_col(4, this)">Dạng</div>
                            <div class="toggle-btn active" onclick="toggle_table_col(6, this)">Nội dung</div>
                            <div class="toggle-btn active" onclick="toggle_table_col(7, this)">Lựa chọn</div>
                            <div class="toggle-btn active" onclick="toggle_table_col(8, this)">Đáp án</div>
                        </div>

                        <div class="d-flex align-items-center gap-1">
                            <button class="btn btn-sm text-white fw-bold shadow px-3 py-1" style="border-radius: 8px; background: linear-gradient(135deg, #0ea5e9, #2563eb); border: none; font-size: 0.82rem;" onclick="process_type_data()" title="Bóc tách đề thi đã có sẵn">
                                <i class="bi bi-funnel-fill text-warning me-1"></i> BÓC TÁCH CÓ SẴN
                            </button>
                            <button type="button" class="btn btn-sm btn-warning rounded-circle shadow p-0 d-flex align-items-center justify-content-center" onmousedown="event.preventDefault(); window.make_vocab_tag();" title="Magic Vocab: Tự động tra IPA & Dịch nghĩa" style="width: 28px; height: 28px; border: 1px solid #f59e0b; font-size: 1.05rem; flex-shrink: 0;">
                                🪄
                            </button>
                        </div>
                    </div>

                    <!-- HÀNG 2: CẤU HÌNH AI SINH ĐỀ TỪ WORD/PDF (SỐ CÂU TỪNG DẠNG + TỶ LỆ BLOOM 4 MỨC) -->
                    <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 px-2 py-1 mb-2 rounded" style="background: rgba(245, 158, 11, 0.12); border: 1px solid rgba(245, 158, 11, 0.35);">
                        
                        <!-- Nạp file -->
                        <div class="d-flex align-items-center gap-1">
                            <input type="file" id="doc_file_upload" accept=".docx,.pdf" class="d-none" onchange="handle_doc_file_upload(this)">
                            <button type="button" class="btn btn-sm btn-outline-light fw-bold" style="font-size: 0.76rem;" onclick="document.getElementById('doc_file_upload').click()" title="Tải tài liệu Word (.docx) hoặc PDF (.pdf)">
                                <i class="bi bi-file-earmark-arrow-up text-warning me-1"></i> Tải Word / PDF
                            </button>
                        </div>

                        <!-- Chọn số câu theo từng dạng & Tổng số câu -->
                        <div class="d-flex align-items-center gap-2 flex-wrap px-2 py-1 rounded" style="background: rgba(0,0,0,0.28); font-size: 0.76rem;">
                            <span class="text-warning fw-bold"><i class="bi bi-ui-checks-grid me-1"></i>Số câu:</span>
                            <label class="text-info m-0" title="Số câu Trắc nghiệm 4 lựa chọn Đúng nhất">Đúng nhất <input type="number" id="ai_cnt_single" class="mini-num-input" min="0" max="60" value="6" oninput="sync_ai_question_counts('types')"></label>
                            <label class="text-success m-0" title="Số câu Đúng / Sai">Đúng/Sai <input type="number" id="ai_cnt_tf" class="mini-num-input" min="0" max="60" value="2" oninput="sync_ai_question_counts('types')"></label>
                            <label class="text-warning m-0" title="Số câu Điền khuyết">Điền khuyết <input type="number" id="ai_cnt_fill" class="mini-num-input" min="0" max="60" value="2" oninput="sync_ai_question_counts('types')"></label>
                            <label class="text-white fw-bold m-0 border-start border-secondary ps-2" title="Tổng số câu hỏi muốn sinh">Tổng <input type="number" id="ai_cnt_total" class="mini-num-input text-warning" min="1" max="60" value="10" onchange="sync_ai_question_counts('total')"></label>
                        </div>

                        <!-- Chọn tỷ lệ Bloom 4 mức -->
                        <div class="d-flex align-items-center gap-1 flex-wrap px-2 py-1 rounded" style="background: rgba(0,0,0,0.28); font-size: 0.76rem;">
                            <span class="text-info fw-bold me-1" title="Tỷ lệ phân bổ 4 mức độ Bloom (Tổng phải bằng 100%)"><i class="bi bi-bar-chart-steps me-1"></i>Bloom (%):</span>
                            <label class="text-white-50 m-0" title="Mức 1: Nhận biết">M1 <input type="number" id="bloom_pct_1" class="mini-num-input" style="width: 42px;" min="0" max="100" value="40" oninput="validate_bloom_percentages()"></label>
                            <label class="text-white-50 m-0" title="Mức 2: Thông hiểu">M2 <input type="number" id="bloom_pct_2" class="mini-num-input" style="width: 42px;" min="0" max="100" value="30" oninput="validate_bloom_percentages()"></label>
                            <label class="text-white-50 m-0" title="Mức 3: Vận dụng">M3 <input type="number" id="bloom_pct_3" class="mini-num-input" style="width: 42px;" min="0" max="100" value="20" oninput="validate_bloom_percentages()"></label>
                            <label class="text-white-50 m-0" title="Mức 4: Vận dụng cao">M4 <input type="number" id="bloom_pct_4" class="mini-num-input" style="width: 42px;" min="0" max="100" value="10" oninput="validate_bloom_percentages()"></label>
                            <span id="bloom_sum_badge" class="badge bg-success ms-1" title="Tổng tỷ lệ 4 mức Bloom">100%</span>
                            <div class="btn-group btn-group-sm ms-1" role="group" title="Chọn nhanh bộ tỷ lệ Bloom chuẩn">
                                <button type="button" class="btn btn-outline-secondary py-0 px-1 text-white-50" style="font-size: 0.68rem;" onclick="set_bloom_preset(40,30,20,10)">4-3-2-1</button>
                                <button type="button" class="btn btn-outline-secondary py-0 px-1 text-white-50" style="font-size: 0.68rem;" onclick="set_bloom_preset(30,40,20,10)">3-4-2-1</button>
                                <button type="button" class="btn btn-outline-secondary py-0 px-1 text-white-50" style="font-size: 0.68rem;" onclick="set_bloom_preset(25,25,25,25)">Đều</button>
                            </div>
                        </div>

                        <!-- Nút kích hoạt AI -->
                        <button type="button" id="btn_ai_generate_q" class="btn btn-sm text-dark fw-bold shadow-sm px-3" style="background: linear-gradient(135deg, #fbbf24, #f59e0b); border: none; font-size: 0.8rem;" onclick="generate_questions_from_doc_ai()">
                            <i class="bi bi-magic me-1"></i> AI SINH CÂU HỎI
                        </button>
                    </div>

                    <textarea id="type_input_text" onpaste="window.bulk_html_paste_data = (event.clipboardData || window.clipboardData).getData('text/html') || '';" class="form-control glass-textarea custom-scrollbar flex-grow-1 shadow-sm p-3" 
                        placeholder="Cách 1 (AI tự tạo câu hỏi từ tài liệu): Bấm 'Tải Word / PDF' hoặc dán nội dung bài giảng -> chỉnh số câu (Đúng nhất, Đúng/Sai, Điền khuyết) và tỷ lệ Bloom 4 mức -> bấm 'AI SINH CÂU HỎI'.&#10;Cách 2 (Bóc tách đề có sẵn): Dán đề thi đã soạn sẵn -> bấm 'BÓC TÁCH CÓ SẴN'..."></textarea>
                </div>

                <div id="bulk_preview_area" class="d-flex flex-column flex-grow-1 overflow-hidden rounded" style="background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.1);">
                    <div class="d-flex flex-column justify-content-center align-items-center h-100 text-white-50 thin-font">
                        <i class="bi bi-boxes opacity-25 mb-2" style="font-size: 3rem;"></i>
                        <span>Bảng kết quả bóc tách / AI sinh tự động sẽ hiển thị tại đây.</span>
                    </div>
                </div>

            </div>

            <div class="d-flex justify-content-between align-items-center p-2 border-top flex-shrink-0" style="border-color: #2a2a2a !important;">
                <div class="small text-info ms-2 fw-bold" id="type_detect_msg"><i class="bi bi-info-circle me-1"></i> Tải file Word/PDF để AI tự tạo câu hỏi theo ma trận, hoặc dán đề có sẵn để bóc tách.</div>
                <button id="btn_save_bulk" class="btn btn-sm btn-success fw-bold px-4 disabled" style="border-radius: 6px; font-size: 0.9rem;" onclick="confirm_save_bulk()">
                    <i class="bi bi-cloud-arrow-up-fill me-1"></i> LƯU VÀO NGÂN HÀNG
                </button>
            </div>
        </div>
    </div>`;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    window.update_api_key_badge();
    setTimeout(() => document.getElementById('type_input_text').focus(), 150);
};

// =========================================================================
// 🎯 HÀM LÕI BÓC TÁCH ĐỀ CÓ SẴN: KIẾN TRÚC 9 MODULE
// =========================================================================
window.process_type_data = function() {
    let rawText = document.getElementById('type_input_text').value.trim();
    if (!rawText) return show_toast("⚠️ Vui lòng dán dữ liệu vào ô trống trước khi bóc tách!", true);
    
    let forcedType = document.querySelector('input[name="parse_type_stream"]:checked').value;
    
    let currentLessonID = (typeof selected_lessons_text !== 'undefined' && selected_lessons_text) ? selected_lessons_text : "1";
    let currentLessonName = document.getElementById('new_lesson_name')?.value || "";
    let activeSubj = window.current_subject || window.temp_subject_key || "";
    if (!currentLessonName && activeSubj && window.lessonNames && window.lessonNames[activeSubj]) {
        currentLessonName = window.lessonNames[activeSubj][currentLessonID] || "";
    }

    let htmlData = window.bulk_html_paste_data || "";
    let styleRegex = /<(?:b|strong|i|em|u|mark|span[^>]*style=["'][^"']*(?:font-weight\s*:\s*(?:bold|700)|font-style\s*:\s*italic|text-decoration\s*:\s*underline|color:[^"']*)["'])[^>]*>(?:<[^>]+>|\s)*([A-D])[\.\)]/gi;
    let boldMatches = [...htmlData.matchAll(styleRegex)];
    let boldIndex = 0;

    const formatQuestionText = (text) => text.replace(/^(?:Câu|Bài)?\s*\d+[\.\:\s\*]+/i, '').replace(/<n>/gi, '').trim();
    const extractMultimedia = (text) => {
        let mediaLink = ""; let mediaMatch = text.match(/\[(?:Media|Multimedia):\s*(https?:\/\/[^\]]+)\]/i);
        if (mediaMatch) { mediaLink = mediaMatch[1].trim(); text = text.replace(mediaMatch[0], '').trim(); }
        return { cleanText: text, link: mediaLink };
    };

    const cleanFillBlanks = (text) => {
        let res = text.replace(/[\.…_·•]{2,}/g, ' ___ ')
                      .replace(/(?:^|[\s\t\n])(?:<br>)?[\(\[]?[A-Z0-9][\)\]]?[\.\:]?\s*___/gi, ' ___ ') 
                      .replace(/___\s*[\(\[]?[A-Z0-9][\)\]]?[\.\:]?(?=\s|$|<br>)/gi, ' ___ ')
                      .replace(/___/g, '[...]')
                      .replace(/[\[\(]\s*\[\.\.\.\]\s*[\]\)]/g, '[...]')
                      .replace(/(?:\s*\[\.\.\.\]\s*){2,}/g, ' [...] ');
        return res.replace(/\s+/g, ' ').trim();
    };

    const clean_noise = (text) => {
        let lines = text.split(/\r?\n/); let cleaned = [];
        for (let l of lines) {
            let lt = l.trim();
            if (/^(?:Trang|Page)\s*\d+/i.test(lt)) continue;
            if (/^Mã đề(?:\s*thi)?\s*\d+/i.test(lt)) continue;
            if (/^Theo\s+LOẠI\s+câu\s+hỏi/i.test(lt)) continue;
            if (lt.length < 2 && !/^[A-D]$/i.test(lt) && !/^\d+$/.test(lt) && !lt.includes('\t')) continue;
            cleaned.push(lt);
        }
        return cleaned.join('\n');
    };
    rawText = clean_noise(rawText);

    let excelRows = []; let wordLines = [];
    let currentExcelRow = ""; let inExcelMode = false;
    
    let lines = rawText.split(/\r?\n/);
    for(let line of lines) {
        let cols = line.split('\t');
        let isExcelHeader = cols.length >= 4 && /^(single|mcq|tf|true_false|đúng sai|fill|điền khuyết)$/i.test((cols[1]||'').trim());
        
        if (isExcelHeader) {
            if (currentExcelRow) excelRows.push(currentExcelRow);
            currentExcelRow = line;
            inExcelMode = true;
        } else if (inExcelMode) {
            if (/^(?:Câu|Bài)\s*\d+/i.test(line) && !line.includes('\t')) {
                if (currentExcelRow) excelRows.push(currentExcelRow);
                currentExcelRow = "";
                inExcelMode = false;
                wordLines.push(line);
            } else {
                currentExcelRow += " \n " + line;
            }
        } else {
            wordLines.push(line);
        }
    }
    if (currentExcelRow) excelRows.push(currentExcelRow);

    let results = [];

    if (excelRows.length > 0) {
        excelRows.forEach(rowStr => {
            let cols = rowStr.split('\t');
            if (cols[3] && cols[3].toLowerCase().includes('nội dung')) return;
            
            let type = forcedType;
            if (type === 'auto') {
                let rawT = (cols[1] || '').trim().toLowerCase();
                if (rawT.includes('tf') || rawT.includes('true_false') || rawT.includes('đúng sai')) type = 'tf';
                else if (rawT.includes('fill') || rawT.includes('điền')) type = 'fill';
                else type = 'single';
            }
            
            results.push({
                lesson: (cols[0] && cols[0].trim() !== "") ? cols[0].trim() : currentLessonID, type: type, level: parseInt(cols[2]) || 1,
                q: cols[3] ? cols[3].trim() : '', opta: cols[4] ? cols[4].trim() : '', optb: cols[5] ? cols[5].trim() : '',
                optc: cols[6] ? cols[6].trim() : '', optd: cols[7] ? cols[7].trim() : '', a: cols[8] ? cols[8].trim() : '',
                answer: cols[8] ? cols[8].trim() : '', hint: cols[9] ? cols[9].trim() : '', lessonname: cols[10] ? cols[10].trim() : currentLessonName,
                image: cols[11] ? cols[11].trim() : '', multimedia: cols[11] ? cols[11].trim() : '', original_q: cols[3] ? cols[3].trim() : ''
            });
        });
    }

    if (wordLines.length > 0) {
        let wordText = wordLines.join('\n');
        
        let appendixMap = {};
        let appMatch = wordText.match(/(?:^|\n)\s*(?:ĐÁP\s+ÁN|PHỤ\s+LỤC|BẢNG\s+ĐÁP\s+ÁN)[\s\S]*/i);
        if (appMatch) {
            let cleanAppText = appMatch[0].replace(/(?:\n|\s)*(?:CÂU HỎI ĐIỀN KHUYẾT|CÂU HỎI ĐÚNG SAI|CÂU HỎI ĐÚNG NHẤT|TRẮC NGHIỆM|Mức\s*\d+)/gi, '\n');
            let ansRegex = /(?:(?:Câu|Bài)\s+)?(\d+)[*]*[\.\:\)]\s*([\s\S]*?)(?=\s+(?:(?:Câu|Bài)\s+)?\d+[*]*[\.\:\)]|$)/gi;
            let m; while ((m = ansRegex.exec(cleanAppText)) !== null) {
                appendixMap[m[1]] = m[2].trim();
            }
            wordText = wordText.substring(0, appMatch.index);
        }

        let blocks = wordText.split(/\n(?=\s*(?:(?:Câu|Bài)\s*\d+|\d+[\.\)]\s+))/i);
        let pendingLevel = 1; let pendingType = 'single';
        let pendingLessonID = currentLessonID; let pendingLessonName = currentLessonName;

        blocks.forEach(block => {
            let text = block.trim();
            if (!text) return;

            let isQuestion = /^(?:Câu\s*\d+|^\d+)[*]*[\.\:\)]?\s+/i.test(text) || /(?:^|\n)\s*[A-D][\.\)]\s/i.test(text);
            
            if (!isQuestion) {
                let lessonMatch = text.match(/^Bài\s+(\d+)(?:[\.\:\-]\s*([^\n]*))?/i);
                if (lessonMatch) { 
                    pendingLessonID = lessonMatch[1].trim(); 
                    let lName = lessonMatch[2] ? lessonMatch[2].replace(/(?:\n|\s)*(?:CÂU HỎI ĐIỀN KHUYẾT|CÂU HỎI ĐÚNG SAI|CÂU HỎI ĐÚNG NHẤT|TRẮC NGHIỆM|Mức\s*\d+)[\s\S]*$/i, '').trim() : "";
                    if (lName) pendingLessonName = lName; 
                }
                if (/Mức\s*(\d+)/i.test(text)) pendingLevel = parseInt(text.match(/Mức\s*(\d+)/i)[1]);
                if (/CÂU HỎI ĐIỀN KHUYẾT/i.test(text)) pendingType = 'fill';
                else if (/CÂU HỎI ĐÚNG SAI/i.test(text)) pendingType = 'tf';
                else if (/CÂU HỎI ĐÚNG NHẤT|TRẮC NGHIỆM/i.test(text)) pendingType = 'single';
                return;
            }

            let trailingHeaders = "";
            let endMatch = text.match(/(?:\n\s*(?:Mức\s*\d+|CÂU HỎI ĐIỀN KHUYẾT|CÂU HỎI ĐÚNG SAI|CÂU HỎI ĐÚNG NHẤT|TRẮC NGHIỆM))+\s*$/i);
            if (endMatch) { trailingHeaders = endMatch[0]; text = text.substring(0, endMatch.index).trim(); }

            let currentLevel = pendingLevel;
            let starsMatch = text.match(/^(?:Câu|Bài)?\s*\d+([*]+)/i);
            if (starsMatch) currentLevel = starsMatch[1].length + 1;

            let qContent = text.replace(/CÂU HỎI ĐIỀN KHUYẾT|CÂU HỎI ĐÚNG SAI|CÂU HỎI ĐÚNG NHẤT|TRẮC NGHIỆM/gi, '').replace(/(?:^|\n)Mức\s*\d+/gi, '').trim();

            let qNumMatch = qContent.match(/^(?:Câu|Bài)?\s*(\d+)/i);
            let qNum = qNumMatch ? qNumMatch[1] : null;

            let explicitAns = "";
            let inlineAnsMatch = qContent.match(/(?:Đáp\s*án|Đ\/A|HD|Giải thích)\s*:?\s*([\s\S]*)$/i);
            if (inlineAnsMatch) {
                explicitAns = inlineAnsMatch[1].trim();
                qContent = qContent.substring(0, inlineAnsMatch.index).trim();
            } else if (qNum && appendixMap[qNum]) {
                explicitAns = appendixMap[qNum];
            }

            let mediaData = extractMultimedia(qContent);
            qContent = mediaData.cleanText; let multiLink = mediaData.link;

            let finalType = forcedType;
            if (forcedType === 'auto') {
                let hasABC = /(?:^|[\s\t\n\xA0])[A-D][\.\)]/i.test(qContent);
                let hasDots = /([\.…_·]\s*){3,}/.test(qContent) || qContent.includes('[...]') || qContent.includes('___');
                let isAnsTF = explicitAns && /^(đúng|sai)[^\w]*$/i.test(explicitAns.trim());
                let isOptsTF = /(?:^|[\s\t\n\xA0])[aA][\.\)]\s*Đúng\s*(?:^|[\s\t\n\xA0])[bB][\.\)]\s*Sai/i.test(qContent);
                
                if (pendingType === 'tf' || isAnsTF || isOptsTF) finalType = 'tf';
                else if (pendingType === 'fill' || (hasDots && !hasABC)) finalType = 'fill';
                else if (pendingType === 'single' || hasABC) finalType = 'single';
                else finalType = 'single';
            }

            let ans = explicitAns; let optA = '', optb = '', optc = '', optd = '';
            
            if (finalType === 'tf') {
                ans = explicitAns.replace(/\./g, '').trim();
                qContent = qContent.replace(/(?:^|[\s\t\n\xA0])[aA][\.\)]\s*Đúng\s*(?:^|[\s\t\n\xA0])[bB][\.\)]\s*Sai[\s\S]*/i, '').trim();
            } 
            else if (finalType === 'fill') {
                qContent = cleanFillBlanks(qContent);
                if (ans) {
                    ans = ans.replace(/(?:^|[\s\t\n\xA0]|;|,)+(?:[a-zA-Z]|\d+)[\.\:\)]\s*/gi, ' | ').replace(/;/g, ' | ').replace(/^[\s\|]+/, '').replace(/\|[\s\|]*$/, '').trim();
                }
            } 
            else if (finalType === 'single') {
                let tempStr = qContent.replace(/(?:^|[\s\t\n\xA0])(A)[\.\)]\s*/gi, '|||A.')
                                      .replace(/(?:^|[\s\t\n\xA0])(B)[\.\)]\s*/gi, '|||B.')
                                      .replace(/(?:^|[\s\t\n\xA0])(C)[\.\)]\s*/gi, '|||C.')
                                      .replace(/(?:^|[\s\t\n\xA0])(D)[\.\)]\s*/gi, '|||D.');
                let parts = tempStr.split('|||');
                qContent = parts[0].trim();
                for(let i=1; i<parts.length; i++) {
                    let p = parts[i].trim();
                    if (p.startsWith('A.')) optA = p.substring(2).trim();
                    else if (p.startsWith('B.')) optb = p.substring(2).trim();
                    else if (p.startsWith('C.')) optc = p.substring(2).trim();
                    else if (p.startsWith('D.')) optd = p.substring(2).trim();
                }

                let ansLetter = explicitAns.match(/^[A-D]/i) ? explicitAns.match(/^[A-D]/i)[0].toUpperCase() : (boldIndex < boldMatches.length ? boldMatches[boldIndex++][1].toUpperCase() : "");
                ans = (ansLetter==='A')?optA : (ansLetter==='B')?optb : (ansLetter==='C')?optc : (ansLetter==='D')?optd : explicitAns;
            }

            results.push({
                lesson: pendingLessonID, type: finalType, level: currentLevel, q: formatQuestionText(qContent),
                opta: optA, optb: optb, optc: optc, optd: optd, a: ans, answer: ans, hint: '', lessonname: pendingLessonName, 
                image: multiLink, multimedia: multiLink, original_q: block
            });

            if (trailingHeaders && /Mức\s*(\d+)/i.test(trailingHeaders)) pendingLevel = parseInt(trailingHeaders.match(/Mức\s*(\d+)/i)[1]);
            if (trailingHeaders && /CÂU HỎI ĐIỀN KHUYẾT/i.test(trailingHeaders)) pendingType = 'fill';
            if (trailingHeaders && /CÂU HỎI ĐÚNG SAI/i.test(trailingHeaders)) pendingType = 'tf';
            if (trailingHeaders && /CÂU HỎI ĐÚNG NHẤT|TRẮC NGHIỆM/i.test(trailingHeaders)) pendingType = 'single';
        });
    }

    window.bulk_parsed_questions = results;

    if (results.length > 0) {
        let targetMsgEl = document.getElementById('type_detect_msg') || document.getElementById('bulk_detect_msg');
        if (targetMsgEl) targetMsgEl.innerHTML = `✅ Hệ thống đã bóc tách: <b class="text-info">${results.length} câu hỏi hợp lệ!</b>`;
        show_toast(`Bóc tách thành công toàn bộ ${results.length} câu hỏi!`);
        if (typeof window.render_bulk_preview === 'function') window.render_bulk_preview();
    } else {
        show_toast("⚠️ Không tìm thấy dữ liệu hợp lệ.", true);
    }
};

// Đồng bộ lại dữ liệu bài học từ Supabase
window.refresh_admin_lesson_data = function(btn) {
    let icon = btn.querySelector('i') || btn;
    if (typeof window.refresh_subject_data === 'function' && window.current_subject) {
        window.refresh_subject_data(window.current_subject, icon);
    }
};