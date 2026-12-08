// ==================== STATE MANAGEMENT & AUTO-SAVE ====================
const STORAGE_KEY = "murdle_thai_puzzles_v22_unique_200";
const SOLVED_STORAGE_KEY = "murdle_thai_solved_v22_unique_200";
const LEGACY_SOLVED_KEYS = [
    "murdle_thai_solved_v21_verified_all",
    "murdle_thai_solved_v20_complete_story",
    "murdle_thai_solved_v19_verified",
    "murdle_thai_solved_v18_200_extreme"
];
const PROGRESS_STORAGE_KEY = "murdle_thai_autosave_progress_v22";
const LAST_CASE_STORAGE_KEY = "murdle_thai_last_active_case_v22";
const GEMINI_API_KEY_STORAGE = "murdle_thai_gemini_api_key_v1";
const SOUND_ENABLED_KEY = "murdle_thai_sound_enabled_v1";

let puzzles = [];
let currentPuzzle = null;
let solvedCases = new Set();
let savedProgressMap = {};
let revealedHintsCount = 0;
let isAdminAuthenticated = false;
let currentDossierTab = 'suspects';
let currentGuideTab = 0;
let currentExampleStep = 1;
let gridUndoStack = [];
let soundEnabled = true;
let isTestInkMode = false;
let pinnedCards = { suspects: new Set(), locations: new Set(), weapons: new Set() };
let lastJustPinnedKey = null;
let currentSolutionWalkthroughSteps = [];
let lastConflictSignature = "";
let lastGridAction = null;
let inspectedGridTarget = null;

function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
    }
}

// รหัสแอดมินเก็บเป็นค่าแฮช SHA-256 (ไม่ใช่ข้อความดิบ) — ยังเป็นการป้องกันฝั่งเบราว์เซอร์เท่านั้น ไม่ใช่ความปลอดภัยระดับเซิร์ฟเวอร์
// เปลี่ยนรหัส: ใน Console รัน  crypto.subtle.digest('SHA-256', new TextEncoder().encode('murdle-th:รหัสใหม่')).then(b=>console.log([...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')))
const ADMIN_PASS_SHA256 = "803c03376f9946618b0ad902e9df7a68348bc841af9710b879160a713c5012f6";
async function _verifySecretKey(rawInput) {
    if (!(window.crypto && window.crypto.subtle)) return false; // ต้องเปิดผ่าน https หรือ localhost
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('murdle-th:' + rawInput));
    const hex = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    return hex === ADMIN_PASS_SHA256;
}

function createEmptyMatrix(n) {
    return Array.from({ length: n }, () => Array(n).fill(0));
}

let gridState = {
    WS: createEmptyMatrix(3),
    WL: createEmptyMatrix(3),
    LS: createEmptyMatrix(3)
};

// ==================== WEB AUDIO SYNTHESIZER (NO EXTERNAL URLS) ====================
let sharedAudioCtx = null;
function getAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
        sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
        sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
}

function playSoundEffect(type) {
    if (!soundEnabled) return;
    try {
        const ctx = getAudioContext();
        if (!ctx) return;
        const now = ctx.currentTime;

        if (type === 'toggle-on' || type === 'pin') {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(620, now);
            osc.frequency.exponentialRampToValueAtTime(920, now + 0.09);
            gain.gain.setValueAtTime(0.11, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.11);
        } else if (type === 'mark-x') {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(320, now);
            osc.frequency.exponentialRampToValueAtTime(180, now + 0.06);
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.06);
        } else if (type === 'mark-check') {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(520, now);
            osc.frequency.exponentialRampToValueAtTime(780, now + 0.09);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.09);
        } else if (type === 'mark-maybe') {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.exponentialRampToValueAtTime(554.37, now + 0.08);
            gain.gain.setValueAtTime(0.09, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.08);
        } else if (type === 'win') {
            [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, now + i * 0.09);
                gain.gain.setValueAtTime(0.12, now + i * 0.09);
                gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.25);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + i * 0.09);
                osc.stop(now + i * 0.09 + 0.25);
            });
        } else if (type === 'fail') {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(190, now);
            osc.frequency.linearRampToValueAtTime(130, now + 0.22);
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.22);
        }
    } catch (e) {}
}

function toggleSound() {
    soundEnabled = !soundEnabled;
    try {
        localStorage.setItem(SOUND_ENABLED_KEY, soundEnabled ? '1' : '0');
    } catch (e) {}
    updateSoundButtonUI();
    if (soundEnabled) {
        playSoundEffect('toggle-on');
    }
    showToast(soundEnabled ? "เปิดเอฟเฟกต์เสียงแล้ว" : "ปิดเอฟเฟกต์เสียงแล้ว", "info");
}

function updateSoundButtonUI() {
    const btn = document.getElementById('btn-sound-toggle');
    if (!btn) return;
    btn.innerHTML = soundEnabled
        ? `<i data-lucide="volume-2" class="w-3.5 h-3.5 text-amber-400"></i>`
        : `<i data-lucide="volume-x" class="w-3.5 h-3.5 text-slate-500"></i>`;
    refreshIcons();
}

// ==================== INITIALIZATION ====================
function initGameApp() {
    try {
        const savedSound = localStorage.getItem(SOUND_ENABLED_KEY);
        if (savedSound === '0') soundEnabled = false;
    } catch (e) {}
    updateSoundButtonUI();

    loadPuzzlesFromStorage();
    loadSolvedFromStorage();
    loadAllProgressFromStorage();
    checkSharedCaseInURL();
    populatePuzzleSelector();
    updateProgressCounter();

    let lastCaseId = null;
    try {
        lastCaseId = localStorage.getItem(LAST_CASE_STORAGE_KEY);
    } catch (e) {}

    if (lastCaseId && puzzles.some(p => p.id === lastCaseId)) {
        document.getElementById('puzzle-selector').value = lastCaseId;
        loadPuzzle(lastCaseId);
    } else if (puzzles.length > 0) {
        loadPuzzle(puzzles[0].id);
    }
    refreshIcons();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGameApp);
} else {
    initGameApp();
}

document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        closeCaseSearchDropdown();
        closeSolutionModal();
        closeHowToPlayModal();
        closeStatsModal();
        closeAIGeneratorModal();
        closeAdminAuthModal();
        hideModal();
    }
});

document.addEventListener('click', function(e) {
    const wrapper = document.getElementById('case-search-wrapper');
    if (wrapper && !wrapper.contains(e.target)) {
        closeCaseSearchDropdown();
    }
});

function checkSharedCaseInURL() {
    try {
        const params = new URLSearchParams(window.location.search);
        const sharedEncoded = params.get('caseData');
        if (!sharedEncoded) return;
        const decodedStr = decodeURIComponent(escape(atob(sharedEncoded)));
        const sharedPuzzle = JSON.parse(decodedStr);
        if (sharedPuzzle && sharedPuzzle.title && Array.isArray(sharedPuzzle.suspects) && sharedPuzzle.solution) {
            const existingIdx = puzzles.findIndex(p => p.id === sharedPuzzle.id);
            if (existingIdx === -1) {
                puzzles.unshift(sharedPuzzle);
                savePuzzlesToStorage();
            }
            localStorage.setItem(LAST_CASE_STORAGE_KEY, sharedPuzzle.id);
            window.history.replaceState({}, document.title, window.location.pathname);
            showToast(`โหลดคดีที่เพื่อนแชร์มา: ${sharedPuzzle.title}`, "success");
        }
    } catch (e) {}
}

function getDefaultPuzzlesSafe() {
    if (typeof DEFAULT_PUZZLES !== 'undefined' && Array.isArray(DEFAULT_PUZZLES) && DEFAULT_PUZZLES.length > 0) {
        return DEFAULT_PUZZLES;
    }
    return [{
        id: "fallback-case-1",
        difficulty: "easy",
        stepTier: 1,
        title: "1. คดีปริศนาห้องสมุดเที่ยงคืน (ตัวอย่าง)",
        story: "พบเงื่อนงำปริศนาในคฤหาสน์เก่าแก่ ผู้ต้องสงสัยทั้ง 3 คนต่างแยกย้ายกันอยู่คนละห้องและถือสิ่งของติดตัวคนละชิ้น",
        suspects: [
            { id: "s0", name: "เชฟต้นกล้า", icon: "👨‍🍳", desc: "ถนัดซ้าย" },
            { id: "s1", name: "คุณหนูเมษา", icon: "👩", desc: "สวมถุงมือขาว" },
            { id: "s2", name: "พ่อบ้านสมชาย", icon: "🤵", desc: "สูง 182 ซม." }
        ],
        locations: [
            { id: "l0", name: "ห้องครัว", icon: "🍳", desc: "พื้นกระเบื้อง" },
            { id: "l1", name: "ห้องรับแขก", icon: "🛋️", desc: "พรมสีแดง" },
            { id: "l2", name: "สวนดอกไม้", icon: "🌿", desc: "กลางแจ้ง" }
        ],
        weapons: [
            { id: "w0", name: "ส้อมเงิน", icon: "🍴", desc: "โลหะหนัก" },
            { id: "w1", name: "กรรไกร", icon: "✂️", desc: "ปลายแหลม" },
            { id: "w2", name: "บัวรดน้ำ", icon: "🪴", desc: "ทองเหลือง" }
        ],
        clues: [
            "พ่อบ้านสมชาย อยู่ในสวนดอกไม้ และถือบัวรดน้ำ",
            "คุณหนูเมษา อยู่ในห้องรับแขก และถือกรรไกร",
            "จุดเกิดเหตุคือ ห้องครัว"
        ],
        hints: ["ผู้ที่อยู่ในห้องครัวคือฆาตกรตัวจริง"],
        solution: { suspectIndex: 0, weaponIndex: 0, locationIndex: 0 }
    }];
}

function loadPuzzlesFromStorage() {
    const sourceDefaults = getDefaultPuzzlesSafe();
    const basePuzzles = JSON.parse(JSON.stringify(sourceDefaults));
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const savedCustomData = JSON.parse(raw);
            if (savedCustomData && typeof savedCustomData === 'object' && !Array.isArray(savedCustomData)) {
                const deletedIds = new Set((savedCustomData.deletedIds || []).map(id => String(id)));
                const overrides = savedCustomData.overrides || {};
                const customAdded = Array.isArray(savedCustomData.customAdded) ? savedCustomData.customAdded : [];

                const merged = basePuzzles
                    .filter(p => !deletedIds.has(String(p.id)))
                    .map(p => overrides[p.id] ? overrides[p.id] : p);

                puzzles = merged.concat(customAdded);
                return;
            }
        }
    } catch (e) {
        console.error("Failed to load custom puzzles:", e);
    }
    puzzles = basePuzzles;
}

function savePuzzlesToStorage() {
    try {
        const sourceDefaults = getDefaultPuzzlesSafe();
        const defaultMap = new Map(sourceDefaults.map(p => [p.id, JSON.stringify(p)]));
        const currentIds = new Set(puzzles.map(p => p.id));

        const deletedIds = sourceDefaults
            .filter(p => !currentIds.has(p.id))
            .map(p => p.id);

        const overrides = {};
        const customAdded = [];

        puzzles.forEach(p => {
            if (defaultMap.has(p.id)) {
                if (JSON.stringify(p) !== defaultMap.get(p.id)) {
                    overrides[p.id] = p;
                }
            } else {
                customAdded.push(p);
            }
        });

        if (deletedIds.length === 0 && Object.keys(overrides).length === 0 && customAdded.length === 0) {
            localStorage.removeItem(STORAGE_KEY);
        } else {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({
                deletedIds,
                overrides,
                customAdded
            }));
        }
    } catch (e) {
        showToast("พื้นที่จัดเก็บในเบราว์เซอร์เต็ม กรุณาลบคดีที่สร้างเองบางส่วนหรือ Export JSON เก็บไว้", "error");
    }
}

function loadSolvedFromStorage() {
    try {
        const raw = localStorage.getItem(SOLVED_STORAGE_KEY);
        if (raw) {
            const arr = JSON.parse(raw);
            if (Array.isArray(arr)) {
                solvedCases = new Set(arr);
                return;
            }
        }
        for (const legacyKey of LEGACY_SOLVED_KEYS) {
            const legacyRaw = localStorage.getItem(legacyKey);
            if (legacyRaw) {
                const legacyArr = JSON.parse(legacyRaw);
                if (Array.isArray(legacyArr) && legacyArr.length > 0) {
                    solvedCases = new Set(legacyArr);
                    saveSolvedToStorage();
                    break;
                }
            }
        }
    } catch (e) {}
}

function saveSolvedToStorage() {
    try {
        localStorage.setItem(SOLVED_STORAGE_KEY, JSON.stringify(Array.from(solvedCases)));
    } catch (e) {}
}

function loadAllProgressFromStorage() {
    try {
        const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
                savedProgressMap = parsed;
            }
        }
    } catch (e) {}
}

function saveCurrentCaseProgress() {
    if (!currentPuzzle) return;
    updateLiveAccusationSummary();
    try {
        const clueItems = document.querySelectorAll('#clues-list .clue-text');
        const struckClues = Array.from(clueItems).map(el => el.classList.contains('line-through'));

        const stmtItems = document.querySelectorAll('#statements-list .statement-card');
        const statementStates = Array.from(stmtItems).map(el => parseInt(el.dataset.state || '0', 10));

        savedProgressMap[currentPuzzle.id] = {
            grid: JSON.parse(JSON.stringify(gridState)),
            struckClues: struckClues,
            statementStates: statementStates,
            revealedHints: revealedHintsCount,
            pinnedCards: {
                suspects: Array.from(pinnedCards.suspects),
                locations: Array.from(pinnedCards.locations),
                weapons: Array.from(pinnedCards.weapons)
            },
            answers: {
                suspect: document.getElementById('ans-suspect')?.value || '',
                weapon: document.getElementById('ans-weapon')?.value || '',
                location: document.getElementById('ans-location')?.value || ''
            }
        };

        localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(savedProgressMap));
        flashAutoSaveIndicator();
    } catch (e) {}
}

function flashAutoSaveIndicator() {
    const el = document.getElementById('autosave-indicator');
    if (!el) return;
    el.classList.add('ring-1', 'ring-emerald-400', 'bg-emerald-900');
    setTimeout(() => {
        el.classList.remove('ring-1', 'ring-emerald-400', 'bg-emerald-900');
    }, 450);
}

function getDifficultyMeta(diff) {
    if (diff === 'medium') {
        return {
            shortIcon: '🟡',
            label: '🟡 ปานกลาง (4x4)',
            size: 4,
            badgeClass: 'bg-amber-100 text-amber-800 border border-amber-300',
            darkBadgeClass: 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
        };
    }
    if (diff === 'hard') {
        return {
            shortIcon: '🔴',
            label: '🔴 ยาก (5x5)',
            size: 5,
            badgeClass: 'bg-rose-100 text-rose-800 border border-rose-300',
            darkBadgeClass: 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
        };
    }
    if (diff === 'extreme') {
        return {
            shortIcon: '🟣',
            label: '🟣 ยากสุด (5x5 + คำให้การลวง)',
            size: 5,
            badgeClass: 'bg-purple-100 text-purple-800 border border-purple-300',
            darkBadgeClass: 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
        };
    }
    return {
        shortIcon: '🟢',
        label: '🟢 ง่าย (3x3)',
        size: 3,
        badgeClass: 'bg-emerald-100 text-emerald-800 border border-emerald-300',
        darkBadgeClass: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
    };
}

function updateProgressCounter() {
    const counterEl = document.getElementById('progress-counter');
    if (counterEl) {
        const validSolvedCount = puzzles.filter(p => solvedCases.has(p.id)).length;
        counterEl.textContent = `${validSolvedCount} / ${puzzles.length}`;
    }
}

// ==================== DETECTIVE RANK & STATS MODAL ====================
function getDetectiveRank(solvedCount) {
    if (solvedCount >= 180) return { title: "ตำนานแห่งวงการตรรกะ", icon: "👑", color: "text-purple-300", next: 200 };
    if (solvedCount >= 120) return { title: "ผู้บัญชาการสืบสวนพิเศษ", icon: "🎖️", color: "text-amber-300", next: 180 };
    if (solvedCount >= 70) return { title: "ยอดนักสืบมือฉมัง", icon: "🕵️‍♂️", color: "text-rose-300", next: 120 };
    if (solvedCount >= 30) return { title: "สารวัตรสืบสวนคดีลับ", icon: "🔍", color: "text-sky-300", next: 70 };
    if (solvedCount >= 10) return { title: "นักสืบประจำกรม", icon: "📋", color: "text-emerald-300", next: 30 };
    return { title: "นักสืบฝึกหัด", icon: "🔰", color: "text-slate-200", next: 10 };
}

function openStatsModal() {
    const modal = document.getElementById('stats-modal');
    const body = document.getElementById('stats-modal-body');
    if (!modal || !body) return;

    const totalSolved = puzzles.filter(p => solvedCases.has(p.id)).length;
    const rank = getDetectiveRank(totalSolved);
    const pct = puzzles.length > 0 ? Math.round((totalSolved / puzzles.length) * 100) : 0;

    const byDiff = ['easy', 'medium', 'hard', 'extreme'].map(d => {
        const allD = puzzles.filter(p => (p.difficulty || 'easy') === d);
        const solD = allD.filter(p => solvedCases.has(p.id));
        const meta = getDifficultyMeta(d);
        const dPct = allD.length > 0 ? Math.round((solD.length / allD.length) * 100) : 0;
        return { meta, solved: solD.length, total: allD.length, pct: dPct };
    });

    body.innerHTML = `
        <div class="bg-slate-950 border border-amber-500/40 rounded-xl p-4 text-center space-y-1.5">
            <div class="text-3xl">${rank.icon}</div>
            <div class="text-[11px] text-slate-400">ยศนักสืบปัจจุบันของคุณ</div>
            <div class="text-lg font-bold ${rank.color}">${rank.title}</div>
            <div class="text-xs text-slate-300">ไขคดีสำเร็จแล้ว <strong>${totalSolved}</strong> จาก <strong>${puzzles.length}</strong> คดี (${pct}%)</div>
            <div class="w-full bg-slate-800 h-2 rounded-full overflow-hidden mt-2">
                <div class="bg-amber-400 h-full transition-all" style="width: ${pct}%"></div>
            </div>
        </div>
        <div class="space-y-2">
            <div class="font-bold text-slate-300">ความคืบหน้าแยกตามระดับความยาก:</div>
            ${byDiff.map(row => `
                <div class="bg-slate-800/80 border border-slate-700 rounded-lg p-2.5 space-y-1">
                    <div class="flex justify-between items-center">
                        <span class="font-bold text-slate-200">${row.meta.label}</span>
                        <span class="font-bold text-amber-400">${row.solved} / ${row.total} (${row.pct}%)</span>
                    </div>
                    <div class="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                        <div class="bg-emerald-400 h-full" style="width: ${row.pct}%"></div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    refreshIcons();
}

function closeStatsModal() {
    const modal = document.getElementById('stats-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

// ==================== FULL CASE SOLVER & VISUAL SOLUTION WALKTHROUGH MODAL ====================
function evaluateNaturalTextPredicate(text, N, S, L, W) {
    const cleanText = String(text || "").trim();
    const quotedParts = Array.from(cleanText.matchAll(/"([^"]+)"/g)).map(m => m[1]);

    function matchSuspects(segment) {
        const matched = [];
        S.forEach((s, idx) => {
            if (segment.includes(s.name)) {
                matched.push(idx);
                return;
            }
            const parts = (s.desc || "").split('•').map(x => x.trim()).filter(Boolean);
            for (const part of parts) {
                if (part.length >= 4 && segment.includes(part)) {
                    matched.push(idx);
                    return;
                }
            }
        });

        const sortedH = S.map((s, i) => {
            const m = (s.desc || "").match(/สูง\s*(\d+)/);
            return { i, v: m ? parseInt(m[1], 10) : -1 };
        }).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
        if (sortedH.length === N) {
            if (segment.includes("สูงที่สุด") && !matched.includes(sortedH[0].i)) matched.push(sortedH[0].i);
            if (segment.includes("เตี้ยที่สุด") && !matched.includes(sortedH[N - 1].i)) matched.push(sortedH[N - 1].i);
        }

        const sortedA = S.map((s, i) => {
            const m = (s.desc || "").match(/อายุ\s*(\d+)/);
            return { i, v: m ? parseInt(m[1], 10) : -1 };
        }).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
        if (sortedA.length === N) {
            if (segment.includes("อายุมากที่สุด") && !matched.includes(sortedA[0].i)) matched.push(sortedA[0].i);
            if (segment.includes("อายุน้อยที่สุด") && !matched.includes(sortedA[N - 1].i)) matched.push(sortedA[N - 1].i);
        }

        return Array.from(new Set(matched));
    }

    function matchLocations(segment) {
        const matched = [];
        L.forEach((l, idx) => {
            if (segment.includes(l.name) || quotedParts.includes(l.name)) {
                matched.push(idx);
                return;
            }
            const parts = (l.desc || "").split('•').map(x => x.trim()).filter(Boolean);
            for (const part of parts) {
                if (part.length >= 5 && segment.includes(part)) {
                    matched.push(idx);
                    return;
                }
            }
        });
        if (matched.length === 0 && segment.includes("ที่เกิดเหตุ") && currentPuzzle?.solution) {
            matched.push(currentPuzzle.solution.locationIndex);
        }
        return Array.from(new Set(matched));
    }

    function matchWeapons(segment) {
        const matched = [];
        W.forEach((w, idx) => {
            if (segment.includes(w.name) || quotedParts.includes(w.name)) {
                matched.push(idx);
                return;
            }
            const parts = (w.desc || "").split('•').map(x => x.trim()).filter(Boolean);
            for (const part of parts) {
                if (part.length >= 5 && segment.includes(part)) {
                    matched.push(idx);
                    return;
                }
            }
        });
        return Array.from(new Set(matched));
    }

    function evalClause(clause) {
        const sList = matchSuspects(clause);
        const lList = matchLocations(clause);
        const wList = matchWeapons(clause);
        const isNeg = /(ไม่ได้|ไม่เคย|ไม่พบ|ไม่ใช่|ปฏิเสธว่าไม่ได้|ไม่ย่างกราย|ไม่เฉียด)/.test(clause);

        if (clause.includes("เป็นคนละคนกันทั้งหมด 3 คน") && sList.length >= 1 && wList.length >= 1 && lList.length >= 1) {
            const sTarget = sList[0];
            const wTarget = wList[0];
            const lTarget = lList[0];
            return (wm, lm) => {
                const sWithW = wm.indexOf(wTarget);
                const sAtL = lm.indexOf(lTarget);
                return sTarget !== sWithW && sTarget !== sAtL && sWithW !== sAtL;
            };
        }

        if (clause.includes("ตัวสูงกว่า") && lList.length >= 1 && wList.length >= 1) {
            const targetL = lList[0];
            const targetW = wList[0];
            const heights = S.map(s => {
                const m = (s.desc || "").match(/สูง\s*(\d+)/);
                return m ? parseInt(m[1], 10) : 0;
            });
            return (wm, lm) => {
                const sAtL = lm.indexOf(targetL);
                const sWithW = wm.indexOf(targetW);
                return heights[sAtL] > heights[sWithW];
            };
        }

        if (clause.includes("ถ้าไม่ได้อยู่ใน") && sList.length >= 1 && lList.length >= 2 && wList.length === 0) {
            const targetS = sList[0];
            const [l1, l2] = lList;
            return (wm, lm) => lm[targetS] === l1 || lm[targetS] === l2;
        }

        if (clause.includes("ถ้าไม่ได้อยู่ใน") && lList.length >= 2 && wList.length >= 1) {
            const targetW = wList[0];
            const [l1, l2] = lList;
            return (wm, lm) => {
                const holder = wm.indexOf(targetW);
                return lm[holder] === l1 || lm[holder] === l2;
            };
        }

        if (clause.includes("อายุมากกว่า") && lList.length >= 1 && wList.length >= 1) {
            const targetL = lList[0];
            const targetW = wList[0];
            const ages = S.map(s => {
                const m = (s.desc || "").match(/อายุ\s*(\d+)/);
                return m ? parseInt(m[1], 10) : 0;
            });
            return (wm, lm) => {
                const sAtL = lm.indexOf(targetL);
                const sWithW = wm.indexOf(targetW);
                return ages[sAtL] > ages[sWithW];
            };
        }

        if (clause.includes("แต่ไม่ได้อยู่ในมือของ") && wList.length >= 1 && lList.length >= 1 && sList.length >= 1) {
            const targetW = wList[0];
            const targetL = lList[0];
            return (wm, lm) => {
                const holder = wm.indexOf(targetW);
                return lm[holder] === targetL && !sList.includes(holder);
            };
        }

        if (clause.includes("แต่ไม่ใช่") && wList.length >= 1 && lList.length >= 1 && sList.length >= 1) {
            const targetW = wList[0];
            const targetL = lList[0];
            const exclS = sList[0];
            return (wm, lm) => {
                const holder = wm.indexOf(targetW);
                return lm[holder] === targetL && holder !== exclS;
            };
        }

        if (sList.length === 1 && wList.length === 1 && lList.length === 1) {
            const s = sList[0], w = wList[0], l = lList[0];
            return isNeg
                ? (wm, lm) => wm[s] !== w && lm[s] !== l
                : (wm, lm) => wm[s] === w && lm[s] === l;
        }

        if (sList.length === 1 && wList.length === 1 && lList.length === 0) {
            const s = sList[0], w = wList[0];
            return isNeg ? (wm) => wm[s] !== w : (wm) => wm[s] === w;
        }

        if (sList.length === 1 && lList.length === 1 && wList.length === 0) {
            const s = sList[0], l = lList[0];
            return isNeg ? (wm, lm) => lm[s] !== l : (wm, lm) => lm[s] === l;
        }

        if (sList.length === 0 && wList.length === 1 && lList.length === 1) {
            const w = wList[0], l = lList[0];
            return isNeg
                ? (wm, lm) => wm[lm.indexOf(l)] !== w
                : (wm, lm) => wm[lm.indexOf(l)] === w;
        }

        if (sList.length > 1 && wList.length === 1 && lList.length === 0) {
            const w = wList[0];
            return isNeg ? (wm) => !sList.includes(wm.indexOf(w)) : (wm) => sList.includes(wm.indexOf(w));
        }
        if (sList.length > 1 && lList.length === 1 && wList.length === 0) {
            const l = lList[0];
            return isNeg ? (wm, lm) => !sList.includes(lm.indexOf(l)) : (wm, lm) => sList.includes(lm.indexOf(l));
        }

        return () => true;
    }

    // ห้ามตัดคำว่า "และ" ที่อยู่ภายในชื่อ/คำอธิบายของตัวละคร สถานที่ หรืออาวุธ
    const protectedSpans = [];
    [S, L, W].forEach(arr => arr.forEach(e => {
        [e.name].concat(String(e.desc || '').split('•').map(x => x.trim())).filter(x => x && x.length >= 4).forEach(str => {
            let i = -1;
            while ((i = cleanText.indexOf(str, i + 1)) >= 0) protectedSpans.push([i, i + str.length]);
        });
    }));
    const subClauses = [];
    {
        const splitRe = /\s*(?:และ|โดย)\s*/g;
        let last = 0, m;
        while ((m = splitRe.exec(cleanText))) {
            const kwPos = m.index + (m[0].length - m[0].trimStart().length);
            if (protectedSpans.some(([a, b]) => kwPos > a && kwPos < b)) continue;
            subClauses.push(cleanText.slice(last, m.index));
            last = m.index + m[0].length;
        }
        subClauses.push(cleanText.slice(last));
    }
    subClauses.splice(0, subClauses.length, ...subClauses.filter(Boolean));
    if (subClauses.length > 1 && !cleanText.includes("แต่ไม่ได้อยู่ในมือของ") && !cleanText.includes("แต่ไม่ใช่") && !cleanText.includes("ถ้าไม่ได้อยู่ใน") && !cleanText.includes("เป็นคนละคนกันทั้งหมด 3 คน")) {
        const subjMatch = subClauses[0].match(/^(.*?)\s*(?:ไม่ได้|ไม่เคย|ไม่พบ|ไม่ใช่|ถือ|พก|อยู่ใน|ถูกพบ)/);
        const subj = subjMatch ? subjMatch[1].trim() : '';
        const fns = subClauses.map((c, i) => {
            if (i > 0 && subj && matchSuspects(c).length === 0 && /^(ก็)?(ไม่|ยังไม่)/.test(c)) {
                return evalClause(subj + ' ' + c);
            }
            return evalClause(c);
        });
        return (wm, lm) => fns.every(fn => fn(wm, lm));
    }
    return evalClause(cleanText);
}

function getPermutationsForN(n) {
    if (typeof PERMS_MAP !== 'undefined' && PERMS_MAP[n]) {
        return PERMS_MAP[n];
    }
    const arr = Array.from({ length: n }, (_, i) => i);
    const res = [];
    function permute(a, m = []) {
        if (a.length === 0) res.push(m);
        else {
            for (let i = 0; i < a.length; i++) {
                const curr = a.slice();
                const next = curr.splice(i, 1);
                permute(curr.slice(), m.concat(next));
            }
        }
    }
    permute(arr);
    return res;
}

function resolveFullPuzzleWorld(puzzle) {
    const N = puzzle.suspects.length;
    const S = puzzle.suspects;
    const L = puzzle.locations;
    const W = puzzle.weapons;
    const sol = puzzle.solution;
    const perms = getPermutationsForN(N);

    const cluePreds = (puzzle.clues || []).map(c => evaluateNaturalTextPredicate(c, N, S, L, W));
    const hasStatements = Array.isArray(puzzle.statements) && puzzle.statements.length === N;
    const stmtPreds = hasStatements
        ? puzzle.statements.map(st => evaluateNaturalTextPredicate(st.text, N, S, L, W))
        : [];

    for (let wi = 0; wi < perms.length; wi++) {
        const wm = perms[wi];
        if (wm[sol.suspectIndex] !== sol.weaponIndex) continue;
        for (let li = 0; li < perms.length; li++) {
            const lm = perms[li];
            if (lm[sol.suspectIndex] !== sol.locationIndex) continue;

            if (!cluePreds.every(fn => fn(wm, lm))) continue;

            if (hasStatements) {
                let stmtsMatch = true;
                for (let s = 0; s < N; s++) {
                    const val = stmtPreds[s](wm, lm);
                    if (s === sol.suspectIndex) {
                        if (val !== false) { stmtsMatch = false; break; }
                    } else {
                        if (val !== true) { stmtsMatch = false; break; }
                    }
                }
                if (!stmtsMatch) continue;
            }

            return { wm, lm, verified: true };
        }
    }

    const fallbackW = Array(N).fill(-1);
    const fallbackL = Array(N).fill(-1);
    fallbackW[sol.suspectIndex] = sol.weaponIndex;
    fallbackL[sol.suspectIndex] = sol.locationIndex;
    const remS = Array.from({ length: N }, (_, i) => i).filter(i => i !== sol.suspectIndex);
    const remW = Array.from({ length: N }, (_, i) => i).filter(i => i !== sol.weaponIndex);
    const remL = Array.from({ length: N }, (_, i) => i).filter(i => i !== sol.locationIndex);
    remS.forEach((sIdx, idx) => {
        fallbackW[sIdx] = remW[idx];
        fallbackL[sIdx] = remL[idx];
    });
    return { wm: fallbackW, lm: fallbackL, verified: false };
}

function verifyPuzzleUniqueness(puzzle) {
    try {
        const N = puzzle.suspects.length;
        const { suspects: S, locations: L, weapons: W, solution: sol } = puzzle;
        if (!sol || [sol.suspectIndex, sol.weaponIndex, sol.locationIndex].some(v => !Number.isInteger(v) || v < 0 || v >= N)) {
            return { ok: false, reason: 'เฉลยไม่ครบหรือดัชนีอยู่นอกช่วง', answers: [] };
        }
        const perms = getPermutationsForN(N);
        const preds = (puzzle.clues || []).map(c => evaluateNaturalTextPredicate(c, N, S, L, W));
        const hasStatements = Array.isArray(puzzle.statements) && puzzle.statements.length === N;
        const stmtPreds = hasStatements ? puzzle.statements.map(st => evaluateNaturalTextPredicate(st.text, N, S, L, W)) : [];
        const answers = new Set();
        for (const wm of perms) {
            for (const lm of perms) {
                const killer = lm.indexOf(sol.locationIndex);
                if (!preds.every(fn => fn(wm, lm))) continue;
                if (hasStatements) {
                    let okStmt = true;
                    for (let s = 0; s < N; s++) {
                        const v = stmtPreds[s](wm, lm);
                        if (s === killer ? v !== false : v !== true) { okStmt = false; break; }
                    }
                    if (!okStmt) continue;
                }
                answers.add(killer + ':' + wm[killer]);
            }
        }
        const truth = sol.suspectIndex + ':' + sol.weaponIndex;
        if (answers.size === 0) return { ok: false, reason: 'ไม่มีคำตอบใดสอดคล้องกับเบาะแสทั้งหมด', answers: [] };
        if (answers.size > 1) return { ok: false, reason: 'เบาะแสยังตอบได้มากกว่า 1 แบบ', answers: [...answers] };
        if (!answers.has(truth)) return { ok: false, reason: 'เฉลยที่ระบุไม่ตรงกับคำตอบที่เบาะแสบังคับ', answers: [...answers] };
        return { ok: true, reason: '', answers: [...answers] };
    } catch (e) {
        return { ok: false, reason: 'ตรวจไม่ได้: ' + e.message, answers: [] };
    }
}

const _verifyCache = new Map();
function getPuzzleVerification(p) {
    const key = p.id + '|' + JSON.stringify([p.clues, p.statements, p.solution]);
    if (!_verifyCache.has(key)) _verifyCache.set(key, verifyPuzzleUniqueness(p));
    return _verifyCache.get(key);
}

function isAcceptedAnswer(p, s, w, l) {
    const sol = p.solution;
    if (s === sol.suspectIndex && w === sol.weaponIndex && l === sol.locationIndex) return true;
    const v = getPuzzleVerification(p);
    return !v.ok && v.answers.length > 1 && v.answers.includes(sol.suspectIndex + ':' + sol.weaponIndex)
        && l === sol.locationIndex && v.answers.includes(s + ':' + w);
}

/**
 * สร้างแผนภาพ visual ประกอบการเฉลยในแต่ละขั้นตอน (Visual Deduction Diagram)
 * แสดงทั้งการ์ดความสัมพันธ์ที่เกิดขึ้นในขั้นนี้ และตารางจำลองแบบอ่านง่าย
 */
function renderStepVisualIllustration(puzzle, step, stepIndex) {
    const N = puzzle.suspects.length;
    const S = puzzle.suspects;
    const L = puzzle.locations;
    const W = puzzle.weapons;
    const { snapshotWS: gridWS, snapshotWL: gridWL, snapshotLS: gridLS, highlightCells = [], visualNodes = [] } = step;

    const hlSet = new Set(highlightCells.map(h => `${h.sub}:${h.r}:${h.c}`));

    // 1. สร้างแผนภาพการ์ดความสัมพันธ์ (Visual Action Cards)
    let actionDiagramHTML = '';
    if (visualNodes.length > 0) {
        const cards = visualNodes.map(node => {
            const isMatch = node.type === 'check';
            const isScene = node.type === 'scene';
            const cardStyle = isScene
                ? 'bg-amber-950/70 border-amber-500/60 text-amber-100'
                : isMatch
                    ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-100'
                    : 'bg-rose-950/60 border-rose-500/50 text-rose-100';
            const symbolBadge = isScene
                ? `<span class="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-extrabold text-[10px]">📍 จุดเกิดเหตุ</span>`
                : isMatch
                    ? `<span class="w-6 h-6 rounded-full bg-emerald-500 text-slate-950 font-black text-xs flex items-center justify-center shrink-0 shadow">✓</span>`
                    : `<span class="w-6 h-6 rounded-full bg-rose-500 text-white font-black text-xs flex items-center justify-center shrink-0 shadow">✗</span>`;

            return `
                <div class="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border ${cardStyle}">
                    <div class="flex items-center gap-1.5 min-w-0">
                        <span class="text-base shrink-0">${node.leftIcon}</span>
                        <span class="text-[11px] font-bold truncate">${escapeHTML(node.leftName)}</span>
                    </div>
                    <div class="flex flex-col items-center shrink-0">
                        ${symbolBadge}
                        <span class="text-[9px] opacity-80 mt-0.5">${escapeHTML(node.relationLabel)}</span>
                    </div>
                    <div class="flex items-center gap-1.5 min-w-0 justify-end">
                        <span class="text-[11px] font-bold truncate">${escapeHTML(node.rightName)}</span>
                        <span class="text-base shrink-0">${node.rightIcon}</span>
                    </div>
                </div>
            `;
        }).join('');

        actionDiagramHTML = `
            <div class="grid grid-cols-1 ${visualNodes.length > 1 ? 'sm:grid-cols-2' : ''} gap-1.5 my-2">
                ${cards}
            </div>
        `;
    }

    // 2. ตารางจำลองหลังอัปเดตในขั้นนี้ (Mini Logic Grid)
    const labelColPct = N === 3 ? 25 : N === 4 ? 23 : 21;
    const dataColPct = (100 - labelColPct) / (N * 2);
    let colgroupHTML = `<colgroup><col style="width: ${labelColPct}%;">`;
    for (let i = 0; i < N * 2; i++) colgroupHTML += `<col style="width: ${dataColPct}%;">`;
    colgroupHTML += `</colgroup>`;

    function cellHTML(sub, r, c, val, extraBorder = '') {
        const isNew = hlSet.has(`${sub}:${r}:${c}`);
        if (val === 2) {
            return `<td class="h-6 sm:h-7 border border-slate-400 ${extraBorder} text-center font-extrabold text-[11px] sm:text-xs ${isNew ? 'bg-emerald-300 text-emerald-950 ring-2 ring-inset ring-emerald-600 animate-pulse' : 'bg-emerald-100 text-emerald-700'}">✓</td>`;
        }
        if (val === 1) {
            return `<td class="h-6 sm:h-7 border border-slate-400 ${extraBorder} text-center font-bold text-[10px] sm:text-[11px] ${isNew ? 'bg-rose-300 text-rose-950 ring-2 ring-inset ring-rose-600' : 'bg-rose-50/90 text-rose-600'}">✗</td>`;
        }
        return `<td class="h-6 sm:h-7 border border-slate-400 ${extraBorder} text-center text-[10px] text-slate-300 bg-white">·</td>`;
    }

    let gridHTML = `<div class="mt-2 pt-2 border-t border-slate-700/80">
        <div class="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
            <div class="text-[10px] font-bold text-indigo-300 flex items-center gap-1 flex-wrap">
                <span>🖼️ ภาพจำลองตารางหลังจบขั้นที่ ${stepIndex + 1}</span>
                <span class="text-slate-400 font-normal">(ช่องมีกรอบเข้ม = ช่องที่เพิ่งเปลี่ยนในขั้นนี้)</span>
            </div>
            <button type="button" onclick="applyWalkthroughStepToGrid(${stepIndex})" class="px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold transition shadow-xs">
                + นำผลถึงขั้นนี้ใส่ตาราง
            </button>
        </div>
        <div class="w-full overflow-hidden">
        <table class="w-full table-fixed border-collapse border-2 border-slate-700 bg-white text-slate-900 rounded overflow-hidden shadow-sm text-[9px] sm:text-[10px] select-none">
            ${colgroupHTML}
            <thead>
                <tr class="border-b-2 border-slate-700">
                    <th class="bg-slate-800 border border-slate-600 border-r-2 border-r-slate-700 p-1 text-slate-300 font-bold text-left truncate">หมวด</th>
                    ${S.map((s, idx) => `<th class="bg-rose-100 border border-slate-400 ${idx === N - 1 ? 'border-r-2 border-r-slate-700' : ''} p-0.5 sm:p-1 text-rose-950 font-bold text-center overflow-hidden" title="${escapeAttr(s.name)}">
                        <div class="leading-none mb-0.5">${s.icon}</div>
                        <div class="grid-col-header-text text-[8px] sm:text-[9px]">${escapeHTML(s.name)}</div>
                    </th>`).join('')}
                    ${L.map(l => `<th class="bg-emerald-100 border border-slate-400 p-0.5 sm:p-1 text-emerald-950 font-bold text-center overflow-hidden" title="${escapeAttr(l.name)}">
                        <div class="leading-none mb-0.5">${l.icon}</div>
                        <div class="grid-col-header-text text-[8px] sm:text-[9px]">${escapeHTML(l.name)}</div>
                    </th>`).join('')}
                </tr>
            </thead>
            <tbody>`;

    for (let w = 0; w < N; w++) {
        const rowBottom = w === N - 1 ? 'border-b-2 border-b-slate-700' : '';
        gridHTML += `<tr class="${rowBottom}">
            <th class="bg-amber-50 border border-slate-400 border-r-2 border-r-slate-700 ${rowBottom} px-1 py-0.5 text-left font-bold text-amber-950 overflow-hidden" title="${escapeAttr(W[w].name)}">
                <div class="flex items-center gap-0.5 min-w-0 overflow-hidden">
                    <span class="shrink-0">${W[w].icon}</span>
                    <span class="grid-row-header-text text-[8.5px] sm:text-[9.5px] flex-1 min-w-0">${escapeHTML(W[w].name)}</span>
                </div>
            </th>`;
        for (let s = 0; s < N; s++) {
            const extra = `${s === N - 1 ? 'border-r-2 border-r-slate-700' : ''} ${rowBottom}`;
            gridHTML += cellHTML('WS', w, s, gridWS[w][s], extra);
        }
        for (let l = 0; l < N; l++) {
            gridHTML += cellHTML('WL', w, l, gridWL[w][l], rowBottom);
        }
        gridHTML += `</tr>`;
    }

    for (let l = 0; l < N; l++) {
        gridHTML += `<tr>
            <th class="bg-emerald-50 border border-slate-400 border-r-2 border-r-slate-700 px-1 py-0.5 text-left font-bold text-emerald-950 overflow-hidden" title="${escapeAttr(L[l].name)}">
                <div class="flex items-center gap-0.5 min-w-0 overflow-hidden">
                    <span class="shrink-0">${L[l].icon}</span>
                    <span class="grid-row-header-text text-[8.5px] sm:text-[9.5px] flex-1 min-w-0">${escapeHTML(L[l].name)}</span>
                </div>
            </th>`;
        for (let s = 0; s < N; s++) {
            const extra = s === N - 1 ? 'border-r-2 border-r-slate-700' : '';
            gridHTML += cellHTML('LS', l, s, gridLS[l][s], extra);
        }
        if (l === 0) {
            gridHTML += `<td colspan="${N}" rowspan="${N}" class="bg-slate-100 border border-slate-400 text-center text-[8px] sm:text-[9px] text-slate-500 p-1 align-middle">
                <div class="font-bold text-slate-700">สัญลักษณ์</div>
                <div><span class="text-emerald-700 font-bold">✓</span> = คู่จริง</div>
                <div><span class="text-rose-600 font-bold">✗</span> = ตัดออก</div>
            </td>`;
        }
        gridHTML += `</tr>`;
    }

    gridHTML += `</tbody></table></div></div>`;
    return actionDiagramHTML + gridHTML;
}

/**
 * แปลงเบาะแสแต่ละข้อเป็นคำอธิบายที่กระชับ ชัดเจน และพร้อมโหนดภาพประกอบ
 */
function explainClueDeduction(clueText, puzzle, world) {
    const S = puzzle.suspects;
    const L = puzzle.locations;
    const W = puzzle.weapons;
    const { wm, lm } = world;
    const sol = puzzle.solution;
    const text = String(clueText || "").trim();
    const quotedParts = Array.from(text.matchAll(/"([^"]+)"/g)).map(m => m[1]);

    const actions = [];
    const visualNodes = [];

    const sMatches = [];
    S.forEach((s, idx) => {
        if (text.includes(s.name)) {
            sMatches.push({ idx, obj: s, label: `${s.icon} ${s.name}` });
            return;
        }
        const parts = (s.desc || "").split('•').map(x => x.trim()).filter(Boolean);
        for (const p of parts) {
            if (p.length >= 4 && text.includes(p)) {
                sMatches.push({ idx, obj: s, label: `${s.icon} ${s.name} (${p})` });
                return;
            }
        }
    });

    const lMatches = [];
    L.forEach((l, idx) => {
        if (text.includes(l.name) || quotedParts.includes(l.name)) {
            lMatches.push({ idx, obj: l, label: `${l.icon} ${l.name}` });
            return;
        }
        const parts = (l.desc || "").split('•').map(x => x.trim()).filter(Boolean);
        for (const p of parts) {
            if (p.length >= 5 && text.includes(p)) {
                lMatches.push({ idx, obj: l, label: `${l.icon} ${l.name} (${p})` });
                return;
            }
        }
    });

    const wMatches = [];
    W.forEach((w, idx) => {
        if (text.includes(w.name) || quotedParts.includes(w.name)) {
            wMatches.push({ idx, obj: w, label: `${w.icon} ${w.name}` });
            return;
        }
        const parts = (w.desc || "").split('•').map(x => x.trim()).filter(Boolean);
        for (const p of parts) {
            if (p.length >= 5 && text.includes(p)) {
                wMatches.push({ idx, obj: w, label: `${w.icon} ${w.name} (${p})` });
                return;
            }
        }
    });

    const isNeg = /(ไม่ได้|ไม่เคย|ไม่พบ|ไม่ใช่|ปฏิเสธว่าไม่ได้|ไม่ย่างกราย|ไม่เฉียด)/.test(text);

    // 1. จุดเกิดเหตุ
    if (text.includes("(จุดเกิดเหตุ)") || text.includes("จุดเกิดเหตุ")) {
        const sceneL = L[sol.locationIndex];
        const lTarget = lMatches.length > 0 ? lMatches[0].obj : sceneL;
        visualNodes.push({
            type: 'scene',
            leftIcon: lTarget.icon,
            leftName: lTarget.name,
            relationLabel: 'เป้าหมายหลัก',
            rightIcon: '🚨',
            rightName: 'จุดเกิดเหตุ'
        });
        return {
            actions,
            visualNodes,
            bullets: [
                `ล็อกเป้าหมายสถานที่: ${lTarget.icon} ${lTarget.name} คือสถานที่เกิดเหตุ`,
                `กฎสำคัญ: ใครก็ตามที่อยู่ในห้องนี้คือ "ฆาตกร" และของในห้องนี้คือ "อาวุธสังหาร"`
            ]
        };
    }

    // 2. แยกกัน 3 คน
    if (text.includes("เป็นคนละคนกันทั้งหมด 3 คน") && sMatches.length >= 1 && wMatches.length >= 1 && lMatches.length >= 1) {
        const sObj = sMatches[0], wObj = wMatches[0], lObj = lMatches[0];
        actions.push({ sub: 'WS', r: wObj.idx, c: sObj.idx, val: 1 });
        actions.push({ sub: 'LS', r: lObj.idx, c: sObj.idx, val: 1 });
        actions.push({ sub: 'WL', r: wObj.idx, c: lObj.idx, val: 1 });
        visualNodes.push(
            { type: 'cross', leftIcon: sObj.obj.icon, leftName: sObj.obj.name, relationLabel: 'ไม่ได้ถือ', rightIcon: wObj.obj.icon, rightName: wObj.obj.name },
            { type: 'cross', leftIcon: sObj.obj.icon, leftName: sObj.obj.name, relationLabel: 'ไม่อยู่ที่', rightIcon: lObj.obj.icon, rightName: lObj.obj.name },
            { type: 'cross', leftIcon: wObj.obj.icon, leftName: wObj.obj.name, relationLabel: 'ไม่อยู่ที่', rightIcon: lObj.obj.icon, rightName: lObj.obj.name }
        );
        return {
            actions,
            visualNodes,
            bullets: [
                `ทั้ง 3 รายการไม่เกี่ยวข้องกันเลย → กากบาท ✗ ตัดออกพร้อมกัน 3 จุดในตาราง`
            ]
        };
    }

    // 3. เปรียบเทียบส่วนสูง
    if (text.includes("ตัวสูงกว่า") && lMatches.length >= 1 && wMatches.length >= 1) {
        const lObj = lMatches[0], wObj = wMatches[0];
        const heights = S.map((s, i) => {
            const m = (s.desc || "").match(/สูง\s*(\d+)/);
            return { i, h: m ? parseInt(m[1], 10) : 0 };
        });
        const sortedH = [...heights].sort((a, b) => b.h - a.h);
        const tallest = sortedH[0];
        const shortest = sortedH[sortedH.length - 1];
        actions.push({ sub: 'WL', r: wObj.idx, c: lObj.idx, val: 1 });
        actions.push({ sub: 'LS', r: lObj.idx, c: shortest.i, val: 1 });
        actions.push({ sub: 'WS', r: wObj.idx, c: tallest.i, val: 1 });
        visualNodes.push(
            { type: 'cross', leftIcon: wObj.obj.icon, leftName: wObj.obj.name, relationLabel: 'ไม่อยู่ที่', rightIcon: lObj.obj.icon, rightName: lObj.obj.name },
            { type: 'cross', leftIcon: S[shortest.i].icon, leftName: `${S[shortest.i].name} (เตี้ยสุด)`, relationLabel: 'ไม่อยู่ที่', rightIcon: lObj.obj.icon, rightName: lObj.obj.name }
        );
        return {
            actions,
            visualNodes,
            bullets: [
                `เป็นคนละคนกัน: กากบาท ✗ ระหว่าง ${wObj.label} กับ ${lObj.label}`,
                `ตัดตัวเลือกสุดโต่ง: คนเตี้ยสุด (${S[shortest.i].name}) อยู่ใน ${lObj.label} ไม่ได้ และคนสูงสุด (${S[tallest.i].name}) ถือ ${wObj.label} ไม่ได้`
            ]
        };
    }

    // 4. เปรียบเทียบอายุ
    if (text.includes("อายุมากกว่า") && lMatches.length >= 1 && wMatches.length >= 1) {
        const lObj = lMatches[0], wObj = wMatches[0];
        const ages = S.map((s, i) => {
            const m = (s.desc || "").match(/อายุ\s*(\d+)/);
            return { i, a: m ? parseInt(m[1], 10) : 0 };
        });
        const sortedA = [...ages].sort((a, b) => b.a - a.a);
        const oldest = sortedA[0];
        const youngest = sortedA[sortedA.length - 1];
        actions.push({ sub: 'WL', r: wObj.idx, c: lObj.idx, val: 1 });
        actions.push({ sub: 'LS', r: lObj.idx, c: youngest.i, val: 1 });
        actions.push({ sub: 'WS', r: wObj.idx, c: oldest.i, val: 1 });
        visualNodes.push(
            { type: 'cross', leftIcon: wObj.obj.icon, leftName: wObj.obj.name, relationLabel: 'ไม่อยู่ที่', rightIcon: lObj.obj.icon, rightName: lObj.obj.name },
            { type: 'cross', leftIcon: S[youngest.i].icon, leftName: `${S[youngest.i].name} (อายุน้อยสุด)`, relationLabel: 'ไม่อยู่ที่', rightIcon: lObj.obj.icon, rightName: lObj.obj.name }
        );
        return {
            actions,
            visualNodes,
            bullets: [
                `เป็นคนละคนกัน: กากบาท ✗ ระหว่าง ${wObj.label} กับ ${lObj.label}`,
                `ตัดตัวเลือกสุดโต่ง: คนอายุน้อยสุด (${S[youngest.i].name}) อยู่ใน ${lObj.label} ไม่ได้ และคนอายุมากสุด (${S[oldest.i].name}) ถือ ${wObj.label} ไม่ได้`
            ]
        };
    }

    // 5. เงื่อนไขเลือก 1 ใน 2 สถานที่
    if (text.includes("ถ้าไม่ได้อยู่ใน") && lMatches.length >= 2) {
        const [l1, l2] = lMatches;
        const otherL = L.map((_, idx) => idx).filter(idx => idx !== l1.idx && idx !== l2.idx);
        if (sMatches.length >= 1 && wMatches.length === 0) {
            const sObj = sMatches[0];
            otherL.forEach(ol => {
                actions.push({ sub: 'LS', r: ol, c: sObj.idx, val: 1 });
                visualNodes.push({ type: 'cross', leftIcon: sObj.obj.icon, leftName: sObj.obj.name, relationLabel: 'ตัดออก', rightIcon: L[ol].icon, rightName: L[ol].name });
            });
            return {
                actions,
                visualNodes,
                bullets: [
                    `บีบพื้นที่: ${sObj.label} อยู่ได้แค่ ${l1.label} หรือ ${l2.label} เท่านั้น`,
                    `กากบาท ✗ สถานที่อื่นของ ${sObj.label} ออกทั้งหมด`
                ]
            };
        }
        if (wMatches.length >= 1) {
            const wObj = wMatches[0];
            otherL.forEach(ol => {
                actions.push({ sub: 'WL', r: wObj.idx, c: ol, val: 1 });
                visualNodes.push({ type: 'cross', leftIcon: wObj.obj.icon, leftName: wObj.obj.name, relationLabel: 'ตัดออก', rightIcon: L[ol].icon, rightName: L[ol].name });
            });
            return {
                actions,
                visualNodes,
                bullets: [
                    `บีบพื้นที่: ${wObj.label} อยู่ได้แค่ ${l1.label} หรือ ${l2.label} เท่านั้น`,
                    `กากบาท ✗ สถานที่อื่นของ ${wObj.label} ออกทั้งหมด`
                ]
            };
        }
    }

    // 6. จับคู่อาวุธ-สถานที่ แต่ตัดผู้ต้องสงสัย
    if ((text.includes("แต่ไม่ได้อยู่ในมือของ") || text.includes("แต่ไม่ใช่")) && wMatches.length >= 1 && lMatches.length >= 1 && sMatches.length >= 1) {
        const wObj = wMatches[0], lObj = lMatches[0];
        actions.push({ sub: 'WL', r: wObj.idx, c: lObj.idx, val: 2 });
        visualNodes.push({ type: 'check', leftIcon: wObj.obj.icon, leftName: wObj.obj.name, relationLabel: 'พบที่', rightIcon: lObj.obj.icon, rightName: lObj.obj.name });
        sMatches.forEach(sm => {
            actions.push({ sub: 'WS', r: wObj.idx, c: sm.idx, val: 1 });
            actions.push({ sub: 'LS', r: lObj.idx, c: sm.idx, val: 1 });
            visualNodes.push({ type: 'cross', leftIcon: sm.obj.icon, leftName: sm.obj.name, relationLabel: 'ไม่ใช่เจ้าของ', rightIcon: wObj.obj.icon, rightName: wObj.obj.name });
        });
        return {
            actions,
            visualNodes,
            bullets: [
                `จับคู่ตรง: ติ๊ก ✓ ให้ ${wObj.label} คู่กับ ${lObj.label}`,
                `ตัดผู้บริสุทธิ์: กากบาท ✗ ออกจาก ${sMatches.map(x => x.label).join(" และ ")}`
            ]
        };
    }

    // 7. จับคู่หรือตัดครบ 3 หมวด
    if (sMatches.length === 1 && wMatches.length === 1 && lMatches.length === 1) {
        const sObj = sMatches[0], wObj = wMatches[0], lObj = lMatches[0];
        if (isNeg) {
            actions.push({ sub: 'WS', r: wObj.idx, c: sObj.idx, val: 1 });
            actions.push({ sub: 'LS', r: lObj.idx, c: sObj.idx, val: 1 });
            visualNodes.push(
                { type: 'cross', leftIcon: sObj.obj.icon, leftName: sObj.obj.name, relationLabel: 'ไม่ได้ถือ', rightIcon: wObj.obj.icon, rightName: wObj.obj.name },
                { type: 'cross', leftIcon: sObj.obj.icon, leftName: sObj.obj.name, relationLabel: 'ไม่อยู่ที่', rightIcon: lObj.obj.icon, rightName: lObj.obj.name }
            );
            return {
                actions,
                visualNodes,
                bullets: [
                    `กากบาท ✗ ช่องของ ${sObj.label} กับ ${wObj.label} และ ${lObj.label}`
                ]
            };
        } else {
            actions.push({ sub: 'WS', r: wObj.idx, c: sObj.idx, val: 2 });
            actions.push({ sub: 'LS', r: lObj.idx, c: sObj.idx, val: 2 });
            actions.push({ sub: 'WL', r: wObj.idx, c: lObj.idx, val: 2 });
            visualNodes.push(
                { type: 'check', leftIcon: sObj.obj.icon, leftName: sObj.obj.name, relationLabel: 'ถืออาวุธ', rightIcon: wObj.obj.icon, rightName: wObj.obj.name },
                { type: 'check', leftIcon: sObj.obj.icon, leftName: sObj.obj.name, relationLabel: 'อยู่ที่', rightIcon: lObj.obj.icon, rightName: lObj.obj.name }
            );
            return {
                actions,
                visualNodes,
                bullets: [
                    `จับคู่ครบชุด 3 ทาง: ติ๊ก ✓ ให้ ${sObj.label} คู่กับ ${wObj.label} และ ${lObj.label} พร้อมกัน`
                ]
            };
        }
    }

    // 8. คู่ 2 หมวด (คน - อาวุธ)
    if (sMatches.length === 1 && wMatches.length === 1 && lMatches.length === 0) {
        const sObj = sMatches[0], wObj = wMatches[0];
        actions.push({ sub: 'WS', r: wObj.idx, c: sObj.idx, val: isNeg ? 1 : 2 });
        visualNodes.push({
            type: isNeg ? 'cross' : 'check',
            leftIcon: sObj.obj.icon,
            leftName: sObj.obj.name,
            relationLabel: isNeg ? 'ไม่ได้ถือ' : 'ถืออาวุธ',
            rightIcon: wObj.obj.icon,
            rightName: wObj.obj.name
        });
        return {
            actions,
            visualNodes,
            bullets: [
                isNeg
                    ? `ตัดตัวเลือก: กากบาท ✗ ระหว่าง ${sObj.label} กับ ${wObj.label}`
                    : `จับคู่ตรง: ติ๊ก ✓ ให้ ${sObj.label} ถือ ${wObj.label}`
            ]
        };
    }

    // 9. คู่ 2 หมวด (คน - สถานที่)
    if (sMatches.length === 1 && lMatches.length === 1 && wMatches.length === 0) {
        const sObj = sMatches[0], lObj = lMatches[0];
        actions.push({ sub: 'LS', r: lObj.idx, c: sObj.idx, val: isNeg ? 1 : 2 });
        visualNodes.push({
            type: isNeg ? 'cross' : 'check',
            leftIcon: sObj.obj.icon,
            leftName: sObj.obj.name,
            relationLabel: isNeg ? 'ไม่อยู่ที่' : 'อยู่ที่',
            rightIcon: lObj.obj.icon,
            rightName: lObj.obj.name
        });
        return {
            actions,
            visualNodes,
            bullets: [
                isNeg
                    ? `ตัดตัวเลือก: กากบาท ✗ ระหว่าง ${sObj.label} กับ ${lObj.label}`
                    : `จับคู่ตรง: ติ๊ก ✓ ให้ ${sObj.label} อยู่ที่ ${lObj.label}`
            ]
        };
    }

    // 10. คู่ 2 หมวด (อาวุธ - สถานที่)
    if (sMatches.length === 0 && wMatches.length === 1 && lMatches.length === 1) {
        const wObj = wMatches[0], lObj = lMatches[0];
        actions.push({ sub: 'WL', r: wObj.idx, c: lObj.idx, val: isNeg ? 1 : 2 });
        visualNodes.push({
            type: isNeg ? 'cross' : 'check',
            leftIcon: wObj.obj.icon,
            leftName: wObj.obj.name,
            relationLabel: isNeg ? 'ไม่อยู่ที่' : 'อยู่ที่',
            rightIcon: lObj.obj.icon,
            rightName: lObj.obj.name
        });
        return {
            actions,
            visualNodes,
            bullets: [
                isNeg
                    ? `ตัดตัวเลือก: กากบาท ✗ ระหว่าง ${wObj.label} กับ ${lObj.label}`
                    : `จับคู่ตรง: ติ๊ก ✓ ให้ ${wObj.label} อยู่ที่ ${lObj.label}`
            ]
        };
    }

    return {
        actions,
        visualNodes,
        bullets: [`นำเงื่อนไขนี้ไปตัดช่องที่ขัดแย้งในตาราง เพื่อบีบตัวเลือกให้แคบลง`]
    };
}

function explainStatementDeduction(stmt, puzzle, world) {
    const S = puzzle.suspects;
    const L = puzzle.locations;
    const W = puzzle.weapons;
    const text = String(stmt.text || "").trim();
    const actions = [];
    const visualNodes = [];

    const sMatches = [];
    S.forEach((s, idx) => {
        if (text.includes(s.name)) {
            sMatches.push({ idx, obj: s, label: `${s.icon} ${s.name}` });
            return;
        }
        const parts = (s.desc || "").split('•').map(x => x.trim()).filter(Boolean);
        for (const p of parts) {
            if (p.length >= 4 && text.includes(p)) {
                sMatches.push({ idx, obj: s, label: `${s.icon} ${s.name}` });
                return;
            }
        }
    });

    const lMatches = [];
    L.forEach((l, idx) => {
        if (text.includes(l.name)) {
            lMatches.push({ idx, obj: l, label: `${l.icon} ${l.name}` });
            return;
        }
        const parts = (l.desc || "").split('•').map(x => x.trim()).filter(Boolean);
        for (const p of parts) {
            if (p.length >= 5 && text.includes(p)) {
                lMatches.push({ idx, obj: l, label: `${l.icon} ${l.name}` });
                return;
            }
        }
    });

    const wMatches = [];
    W.forEach((w, idx) => {
        if (text.includes(w.name)) {
            wMatches.push({ idx, obj: w, label: `${w.icon} ${w.name}` });
            return;
        }
        const parts = (w.desc || "").split('•').map(x => x.trim()).filter(Boolean);
        for (const p of parts) {
            if (p.length >= 5 && text.includes(p)) {
                wMatches.push({ idx, obj: w, label: `${w.icon} ${w.name}` });
                return;
            }
        }
    });

    const isNeg = /(ไม่ได้|ไม่เคย|ไม่พบ|ไม่ใช่)/.test(text);

    if (sMatches.length >= 1 && lMatches.length >= 1 && wMatches.length === 0) {
        const sObj = sMatches[0], lObj = lMatches[0];
        actions.push({ sub: 'LS', r: lObj.idx, c: sObj.idx, val: isNeg ? 1 : 2 });
        visualNodes.push({
            type: isNeg ? 'cross' : 'check',
            leftIcon: sObj.obj.icon,
            leftName: sObj.obj.name,
            relationLabel: isNeg ? 'ไม่อยู่ที่' : 'อยู่ที่',
            rightIcon: lObj.obj.icon,
            rightName: lObj.obj.name
        });
        return {
            actions,
            visualNodes,
            bullets: [
                `${stmt.name} เป็นผู้บริสุทธิ์ (พูดจริง 100%)`,
                `${isNeg ? 'กากบาท ✗' : 'ติ๊ก ✓'} ระหว่าง ${sObj.label} กับ ${lObj.label}`
            ]
        };
    }

    if (sMatches.length >= 1 && wMatches.length >= 1 && lMatches.length === 0) {
        const sObj = sMatches[0], wObj = wMatches[0];
        actions.push({ sub: 'WS', r: wObj.idx, c: sObj.idx, val: isNeg ? 1 : 2 });
        visualNodes.push({
            type: isNeg ? 'cross' : 'check',
            leftIcon: sObj.obj.icon,
            leftName: sObj.obj.name,
            relationLabel: isNeg ? 'ไม่ได้ถือ' : 'ถืออาวุธ',
            rightIcon: wObj.obj.icon,
            rightName: wObj.obj.name
        });
        return {
            actions,
            visualNodes,
            bullets: [
                `${stmt.name} เป็นผู้บริสุทธิ์ (พูดจริง 100%)`,
                `${isNeg ? 'กากบาท ✗' : 'ติ๊ก ✓'} ระหว่าง ${sObj.label} กับ ${wObj.label}`
            ]
        };
    }

    if (wMatches.length >= 1 && lMatches.length >= 1 && sMatches.length === 0) {
        const wObj = wMatches[0], lObj = lMatches[0];
        actions.push({ sub: 'WL', r: wObj.idx, c: lObj.idx, val: isNeg ? 1 : 2 });
        visualNodes.push({
            type: isNeg ? 'cross' : 'check',
            leftIcon: wObj.obj.icon,
            leftName: wObj.obj.name,
            relationLabel: isNeg ? 'ไม่อยู่ที่' : 'อยู่ที่',
            rightIcon: lObj.obj.icon,
            rightName: lObj.obj.name
        });
        return {
            actions,
            visualNodes,
            bullets: [
                `${stmt.name} เป็นผู้บริสุทธิ์ (พูดจริง 100%)`,
                `${isNeg ? 'กากบาท ✗' : 'ติ๊ก ✓'} ระหว่าง ${wObj.label} กับ ${lObj.label}`
            ]
        };
    }

    return {
        actions,
        visualNodes,
        bullets: [`คำให้การของ ${stmt.name} ตรงกับความจริงในตาราง ยืนยันว่าเป็นผู้บริสุทธิ์`]
    };
}

function getClueLogicalPriority(clueText) {
    const t = String(clueText || "");
    if (t.includes("(จุดเกิดเหตุ)") || t.includes("จุดเกิดเหตุ")) return 1;
    if (!/(ไม่ได้|ไม่เคย|ไม่พบ|ไม่ใช่|ปฏิเสธว่าไม่ได้|ไม่ย่างกราย|ไม่เฉียด|เป็นคนละคนกัน|ตัวสูงกว่า|อายุมากกว่า|ถ้าไม่ได้อยู่ใน)/.test(t)) return 2;
    if (t.includes("แต่ไม่ได้อยู่ในมือของ") || t.includes("แต่ไม่ใช่")) return 2;
    if (/(ไม่ได้|ไม่เคย|ไม่พบ|ไม่ใช่|ปฏิเสธว่าไม่ได้|ไม่ย่างกราย|ไม่เฉียด)/.test(t) && !t.includes("ถ้าไม่ได้อยู่ใน")) return 3;
    if (t.includes("ถ้าไม่ได้อยู่ใน")) return 4;
    return 5;
}

function buildSortedWalkthroughSteps(puzzle, world) {
    const N = puzzle.suspects.length;
    const S = puzzle.suspects;
    const L = puzzle.locations;
    const W = puzzle.weapons;
    const sol = puzzle.solution;
    const hasStatements = Array.isArray(puzzle.statements) && puzzle.statements.length === N;

    const sortedClues = (puzzle.clues || [])
        .map((text, origIdx) => ({ text, origIdx, prio: getClueLogicalPriority(text) }))
        .sort((a, b) => a.prio - b.prio || a.origIdx - b.origIdx);

    const simWS = createEmptyMatrix(N);
    const simWL = createEmptyMatrix(N);
    const simLS = createEmptyMatrix(N);

    function setSimCell(sub, r, c, val, newlyMarked) {
        const mat = sub === 'WS' ? simWS : (sub === 'WL' ? simWL : simLS);
        if (mat[r][c] === val) return false;
        if (mat[r][c] === 2 && val === 1) return false;
        mat[r][c] = val;
        if (newlyMarked) {
            newlyMarked.push({ sub, r, c });
        }
        if (val === 2) {
            for (let k = 0; k < N; k++) {
                if (k !== c && mat[r][k] === 0) {
                    mat[r][k] = 1;
                    if (newlyMarked) newlyMarked.push({ sub, r, c: k });
                }
                if (k !== r && mat[k][c] === 0) {
                    mat[k][c] = 1;
                    if (newlyMarked) newlyMarked.push({ sub, r: k, c });
                }
            }
        }
        return true;
    }

    function propagateDeductions(newlyMarked) {
        const autoNotes = [];
        let changed = true;
        let safety = 0;
        while (changed && safety < 20) {
            changed = false;
            safety++;

            const subs = [
                { name: 'WS', mat: simWS, rowArr: W, colArr: S },
                { name: 'WL', mat: simWL, rowArr: W, colArr: L },
                { name: 'LS', mat: simLS, rowArr: L, colArr: S }
            ];

            for (const { name, mat, rowArr, colArr } of subs) {
                for (let r = 0; r < N; r++) {
                    if (mat[r].includes(2)) continue;
                    const zeros = [];
                    for (let c = 0; c < N; c++) if (mat[r][c] === 0) zeros.push(c);
                    if (zeros.length === 1) {
                        const c = zeros[0];
                        if (setSimCell(name, r, c, 2, newlyMarked)) {
                            changed = true;
                            autoNotes.push(`แถว "${rowArr[r].name}" เหลือช่องเดียว → ติ๊ก ✓ คู่ "${colArr[c].name}"`);
                        }
                    }
                }
                for (let c = 0; c < N; c++) {
                    let hasCheck = false;
                    const zeros = [];
                    for (let r = 0; r < N; r++) {
                        if (mat[r][c] === 2) hasCheck = true;
                        else if (mat[r][c] === 0) zeros.push(r);
                    }
                    if (!hasCheck && zeros.length === 1) {
                        const r = zeros[0];
                        if (setSimCell(name, r, c, 2, newlyMarked)) {
                            changed = true;
                            autoNotes.push(`คอลัมน์ "${colArr[c].name}" เหลือช่องเดียว → ติ๊ก ✓ คู่ "${rowArr[r].name}"`);
                        }
                    }
                }
            }

            for (let s = 0; s < N; s++) {
                let wOfS = -1, lOfS = -1;
                for (let w = 0; w < N; w++) if (simWS[w][s] === 2) wOfS = w;
                for (let l = 0; l < N; l++) if (simLS[l][s] === 2) lOfS = l;

                if (wOfS !== -1 && lOfS !== -1 && simWL[wOfS][lOfS] !== 2) {
                    if (setSimCell('WL', wOfS, lOfS, 2, newlyMarked)) {
                        changed = true;
                        autoNotes.push(`เชื่อมโยง 3 ทาง (${S[s].name}): ติ๊ก ✓ "${W[wOfS].name}" คู่ "${L[lOfS].name}"`);
                    }
                }
                if (wOfS !== -1) {
                    for (let l = 0; l < N; l++) {
                        if (simLS[l][s] === 1 && simWL[wOfS][l] === 0) {
                            if (setSimCell('WL', wOfS, l, 1, newlyMarked)) changed = true;
                        }
                    }
                }
                if (lOfS !== -1) {
                    for (let w = 0; w < N; w++) {
                        if (simWS[w][s] === 1 && simWL[w][lOfS] === 0) {
                            if (setSimCell('WL', w, lOfS, 1, newlyMarked)) changed = true;
                        }
                    }
                }
            }
        }
        return Array.from(new Set(autoNotes));
    }

    const steps = [];

    sortedClues.forEach((item) => {
        const deduced = explainClueDeduction(item.text, puzzle, world);
        const newlyMarked = [];
        deduced.actions.forEach(act => {
            setSimCell(act.sub, act.r, act.c, act.val, newlyMarked);
        });
        const autoNotes = propagateDeductions(newlyMarked);

        steps.push({
            badge: `เบาะแส #${item.origIdx + 1}`,
            badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
            sourceText: item.text,
            bullets: deduced.bullets,
            visualNodes: deduced.visualNodes,
            autoNotes,
            snapshotWS: JSON.parse(JSON.stringify(simWS)),
            snapshotWL: JSON.parse(JSON.stringify(simWL)),
            snapshotLS: JSON.parse(JSON.stringify(simLS)),
            highlightCells: newlyMarked
        });
    });

    if (hasStatements) {
        const truthfulStmts = puzzle.statements.filter(st => st.suspectIndex !== sol.suspectIndex);
        const liarStmt = puzzle.statements.find(st => st.suspectIndex === sol.suspectIndex);

        truthfulStmts.forEach((st) => {
            const stDed = explainStatementDeduction(st, puzzle, world);
            const newlyMarked = [];
            stDed.actions.forEach(act => {
                setSimCell(act.sub, act.r, act.c, act.val, newlyMarked);
            });
            const autoNotes = propagateDeductions(newlyMarked);

            steps.push({
                badge: `คำให้การจริง • ${st.icon} ${st.name}`,
                badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
                sourceText: `${st.name}: "${st.text}"`,
                bullets: stDed.bullets,
                visualNodes: stDed.visualNodes,
                autoNotes,
                snapshotWS: JSON.parse(JSON.stringify(simWS)),
                snapshotWL: JSON.parse(JSON.stringify(simWL)),
                snapshotLS: JSON.parse(JSON.stringify(simLS)),
                highlightCells: newlyMarked
            });
        });

        if (liarStmt) {
            const finalMarked = [];
            for (let s = 0; s < N; s++) {
                setSimCell('WS', world.wm[s], s, 2, finalMarked);
                setSimCell('LS', world.lm[s], s, 2, finalMarked);
                setSimCell('WL', world.wm[s], world.lm[s], 2, finalMarked);
            }
            steps.push({
                badge: `จับโกหกฆาตกร • ${liarStmt.icon} ${liarStmt.name}`,
                badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
                sourceText: `${liarStmt.name}: "${liarStmt.text}"`,
                bullets: [
                    `คำให้การนี้ขัดแย้งกับหลักฐานในตารางโดยตรง`,
                    `ตามกติกา "ฆาตกรโกหกเพียง 1 คน" จึงฟันธงได้ว่า ${liarStmt.icon} ${liarStmt.name} คือฆาตกร!`
                ],
                visualNodes: [
                    {
                        type: 'cross',
                        leftIcon: liarStmt.icon,
                        leftName: liarStmt.name,
                        relationLabel: 'ให้การเท็จ',
                        rightIcon: '🤥',
                        rightName: 'ฆาตกรตัวจริง'
                    },
                    {
                        type: 'check',
                        leftIcon: S[sol.suspectIndex].icon,
                        leftName: S[sol.suspectIndex].name,
                        relationLabel: 'ก่อเหตุที่',
                        rightIcon: L[sol.locationIndex].icon,
                        rightName: L[sol.locationIndex].name
                    }
                ],
                autoNotes: [`ตารางสมบูรณ์ครบทุกช่อง! ฆาตกรคือ ${S[sol.suspectIndex].name} ใช้ ${W[sol.weaponIndex].name} ที่ ${L[sol.locationIndex].name}`],
                snapshotWS: JSON.parse(JSON.stringify(simWS)),
                snapshotWL: JSON.parse(JSON.stringify(simWL)),
                snapshotLS: JSON.parse(JSON.stringify(simLS)),
                highlightCells: finalMarked
            });
        }
    } else {
        const finalMarked = [];
        for (let s = 0; s < N; s++) {
            setSimCell('WS', world.wm[s], s, 2, finalMarked);
            setSimCell('LS', world.lm[s], s, 2, finalMarked);
            setSimCell('WL', world.wm[s], world.lm[s], 2, finalMarked);
        }
        if (finalMarked.length > 0 && steps.length > 0) {
            const lastStep = steps[steps.length - 1];
            lastStep.snapshotWS = JSON.parse(JSON.stringify(simWS));
            lastStep.snapshotWL = JSON.parse(JSON.stringify(simWL));
            lastStep.snapshotLS = JSON.parse(JSON.stringify(simLS));
            lastStep.highlightCells = lastStep.highlightCells.concat(finalMarked);
        }
    }

    return steps;
}

function openSolutionModal() {
    if (!currentPuzzle) return;
    const modal = document.getElementById('solution-modal');
    const body = document.getElementById('solution-modal-body');
    const titleEl = document.getElementById('solution-modal-title');
    if (!modal || !body) return;

    const p = currentPuzzle;
    const sol = p.solution;
    const killer = p.suspects[sol.suspectIndex];
    const weapon = p.weapons[sol.weaponIndex];
    const scene = p.locations[sol.locationIndex];

    if (titleEl) {
        titleEl.textContent = `แฟ้มเฉลยคดี: ${p.title}`;
    }

    const world = resolveFullPuzzleWorld(p);
    const hasStatements = Array.isArray(p.statements) && p.statements.length === p.suspects.length;

    const sortedSteps = buildSortedWalkthroughSteps(p, world);
    currentSolutionWalkthroughSteps = sortedSteps;

    // 1. แผนภาพเชื่อมโยงคำตอบสุดท้าย 3 มิติ (Visual Solution Diagram)
    const visualTriangleHTML = `
        <div class="bg-slate-950/90 border border-amber-500/40 rounded-xl p-3 my-1">
            <div class="text-[11px] font-bold text-amber-300 text-center mb-2">🔗 แผนภาพเชื่อมโยงคำตอบสุดท้าย (3 มิติ)</div>
            <div class="grid grid-cols-1 sm:grid-cols-5 items-center gap-2 text-center">
                <div class="sm:col-span-1 bg-rose-950/70 border border-rose-500/60 rounded-xl p-2.5 shadow">
                    <div class="text-2xl mb-0.5">${killer.icon}</div>
                    <div class="text-[10px] text-rose-300 font-bold">ฆาตกร</div>
                    <div class="text-xs font-extrabold text-white truncate">${escapeHTML(killer.name)}</div>
                </div>
                <div class="text-amber-400 font-black text-xs flex flex-col items-center">
                    <span>ถืออาวุธ</span>
                    <span class="text-base leading-none">➔</span>
                </div>
                <div class="sm:col-span-1 bg-amber-950/70 border border-amber-500/60 rounded-xl p-2.5 shadow">
                    <div class="text-2xl mb-0.5">${weapon.icon}</div>
                    <div class="text-[10px] text-amber-300 font-bold">อาวุธสังหาร</div>
                    <div class="text-xs font-extrabold text-white truncate">${escapeHTML(weapon.name)}</div>
                </div>
                <div class="text-emerald-400 font-black text-xs flex flex-col items-center">
                    <span>อยู่ในห้อง</span>
                    <span class="text-base leading-none">➔</span>
                </div>
                <div class="sm:col-span-1 bg-emerald-950/70 border border-emerald-500/60 rounded-xl p-2.5 shadow">
                    <div class="text-2xl mb-0.5">${scene.icon}</div>
                    <div class="text-[10px] text-emerald-300 font-bold">จุดเกิดเหตุ</div>
                    <div class="text-xs font-extrabold text-white truncate">${escapeHTML(scene.name)}</div>
                </div>
            </div>
        </div>
    `;

    // 2. ขั้นตอนการวิเคราะห์แบบกระชับพร้อมภาพประกอบ
    const clueStepsHTML = sortedSteps.map((step, idx) => {
        const bulletsHTML = (step.bullets || []).map(b =>
            `<li class="flex items-start gap-1.5 text-xs text-slate-200 leading-snug">
                <span class="text-emerald-400 font-bold shrink-0">▸</span>
                <span>${escapeHTML(b)}</span>
            </li>`
        ).join('');

        const autoNotesHTML = (step.autoNotes && step.autoNotes.length > 0)
            ? `<div class="mt-2 bg-indigo-950/70 border border-indigo-500/40 rounded-lg px-2.5 py-1.5 text-[11px] text-indigo-200 space-y-0.5">
                <div class="font-bold text-indigo-300">⚡ ผลลัพธ์ต่อเนื่องอัตโนมัติ:</div>
                ${step.autoNotes.map(n => `<div class="pl-2">• ${escapeHTML(n)}</div>`).join('')}
               </div>`
            : '';

        return `
            <div class="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2 shadow-sm">
                <div class="flex flex-wrap items-center justify-between gap-1.5">
                    <div class="flex items-center space-x-2">
                        <span class="px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 font-extrabold text-[11px]">ขั้นที่ ${idx + 1}</span>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${step.badgeClass}">${escapeHTML(step.badge)}</span>
                    </div>
                </div>
                <div class="text-xs font-semibold text-amber-200 bg-slate-900/95 border-l-2 border-amber-400 px-2.5 py-1 rounded-r">
                    "${escapeHTML(step.sourceText)}"
                </div>
                <ul class="space-y-1 pl-0.5">
                    ${bulletsHTML}
                </ul>
                ${autoNotesHTML}
                ${renderStepVisualIllustration(p, step, idx)}
            </div>
        `;
    }).join('');

    // 3. สรุปความสัมพันธ์ทุกคน
    const peopleRowsHTML = p.suspects.map((s, sIdx) => {
        const isKiller = sIdx === sol.suspectIndex;
        const wObj = p.weapons[world.wm[sIdx]] || { icon: '❓', name: '-' };
        const lObj = p.locations[world.lm[sIdx]] || { icon: '❓', name: '-' };
        const stmtObj = hasStatements ? p.statements.find(st => st.suspectIndex === sIdx) : null;

        return `
            <div class="rounded-xl p-2.5 border ${isKiller ? 'bg-rose-950/50 border-rose-500/70' : 'bg-slate-950/80 border-slate-800'} flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div class="flex items-center space-x-2 min-w-0">
                    <span class="text-xl shrink-0">${s.icon}</span>
                    <div class="min-w-0">
                        <div class="flex items-center space-x-1.5 flex-wrap">
                            <span class="font-bold text-xs sm:text-sm ${isKiller ? 'text-rose-300' : 'text-white'}">${escapeHTML(s.name)}</span>
                            ${isKiller
                                ? `<span class="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">🚨 ฆาตกร</span>`
                                : `<span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">✅ ผู้บริสุทธิ์</span>`
                            }
                            ${stmtObj ? (isKiller
                                ? `<span class="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold">🤥 โกหก</span>`
                                : `<span class="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[10px] font-bold">💬 พูดจริง</span>`
                            ) : ''}
                        </div>
                        ${s.desc ? `<div class="text-[10px] text-slate-400 break-words">${escapeHTML(s.desc)}</div>` : ''}
                    </div>
                </div>
                <div class="flex flex-wrap items-center gap-1.5 text-[11px] shrink-0">
                    <span class="px-2 py-1 rounded-lg bg-amber-500/15 text-amber-200 border border-amber-500/30 font-semibold">
                        ${wObj.icon} ${escapeHTML(wObj.name)}
                    </span>
                    <span class="px-2 py-1 rounded-lg ${isKiller ? 'bg-rose-500/20 text-rose-200 border-rose-500/40' : 'bg-emerald-500/15 text-emerald-200 border-emerald-500/30'} border font-semibold">
                        ${lObj.icon} ${escapeHTML(lObj.name)}
                    </span>
                </div>
            </div>
        `;
    }).join('');

    let statementsAnalysisHTML = '';
    if (hasStatements) {
        const stmtItems = p.statements.map(st => {
            const isLiar = st.suspectIndex === sol.suspectIndex;
            return `
                <div class="rounded-lg p-2 border ${isLiar ? 'bg-rose-950/40 border-rose-500/60' : 'bg-emerald-950/30 border-emerald-500/40'} text-xs space-y-0.5">
                    <div class="flex items-center justify-between gap-1">
                        <span class="font-bold ${isLiar ? 'text-rose-300' : 'text-emerald-300'}">${st.icon} ${escapeHTML(st.name)}</span>
                        <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${isLiar ? 'bg-rose-600 text-white' : 'bg-emerald-600/80 text-white'}">
                            ${isLiar ? '❌ โกหก (ฆาตกร)' : '✅ พูดจริง'}
                        </span>
                    </div>
                    <div class="text-slate-200 italic">"${escapeHTML(st.text)}"</div>
                </div>
            `;
        }).join('');

        statementsAnalysisHTML = `
            <div class="bg-purple-950/30 border border-purple-500/40 rounded-xl p-3.5 space-y-2">
                <h4 class="font-bold text-purple-300 text-xs sm:text-sm flex items-center space-x-1.5">
                    <i data-lucide="message-square-warning" class="w-4 h-4"></i>
                    <span>3. สรุปการจับโกหกจากคำให้การ</span>
                </h4>
                <div class="space-y-1.5">${stmtItems}</div>
            </div>
        `;
    }

    body.innerHTML = `
        <div class="bg-gradient-to-r from-rose-950/80 via-slate-950 to-amber-950/60 border border-rose-500/60 rounded-xl p-3.5 sm:p-4 space-y-2.5 shadow-lg">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-bold uppercase tracking-wider text-rose-400">🎯 บทสรุปคำตอบที่ถูกต้อง</span>
                <button type="button" onclick="applySolutionToGrid(false)" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center space-x-1 shadow transition">
                    <i data-lucide="grid-2x2-check" class="w-3.5 h-3.5"></i>
                    <span>ลงเฉลยในตารางวิเคราะห์ทันที</span>
                </button>
            </div>
            ${visualTriangleHTML}
        </div>

        <div class="bg-slate-900/90 border border-slate-700 rounded-xl p-3.5 space-y-2">
            <h4 class="font-bold text-emerald-400 text-xs sm:text-sm flex items-center space-x-1.5">
                <i data-lucide="users" class="w-4 h-4"></i>
                <span>1. สรุปคู่ความสัมพันธ์ทั้งหมด (ใคร • อาวุธ • สถานที่)</span>
            </h4>
            <div class="space-y-1.5">${peopleRowsHTML}</div>
        </div>

        <div class="bg-slate-900/90 border border-slate-700 rounded-xl p-3.5 space-y-2.5">
            <h4 class="font-bold text-amber-400 text-xs sm:text-sm flex items-center space-x-1.5">
                <i data-lucide="list-checks" class="w-4 h-4"></i>
                <span>2. ขั้นตอนการไขปริศนาทีละข้อ (พร้อมภาพประกอบ)</span>
            </h4>
            <p class="text-[11px] text-slate-400">อธิบายกระชับตามลำดับตรรกะ พร้อมแผนภาพจับคู่/ตัดออก และตารางจำลองในแต่ละขั้น:</p>
            <div class="space-y-3">${clueStepsHTML}</div>
        </div>

        ${statementsAnalysisHTML}
    `;

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    refreshIcons();
}

function closeSolutionModal() {
    const modal = document.getElementById('solution-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function applySolutionToGrid(alsoFillDropdowns = false) {
    if (!currentPuzzle) return;
    const p = currentPuzzle;
    const N = p.suspects.length;
    const world = resolveFullPuzzleWorld(p);

    pushGridUndoSnapshot();

    const newWS = createEmptyMatrix(N);
    const newWL = createEmptyMatrix(N);
    const newLS = createEmptyMatrix(N);

    for (let s = 0; s < N; s++) {
        const trueW = world.wm[s];
        const trueL = world.lm[s];

        for (let w = 0; w < N; w++) {
            newWS[w][s] = (w === trueW) ? 2 : 1;
        }
        for (let l = 0; l < N; l++) {
            newLS[l][s] = (l === trueL) ? 2 : 1;
        }
        if (trueW >= 0 && trueL >= 0) {
            for (let l = 0; l < N; l++) {
                newWL[trueW][l] = (l === trueL) ? 2 : 1;
            }
        }
    }

    gridState = { WS: newWS, WL: newWL, LS: newLS };
    isTestInkMode = false;
    updateTestInkButtonUI();
    renderLogicGrid();

    if (alsoFillDropdowns) {
        const sol = p.solution;
        const sEl = document.getElementById('ans-suspect');
        const wEl = document.getElementById('ans-weapon');
        const lEl = document.getElementById('ans-location');
        if (sEl) sEl.value = String(sol.suspectIndex);
        if (wEl) wEl.value = String(sol.weaponIndex);
        if (lEl) lEl.value = String(sol.locationIndex);
    }

    saveCurrentCaseProgress();
    playSoundEffect('mark-check');
    closeSolutionModal();

    showToast(
        alsoFillDropdowns
            ? "นำคำตอบเฉลยเพิ่มเข้าในตาราง ✓/✗ และช่องสรุปผล 3 ข้อเรียบร้อยแล้ว!"
            : "นำคำตอบเฉลย ✓ และ ✗ เพิ่มเข้ามาในตารางวิเคราะห์เรียบร้อยแล้ว!",
        "success"
    );
}

function applyWalkthroughStepToGrid(stepIndex) {
    if (!currentPuzzle || !Array.isArray(currentSolutionWalkthroughSteps)) return;
    const step = currentSolutionWalkthroughSteps[stepIndex];
    if (!step) return;

    pushGridUndoSnapshot();
    gridState = {
        WS: JSON.parse(JSON.stringify(step.snapshotWS)),
        WL: JSON.parse(JSON.stringify(step.snapshotWL)),
        LS: JSON.parse(JSON.stringify(step.snapshotLS))
    };
    isTestInkMode = false;
    updateTestInkButtonUI();
    renderLogicGrid();
    saveCurrentCaseProgress();
    playSoundEffect('mark-check');
    closeSolutionModal();
    showToast(`นำผลวิเคราะห์ถึงขั้นที่ ${stepIndex + 1} เพิ่มเข้ามาในตารางแล้ว!`, "success");
}

function applySolutionToDropdowns() {
    applySolutionToGrid(true);
}

// ==================== DETAILED VISUAL HOW-TO-PLAY MODAL ====================
function openHowToPlayModal() {
    currentGuideTab = 0;
    const modal = document.getElementById('how-to-play-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    renderGuideTabContent();
}

function closeHowToPlayModal() {
    const modal = document.getElementById('how-to-play-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function navigateGuideTab(delta) {
    currentGuideTab = Math.max(0, Math.min(3, currentGuideTab + delta));
    renderGuideTabContent();
}

function switchGuideTab(tabIndex) {
    currentGuideTab = tabIndex;
    renderGuideTabContent();
}

function renderGuideTabContent() {
    for (let i = 0; i < 4; i++) {
        const btn = document.getElementById(`guide-tab-btn-${i}`);
        if (!btn) continue;
        if (i === currentGuideTab) {
            btn.className = "px-3 py-2 rounded-t-lg text-xs font-bold bg-amber-500 text-slate-950 transition whitespace-nowrap";
        } else {
            btn.className = "px-3 py-2 rounded-t-lg text-xs font-bold bg-slate-800 text-slate-300 hover:text-white transition whitespace-nowrap";
        }
    }

    const dotsContainer = document.getElementById('guide-step-dots');
    if (dotsContainer) {
        dotsContainer.innerHTML = [0, 1, 2, 3].map(i =>
            `<span class="w-2.5 h-2.5 rounded-full transition ${i === currentGuideTab ? 'bg-amber-400 scale-125' : 'bg-slate-700'}"></span>`
        ).join('');
    }

    const prevBtn = document.getElementById('guide-prev-btn');
    const nextBtn = document.getElementById('guide-next-btn');
    if (prevBtn) {
        prevBtn.disabled = currentGuideTab === 0;
        prevBtn.classList.toggle('opacity-40', currentGuideTab === 0);
    }
    if (nextBtn) {
        nextBtn.disabled = currentGuideTab === 3;
        nextBtn.classList.toggle('opacity-40', currentGuideTab === 3);
    }

    const body = document.getElementById('guide-modal-body');
    if (!body) return;

    if (currentGuideTab === 0) {
        body.innerHTML = `
            <div class="bg-amber-500/10 border border-amber-500/40 rounded-xl p-4 space-y-2">
                <h4 class="text-base font-bold text-amber-400 flex items-center space-x-2">
                    <span>🎯 กฎทองของเกมนักสืบตรรกะ (1 ต่อ 1 เสมอ!)</span>
                </h4>
                <p class="text-slate-200">
                    ในทุกคดีจะมี <strong>ผู้ต้องสงสัย</strong>, <strong>สถานที่</strong> และ <strong>อาวุธ</strong> จำนวนเท่ากัน (3×3, 4×4 หรือ 5×5) โดยมีความสัมพันธ์แบบ <strong>จับคู่ 1 ต่อ 1 พอดีเป๊ะ</strong>:
                </p>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    <div class="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
                        <div class="font-bold text-rose-400 text-xs">1. ทุกคนอยู่คนละสถานที่</div>
                        <div class="text-[11px] text-slate-400 mt-0.5">ไม่มีใครอยู่ห้องเดียวกัน และไม่มีห้องไหนว่างเปล่า</div>
                    </div>
                    <div class="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
                        <div class="font-bold text-amber-400 text-xs">2. ทุกคนถืออาวุธคนละ 1 ชิ้น</div>
                        <div class="text-[11px] text-slate-400 mt-0.5">ไม่มีใครถืออาวุธซ้ำกัน หรือมือเปล่า</div>
                    </div>
                    <div class="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
                        <div class="font-bold text-emerald-400 text-xs">3. คนในจุดเกิดเหตุ = ฆาตกร!</div>
                        <div class="text-[11px] text-slate-400 mt-0.5">ผู้ที่อยู่ใน "จุดเกิดเหตุ" คือฆาตกร และของที่เขาถือคืออาวุธสังหาร</div>
                    </div>
                </div>
            </div>

            <div class="space-y-2">
                <h4 class="font-bold text-white text-sm">🗺️ โครงสร้างหน้าจอ & วิธีปักหมุดการ์ด (Dossier Pinning)</h4>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                    <div class="bg-slate-800/80 border border-slate-700 rounded-xl p-3 space-y-1.5">
                        <div class="font-bold text-amber-300">คอลัมน์ซ้าย: บทนำคดี & การ์ดปักหมุด 📌</div>
                        <ul class="list-disc list-inside text-slate-300 space-y-1 text-[11px]">
                            <li><strong>แฟ้มบันทึกเหตุการณ์:</strong> แสดงเนื้อเรื่องเต็มทั้งหมดด้านบนโดยไม่มีแถบเลื่อนบัง</li>
                            <li><strong>คลิกที่การ์ดผู้ต้องสงสัย / สถานที่ / อาวุธ:</strong> เพื่อ <strong>ปักหมุด (📌 ปักหมุด)</strong> การ์ดที่กำลังเพ่งเล็งให้ไฮไลต์เด้งเด่นขึ้นมาในตำแหน่งเดิม! คลิกซ้ำเพื่อถอนหมุด</li>
                        </ul>
                    </div>
                    <div class="bg-slate-800/80 border border-slate-700 rounded-xl p-3 space-y-1.5">
                        <div class="font-bold text-sky-300">คอลัมน์กลาง: เบาะแส & ตารางวิเคราะห์</div>
                        <ul class="list-disc list-inside text-slate-300 space-y-1 text-[11px]">
                            <li><strong>คลิกข้อความเบาะแส:</strong> เพื่อขีดฆ่าเมื่อวิเคราะห์เบาะแสข้อนั้นเสร็จแล้ว</li>
                            <li><strong>ปุ่ม "เบาะแสเสริม (0/1)":</strong> กดเปิดคำใบ้พิเศษจากแฟ้มลับได้คดีละ 1 ครั้ง</li>
                            <li><strong>ตารางวิเคราะห์:</strong> จดบันทึกความสัมพันธ์ด้วย ✗, ✓ และ ?</li>
                        </ul>
                    </div>
                    <div class="bg-slate-800/80 border border-slate-700 rounded-xl p-3 space-y-1.5">
                        <div class="font-bold text-emerald-300">คอลัมน์ขวา: คู่ที่ติ๊ก ✓ & ส่งคำตอบ</div>
                        <ul class="list-disc list-inside text-slate-300 space-y-1 text-[11px]">
                            <li><strong>สรุปคู่ที่ติ๊ก ✓:</strong> อัปเดตคู่ที่จับได้ในตารางแบบเรียลไทม์</li>
                            <li><strong>ปุ่ม "ปิดคดีไม่ลง":</strong> เปิดแฟ้มเฉลยละเอียด พร้อมปุ่มส่งเฉลยลงตาราง ✓/✗</li>
                            <li><strong>ส่งคำตอบปิดคดี:</strong> เลือกฆาตกร อาวุธ และสถานที่ให้ครบ 3 ข้อ</li>
                        </ul>
                    </div>
                </div>
            </div>
        `;
    } else if (currentGuideTab === 1) {
        body.innerHTML = `
            <div class="space-y-3">
                <h4 class="font-bold text-amber-400 text-sm">🖱️ วิธีทำเครื่องหมายในตารางวิเคราะห์ (เมาส์ & มือถือ)</h4>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div class="bg-rose-950/40 border border-rose-500/40 rounded-xl p-3 text-center space-y-1">
                        <div class="w-9 h-9 mx-auto rounded-lg bg-rose-100 text-rose-600 font-bold text-lg flex items-center justify-center">✗</div>
                        <div class="font-bold text-rose-300 text-xs">คลิก / แตะ 1 ครั้ง</div>
                        <p class="text-[11px] text-slate-300">ทำเครื่องหมาย <strong>"ไม่ใช่" (✗)</strong> เมื่อเบาะแสบอกว่าคู่นี้ไม่เกี่ยวข้องกัน</p>
                    </div>
                    <div class="bg-emerald-950/40 border border-emerald-500/40 rounded-xl p-3 text-center space-y-1">
                        <div class="w-9 h-9 mx-auto rounded-lg bg-emerald-100 text-emerald-600 font-bold text-lg flex items-center justify-center">✓</div>
                        <div class="font-bold text-emerald-300 text-xs">คลิก / แตะ ครั้งที่ 2</div>
                        <p class="text-[11px] text-slate-300">ทำเครื่องหมาย <strong>"ใช่แน่นอน" (✓)</strong> เมื่อยืนยันว่าคู่นี้จับคู่กัน (แตะครั้งที่ 3 จะลบออก)</p>
                    </div>
                    <div class="bg-sky-950/40 border border-sky-500/40 rounded-xl p-3 text-center space-y-1">
                        <div class="w-9 h-9 mx-auto rounded-lg bg-sky-100 text-sky-600 font-bold text-lg flex items-center justify-center">?</div>
                        <div class="font-bold text-sky-300 text-xs">คลิกขวา / กดค้าง 0.4 วิ</div>
                        <p class="text-[11px] text-slate-300">ทำเครื่องหมาย <strong>"น่าสงสัย" (?)</strong> สำหรับตั้งสมมติฐานชั่วคราว</p>
                    </div>
                </div>

                <h4 class="font-bold text-white text-sm pt-1">🧰 คู่มือปุ่มเครื่องมือช่วยเล่นบนแถบตาราง & แถบด้านบน</h4>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div class="bg-slate-800/80 border border-slate-700 rounded-xl p-3 space-y-1">
                        <div class="font-bold text-indigo-300">☑️ ปุ่ม Auto-✗ (ตัดช่องที่เหลืออัตโนมัติ)</div>
                        <p class="text-[11px] text-slate-300">เมื่อเปิดใช้งาน ทันทีที่คุณติ๊ก <strong class="text-emerald-400">✓</strong> ในช่องใด ระบบจะเติม <strong class="text-rose-400">✗</strong> ลงในช่องว่างที่เหลือของแถวและคอลัมน์ในกลุ่มเดียวกันให้อัตโนมัติ ช่วยประหยัดเวลาได้มหาศาล!</p>
                    </div>
                    <div class="bg-slate-800/80 border border-slate-700 rounded-xl p-3 space-y-1">
                        <div class="font-bold text-amber-300">↩️ ปุ่มย้อนกลับ (Undo) & 🔄 ปุ่มล้างตาราง</div>
                        <p class="text-[11px] text-slate-300">ติ๊กพลาดหรือทดลองสมมติฐานผิด? กดปุ่มย้อนกลับเพื่อถอยหลังทีละก้าว หรือกด <strong>ล้าง</strong> เพื่อเริ่มต้นตารางใหม่ทั้งหมด</p>
                    </div>
                    <div class="bg-slate-800/80 border border-slate-700 rounded-xl p-3 space-y-1">
                        <div class="font-bold text-rose-300">🚨 ระบบตรวจจับข้อขัดแย้งอัตโนมัติ</div>
                        <p class="text-[11px] text-slate-300">หากคุณเผลอติ๊ก ✓ ซ้ำซ้อนเกิน 1 ช่องในแถวหรือคอลัมน์เดียวกัน แถบสีแดงแจ้งเตือนจะเด้งขึ้นมาเตือนทันที</p>
                    </div>
                    <div class="bg-slate-800/80 border border-slate-700 rounded-xl p-3 space-y-1">
                        <div class="font-bold text-sky-300">🔍 ค้นหาคดี, 🔀 สุ่มคดี, 🏆 ยศนักสืบ & 📤 แชร์</div>
                        <p class="text-[11px] text-slate-300">พิมพ์ค้นหาเลขคดีหรือชื่อตัวละครในช่องค้นหาด้านบน กด <strong>สุ่ม</strong> เพื่อเล่นคดีที่ยังไม่ผ่าน กดปุ่ม <strong>0 / 200</strong> เพื่อดูยศนักสืบ หรือกดปุ่ม <strong>แชร์</strong> เพื่อคัดลอกโจทย์คดีให้เพื่อนเล่น</p>
                    </div>
                </div>
            </div>
        `;
    } else if (currentGuideTab === 2) {
        body.innerHTML = `
            <div class="space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-xl p-3">
                    <div>
                        <h4 class="font-bold text-amber-400 text-sm">🕵️ จำลองการไขคดีจริงทีละขั้นตอน</h4>
                        <p class="text-[11px] text-slate-400">กดปุ่มขั้นตอนด้านขวาเพื่อดูวิธีลงสัญลักษณ์ในตารางจากเบาะแสจริง</p>
                    </div>
                    <div class="flex space-x-1.5">
                        <button type="button" onclick="setExampleStep(1)" id="ex-step-btn-1" class="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-500 text-slate-950">ขั้นที่ 1</button>
                        <button type="button" onclick="setExampleStep(2)" id="ex-step-btn-2" class="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-800 text-slate-300">ขั้นที่ 2</button>
                        <button type="button" onclick="setExampleStep(3)" id="ex-step-btn-3" class="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-800 text-slate-300">ขั้นที่ 3 (ปิดคดี)</button>
                    </div>
                </div>
                <div id="guide-example-dynamic-box"></div>
            </div>
        `;
        renderExampleStepContent();
    } else {
        body.innerHTML = `
            <div class="space-y-3">
                <div class="bg-purple-950/40 border border-purple-500/50 rounded-xl p-4 space-y-2">
                    <h4 class="text-sm sm:text-base font-bold text-purple-300 flex items-center space-x-2">
                        <span>🟣 กติกาพิเศษระดับ "ยากสุด" (คดีที่ 151 – 200: คำให้การลวง)</span>
                    </h4>
                    <p class="text-xs text-slate-200">
                        ในคดีที่ 151–200 จะมีกล่อง <strong>"คำให้การผู้ต้องสงสัย"</strong> เพิ่มขึ้นมา 5 ข้อ โดยมีกฎเหล็กคือ:
                    </p>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div class="bg-emerald-950/60 border border-emerald-500/40 rounded-lg p-2.5">
                            <span class="font-bold text-emerald-300">✅ ผู้บริสุทธิ์ทั้ง 4 คน:</span> พูดความจริงเสมอ 100%
                        </div>
                        <div class="bg-rose-950/60 border border-rose-500/40 rounded-lg p-2.5">
                            <span class="font-bold text-rose-300">❌ ฆาตกรตัวจริง 1 คน:</span> จะพูดโกหกเสมอ!
                        </div>
                    </div>
                    <div class="bg-slate-950/90 border border-purple-400/40 rounded-lg p-3 space-y-1 text-xs">
                        <div class="font-bold text-purple-300">🖊️ วิธีใช้ "หมึกทด (สีม่วง)" ในด่านคำให้การลวง:</div>
                        <p class="text-[11px] text-slate-300">
                            1. ลงข้อมูลจากเบาะแสหลักด้วย <strong>หมึกปกติ (สีดำ/แดง/เขียว)</strong> ก่อน<br>
                            2. กดปุ่ม <strong>"🖊️ หมึกทด (ม่วง)"</strong> บนแถบเครื่องมือตาราง เพื่อสมมติว่าคำให้การของคนใดคนหนึ่งเป็นจริง<br>
                            3. หากทดไปแล้วเกิดข้อขัดแย้ง แสดงว่าคนนั้นแหละคือ <strong>ฆาตกรที่กำลังโกหก!</strong> กดปุ่ม <strong>"ล้างสีม่วง"</strong> เพื่อลบเฉพาะรอยทดสีม่วงทิ้งได้ทันทีโดยไม่กระทบข้อมูลหลัก
                        </p>
                    </div>
                </div>

                <div class="bg-indigo-950/40 border border-indigo-500/40 rounded-xl p-4 space-y-2">
                    <h4 class="text-sm font-bold text-indigo-300 flex items-center space-x-2">
                        <span>✨ ระบบผู้ดูแล & สร้างคดีใหม่ด้วย AI (Admin Studio)</span>
                    </h4>
                    <p class="text-xs text-slate-300 leading-relaxed">
                        กดปุ่มไอคอน <strong>ฟันเฟือง (⚙️)</strong> ที่มุมขวาบน เพื่อเข้าสู่ <strong>Admin Studio</strong> ซึ่งคุณสามารถ:
                    </p>
                    <ul class="list-disc list-inside text-[11px] text-slate-300 space-y-1">
                        <li><strong>สร้างคดีด้วย AI (Gemini):</strong> ใส่ Gemini API Key ของคุณ เลือกระดับความยาก ธีมฉากหลัง หรือระบุตัวละคร/ฆาตกรเอง ให้ AI แต่งคดีพร้อมเฉลยให้เล่นได้ไม่จำกัด</li>
                        <li><strong>เพิ่ม / แก้ไข / Import / Export คดี:</strong> ปรับแต่งโจทย์หรือสำรองไฟล์ JSON เก็บไว้แชร์ต่อได้</li>
                    </ul>
                </div>
            </div>
        `;
    }
    refreshIcons();
}

function setExampleStep(step) {
    currentExampleStep = step;
    renderExampleStepContent();
}

function renderExampleStepContent() {
    for (let i = 1; i <= 3; i++) {
        const b = document.getElementById(`ex-step-btn-${i}`);
        if (!b) continue;
        b.className = i === currentExampleStep
            ? "px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-500 text-slate-950"
            : "px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-800 text-slate-300";
    }
    const box = document.getElementById('guide-example-dynamic-box');
    if (!box) return;

    if (currentExampleStep === 1) {
        box.innerHTML = `
            <div class="bg-slate-800/80 border border-slate-700 rounded-xl p-3.5 space-y-2.5">
                <div class="text-xs font-bold text-amber-300">เบาะแสที่ 1: "พ่อบ้านสมชาย อยู่ในสวนดอกไม้ และถือบัวรดน้ำ"</div>
                <p class="text-xs text-slate-300">เราติ๊ก <strong class="text-emerald-400">✓</strong> จับคู่ให้พ่อบ้านสมชายกับสวนดอกไม้และบัวรดน้ำ ระบบ Auto-✗ จะกากบาท <strong class="text-rose-400">✗</strong> ช่องอื่นของพ่อบ้านสมชาย สวนดอกไม้ และบัวรดน้ำออกทั้งหมด:</p>
                <div class="overflow-x-auto">
                    <table class="border-collapse bg-white text-slate-900 text-xs rounded overflow-hidden mx-auto">
                        <tr class="bg-slate-100"><th class="border p-1.5">ผู้ต้องสงสัย \\ สถานที่</th><th class="border p-1.5">ห้องครัว</th><th class="border p-1.5">ห้องรับแขก</th><th class="border p-1.5">สวนดอกไม้</th></tr>
                        <tr><th class="border p-1.5 bg-rose-50">เชฟต้นกล้า</th><td class="border p-1.5 text-center"></td><td class="border p-1.5 text-center"></td><td class="border p-1.5 text-center text-rose-600 font-bold">✗</td></tr>
                        <tr><th class="border p-1.5 bg-rose-50">คุณหนูเมษา</th><td class="border p-1.5 text-center"></td><td class="border p-1.5 text-center"></td><td class="border p-1.5 text-center text-rose-600 font-bold">✗</td></tr>
                        <tr><th class="border p-1.5 bg-rose-50">พ่อบ้านสมชาย</th><td class="border p-1.5 text-center text-rose-600 font-bold">✗</td><td class="border p-1.5 text-center text-rose-600 font-bold">✗</td><td class="border p-1.5 text-center bg-emerald-100 text-emerald-700 font-bold">✓</td></tr>
                    </table>
                </div>
            </div>
        `;
    } else if (currentExampleStep === 2) {
        box.innerHTML = `
            <div class="bg-slate-800/80 border border-slate-700 rounded-xl p-3.5 space-y-2.5">
                <div class="text-xs font-bold text-amber-300">เบาะแสที่ 2: "คุณหนูเมษา อยู่ในห้องรับแขก และถือกรรไกร"</div>
                <p class="text-xs text-slate-300">เมื่อติ๊ก <strong class="text-emerald-400">✓</strong> ให้คุณหนูเมษากับห้องรับแขก ช่องว่างสุดท้ายในแถวของ <strong>เชฟต้นกล้า</strong> จะเหลือเพียง <strong>ห้องครัว</strong> ช่องเดียวเท่านั้น!</p>
                <div class="overflow-x-auto">
                    <table class="border-collapse bg-white text-slate-900 text-xs rounded overflow-hidden mx-auto">
                        <tr class="bg-slate-100"><th class="border p-1.5">ผู้ต้องสงสัย \\ สถานที่</th><th class="border p-1.5">ห้องครัว</th><th class="border p-1.5">ห้องรับแขก</th><th class="border p-1.5">สวนดอกไม้</th></tr>
                        <tr><th class="border p-1.5 bg-rose-50">เชฟต้นกล้า</th><td class="border p-1.5 text-center bg-amber-100 text-amber-800 font-bold">เหลือช่องเดียว!</td><td class="border p-1.5 text-center text-rose-600 font-bold">✗</td><td class="border p-1.5 text-center text-rose-600 font-bold">✗</td></tr>
                        <tr><th class="border p-1.5 bg-rose-50">คุณหนูเมษา</th><td class="border p-1.5 text-center text-rose-600 font-bold">✗</td><td class="border p-1.5 text-center bg-emerald-100 text-emerald-700 font-bold">✓</td><td class="border p-1.5 text-center text-rose-600 font-bold">✗</td></tr>
                        <tr><th class="border p-1.5 bg-rose-50">พ่อบ้านสมชาย</th><td class="border p-1.5 text-center text-rose-600 font-bold">✗</td><td class="border p-1.5 text-center text-rose-600 font-bold">✗</td><td class="border p-1.5 text-center bg-emerald-100 text-emerald-700 font-bold">✓</td></tr>
                    </table>
                </div>
            </div>
        `;
    } else {
        box.innerHTML = `
            <div class="bg-emerald-950/50 border border-emerald-500/50 rounded-xl p-3.5 space-y-2">
                <div class="text-xs font-bold text-emerald-300">เบาะแสที่ 3: "จุดเกิดเหตุคือ ห้องครัว" → ปิดคดีสมบูรณ์!</div>
                <p class="text-xs text-slate-200 leading-relaxed">
                    1. จากตาราง ทำให้รู้ว่า <strong>เชฟต้นกล้า</strong> อยู่ใน <strong>ห้องครัว</strong> และถืออาวุธชิ้นสุดท้ายที่เหลือคือ <strong>ส้อมเงิน</strong><br>
                    2. เนื่องจากจุดเกิดเหตุคือ <strong>ห้องครัว</strong> จึงสรุปได้ทันทีว่า:<br>
                    • <strong>ฆาตกร:</strong> เชฟต้นกล้า • <strong>อาวุธ:</strong> ส้อมเงิน • <strong>สถานที่:</strong> ห้องครัว
                </p>
            </div>
        `;
    }
}

// ==================== DOSSIER TABS & IN-PLACE CARD PINNING (1x3 / 1x4 / 1x5) ====================
function switchDossierTab(tabName) {
    currentDossierTab = tabName;
    const tabs = ['suspects', 'locations', 'weapons'];
    const activeColors = {
        suspects: 'border-rose-600 text-rose-800 bg-white/90 font-bold',
        locations: 'border-emerald-600 text-emerald-800 bg-white/90 font-bold',
        weapons: 'border-amber-600 text-amber-800 bg-white/90 font-bold'
    };

    tabs.forEach(t => {
        const btn = document.getElementById(`tab-btn-${t}`);
        const list = document.getElementById(`${t}-list`);
        if (!btn || !list) return;

        if (t === tabName) {
            btn.className = `py-2 px-1 flex items-center justify-center space-x-1 border-b-2 transition ${activeColors[t]}`;
            list.classList.remove('hidden');
        } else {
            btn.className = 'py-2 px-1 flex items-center justify-center space-x-1 border-b-2 border-transparent text-slate-600 hover:text-slate-900 transition';
            list.classList.add('hidden');
        }
    });
}

function togglePinCard(category, itemId) {
    if (!pinnedCards[category]) return;
    if (pinnedCards[category].has(itemId)) {
        pinnedCards[category].delete(itemId);
        lastJustPinnedKey = null;
    } else {
        pinnedCards[category].add(itemId);
        lastJustPinnedKey = `${category}:${itemId}`;
        playSoundEffect('pin');
    }
    renderAllDossierCards();
    saveCurrentCaseProgress();
}

function renderAllDossierCards() {
    if (!currentPuzzle) return;

    const categories = [
        {
            key: 'suspects',
            items: currentPuzzle.suspects,
            ringColor: 'ring-rose-500 border-rose-500 bg-rose-100/95 shadow-lg shadow-rose-500/20',
            iconBoxClass: 'bg-rose-50 border-rose-200/80 text-rose-700',
            pinBadgeBg: 'bg-rose-600 text-white'
        },
        {
            key: 'locations',
            items: currentPuzzle.locations,
            ringColor: 'ring-emerald-500 border-emerald-500 bg-emerald-100/95 shadow-lg shadow-emerald-500/20',
            iconBoxClass: 'bg-emerald-50 border-emerald-200/80 text-emerald-700',
            pinBadgeBg: 'bg-emerald-600 text-white'
        },
        {
            key: 'weapons',
            items: currentPuzzle.weapons,
            ringColor: 'ring-amber-500 border-amber-500 bg-amber-100/95 shadow-lg shadow-amber-500/20',
            iconBoxClass: 'bg-amber-50 border-amber-200/80 text-amber-800',
            pinBadgeBg: 'bg-amber-600 text-white'
        }
    ];

    const gridColsMap = {
        3: 'grid-cols-3',
        4: 'grid-cols-4',
        5: 'grid-cols-5'
    };

    categories.forEach(cat => {
        const container = document.getElementById(`${cat.key}-list`);
        if (!container) return;

        const count = cat.items.length;
        const gridColsClass = gridColsMap[count] || 'grid-cols-3';

        const cardsHTML = cat.items.map((item) => {
            const isPinned = pinnedCards[cat.key].has(item.id);
            const isJustPinned = isPinned && lastJustPinnedKey === `${cat.key}:${item.id}`;

            const descParts = (item.desc || '')
                .split('•')
                .map(s => s.trim())
                .filter(Boolean);

            const activeStyle = isPinned
                ? `${cat.ringColor} ring-2 dossier-card-pinned ${isJustPinned ? 'dossier-card-just-pinned' : ''}`
                : 'bg-white hover:bg-amber-50/70 shadow-sm';

            const pinIndicator = isPinned
                ? `<span class="inline-flex items-center px-1 py-0.5 rounded text-[8.5px] sm:text-[9px] font-bold ${cat.pinBadgeBg} shrink-0 shadow-xs leading-none">📌<span class="hidden xl:inline ml-0.5">ปักหมุด</span></span>`
                : `<span class="text-[9px] sm:text-[10px] text-slate-400 opacity-50 group-hover:opacity-100 shrink-0 transition leading-none" aria-hidden="true">📌</span>`;

            const attributesHTML = descParts.length > 0
                ? `<div class="flex flex-col gap-0.5 mt-1.5 pt-1 border-t border-slate-200/75">
                    ${descParts.map(attr => `<span class="block px-1 py-0.5 rounded bg-slate-100/95 border border-slate-200/85 text-[8.5px] sm:text-[9.5px] text-slate-700 font-medium leading-tight break-words">${escapeHTML(attr)}</span>`).join('')}
                   </div>`
                : '';

            const fullTooltip = `${item.name}${item.desc ? ' — ' + item.desc : ''} (คลิกเพื่อ${isPinned ? 'ถอนหมุด' : 'ปักหมุด'})`;

            return `
                <div onclick="togglePinCard('${cat.key}', '${escapeAttr(item.id)}')"
                     title="${escapeAttr(fullTooltip)}"
                     class="dossier-item group relative cursor-pointer ${activeStyle} p-1.5 sm:p-2 rounded-xl flex flex-col justify-between min-w-0 h-full">
                    <div>
                        <div class="flex items-center justify-between gap-1">
                            <div class="w-6 h-6 sm:w-7 sm:h-7 rounded-lg border ${cat.iconBoxClass} flex items-center justify-center text-sm sm:text-base leading-none shrink-0">
                                ${item.icon || '❓'}
                            </div>
                            ${pinIndicator}
                        </div>
                        <div class="font-bold text-slate-900 text-[10px] sm:text-[11px] xl:text-xs leading-tight break-words mt-1.5">${escapeHTML(item.name)}</div>
                    </div>
                    ${attributesHTML}
                </div>
            `;
        }).join('');

        container.innerHTML = `<div class="grid ${gridColsClass} gap-1.5 sm:gap-2 items-stretch">${cardsHTML}</div>`;
    });

    lastJustPinnedKey = null;
}

// ==================== NAVIGATION & ADMIN AUTHENTICATION ====================
function requestAdminAccess() {
    if (isAdminAuthenticated) {
        switchMode('admin');
        return;
    }
    const modal = document.getElementById('admin-auth-modal');
    const input = document.getElementById('admin-pass-input');
    const err = document.getElementById('admin-auth-error');
    err.classList.add('hidden');
    input.value = '';
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    setTimeout(() => input.focus(), 50);
    refreshIcons();
}

function closeAdminAuthModal() {
    const modal = document.getElementById('admin-auth-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

async function verifyAdminPassword(e) {
    e.preventDefault();
    const inputVal = document.getElementById('admin-pass-input').value.trim();
    const isValid = await _verifySecretKey(inputVal);
    if (isValid) {
        isAdminAuthenticated = true;
        closeAdminAuthModal();
        switchMode('admin');
        showToast("เข้าสู่ระบบผู้ดูแลสำเร็จ", "success");
    } else {
        const err = document.getElementById('admin-auth-error');
        err.classList.remove('hidden');
        document.getElementById('admin-pass-input').value = '';
        document.getElementById('admin-pass-input').focus();
    }
}

function switchMode(mode) {
    const viewPlay = document.getElementById('view-play');
    const viewAdmin = document.getElementById('view-admin');
    const btnPlay = document.getElementById('btn-mode-play');
    const headerControls = document.getElementById('header-case-controls');

    if (mode === 'play') {
        viewPlay.classList.remove('hidden');
        viewAdmin.classList.add('hidden');
        viewAdmin.classList.remove('flex');
        btnPlay.classList.add('hidden');
        btnPlay.classList.remove('flex');
        headerControls.classList.remove('hidden');
        headerControls.classList.add('flex');
        populatePuzzleSelector();
        if (currentPuzzle && puzzles.some(p => p.id === currentPuzzle.id)) {
            document.getElementById('puzzle-selector').value = currentPuzzle.id;
            loadPuzzle(currentPuzzle.id);
        } else if (puzzles.length > 0) {
            loadPuzzle(puzzles[0].id);
        }
    } else {
        if (!isAdminAuthenticated) {
            requestAdminAccess();
            return;
        }
        viewPlay.classList.add('hidden');
        viewAdmin.classList.remove('hidden');
        viewAdmin.classList.add('flex');
        btnPlay.classList.remove('hidden');
        btnPlay.classList.add('flex');
        headerControls.classList.add('hidden');
        headerControls.classList.remove('flex');
        renderAdminPuzzleList();
    }
    refreshIcons();
}

// ==================== PLAYER VIEW, SEARCH POPOVER & CASE FILTERING ====================
function getCaseSearchMatchDetails(p, rawQuery) {
    const q = (rawQuery || '').trim().toLowerCase();
    if (!q) return { matched: true, matchReason: '' };

    const numericOnly = q.replace(/^#/, '');
    const isPureNumber = /^\d+$/.test(numericOnly);
    const caseNumMatch = (p.title || '').match(/^(\d+)\./);
    const caseNumStr = caseNumMatch ? caseNumMatch[1] : '';

    if (isPureNumber && caseNumStr === numericOnly) {
        return { matched: true, matchReason: `ตรงกับหมายเลขคดี #${caseNumStr}`, priority: 1 };
    }

    if ((p.title || '').toLowerCase().includes(q)) {
        return { matched: true, matchReason: 'ตรงกับชื่อคดี', priority: 2 };
    }

    const matchedSuspect = (p.suspects || []).find(s => (s.name || '').toLowerCase().includes(q));
    if (matchedSuspect) {
        return { matched: true, matchReason: `ผู้ต้องสงสัย: ${matchedSuspect.icon || '🕵️'} ${matchedSuspect.name}`, priority: 3 };
    }

    const matchedLocation = (p.locations || []).find(l => (l.name || '').toLowerCase().includes(q));
    if (matchedLocation) {
        return { matched: true, matchReason: `สถานที่: ${matchedLocation.icon || '📍'} ${matchedLocation.name}`, priority: 4 };
    }

    const matchedWeapon = (p.weapons || []).find(w => (w.name || '').toLowerCase().includes(q));
    if (matchedWeapon) {
        return { matched: true, matchReason: `อาวุธ: ${matchedWeapon.icon || '🗡️'} ${matchedWeapon.name}`, priority: 5 };
    }

    if ((p.story || '').toLowerCase().includes(q)) {
        return { matched: true, matchReason: 'พบคำค้นในเนื้อเรื่องคดี', priority: 6 };
    }

    if ((p.clues || []).some(c => (c || '').toLowerCase().includes(q))) {
        return { matched: true, matchReason: 'พบคำค้นในเบาะแส', priority: 7 };
    }

    if ((p.statements || []).some(st => (st.text || '').toLowerCase().includes(q) || (st.name || '').toLowerCase().includes(q))) {
        return { matched: true, matchReason: 'พบคำค้นในคำให้การ', priority: 8 };
    }

    return { matched: false, matchReason: '' };
}

function openCaseSearchDropdown() {
    const searchVal = (document.getElementById('case-search-input')?.value || '').trim();
    if (searchVal.length > 0) {
        renderCaseSearchPopover();
    }
}

function closeCaseSearchDropdown() {
    const pop = document.getElementById('case-search-results-popover');
    if (pop) pop.classList.add('hidden');
}

function renderCaseSearchPopover() {
    const input = document.getElementById('case-search-input');
    const pop = document.getElementById('case-search-results-popover');
    const listEl = document.getElementById('case-search-results-list');
    const headerEl = document.getElementById('case-search-results-header');
    if (!input || !pop || !listEl) return;

    const rawQ = input.value.trim();
    if (!rawQ) {
        closeCaseSearchDropdown();
        return;
    }

    const matches = [];
    puzzles.forEach(p => {
        const res = getCaseSearchMatchDetails(p, rawQ);
        if (res.matched) {
            matches.push({ puzzle: p, reason: res.matchReason, priority: res.priority || 9 });
        }
    });

    matches.sort((a, b) => a.priority - b.priority);

    if (headerEl) {
        headerEl.innerHTML = `
            <span>พบ ${matches.length} คดีสำหรับ "${escapeHTML(rawQ)}"</span>
            <button type="button" onclick="closeCaseSearchDropdown()" class="text-slate-400 hover:text-white text-[10px] underline">ปิด</button>
        `;
    }

    if (matches.length === 0) {
        listEl.innerHTML = `
            <div class="p-4 text-center text-xs text-slate-400 space-y-1">
                <div>ไม่พบคดีที่ตรงกับ "<span class="text-amber-300 font-semibold">${escapeHTML(rawQ)}</span>"</div>
                <div class="text-[11px] text-slate-500">ลองค้นหาด้วยเลขคดี (เช่น 1, 51, 151), ชื่อฉาก หรือชื่อตัวละคร</div>
            </div>
        `;
    } else {
        const shown = matches.slice(0, 40);
        listEl.innerHTML = shown.map(({ puzzle, reason }) => {
            const meta = getDifficultyMeta(puzzle.difficulty);
            const isSolved = solvedCases.has(puzzle.id);
            const isActive = currentPuzzle && currentPuzzle.id === puzzle.id;
            return `
                <button type="button" onclick="selectCaseFromSearch('${escapeAttr(puzzle.id)}')"
                    class="w-full text-left px-3 py-2 hover:bg-slate-800/90 transition flex items-start justify-between gap-2 ${isActive ? 'bg-amber-500/15' : ''}">
                    <div class="min-w-0 flex-1">
                        <div class="text-xs font-bold text-white truncate flex items-center gap-1.5">
                            <span>${meta.shortIcon}</span>
                            <span class="truncate">${escapeHTML(puzzle.title)}</span>
                        </div>
                        <div class="text-[11px] text-amber-300/90 truncate mt-0.5">${escapeHTML(reason)}</div>
                    </div>
                    <span class="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded ${isSolved ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}">
                        ${isSolved ? '✅ ผ่านแล้ว' : 'ยังไม่ผ่าน'}
                    </span>
                </button>
            `;
        }).join('');
    }

    pop.classList.remove('hidden');
}

function handleCaseSearchInput() {
    const input = document.getElementById('case-search-input');
    const clearBtn = document.getElementById('btn-clear-case-search');
    const val = input ? input.value : '';
    if (clearBtn) {
        if (val.trim().length > 0) {
            clearBtn.classList.remove('hidden');
        } else {
            clearBtn.classList.add('hidden');
        }
    }
    populatePuzzleSelector();
    renderCaseSearchPopover();
}

function handleCaseSearchKeydown(event) {
    if (event.key === 'Enter') {
        event.preventDefault();
        const rawQ = (document.getElementById('case-search-input')?.value || '').trim();
        if (!rawQ) return;
        const matches = puzzles
            .map(p => ({ p, res: getCaseSearchMatchDetails(p, rawQ) }))
            .filter(x => x.res.matched)
            .sort((a, b) => (a.res.priority || 9) - (b.res.priority || 9));
        if (matches.length > 0) {
            selectCaseFromSearch(matches[0].p.id);
        }
    } else if (event.key === 'Escape') {
        closeCaseSearchDropdown();
    }
}

function selectCaseFromSearch(caseId) {
    const diffFilter = document.getElementById('case-filter-difficulty');
    const statusFilter = document.getElementById('case-filter-status');
    if (diffFilter) diffFilter.value = 'all';
    if (statusFilter) statusFilter.value = 'all';

    closeCaseSearchDropdown();
    populatePuzzleSelector();

    const selector = document.getElementById('puzzle-selector');
    if (selector) {
        selector.value = caseId;
    }
    loadPuzzle(caseId);
    const chosen = puzzles.find(p => p.id === caseId);
    if (chosen) {
        showToast(`เปิดแฟ้มคดี: ${chosen.title}`, "info");
    }
}

function clearCaseSearch() {
    const input = document.getElementById('case-search-input');
    const clearBtn = document.getElementById('btn-clear-case-search');
    if (input) input.value = '';
    if (clearBtn) clearBtn.classList.add('hidden');
    closeCaseSearchDropdown();
    populatePuzzleSelector();
    if (input) input.focus();
}

function populatePuzzleSelector() {
    const selector = document.getElementById('puzzle-selector');
    const diffFilter = document.getElementById('case-filter-difficulty')?.value || 'all';
    const statusFilter = document.getElementById('case-filter-status')?.value || 'all';
    const searchQuery = (document.getElementById('case-search-input')?.value || '').trim();
    const previousVal = selector.value;

    selector.innerHTML = '';

    const filtered = puzzles.filter(p => {
        const pDiff = p.difficulty || 'easy';
        const isSolved = solvedCases.has(p.id);
        if (diffFilter !== 'all' && pDiff !== diffFilter) return false;
        if (statusFilter === 'solved' && !isSolved) return false;
        if (statusFilter === 'unsolved' && isSolved) return false;
        if (searchQuery && !getCaseSearchMatchDetails(p, searchQuery).matched) return false;
        return true;
    });

    if (filtered.length === 0) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = '-- ไม่พบคดีที่ตรงกับตัวกรอง --';
        selector.appendChild(opt);
        return;
    }

    filtered.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p.id;
        const meta = getDifficultyMeta(p.difficulty);
        const isSolved = solvedCases.has(p.id);
        opt.textContent = `${meta.shortIcon} ${isSolved ? '✅ ' : ''}${p.title}`;
        selector.appendChild(opt);
    });

    if (filtered.some(p => p.id === previousVal)) {
        selector.value = previousVal;
    } else if (filtered.length > 0) {
        selector.value = filtered[0].id;
    }
}

function filterCaseDropdown() {
    populatePuzzleSelector();
    const selector = document.getElementById('puzzle-selector');
    if (selector.value) {
        loadPuzzle(selector.value);
    }
}

function navigateCase(delta) {
    const selector = document.getElementById('puzzle-selector');
    if (!selector || selector.options.length === 0) return;
    const currentIdx = selector.selectedIndex;
    const nextIdx = currentIdx + delta;
    if (nextIdx >= 0 && nextIdx < selector.options.length) {
        selector.selectedIndex = nextIdx;
        loadPuzzle(selector.value);
    } else {
        showToast(delta > 0 ? "นี่คือคดีสุดท้ายในรายการที่เลือกแล้ว" : "นี่คือคดีแรกในรายการที่เลือกแล้ว", "info");
    }
}

function pickRandomUnsolved() {
    const unsolved = puzzles.filter(p => !solvedCases.has(p.id));
    const pool = unsolved.length > 0 ? unsolved : puzzles;
    if (pool.length === 0) return;

    const randomPuzzle = pool[Math.floor(Math.random() * pool.length)];
    document.getElementById('case-filter-difficulty').value = 'all';
    document.getElementById('case-filter-status').value = 'all';
    const searchInput = document.getElementById('case-search-input');
    const clearBtn = document.getElementById('btn-clear-case-search');
    if (searchInput) searchInput.value = '';
    if (clearBtn) clearBtn.classList.add('hidden');
    closeCaseSearchDropdown();

    populatePuzzleSelector();
    document.getElementById('puzzle-selector').value = randomPuzzle.id;
    loadPuzzle(randomPuzzle.id);
    showToast(`สุ่มเปิดแฟ้มคดี: ${randomPuzzle.title}`, "info");
}

function loadSelectedPuzzle() {
    const id = document.getElementById('puzzle-selector').value;
    if (id) loadPuzzle(id);
}

// ==================== WITNESS STATEMENT MARKING ====================
function applyStatementCardVisual(li, state) {
    li.dataset.state = String(state);
    const badgeEl = li.querySelector('.stmt-badge');
    const textEl = li.querySelector('.stmt-text');

    li.className = "statement-card cursor-pointer rounded-lg p-2 border transition select-none flex flex-col gap-1";
    if (state === 1) {
        li.classList.add('bg-emerald-100/90', 'border-emerald-400', 'text-emerald-950');
        if (badgeEl) {
            badgeEl.className = "stmt-badge px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white shrink-0";
            badgeEl.textContent = "✅ พูดจริง";
        }
        if (textEl) textEl.classList.remove('line-through', 'opacity-70');
    } else if (state === 2) {
        li.classList.add('bg-rose-100/90', 'border-rose-400', 'text-rose-950');
        if (badgeEl) {
            badgeEl.className = "stmt-badge px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-600 text-white shrink-0";
            badgeEl.textContent = "❌ โกหก (ฆาตกร!)";
        }
        if (textEl) textEl.classList.add('line-through', 'opacity-75');
    } else if (state === 3) {
        li.classList.add('bg-sky-100/95', 'border-sky-400', 'text-sky-950');
        if (badgeEl) {
            badgeEl.className = "stmt-badge px-1.5 py-0.5 rounded text-[10px] font-bold bg-sky-600 text-white shrink-0";
            badgeEl.textContent = "❓ สงสัย (?)";
        }
        if (textEl) textEl.classList.remove('line-through', 'opacity-70');
    } else {
        li.classList.add('bg-white', 'border-purple-200', 'hover:border-purple-400', 'text-slate-800');
        if (badgeEl) {
            badgeEl.className = "stmt-badge px-1.5 py-0.5 rounded text-[10px] font-semibold bg-purple-100 text-purple-800 shrink-0";
            badgeEl.textContent = "รอตรวจสอบ";
        }
        if (textEl) textEl.classList.remove('line-through', 'opacity-70');
    }
}

function toggleStatementState(li) {
    const curr = parseInt(li.dataset.state || '0', 10);
    let next = 0;
    if (curr === 0) next = 1;
    else if (curr === 1) next = 2;
    else next = 0;

    if (next === 1) playSoundEffect('mark-check');
    else if (next === 2) playSoundEffect('mark-x');

    applyStatementCardVisual(li, next);
    saveCurrentCaseProgress();
}

function toggleStatementSuspectState(li) {
    const curr = parseInt(li.dataset.state || '0', 10);
    const next = (curr === 3) ? 0 : 3;
    if (next === 3) playSoundEffect('mark-maybe');
    applyStatementCardVisual(li, next);
    saveCurrentCaseProgress();
}

// ==================== LOAD PUZZLE INTO WORKSPACE ====================
function loadPuzzle(puzzleId) {
    const found = puzzles.find(p => p.id === puzzleId);
    if (!found) return;

    currentPuzzle = found;
    localStorage.setItem(LAST_CASE_STORAGE_KEY, puzzleId);

    const N = currentPuzzle.suspects.length;
    const saved = savedProgressMap[puzzleId];

    pinnedCards = {
        suspects: new Set(saved?.pinnedCards?.suspects || []),
        locations: new Set(saved?.pinnedCards?.locations || []),
        weapons: new Set(saved?.pinnedCards?.weapons || [])
    };
    lastJustPinnedKey = null;

    if (saved && saved.grid && saved.grid.WS && saved.grid.WS.length === N) {
        gridState = JSON.parse(JSON.stringify(saved.grid));
        revealedHintsCount = saved.revealedHints || 0;
    } else {
        gridState = {
            WS: createEmptyMatrix(N),
            WL: createEmptyMatrix(N),
            LS: createEmptyMatrix(N)
        };
        revealedHintsCount = 0;
    }
    gridUndoStack = [];
    isTestInkMode = false;
    updateUndoButtonState();
    updateTestInkButtonUI();

    const resultBanner = document.getElementById('result-banner');
    resultBanner.classList.add('hidden');
    resultBanner.innerHTML = '';
    lastConflictSignature = "";
    lastGridAction = null;
    closeGridInspector();

    document.getElementById('case-title').textContent = currentPuzzle.title;
    const storyTextEl = document.getElementById('case-story-text');
    if (storyTextEl) {
        storyTextEl.textContent = currentPuzzle.story || 'เกิดเหตุคดีปริศนาขึ้นอย่างเงียบเชียบ ผู้ต้องสงสัยทุกคนต่างมีแรงจูงใจและอยู่ในที่เกิดเหตุ จงใช้เบาะแสและตรรกะเพื่อเปิดโปงความจริง!';
    }

    const diffMeta = getDifficultyMeta(currentPuzzle.difficulty);
    const diffBadge = document.getElementById('case-difficulty-badge');
    diffBadge.textContent = diffMeta.label;
    diffBadge.className = `px-2 py-0.5 rounded-full text-[10px] font-bold ${diffMeta.badgeClass}`;

    const stepTierBadge = document.getElementById('case-step-tier-badge');
    if (stepTierBadge) {
        const tierVal = currentPuzzle.stepTier || 1;
        stepTierBadge.textContent = `ระดับความซับซ้อน ${tierVal}/10`;
    }

    document.getElementById('case-grid-size-label').textContent = `ผู้ต้องสงสัย ${N} • สถานที่ ${N} • อาวุธ ${N}`;

    updateStatusBadge(solvedCases.has(currentPuzzle.id));

    document.getElementById('count-suspects').textContent = N;
    document.getElementById('count-locations').textContent = N;
    document.getElementById('count-weapons').textContent = N;
    const deskS = document.getElementById('desk-count-suspects');
    const deskL = document.getElementById('desk-count-locations');
    const deskW = document.getElementById('desk-count-weapons');
    if (deskS) deskS.textContent = N;
    if (deskL) deskL.textContent = N;
    if (deskW) deskW.textContent = N;

    renderAllDossierCards();
    switchDossierTab(currentDossierTab);

    // Clues List
    const cluesUl = document.getElementById('clues-list');
    cluesUl.innerHTML = '';
    const savedStruck = saved?.struckClues || [];
    currentPuzzle.clues.forEach((clueText, idx) => {
        const isStruck = Boolean(savedStruck[idx]);
        const li = document.createElement('li');
        li.className = "flex items-start space-x-2 p-2 rounded-lg bg-white/80 hover:bg-white border border-amber-200/80 cursor-pointer transition select-none";
        li.onclick = function() {
            const textSpan = this.querySelector('.clue-text');
            textSpan.classList.toggle('line-through');
            textSpan.classList.toggle('text-slate-400');
            saveCurrentCaseProgress();
        };
        li.innerHTML = `
            <span class="bg-amber-800 text-amber-50 text-[10px] font-bold px-1.5 py-0.5 rounded mt-0.5 shrink-0">${idx + 1}</span>
            <span class="clue-text leading-snug ${isStruck ? 'line-through text-slate-400' : ''}">${escapeHTML(clueText)}</span>
        `;
        cluesUl.appendChild(li);
    });

    // Witness Statements (Extreme Mode)
    const stmtBox = document.getElementById('statements-display-box');
    const stmtUl = document.getElementById('statements-list');
    const testInkToolbar = document.getElementById('test-ink-toolbar');
    stmtUl.innerHTML = '';
    if (Array.isArray(currentPuzzle.statements) && currentPuzzle.statements.length > 0) {
        stmtBox.classList.remove('hidden');
        if (testInkToolbar) {
            testInkToolbar.classList.remove('hidden');
            testInkToolbar.classList.add('flex');
        }
        const savedStmtStates = saved?.statementStates || [];
        currentPuzzle.statements.forEach((st, idx) => {
            const li = document.createElement('li');
            li.innerHTML = `
                <div class="flex items-center justify-between gap-1.5">
                    <span class="font-bold text-xs flex items-center space-x-1">
                        <span>${st.icon || '🗣️'}</span>
                        <span>${escapeHTML(st.name)}</span>
                    </span>
                    <span class="stmt-badge">รอตรวจสอบ</span>
                </div>
                <div class="stmt-text text-xs leading-snug pl-5 italic">${escapeHTML(st.text)}</div>
            `;
            const HOLD_MS = 420;
            const HOLD_MOVE_TOL = 12;
            let holdTimer = null;
            let holdFired = false;
            let suppressClickUntil = 0;
            let lastPointerType = 'mouse';
            let holdStartX = 0;
            let holdStartY = 0;

            const clearHoldTimer = () => {
                if (holdTimer) {
                    clearTimeout(holdTimer);
                    holdTimer = null;
                }
            };

            const fireHold = () => {
                holdTimer = null;
                if (holdFired) return;
                holdFired = true;
                suppressClickUntil = Date.now() + 1000;
                if (navigator.vibrate) { try { navigator.vibrate(15); } catch (_) {} }
                toggleStatementSuspectState(li);
            };

            const endPress = () => {
                clearHoldTimer();
                if (holdFired) {
                    suppressClickUntil = Date.now() + 450;
                    holdFired = false;
                }
            };

            li.addEventListener('pointerdown', (e) => {
                lastPointerType = e.pointerType || 'mouse';
                holdFired = false;
                clearHoldTimer();
                if (lastPointerType === 'mouse') return;
                if (e.isPrimary === false) return;
                holdStartX = e.clientX;
                holdStartY = e.clientY;
                holdTimer = setTimeout(fireHold, HOLD_MS);
            });

            li.addEventListener('pointermove', (e) => {
                if (!holdTimer) return;
                if (Math.abs(e.clientX - holdStartX) > HOLD_MOVE_TOL || Math.abs(e.clientY - holdStartY) > HOLD_MOVE_TOL) {
                    clearHoldTimer();
                }
            });

            li.addEventListener('pointerup', endPress);
            li.addEventListener('pointercancel', endPress);
            li.addEventListener('pointerleave', (e) => {
                if (e.pointerType !== 'mouse' && !holdFired) clearHoldTimer();
            });

            li.addEventListener('click', (e) => {
                if (Date.now() < suppressClickUntil) {
                    e.preventDefault();
                    return;
                }
                toggleStatementState(li);
            });

            li.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                if (lastPointerType === 'mouse') {
                    toggleStatementSuspectState(li);
                }
            });

            applyStatementCardVisual(li, savedStmtStates[idx] || 0);
            stmtUl.appendChild(li);
        });
    } else {
        stmtBox.classList.add('hidden');
        if (testInkToolbar) {
            testInkToolbar.classList.add('hidden');
            testInkToolbar.classList.remove('flex');
        }
    }

    // Hints
    const totalHints = (currentPuzzle.hints || []).length;
    const hintBtn = document.getElementById('btn-request-hint');
    const hintBox = document.getElementById('hints-display-box');
    const hintsUl = document.getElementById('revealed-hints-list');
    hintsUl.innerHTML = '';

    if (revealedHintsCount > 0 && totalHints > 0) {
        hintBox.classList.remove('hidden');
        for (let i = 0; i < Math.min(revealedHintsCount, totalHints); i++) {
            const li = document.createElement('li');
            li.className = "flex items-start space-x-1.5";
            li.innerHTML = `<span class="text-amber-600 font-bold">•</span><span>${escapeHTML(currentPuzzle.hints[i])}</span>`;
            hintsUl.appendChild(li);
        }
    } else {
        hintBox.classList.add('hidden');
    }

    if (revealedHintsCount >= totalHints || totalHints === 0) {
        document.getElementById('hint-btn-label').textContent = totalHints === 0 ? 'ไม่มีเบาะแสเสริม' : `เปิดครบแล้ว (${totalHints}/${totalHints})`;
        hintBtn.disabled = true;
        hintBtn.classList.add('opacity-50', 'cursor-not-allowed');
    } else {
        document.getElementById('hint-btn-label').textContent = `เบาะแสเสริม (${revealedHintsCount}/${totalHints})`;
        hintBtn.disabled = false;
        hintBtn.classList.remove('opacity-50', 'cursor-not-allowed');
    }

    populateAnswerDropdowns(saved?.answers);
    renderLogicGrid();
    refreshIcons();
}

function updateStatusBadge(isSolved) {
    const badge = document.getElementById('puzzle-status-badge');
    if (isSolved) {
        badge.textContent = "✅ ปิดคดีสำเร็จ";
        badge.className = "px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold shrink-0 shadow-sm";
    } else {
        badge.textContent = "กำลังสืบสวน";
        badge.className = "px-2 py-0.5 rounded bg-slate-800 text-slate-200 text-[10px] font-semibold shrink-0";
    }
}

function populateAnswerDropdowns(savedAnswers) {
    const sSel = document.getElementById('ans-suspect');
    const wSel = document.getElementById('ans-weapon');
    const lSel = document.getElementById('ans-location');

    sSel.innerHTML = '<option value="">-- เลือกฆาตกร --</option>';
    wSel.innerHTML = '<option value="">-- เลือกอาวุธ --</option>';
    lSel.innerHTML = '<option value="">-- เลือกสถานที่เกิดเหตุ --</option>';

    currentPuzzle.suspects.forEach((s, idx) => {
        sSel.innerHTML += `<option value="${idx}">${s.icon} ${escapeHTML(s.name)}</option>`;
    });
    currentPuzzle.weapons.forEach((w, idx) => {
        wSel.innerHTML += `<option value="${idx}">${w.icon} ${escapeHTML(w.name)}</option>`;
    });
    currentPuzzle.locations.forEach((l, idx) => {
        lSel.innerHTML += `<option value="${idx}">${l.icon} ${escapeHTML(l.name)}</option>`;
    });

    if (savedAnswers) {
        if (savedAnswers.suspect !== undefined) sSel.value = savedAnswers.suspect;
        if (savedAnswers.weapon !== undefined) wSel.value = savedAnswers.weapon;
        if (savedAnswers.location !== undefined) lSel.value = savedAnswers.location;
    }

    updateLiveAccusationSummary();
}

function updateLiveAccusationSummary() {
    const summaryTextEl = document.getElementById('live-accusation-text');
    if (!summaryTextEl || !currentPuzzle) return;

    const sVal = document.getElementById('ans-suspect')?.value;
    const wVal = document.getElementById('ans-weapon')?.value;
    const lVal = document.getElementById('ans-location')?.value;

    const sObj = sVal !== '' ? currentPuzzle.suspects[parseInt(sVal, 10)] : null;
    const wObj = wVal !== '' ? currentPuzzle.weapons[parseInt(wVal, 10)] : null;
    const lObj = lVal !== '' ? currentPuzzle.locations[parseInt(lVal, 10)] : null;

    if (!sObj && !wObj && !lObj) {
        summaryTextEl.className = 'text-slate-400 italic min-w-0 break-words text-right';
        summaryTextEl.textContent = 'ยังไม่ได้เลือกคำตอบ';
        return;
    }

    const parts = [];
    if (sObj) parts.push(`<span class="text-rose-300 font-semibold">${sObj.icon} ${escapeHTML(sObj.name)}</span>`);
    if (wObj) parts.push(`<span class="text-amber-300 font-semibold">${wObj.icon} ${escapeHTML(wObj.name)}</span>`);
    if (lObj) parts.push(`<span class="text-emerald-300 font-semibold">${lObj.icon} ${escapeHTML(lObj.name)}</span>`);

    summaryTextEl.className = 'text-slate-200 min-w-0 break-words text-right leading-snug';
    summaryTextEl.innerHTML = parts.join(' <span class="text-slate-500">•</span> ');
}

function revealNextHint() {
    if (!currentPuzzle || !currentPuzzle.hints) return;
    if (revealedHintsCount >= currentPuzzle.hints.length) return;

    const hintText = currentPuzzle.hints[revealedHintsCount];
    revealedHintsCount++;

    const hintBox = document.getElementById('hints-display-box');
    const hintsUl = document.getElementById('revealed-hints-list');
    hintBox.classList.remove('hidden');

    const li = document.createElement('li');
    li.className = "flex items-start space-x-1.5";
    li.innerHTML = `<span class="text-amber-600 font-bold">•</span><span>${escapeHTML(hintText)}</span>`;
    hintsUl.appendChild(li);

    const total = currentPuzzle.hints.length;
    const btn = document.getElementById('btn-request-hint');
    if (revealedHintsCount >= total) {
        document.getElementById('hint-btn-label').textContent = `เปิดครบแล้ว (${total}/${total})`;
        btn.disabled = true;
        btn.classList.add('opacity-50', 'cursor-not-allowed');
    } else {
        document.getElementById('hint-btn-label').textContent = `เบาะแสเสริม (${revealedHintsCount}/${total})`;
    }
    saveCurrentCaseProgress();
    showToast("เปิดเผยเบาะแสเสริมแล้ว", "info");
}

// ==================== DYNAMIC RESPONSIVE LOGIC GRID ====================
function updateInspectedHeaderHighlight() {
    const wrapper = document.getElementById('logic-grid-wrapper');
    if (!wrapper) return;
    wrapper.querySelectorAll('.grid-header-inspected').forEach(el => {
        el.classList.remove('grid-header-inspected');
    });
    if (inspectedGridTarget) {
        wrapper.querySelectorAll(`[data-inspect-key="${inspectedGridTarget}"]`).forEach(el => {
            el.classList.add('grid-header-inspected');
        });
    }
}

function inspectGridItem(category, index) {
    if (!currentPuzzle) return;
    const inspector = document.getElementById('grid-header-inspector');
    const content = document.getElementById('grid-inspector-content');
    if (!inspector || !content) return;

    const targetKey = `${category}:${index}`;
    if (inspectedGridTarget === targetKey && !inspector.classList.contains('hidden')) {
        closeGridInspector();
        return;
    }

    let item = null;
    let badge = '';
    if (category === 'suspect') {
        item = currentPuzzle.suspects[index];
        badge = '<span class="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[10px]">ผู้ต้องสงสัย</span>';
    } else if (category === 'location') {
        item = currentPuzzle.locations[index];
        badge = '<span class="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">สถานที่</span>';
    } else if (category === 'weapon') {
        item = currentPuzzle.weapons[index];
        badge = '<span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">อาวุธ</span>';
    }

    if (!item) return;
    inspectedGridTarget = targetKey;
    content.innerHTML = `
        <div class="flex flex-wrap items-center gap-1.5">
            ${badge}
            <span class="font-bold text-slate-900">${item.icon} ${escapeHTML(item.name)}</span>
            ${item.desc ? `<span class="text-slate-600">— ${escapeHTML(item.desc)}</span>` : ''}
        </div>
    `;
    inspector.classList.remove('hidden');
    updateInspectedHeaderHighlight();
    refreshIcons();
}

function closeGridInspector() {
    inspectedGridTarget = null;
    updateInspectedHeaderHighlight();
    const inspector = document.getElementById('grid-header-inspector');
    if (inspector) inspector.classList.add('hidden');
}

function renderLogicGrid() {
    const wrapper = document.getElementById('logic-grid-wrapper');
    const S = currentPuzzle.suspects;
    const L = currentPuzzle.locations;
    const W = currentPuzzle.weapons;
    const N = S.length;

    const conflictCellSet = checkGridConflicts();

    const labelColPct = N === 3 ? 25 : N === 4 ? 23 : 21;
    const dataColPct = (100 - labelColPct) / (N * 2);

    const cellSize = N === 3
        ? 'h-9 sm:h-9 lg:h-8 xl:h-9 text-sm sm:text-base'
        : N === 4
            ? 'h-8 sm:h-8 lg:h-[26px] xl:h-7 text-xs sm:text-sm'
            : 'h-7 sm:h-7 lg:h-[21px] xl:h-[24px] text-[11px] sm:text-xs';

    const colHeaderTextClass = N === 3
        ? 'text-[10px] sm:text-[11px]'
        : N === 4
            ? 'text-[9px] sm:text-[10px]'
            : 'text-[8px] sm:text-[9px]';

    const rowHeaderTextClass = N === 3
        ? 'text-[10.5px] sm:text-xs'
        : N === 4
            ? 'text-[9.5px] sm:text-[11px]'
            : 'text-[8.5px] sm:text-[10px]';

    let html = `<table class="logic-grid-table w-full max-w-full">`;
    html += `<colgroup><col style="width: ${labelColPct}%;">`;
    for (let i = 0; i < N * 2; i++) {
        html += `<col style="width: ${dataColPct}%;">`;
    }
    html += `</colgroup>`;

    html += `<thead><tr>
        <th class="grid-sticky-col bg-slate-800 text-slate-200 px-1.5 py-0.5 text-[9.5px] sm:text-[10.5px] font-bold text-left grid-thick-right truncate">หมวด</th>
        <th colspan="${N}" class="bg-rose-600 text-white py-0.5 px-1 text-[9.5px] sm:text-[10.5px] font-bold tracking-wide text-center grid-thick-right truncate">ผู้ต้องสงสัย</th>
        <th colspan="${N}" class="bg-emerald-600 text-white py-0.5 px-1 text-[9.5px] sm:text-[10.5px] font-bold tracking-wide text-center truncate">สถานที่</th>
    </tr>`;

    html += `<tr class="grid-thick-bottom">
        <th class="grid-sticky-col bg-slate-100 text-slate-500 px-1.5 py-0.5 text-[8.5px] sm:text-[9.5px] font-medium text-left grid-thick-right truncate" title="แตะชื่อรายการเพื่อดูข้อมูลเต็ม">แตะดูชื่อเต็ม</th>`;
    S.forEach((s, idx) => {
        const thick = idx === N - 1 ? 'grid-thick-right' : '';
        const fullLabel = `${s.name}${s.desc ? ' — ' + s.desc : ''}`;
        html += `<th onclick="inspectGridItem('suspect', ${idx})" data-inspect-key="suspect:${idx}" class="bg-rose-50 hover:bg-rose-100 text-rose-950 px-0.5 py-0.5 text-center cursor-pointer transition overflow-hidden ${thick}" title="${escapeAttr(fullLabel)}">
            <div class="flex flex-col items-center justify-center w-full min-w-0 overflow-hidden">
                <span class="${N === 5 ? 'text-[11px] sm:text-xs' : 'text-xs sm:text-sm'} leading-none mb-0.5 shrink-0">${s.icon}</span>
                <span class="grid-col-header-text ${colHeaderTextClass} font-bold w-full px-0.5">${escapeHTML(s.name)}</span>
            </div>
        </th>`;
    });
    L.forEach((l, idx) => {
        const fullLabel = `${l.name}${l.desc ? ' — ' + l.desc : ''}`;
        html += `<th onclick="inspectGridItem('location', ${idx})" data-inspect-key="location:${idx}" class="bg-emerald-50 hover:bg-emerald-100 text-emerald-950 px-0.5 py-0.5 text-center cursor-pointer transition overflow-hidden" title="${escapeAttr(fullLabel)}">
            <div class="flex flex-col items-center justify-center w-full min-w-0 overflow-hidden">
                <span class="${N === 5 ? 'text-[11px] sm:text-xs' : 'text-xs sm:text-sm'} leading-none mb-0.5 shrink-0">${l.icon}</span>
                <span class="grid-col-header-text ${colHeaderTextClass} font-bold w-full px-0.5">${escapeHTML(l.name)}</span>
            </div>
        </th>`;
    });
    html += `</tr></thead><tbody>`;

    for (let w = 0; w < N; w++) {
        const rowThick = w === N - 1 ? 'grid-thick-bottom' : '';
        const wFullLabel = `${W[w].name}${W[w].desc ? ' — ' + W[w].desc : ''}`;
        html += `<tr class="${rowThick}">
            <th onclick="inspectGridItem('weapon', ${w})" data-inspect-key="weapon:${w}" class="grid-sticky-col bg-amber-50 hover:bg-amber-100 text-amber-950 px-1 sm:px-1.5 py-0.5 text-left font-bold cursor-pointer transition overflow-hidden grid-thick-right ${rowThick}" title="${escapeAttr(wFullLabel)}">
                <div class="flex items-center space-x-1 w-full min-w-0 overflow-hidden">
                    <span class="${N === 5 ? 'text-[11px] sm:text-xs' : 'text-xs sm:text-sm'} leading-none shrink-0">${W[w].icon}</span>
                    <span class="grid-row-header-text ${rowHeaderTextClass} flex-1 min-w-0">${escapeHTML(W[w].name)}</span>
                </div>
            </th>`;

        for (let s = 0; s < N; s++) {
            const thick = s === N - 1 ? 'grid-thick-right' : '';
            const isConf = conflictCellSet.has(`WS:${w}:${s}`);
            html += `<td class="${thick} ${rowThick} p-0">${buildCellHTML('WS', w, s, gridState.WS[w][s], cellSize, isConf)}</td>`;
        }
        for (let l = 0; l < N; l++) {
            const isConf = conflictCellSet.has(`WL:${w}:${l}`);
            html += `<td class="${rowThick} p-0">${buildCellHTML('WL', w, l, gridState.WL[w][l], cellSize, isConf)}</td>`;
        }
        html += `</tr>`;
    }

    for (let l = 0; l < N; l++) {
        const lFullLabel = `${L[l].name}${L[l].desc ? ' — ' + L[l].desc : ''}`;
        html += `<tr>
            <th onclick="inspectGridItem('location', ${l})" data-inspect-key="location:${l}" class="grid-sticky-col bg-emerald-50 hover:bg-emerald-100 text-emerald-950 px-1 sm:px-1.5 py-0.5 text-left font-bold cursor-pointer transition overflow-hidden grid-thick-right" title="${escapeAttr(lFullLabel)}">
                <div class="flex items-center space-x-1 w-full min-w-0 overflow-hidden">
                    <span class="${N === 5 ? 'text-[11px] sm:text-xs' : 'text-xs sm:text-sm'} leading-none shrink-0">${L[l].icon}</span>
                    <span class="grid-row-header-text ${rowHeaderTextClass} flex-1 min-w-0">${escapeHTML(L[l].name)}</span>
                </div>
            </th>`;

        for (let s = 0; s < N; s++) {
            const thick = s === N - 1 ? 'grid-thick-right' : '';
            const isConf = conflictCellSet.has(`LS:${l}:${s}`);
            html += `<td class="${thick} p-0">${buildCellHTML('LS', l, s, gridState.LS[l][s], cellSize, isConf)}</td>`;
        }

        if (l === 0) {
            html += `<td colspan="${N}" rowspan="${N}" class="bg-slate-100 text-center p-1 align-middle">
                <div class="text-slate-500 text-[9px] sm:text-[10px] leading-snug select-none">
                    <div class="font-bold text-slate-700 mb-0.5">สัญลักษณ์</div>
                    <div><span class="text-rose-600 font-bold">✗</span> = ไม่ใช่</div>
                    <div><span class="text-emerald-600 font-bold">✓</span> = ใช่</div>
                    <div><span class="text-sky-600 font-bold">?</span> = สงสัย</div>
                </div>
            </td>`;
        }
        html += `</tr>`;
    }

    html += `</tbody></table>`;
    wrapper.innerHTML = html;
    updateInspectedHeaderHighlight();
    attachGridCellListeners();
    updateCheckedPairsSummary();
}

function checkGridConflicts() {
    const warningEl = document.getElementById('grid-conflict-warning');
    const textEl = document.getElementById('grid-conflict-text');
    const conflictCells = new Set();
    if (!currentPuzzle) return conflictCells;

    const N = currentPuzzle.suspects.length;
    const S = currentPuzzle.suspects;
    const L = currentPuzzle.locations;
    const W = currentPuzzle.weapons;
    const conflictDetails = [];

    const isCheck = (val) => val === 2 || val === 5;
    const isCross = (val) => val === 1 || val === 4;
    const isLastCell = (sub, r, c) =>
        Boolean(lastGridAction && lastGridAction.sub === sub && lastGridAction.r === r && lastGridAction.c === c);

    function addConflict(cells, text) {
        cells.forEach(([sub, r, c]) => conflictCells.add(`${sub}:${r}:${c}`));
        const involvesLast = cells.some(([sub, r, c]) => isLastCell(sub, r, c));
        conflictDetails.push({ text, involvesLast });
    }

    function scanMatrix(mat, subName, rowItems, colItems) {
        for (let r = 0; r < N; r++) {
            const checks = [];
            for (let c = 0; c < N; c++) {
                if (isCheck(mat[r][c])) checks.push(c);
            }
            if (checks.length > 1) {
                const names = checks.map(c => `"${colItems[c].name}"`).join(' และ ');
                addConflict(
                    checks.map(c => [subName, r, c]),
                    `"${rowItems[r].name}" ถูกติ๊ก ✓ ซ้ำซ้อนคู่กับทั้ง ${names}`
                );
            }
        }
        for (let c = 0; c < N; c++) {
            const checks = [];
            for (let r = 0; r < N; r++) {
                if (isCheck(mat[r][c])) checks.push(r);
            }
            if (checks.length > 1) {
                const names = checks.map(r => `"${rowItems[r].name}"`).join(' และ ');
                addConflict(
                    checks.map(r => [subName, r, c]),
                    `"${colItems[c].name}" ถูกติ๊ก ✓ ซ้ำซ้อนคู่กับทั้ง ${names}`
                );
            }
        }
    }

    scanMatrix(gridState.WS, 'WS', W, S);
    scanMatrix(gridState.WL, 'WL', W, L);
    scanMatrix(gridState.LS, 'LS', L, S);

    for (let s = 0; s < N; s++) {
        for (let w = 0; w < N; w++) {
            if (!isCheck(gridState.WS[w][s])) continue;
            for (let l = 0; l < N; l++) {
                if (!isCheck(gridState.LS[l][s])) continue;
                for (let l2 = 0; l2 < N; l2++) {
                    if (l2 === l || !isCheck(gridState.WL[w][l2])) continue;
                    addConflict(
                        [['WS', w, s], ['LS', l, s], ['WL', w, l2]],
                        `"${S[s].name}" ถือ "${W[w].name}" ที่ "${L[l].name}" แต่ "${W[w].name}" ถูกติ๊ก ✓ อยู่ที่ "${L[l2].name}"`
                    );
                }
            }
            for (let l = 0; l < N; l++) {
                if (!isCheck(gridState.WL[w][l])) continue;
                for (let s2 = 0; s2 < N; s2++) {
                    if (s2 === s || !isCheck(gridState.LS[l][s2])) continue;
                    addConflict(
                        [['WS', w, s], ['WL', w, l], ['LS', l, s2]],
                        `"${S[s].name}" ถือ "${W[w].name}" ที่ "${L[l].name}" แต่ "${L[l].name}" ถูกติ๊ก ✓ คู่กับ "${S[s2].name}"`
                    );
                }
            }
        }
    }
    for (let s = 0; s < N; s++) {
        for (let l = 0; l < N; l++) {
            if (!isCheck(gridState.LS[l][s])) continue;
            for (let w = 0; w < N; w++) {
                if (!isCheck(gridState.WL[w][l])) continue;
                for (let s2 = 0; s2 < N; s2++) {
                    if (s2 === s || !isCheck(gridState.WS[w][s2])) continue;
                    addConflict(
                        [['LS', l, s], ['WL', w, l], ['WS', w, s2]],
                        `"${S[s].name}" อยู่ที่ "${L[l].name}" ซึ่งมี "${W[w].name}" แต่ "${W[w].name}" ถูกติ๊ก ✓ คู่กับ "${S[s2].name}"`
                    );
                }
            }
        }
    }

    // ตรวจสอบการเชื่อมโยง 3 ทางระหว่าง ✓ (2 คู่) กับ ✗ (1 คู่) ที่ขัดแย้งกัน
    // แจ้งเตือนเฉพาะเมื่อผู้เล่นเพิ่งติ๊ก ✓ ลงไปขัดกับ ✗ ที่มีอยู่เดิม
    const lastWasCheck = lastGridAction && isCheck(lastGridAction.val);
    if (lastWasCheck) {
        for (let s = 0; s < N; s++) {
            for (let w = 0; w < N; w++) {
                for (let l = 0; l < N; l++) {
                    const cWS = isCheck(gridState.WS[w][s]);
                    const cWL = isCheck(gridState.WL[w][l]);
                    const cLS = isCheck(gridState.LS[l][s]);

                    const xWS = isCross(gridState.WS[w][s]);
                    const xWL = isCross(gridState.WL[w][l]);
                    const xLS = isCross(gridState.LS[l][s]);

                    if (cWL && cLS && xWS && (isLastCell('WL', w, l) || isLastCell('LS', l, s))) {
                        addConflict(
                            [['WL', w, l], ['LS', l, s], ['WS', w, s]],
                            `"${S[s].name}" และ "${W[w].name}" ต่างอยู่ที่ "${L[l].name}" แต่ช่อง "${S[s].name}" กับ "${W[w].name}" ถูกกากบาท ✗ ไว้`
                        );
                    } else if (cWS && cLS && xWL && (isLastCell('WS', w, s) || isLastCell('LS', l, s))) {
                        addConflict(
                            [['WS', w, s], ['LS', l, s], ['WL', w, l]],
                            `"${S[s].name}" ถือ "${W[w].name}" และอยู่ที่ "${L[l].name}" แต่ช่อง "${W[w].name}" กับ "${L[l].name}" ถูกกากบาท ✗ ไว้`
                        );
                    } else if (cWS && cWL && xLS && (isLastCell('WS', w, s) || isLastCell('WL', w, l))) {
                        addConflict(
                            [['WS', w, s], ['WL', w, l], ['LS', l, s]],
                            `"${S[s].name}" ถือ "${W[w].name}" ซึ่งอยู่ที่ "${L[l].name}" แต่ช่อง "${S[s].name}" กับ "${L[l].name}" ถูกกากบาท ✗ ไว้`
                        );
                    }
                }
            }
        }
    }

    // ยุบรวมข้อขัดแย้งทั้งหมดให้แสดงเป็นประโยคเดียวที่กระชับและไม่ซ้ำซ้อน
    const uniqueMap = new Map();
    conflictDetails.forEach(item => {
        if (!uniqueMap.has(item.text)) {
            uniqueMap.set(item.text, item);
        } else if (item.involvesLast) {
            uniqueMap.get(item.text).involvesLast = true;
        }
    });
    const uniqueConflicts = Array.from(uniqueMap.values());
    uniqueConflicts.sort((a, b) => (b.involvesLast ? 1 : 0) - (a.involvesLast ? 1 : 0));

    if (warningEl && textEl) {
        if (uniqueConflicts.length > 0) {
            warningEl.classList.remove('hidden');
            const primaryText = uniqueConflicts[0].text;
            const extraCount = uniqueConflicts.length - 1;
            const singleSentence = extraCount > 0
                ? `${primaryText} (และพบจุดขัดแย้งที่เกี่ยวเนื่องกันอีก ${extraCount} จุดในช่องกรอบแดง)`
                : primaryText;

            textEl.innerHTML = `<div>⚠️ <strong>ข้อมูลขัดแย้ง:</strong> ${escapeHTML(singleSentence)}</div>`;
            const sig = uniqueConflicts.map(c => c.text).join('|');
            if (sig !== lastConflictSignature) {
                lastConflictSignature = sig;
                playSoundEffect('fail');
            }
        } else {
            warningEl.classList.add('hidden');
            textEl.innerHTML = '';
            lastConflictSignature = "";
        }
    }

    return conflictCells;
}

function updateCheckedPairsSummary() {
    const listEl = document.getElementById('grid-checked-summary-list');
    const countBadgeEl = document.getElementById('grid-checked-count-badge');
    if (!listEl || !currentPuzzle) return;

    const N = currentPuzzle.suspects.length;
    const S = currentPuzzle.suspects;
    const L = currentPuzzle.locations;
    const W = currentPuzzle.weapons;
    const isCheck = (v) => v === 2 || v === 5;

    const parent = {};
    const find = (x) => {
        if (parent[x] === undefined) parent[x] = x;
        while (parent[x] !== x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    };
    const union = (a, b) => { parent[find(a)] = find(b); };
    const edges = [];
    let pairCount = 0;

    for (let w = 0; w < N; w++) for (let s = 0; s < N; s++) {
        const v = gridState.WS[w][s];
        if (isCheck(v)) { edges.push({ a: `W:${w}`, b: `S:${s}`, test: v === 5 }); union(`W:${w}`, `S:${s}`); pairCount++; }
    }
    for (let l = 0; l < N; l++) for (let s = 0; s < N; s++) {
        const v = gridState.LS[l][s];
        if (isCheck(v)) { edges.push({ a: `L:${l}`, b: `S:${s}`, test: v === 5 }); union(`L:${l}`, `S:${s}`); pairCount++; }
    }
    for (let w = 0; w < N; w++) for (let l = 0; l < N; l++) {
        const v = gridState.WL[w][l];
        if (isCheck(v)) { edges.push({ a: `W:${w}`, b: `L:${l}`, test: v === 5 }); union(`W:${w}`, `L:${l}`); pairCount++; }
    }

    const groups = {};
    edges.forEach(e => {
        const root = find(e.a);
        if (!groups[root]) groups[root] = { s: new Set(), w: new Set(), l: new Set(), test: false };
        [e.a, e.b].forEach(key => {
            const idx = parseInt(key.slice(2), 10);
            if (key[0] === 'S') groups[root].s.add(idx);
            else if (key[0] === 'W') groups[root].w.add(idx);
            else groups[root].l.add(idx);
        });
        if (e.test) groups[root].test = true;
    });

    const groupList = Object.values(groups).map(g => ({
        s: Array.from(g.s).sort((x, y) => x - y),
        w: Array.from(g.w).sort((x, y) => x - y),
        l: Array.from(g.l).sort((x, y) => x - y),
        test: g.test
    }));
    const completeness = (g) => (g.s.length ? 1 : 0) + (g.w.length ? 1 : 0) + (g.l.length ? 1 : 0);
    groupList.sort((x, y) => {
        const d = completeness(y) - completeness(x);
        if (d !== 0) return d;
        const xs = x.s.length ? x.s[0] : 99;
        const ys = y.s.length ? y.s[0] : 99;
        return xs - ys;
    });

    const chip = (obj, cls) => `<span class="font-bold ${cls} whitespace-normal break-words">${obj.icon} ${escapeHTML(obj.name)}</span>`;
    const joinNames = (idxs, arr, cls) => idxs.map(i => chip(arr[i], cls)).join(' <span class="text-slate-500">และ</span> ');
    const verb = (t) => `<span class="text-slate-600">${t}</span>`;
    const missing = (t) => `<span class="block text-[10px] text-slate-500 italic mt-0.5">(${t})</span>`;

    const cards = groupList.map(g => {
        const hasS = g.s.length > 0, hasW = g.w.length > 0, hasL = g.l.length > 0;
        const sHtml = hasS ? joinNames(g.s, S, 'text-rose-800') : '';
        const wHtml = hasW ? joinNames(g.w, W, 'text-amber-800') : '';
        const lHtml = hasL ? joinNames(g.l, L, 'text-emerald-800') : '';
        const complete = hasS && hasW && hasL;

        let sentence = '';
        let note = '';
        if (hasS) {
            sentence = sHtml;
            if (hasW) sentence += ` ${verb('ใช้')} ${wHtml}`;
            if (hasL) sentence += ` ${verb('อยู่ที่')} ${lHtml}`;
            if (hasS && hasW && !hasL) note = missing('ยังไม่ทราบสถานที่');
            if (hasS && hasL && !hasW) note = missing('ยังไม่ทราบอาวุธที่ใช้');
        } else {
            sentence = `${wHtml} ${verb('อยู่ที่')} ${lHtml}`;
            note = missing('ยังไม่ทราบว่าใครเป็นผู้ใช้');
        }

        const tone = g.test
            ? 'bg-purple-50 border-purple-300 text-purple-950'
            : complete
                ? 'bg-emerald-50 border-emerald-400 text-slate-800'
                : 'bg-sky-50/90 border-sky-200 text-slate-800';
        const badge = complete
            ? `<span class="inline-block mb-0.5 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-bold">ครบชุด</span> `
            : '';

        return `<div class="px-2 py-1.5 rounded-lg border ${tone} leading-snug break-words whitespace-normal" style="overflow-wrap:anywhere;">${badge}${sentence}${note}</div>`;
    });

    if (countBadgeEl) {
        countBadgeEl.textContent = String(pairCount);
    }

    if (cards.length === 0) {
        listEl.className = "text-[11px] text-slate-600 italic overflow-y-auto thin-scroll max-h-[45vh] lg:max-h-none lg:flex-1 lg:min-h-0 pr-1 pb-1";
        listEl.innerHTML = 'ยังไม่มีการติ๊กถูก ✓ ในตาราง';
    } else {
        listEl.className = "text-[11px] not-italic space-y-1.5 overflow-y-auto thin-scroll max-h-[45vh] lg:max-h-none lg:flex-1 lg:min-h-0 pr-1 pb-1";
        listEl.innerHTML = cards.join('');
    }
}

function buildCellHTML(subgrid, r, c, val, sizeClass, isConflict = false) {
    let content = '';
    let styleClass = '';
    if (val === 1) {
        content = '✗';
        styleClass = 'text-rose-600 bg-rose-50/80';
    } else if (val === 2) {
        content = '✓';
        styleClass = 'text-emerald-600 bg-emerald-100/95';
    } else if (val === 3) {
        content = '?';
        styleClass = 'text-sky-600 bg-sky-50/90';
    } else if (val === 4) {
        content = '✗';
        styleClass = 'text-purple-600 bg-purple-50/80';
    } else if (val === 5) {
        content = '✓';
        styleClass = 'text-purple-700 bg-purple-200/90';
    } else if (val === 6) {
        content = '?';
        styleClass = 'text-purple-500 bg-purple-50/60';
    }
    const conflictClass = isConflict ? 'grid-cell-conflict' : '';
    return `<div class="grid-cell ${sizeClass} ${styleClass} ${conflictClass}" data-sub="${subgrid}" data-r="${r}" data-c="${c}">${content}</div>`;
}

function pushGridUndoSnapshot() {
    gridUndoStack.push(JSON.parse(JSON.stringify(gridState)));
    if (gridUndoStack.length > 35) gridUndoStack.shift();
    updateUndoButtonState();
}

function updateUndoButtonState() {
    const btn = document.getElementById('btn-grid-undo');
    if (btn) btn.disabled = gridUndoStack.length === 0;
}

function undoGrid() {
    if (gridUndoStack.length === 0) return;
    gridState = gridUndoStack.pop();
    updateUndoButtonState();
    renderLogicGrid();
    saveCurrentCaseProgress();
    showToast("ย้อนกลับตาราง 1 ขั้นแล้ว", "info");
}

function toggleTestInkMode() {
    isTestInkMode = !isTestInkMode;
    updateTestInkButtonUI();
    showToast(isTestInkMode ? "เปิดโหมดหมึกทด (สีม่วง) สำหรับสมมติคำให้การ" : "กลับสู่โหมดหมึกหลักปกติ", "info");
}

function updateTestInkButtonUI() {
    const btn = document.getElementById('btn-test-ink-toggle');
    if (!btn) return;
    if (isTestInkMode) {
        btn.className = "flex-1 sm:flex-none flex items-center justify-center space-x-1 text-[10px] sm:text-[11px] bg-purple-600 text-white border border-purple-700 px-2 py-0.5 rounded font-bold shadow-sm transition";
        btn.innerHTML = `<span>🖊️ หมึกทด: เปิดอยู่</span>`;
    } else {
        btn.className = "flex-1 sm:flex-none flex items-center justify-center space-x-1 text-[10px] sm:text-[11px] bg-white hover:bg-purple-50 text-slate-700 border border-slate-300 px-2 py-0.5 rounded font-bold transition";
        btn.innerHTML = `<span>🖊️ หมึกทด (ม่วง)</span>`;
    }
}

function clearTestInkOnly() {
    if (!currentPuzzle) return;
    pushGridUndoSnapshot();
    const N = currentPuzzle.suspects.length;
    let clearedCount = 0;
    ['WS', 'WL', 'LS'].forEach(sub => {
        for (let r = 0; r < N; r++) {
            for (let c = 0; c < N; c++) {
                if (gridState[sub][r][c] >= 4) {
                    gridState[sub][r][c] = 0;
                    clearedCount++;
                }
            }
        }
    });
    renderLogicGrid();
    saveCurrentCaseProgress();
    showToast(clearedCount > 0 ? `ล้างหมึกทดสีม่วงออก ${clearedCount} ช่องแล้ว` : "ไม่มีช่องหมึกทดสีม่วงในตาราง", "info");
}

let gridLongPressTimer = null;
let gridTouchStartX = 0;
let gridTouchStartY = 0;
let gridLastTouchAt = 0;
let gridLongPressFired = false;
const GRID_LONG_PRESS_MS = 420;
const GRID_LONG_PRESS_MOVE_TOL = 12;

function clearGridLongPressTimer() {
    if (gridLongPressTimer) {
        clearTimeout(gridLongPressTimer);
        gridLongPressTimer = null;
    }
}

function toggleGridMaybe(sub, r, c) {
    pushGridUndoSnapshot();
    const curr = gridState[sub][r][c];
    if (isTestInkMode) {
        gridState[sub][r][c] = (curr === 6) ? 0 : 6;
    } else {
        gridState[sub][r][c] = (curr === 3) ? 0 : 3;
    }
    if (gridState[sub][r][c] === 3 || gridState[sub][r][c] === 6) playSoundEffect('mark-maybe');
    renderLogicGrid();
    saveCurrentCaseProgress();
}

function fireGridLongPress(sub, r, c) {
    if (gridLongPressFired) return;
    gridLongPressFired = true;
    clearGridLongPressTimer();
    if (navigator.vibrate) { try { navigator.vibrate(15); } catch (_) {} }
    toggleGridMaybe(sub, r, c);
}

function attachGridCellListeners() {
    const cells = document.querySelectorAll('#logic-grid-wrapper .grid-cell');
    cells.forEach(cell => {
        const sub = cell.dataset.sub;
        const r = parseInt(cell.dataset.r, 10);
        const c = parseInt(cell.dataset.c, 10);

        cell.addEventListener('click', (e) => {
            if (gridLongPressFired) {
                e.preventDefault();
                gridLongPressFired = false;
                return;
            }
            pushGridUndoSnapshot();
            const curr = gridState[sub][r][c];
            let next = 0;

            if (isTestInkMode) {
                if (curr === 0) next = 4;
                else if (curr === 4) next = 5;
                else if (curr === 5 || curr === 6) next = 0;
                else {
                    next = 4;
                }
            } else {
                if (curr === 0) next = 1;
                else if (curr === 1) next = 2;
                else next = 0;
            }

            gridState[sub][r][c] = next;
            lastGridAction = { sub, r, c, val: next };

            if (next === 1 || next === 4) playSoundEffect('mark-x');
            else if (next === 2 || next === 5) playSoundEffect('mark-check');

            if ((next === 2 || next === 5) && document.getElementById('auto-cross-toggle').checked) {
                const N = currentPuzzle.suspects.length;
                const crossVal = next === 5 ? 4 : 1;
                for (let k = 0; k < N; k++) {
                    if (k !== c && gridState[sub][r][k] === 0) gridState[sub][r][k] = crossVal;
                    if (k !== r && gridState[sub][k][c] === 0) gridState[sub][k][c] = crossVal;
                }
            }
            renderLogicGrid();
            saveCurrentCaseProgress();
        });

        cell.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            if (Date.now() - gridLastTouchAt < 1500) {
                fireGridLongPress(sub, r, c);
            } else {
                toggleGridMaybe(sub, r, c);
            }
        });

        cell.addEventListener('touchstart', (e) => {
            gridLastTouchAt = Date.now();
            gridLongPressFired = false;
            clearGridLongPressTimer();
            if (e.touches.length !== 1) return;
            gridTouchStartX = e.touches[0].clientX;
            gridTouchStartY = e.touches[0].clientY;
            gridLongPressTimer = setTimeout(() => fireGridLongPress(sub, r, c), GRID_LONG_PRESS_MS);
        }, { passive: true });

        cell.addEventListener('touchend', (e) => {
            gridLastTouchAt = Date.now();
            clearGridLongPressTimer();
            if (gridLongPressFired && e.cancelable) e.preventDefault();
        }, { passive: false });

        cell.addEventListener('touchmove', (e) => {
            if (!gridLongPressTimer) return;
            const t = e.touches[0];
            const dx = Math.abs(t.clientX - gridTouchStartX);
            const dy = Math.abs(t.clientY - gridTouchStartY);
            if (dx > GRID_LONG_PRESS_MOVE_TOL || dy > GRID_LONG_PRESS_MOVE_TOL) {
                clearGridLongPressTimer();
            }
        }, { passive: true });

        cell.addEventListener('touchcancel', () => {
            clearGridLongPressTimer();
        }, { passive: true });
    });
}

function resetGrid() {
    if (!currentPuzzle) return;
    pushGridUndoSnapshot();
    const N = currentPuzzle.suspects.length;
    gridState = {
        WS: createEmptyMatrix(N),
        WL: createEmptyMatrix(N),
        LS: createEmptyMatrix(N)
    };
    lastGridAction = null;
    renderLogicGrid();
    saveCurrentCaseProgress();
    showToast("ล้างตารางวิเคราะห์แล้ว", "info");
}

// ==================== ANSWER VERIFICATION ====================
function checkAnswer() {
    if (!currentPuzzle) return;

    const sVal = document.getElementById('ans-suspect').value;
    const wVal = document.getElementById('ans-weapon').value;
    const lVal = document.getElementById('ans-location').value;

    if (sVal === '' || wVal === '' || lVal === '') {
        showToast("กรุณาเลือกคำตอบให้ครบทั้ง 3 ข้อก่อนส่ง!", "warning");
        return;
    }

    const sIdx = parseInt(sVal, 10);
    const wIdx = parseInt(wVal, 10);
    const lIdx = parseInt(lVal, 10);
    const banner = document.getElementById('result-banner');

    banner.classList.remove('hidden');

    if (isAcceptedAnswer(currentPuzzle, sIdx, wIdx, lIdx)) {
        const killer = currentPuzzle.suspects[sIdx];
        const weapon = currentPuzzle.weapons[wIdx];
        const loc = currentPuzzle.locations[lIdx];

        playSoundEffect('win');
        solvedCases.add(currentPuzzle.id);
        saveSolvedToStorage();
        saveCurrentCaseProgress();
        updateProgressCounter();
        updateStatusBadge(true);
        populatePuzzleSelector();

        banner.className = "bg-emerald-950/90 border border-emerald-500 rounded-lg p-2.5 text-emerald-200 space-y-1.5 shadow";
        banner.innerHTML = `
            <div class="flex items-center space-x-1.5 text-emerald-400 font-bold text-xs">
                <i data-lucide="award" class="w-4 h-4 shrink-0"></i>
                <span>ไขคดีสำเร็จ! ยอดเยี่ยมมากนักสืบ</span>
            </div>
            <p class="text-[11px] leading-snug">
                <strong>${escapeHTML(killer.name)}</strong> ใช้ <strong>${escapeHTML(weapon.name)}</strong> ที่ <strong>${escapeHTML(loc.name)}</strong>
            </p>
            <div class="flex flex-col gap-1.5">
                <button type="button" onclick="navigateCase(1)" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold py-1.5 rounded transition">
                    คดีถัดไป →
                </button>
                <button type="button" onclick="copyVictoryShareText()" class="w-full bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-600 text-[11px] font-bold py-1.5 rounded transition" title="คัดลอกผลสรุปการไขคดีไปอวดเพื่อน">
                    📋 คัดลอกผลสรุปอวดเพื่อน
                </button>
            </div>
        `;
        showToast("🎉 ปิดคดีสำเร็จ!", "success");
    } else {
        playSoundEffect('fail');
        banner.className = "bg-rose-950/90 border border-rose-500 rounded-lg p-2.5 text-rose-200 space-y-1.5 shadow";
        banner.innerHTML = `
            <div class="flex items-center space-x-1.5 text-rose-400 font-bold text-xs">
                <i data-lucide="x-octagon" class="w-4 h-4 shrink-0"></i>
                <span>ข้อสันนิษฐานยังไม่ถูกต้อง!</span>
            </div>
            <p class="text-[11px] leading-snug">ตรวจสอบเบาะแสกับตารางวิเคราะห์อีกครั้ง หรือกด <strong>"ปิดคดีไม่ลง"</strong> เพื่อดูเฉลยละเอียด</p>
        `;
        showToast("คำตอบยังไม่ถูกต้อง ลองวิเคราะห์ใหม่อีกครั้ง", "error");
    }
    refreshIcons();
}

// ==================== FULL CASE TEXT COPY ====================
function copyFullCaseShareText() {
    if (!currentPuzzle) return;
    const p = currentPuzzle;
    const diffMeta = getDifficultyMeta(p.difficulty);

    const suspectsText = p.suspects
        .map((s, i) => `  ${i + 1}. ${s.icon} ${s.name}${s.desc ? ` (${s.desc})` : ''}`)
        .join('\n');

    const locationsText = p.locations
        .map((l, i) => `  ${i + 1}. ${l.icon} ${l.name}${l.desc ? ` (${l.desc})` : ''}`)
        .join('\n');

    const weaponsText = p.weapons
        .map((w, i) => `  ${i + 1}. ${w.icon} ${w.name}${w.desc ? ` (${w.desc})` : ''}`)
        .join('\n');

    const cluesText = p.clues
        .map((c, i) => `  ${i + 1}. ${c}`)
        .join('\n');

    let statementsSection = '';
    if (Array.isArray(p.statements) && p.statements.length > 0) {
        const stmtsText = p.statements
            .map((st, i) => `  ${i + 1}. ${st.icon || '🗣️'} ${st.name}: ${st.text}`)
            .join('\n');
        statementsSection = `\n🗣️ คำให้การผู้ต้องสงสัย (ผู้บริสุทธิ์พูดจริง • ฆาตกรโกหก 1 คน):\n${stmtsText}\n`;
    }

    const fullCaseText = [
        `🕵️ คดีปริศนา: ${p.title}`,
        `ระดับความยาก: ${diffMeta.label} | ระดับความซับซ้อน ${p.stepTier || 1}/10`,
        ``,
        `📖 แฟ้มบันทึกเหตุการณ์:`,
        `${p.story || 'เกิดเหตุคดีปริศนาขึ้น จงใช้เบาะแสและตรรกะเพื่อเปิดโปงความจริง!'}`,
        ``,
        `👥 ผู้ต้องสงสัย (${p.suspects.length} คน):`,
        suspectsText,
        ``,
        `📍 สถานที่ (${p.locations.length} แห่ง):`,
        locationsText,
        ``,
        `🗡️ อาวุธ / ของกลาง (${p.weapons.length} ชิ้น):`,
        weaponsText,
        ``,
        `🔍 เบาะแส & หลักฐาน (${p.clues.length} ข้อ):`,
        cluesText + statementsSection,
        ``,
        `❓ คำถาม: 1. ใครคือฆาตกรตัวจริง? 2. อาวุธที่ใช้ก่อเหตุคืออะไร? 3. สถานที่เกิดเหตุคือที่ใด?`
    ].join('\n');

    copyTextFallback(fullCaseText);
    showToast("คัดลอกเนื้อเรื่อง ตัวละคร สถานที่ อาวุธ และเบาะแสครบชุดแล้ว!", "success");
}

function copyVictoryShareText() {
    if (!currentPuzzle) return;
    const p = currentPuzzle;
    const pick = (id, list, fallbackIdx) => {
        const v = parseInt(document.getElementById(id)?.value, 10);
        return (list[Number.isInteger(v) ? v : fallbackIdx] || list[fallbackIdx] || {}).name || '-';
    };
    const killer = pick('ans-suspect', p.suspects, p.solution.suspectIndex);
    const weapon = pick('ans-weapon', p.weapons, p.solution.weaponIndex);
    const place = pick('ans-location', p.locations, p.solution.locationIndex);
    const solvedCount = puzzles.filter(x => solvedCases.has(x.id)).length;
    const rank = getDetectiveRank(solvedCount);

    const text = [
        '🕵️‍♂️ นักสืบตรรกะ (Logic Grid Detective)',
        `✅ ปิดคดี "${p.title}" สำเร็จแล้ว!`,
        `🔪 ฆาตกร: ${killer}`,
        `🗡️ อาวุธที่ใช้: ${weapon}`,
        `📍 สถานที่ก่อเหตุ: ${place}`,
        `${rank.icon} ยศปัจจุบัน: ${rank.title} (${solvedCount}/${puzzles.length} คดี)`
    ].join('\n');

    const done = () => showToast("คัดลอกผลสรุปแล้ว! ส่งไปอวดเพื่อนได้เลย 🎉", "success");
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done).catch(() => { copyTextFallback(text); done(); });
    } else {
        copyTextFallback(text);
        done();
    }
}

function copyTextFallback(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
        document.execCommand('copy');
    } catch (e) {}
    document.body.removeChild(textarea);
}

// ==================== GEMINI AI CASE GENERATOR ====================
function openAIGeneratorModal() {
    const modal = document.getElementById('ai-generator-modal');
    const keyInput = document.getElementById('ai-api-key-input');
    try {
        const savedKey = localStorage.getItem(GEMINI_API_KEY_STORAGE);
        if (savedKey) keyInput.value = savedKey;
    } catch (e) {}
    updateAIDifficultyHint();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    refreshIcons();
}

function closeAIGeneratorModal() {
    const modal = document.getElementById('ai-generator-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function setAIThemePreset(themeText) {
    document.getElementById('ai-gen-theme').value = themeText;
}

function updateAIDifficultyHint() {
    const diff = document.getElementById('ai-gen-difficulty')?.value || 'medium';
    const hintEl = document.getElementById('ai-diff-count-hint');
    if (!hintEl) return;
    const count = getDifficultyMeta(diff).size;
    hintEl.textContent = `ระดับนี้ใช้ ${count} รายการต่อหมวด (หากระบุชื่อไม่ครบ ${count} รายการ AI จะคิดเพิ่มให้ครบ)`;
}

function clearAICustomFields() {
    ['ai-gen-theme', 'ai-gen-story', 'ai-gen-suspects', 'ai-gen-killer', 'ai-gen-locations', 'ai-gen-weapons'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    showToast("ล้างข้อมูลช่องกำหนดเองแล้ว", "info");
}

async function callGeminiWithBackoff(payload, userApiKey) {
    const effectiveKey = (userApiKey || "").trim();
    const modelsToTry = ["gemini-3-flash-preview", "gemini-2.5-flash"];
    let lastError = null;

    for (const modelName of modelsToTry) {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(effectiveKey)}`;
        const delays = [1000, 2000, 4000];

        for (let attempt = 0; attempt <= delays.length; attempt++) {
            try {
                const response = await fetch(endpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                if (response.ok) {
                    return await response.json();
                }

                const errBody = await response.json().catch(() => ({}));
                const errMsg = errBody?.error?.message || `HTTP Error ${response.status}`;

                if (response.status === 404) {
                    lastError = new Error(errMsg);
                    break;
                }

                if ((response.status === 429 || response.status >= 500) && attempt < delays.length) {
                    await new Promise(resolve => setTimeout(resolve, delays[attempt]));
                    continue;
                }

                throw new Error(errMsg);
            } catch (err) {
                lastError = err;
                if (attempt < delays.length && !String(err.message || '').includes('API key')) {
                    await new Promise(resolve => setTimeout(resolve, delays[attempt]));
                    continue;
                }
                break;
            }
        }
    }

    throw lastError || new Error("ไม่สามารถเชื่อมต่อกับบริการ AI ได้ในขณะนี้");
}

async function generateCaseWithAI() {
    const apiKeyInput = document.getElementById('ai-api-key-input');
    const apiKey = apiKeyInput ? apiKeyInput.value.trim() : "";
    const diff = document.getElementById('ai-gen-difficulty').value;
    const theme = document.getElementById('ai-gen-theme').value.trim();
    const customStory = document.getElementById('ai-gen-story').value.trim();
    const customSuspectsRaw = document.getElementById('ai-gen-suspects').value.trim();
    const customKiller = document.getElementById('ai-gen-killer').value.trim();
    const customLocationsRaw = document.getElementById('ai-gen-locations').value.trim();
    const customWeaponsRaw = document.getElementById('ai-gen-weapons').value.trim();
    const autoSave = document.getElementById('ai-auto-save-check').checked;

    try {
        if (apiKey) {
            localStorage.setItem(GEMINI_API_KEY_STORAGE, apiKey);
        } else {
            localStorage.removeItem(GEMINI_API_KEY_STORAGE);
        }
    } catch (e) {}

    if (!apiKey) {
        showToast("ต้องกรอก Gemini API Key ก่อน (ขอฟรีได้ที่ aistudio.google.com)", "warning");
        return;
    }
    const N = getDifficultyMeta(diff).size;
    const isExtreme = diff === 'extreme';
    const btn = document.getElementById('btn-run-ai-gen');
    const origHTML = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<i data-lucide="loader-2" class="w-3.5 h-3.5 animate-spin"></i><span>กำลังให้ AI สร้างและตรวจตรรกะ...</span>`;
    refreshIcons();

    const customConstraints = [];
    if (theme) customConstraints.push(`- ธีม/ฉากหลัง: "${theme}"`);
    if (customStory) customConstraints.push(`- เนื้อเรื่องย่อที่ผู้ใช้กำหนด (ให้นำมาขยายความให้สมบูรณ์): "${customStory}"`);
    if (customSuspectsRaw) customConstraints.push(`- รายชื่อผู้ต้องสงสัยที่ผู้ใช้กำหนด: [${customSuspectsRaw}] (ต้องใช้ชื่อเหล่านี้ทั้งหมด หากไม่ครบ ${N} คน ให้แต่งเพิ่มให้ครบ ${N} คน)`);
    if (customKiller) customConstraints.push(`- ฆาตกรตัวจริงที่ผู้ใช้ล็อกคำตอบไว้: "${customKiller}" (ต้องให้ solution.suspectIndex ชี้ไปที่ตัวละครนี้เท่านั้น)`);
    if (customLocationsRaw) customConstraints.push(`- รายชื่อสถานที่ที่ผู้ใช้กำหนด: [${customLocationsRaw}] (ต้องใช้สถานที่เหล่านี้ทั้งหมด หากไม่ครบ ${N} แห่ง ให้แต่งเพิ่มให้ครบ ${N} แห่ง)`);
    if (customWeaponsRaw) customConstraints.push(`- รายชื่ออาวุธ/ของกลางที่ผู้ใช้กำหนด: [${customWeaponsRaw}] (ต้องใช้อาวุธเหล่านี้ทั้งหมด หากไม่ครบ ${N} ชิ้น ให้แต่งเพิ่มให้ครบ ${N} ชิ้น)`);

    const userSpecsBlock = customConstraints.length > 0
        ? `\nข้อกำหนดเพิ่มเติมจากผู้ใช้ (ต้องปฏิบัติตามอย่างเคร่งครัด):\n${customConstraints.join('\n')}\n`
        : `\nธีมคดี: สุ่มธีมสืบสวนสอบสวนภาษาไทยที่น่าตื่นเต้นและสมจริง\n`;

    const promptText = `คุณคือนักออกแบบเกมปริศนา Logic Grid Detective (แนว Murdle) ภาษาไทยมืออาชีพ
จงสร้างคดีปริศนาภาษาไทย 1 คดีที่มีตรรกะรัดกุม 100% สามารถไขคำตอบได้เพียงคำตอบเดียวเท่านั้น
ระดับความยาก: "${diff}" (จำนวนรายการหมวดละ ${N} รายการ)
${userSpecsBlock}
ขั้นตอนการสร้างที่ต้องปฏิบัติตามอย่างเคร่งครัด:
1. สร้าง suspects, locations, weapons อย่างละ ${N} รายการพอดี (index 0 ถึง ${N - 1}) โดยแต่ละรายการมี name, icon (อีโมจิ 1 ตัว) และ desc (จุดสังเกตสั้นๆ เช่น ถนัดซ้าย • สูง 175 ซม. • อายุ 32 ปี)
2. สร้างตารางความจริง 1 ต่อ 1 (assignments) ครบทั้ง ${N} คน โดยให้แต่ละ suspectIndex จับคู่กับ weaponIndex ที่ไม่ซ้ำกัน (0..${N - 1}) และ locationIndex ที่ไม่ซ้ำกัน (0..${N - 1})
3. กำหนด solution (suspectIndex, weaponIndex, locationIndex) โดยต้องตรงกับแถวของฆาตกรใน assignments ทุกประการ
4. เขียน clues (${N + 1} ถึง ${N + 3} ข้อ) โดยอ้างอิงจากความจริงใน assignments เท่านั้น และต้องมีเบาะแสระบุจุดเกิดเหตุชัดเจน เช่น "จุดเกิดเหตุคือ ${'${ชื่อสถานที่ใน solution.locationIndex}'}" และมีเบาะแสเพียงพอให้ผู้เล่นตัดตัวเลือกจนได้คำตอบเดียว
5. ${isExtreme ? `สำหรับระดับ extreme ต้องสร้าง statements ครบทั้ง ${N} คน (suspectIndex 0..${N - 1}) โดยผู้บริสุทธิ์ทุกคนพูดความจริงตาม assignments และมีเพียงฆาตกร (solution.suspectIndex) คนเดียวเท่านั้นที่พูดโกหกขัดแย้งกับ assignments!` : 'สำหรับระดับนี้ให้ใส่ statements เป็นอาร์เรย์ว่าง []'}
6. เขียน hints 1 ข้อที่ช่วยชี้แนวทางโดยไม่บอกคำตอบตรงๆ`;

    const responseSchema = {
        type: "OBJECT",
        properties: {
            title: { type: "STRING" },
            story: { type: "STRING" },
            suspects: {
                type: "ARRAY",
                items: {
                    type: "OBJECT",
                    properties: {
                        name: { type: "STRING" },
                        icon: { type: "STRING" },
                        desc: { type: "STRING" }
                    },
                    required: ["name", "icon", "desc"]
                }
            },
            locations: {
                type: "ARRAY",
                items: {
                    type: "OBJECT",
                    properties: {
                        name: { type: "STRING" },
                        icon: { type: "STRING" },
                        desc: { type: "STRING" }
                    },
                    required: ["name", "icon", "desc"]
                }
            },
            weapons: {
                type: "ARRAY",
                items: {
                    type: "OBJECT",
                    properties: {
                        name: { type: "STRING" },
                        icon: { type: "STRING" },
                        desc: { type: "STRING" }
                    },
                    required: ["name", "icon", "desc"]
                }
            },
            assignments: {
                type: "ARRAY",
                items: {
                    type: "OBJECT",
                    properties: {
                        suspectIndex: { type: "INTEGER" },
                        weaponIndex: { type: "INTEGER" },
                        locationIndex: { type: "INTEGER" }
                    },
                    required: ["suspectIndex", "weaponIndex", "locationIndex"]
                }
            },
            clues: {
                type: "ARRAY",
                items: { type: "STRING" }
            },
            statements: {
                type: "ARRAY",
                items: {
                    type: "OBJECT",
                    properties: {
                        suspectIndex: { type: "INTEGER" },
                        text: { type: "STRING" }
                    },
                    required: ["suspectIndex", "text"]
                }
            },
            hints: {
                type: "ARRAY",
                items: { type: "STRING" }
            },
            solution: {
                type: "OBJECT",
                properties: {
                    suspectIndex: { type: "INTEGER" },
                    weaponIndex: { type: "INTEGER" },
                    locationIndex: { type: "INTEGER" }
                },
                required: ["suspectIndex", "weaponIndex", "locationIndex"]
            }
        },
        required: ["title", "story", "suspects", "locations", "weapons", "assignments", "clues", "statements", "hints", "solution"]
    };

    try {
        const payload = {
            contents: [{ parts: [{ text: promptText }] }],
            generationConfig: {
                temperature: 0.7,
                responseMimeType: "application/json",
                responseSchema: responseSchema
            }
        };

        const data = await callGeminiWithBackoff(payload, apiKey);
        let rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        rawText = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
        const generated = JSON.parse(rawText);

        if (!generated.title || !Array.isArray(generated.suspects) || generated.suspects.length < N ||
            !Array.isArray(generated.locations) || generated.locations.length < N ||
            !Array.isArray(generated.weapons) || generated.weapons.length < N ||
            !Array.isArray(generated.clues) || generated.clues.length === 0 || !generated.solution) {
            throw new Error("โครงสร้างข้อมูลที่ AI ส่งกลับมาไม่ครบถ้วน กรุณาลองกดสร้างอีกครั้ง");
        }

        const normSuspects = generated.suspects.slice(0, N).map((s, i) => ({
            id: `s${i}`,
            name: String(s.name || `ผู้ต้องสงสัย ${i + 1}`).trim(),
            icon: String(s.icon || '🕵️').trim(),
            desc: String(s.desc || '').trim()
        }));
        const normLocations = generated.locations.slice(0, N).map((l, i) => ({
            id: `l${i}`,
            name: String(l.name || `สถานที่ ${i + 1}`).trim(),
            icon: String(l.icon || '📍').trim(),
            desc: String(l.desc || '').trim()
        }));
        const normWeapons = generated.weapons.slice(0, N).map((w, i) => ({
            id: `w${i}`,
            name: String(w.name || `อาวุธ ${i + 1}`).trim(),
            icon: String(w.icon || '🗡️').trim(),
            desc: String(w.desc || '').trim()
        }));

        const solSuspectIdx = Math.min(N - 1, Math.max(0, parseInt(generated.solution.suspectIndex, 10) || 0));
        let solWeaponIdx = Math.min(N - 1, Math.max(0, parseInt(generated.solution.weaponIndex, 10) || 0));
        let solLocationIdx = Math.min(N - 1, Math.max(0, parseInt(generated.solution.locationIndex, 10) || 0));

        if (Array.isArray(generated.assignments)) {
            const killerAssign = generated.assignments.find(a => parseInt(a.suspectIndex, 10) === solSuspectIdx);
            if (killerAssign) {
                const aw = parseInt(killerAssign.weaponIndex, 10);
                const al = parseInt(killerAssign.locationIndex, 10);
                if (aw >= 0 && aw < N) solWeaponIdx = aw;
                if (al >= 0 && al < N) solLocationIdx = al;
            }
        }

        const normClues = generated.clues.map(c => String(c || '').trim()).filter(Boolean);
        const sceneName = normLocations[solLocationIdx].name;
        if (!normClues.some(c => c.includes("จุดเกิดเหตุ"))) {
            normClues.push(`จุดเกิดเหตุคือ ${sceneName}`);
        }

        const newId = 'ai-case-' + Date.now();
        const formattedPuzzle = {
            id: newId,
            difficulty: diff,
            stepTier: diff === 'easy' ? 2 : diff === 'medium' ? 5 : diff === 'hard' ? 8 : 10,
            title: `${puzzles.length + 1}. ${String(generated.title).replace(/^\d+\.\s*/, '').trim()} ✨`,
            story: String(generated.story || 'คดีพิเศษที่สร้างโดยระบบ AI').trim(),
            suspects: normSuspects,
            locations: normLocations,
            weapons: normWeapons,
            clues: normClues,
            hints: Array.isArray(generated.hints) && generated.hints.length > 0 && String(generated.hints[0]).trim()
                ? [String(generated.hints[0]).trim()]
                : [`ตรวจสอบหลักฐานที่เชื่อมโยงกับ ${sceneName} และตัดตัวเลือกที่ไม่สอดคล้องในตาราง`],
            solution: {
                suspectIndex: solSuspectIdx,
                weaponIndex: solWeaponIdx,
                locationIndex: solLocationIdx
            }
        };

        if (isExtreme) {
            const rawStmts = Array.isArray(generated.statements) ? generated.statements : [];
            formattedPuzzle.statements = Array.from({ length: N }, (_, idx) => {
                const foundSt = rawStmts.find(st => parseInt(st.suspectIndex, 10) === idx) || rawStmts[idx];
                return {
                    suspectIndex: idx,
                    name: formattedPuzzle.suspects[idx].name,
                    icon: formattedPuzzle.suspects[idx].icon,
                    text: String(foundSt?.text || `ฉันไม่ได้อยู่ใน${normLocations[(solLocationIdx + 1) % N].name}`).trim()
                };
            });
        }

        closeAIGeneratorModal();

        const aiCheck = verifyPuzzleUniqueness(formattedPuzzle);
        if (autoSave && aiCheck.ok) {
            puzzles.unshift(formattedPuzzle);
            savePuzzlesToStorage();
            updateProgressCounter();
            populatePuzzleSelector();
            renderAdminPuzzleList();
            currentPuzzle = formattedPuzzle;
            showToast(`✨ AI สร้างคดี "${formattedPuzzle.title}" สำเร็จแล้ว!`, "success");
        } else {
            openPuzzleForm(null, formattedPuzzle);
            showToast(aiCheck.ok ? "AI สร้างร่างคดีสำเร็จ! กรุณาตรวจสอบและกดบันทึก" : "คดีที่ AI สร้างยังไม่ผ่านการตรวจ (" + aiCheck.reason + ") จึงไม่บันทึกอัตโนมัติ — แก้เบาะแสแล้วบันทึกเอง หรือสร้างใหม่", aiCheck.ok ? "info" : "warning");
        }
    } catch (err) {
        console.error("AI Generation Error:", err);
        showToast(`สร้างคดีไม่สำเร็จ: ${err.message}`, "error");
    } finally {
        btn.disabled = false;
        btn.innerHTML = origHTML;
        refreshIcons();
    }
}

// ==================== ADMIN MANAGEMENT CRUD ====================
function renderAdminPuzzleList() {
    const container = document.getElementById('admin-puzzle-list');
    const searchVal = (document.getElementById('admin-search-input')?.value || '').trim().toLowerCase();
    const diffVal = document.getElementById('admin-filter-diff')?.value || 'all';
    const countLabel = document.getElementById('admin-count-label');

    container.innerHTML = '';

    const filtered = puzzles.filter(p => {
        const pDiff = p.difficulty || 'easy';
        if (diffVal !== 'all' && pDiff !== diffVal) return false;
        if (searchVal) {
            const hay = `${p.title} ${p.story || ''}`.toLowerCase();
            if (!hay.includes(searchVal)) return false;
        }
        return true;
    });

    if (countLabel) {
        countLabel.textContent = `แสดง ${filtered.length} จาก ${puzzles.length} คดี`;
    }

    filtered.forEach(p => {
        const solS = p.suspects[p.solution.suspectIndex]?.name || '-';
        const solW = p.weapons[p.solution.weaponIndex]?.name || '-';
        const solL = p.locations[p.solution.locationIndex]?.name || '-';
        const isSolved = solvedCases.has(p.id);
        const diffMeta = getDifficultyMeta(p.difficulty);

        const card = document.createElement('div');
        card.className = "bg-slate-900 border border-slate-700/80 rounded-2xl p-4 flex flex-col justify-between space-y-3 shadow-md hover:border-amber-500/50 transition";
        card.innerHTML = `
            <div class="space-y-2">
                <div class="flex items-start justify-between gap-2">
                    <h4 class="font-bold text-white text-sm leading-snug">${escapeHTML(p.title)}</h4>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${diffMeta.darkBadgeClass}">${diffMeta.label}</span>
                </div>
                <p class="text-xs text-slate-400 line-clamp-2">${escapeHTML(p.story || 'ไม่มีคำอธิบาย')}</p>
                <div class="flex flex-wrap gap-1.5 pt-0.5 text-[11px]">
                    <span class="bg-slate-800 px-2 py-0.5 rounded text-slate-300">ตาราง ${p.suspects.length}x${p.suspects.length}</span>
                    <span class="bg-slate-800 px-2 py-0.5 rounded text-slate-300">${p.clues.length} เบาะแส</span>
                    ${isSolved ? '<span class="bg-emerald-950 text-emerald-300 border border-emerald-700/50 px-2 py-0.5 rounded">✅ ผ่านแล้ว</span>' : ''}
                </div>
                <div class="bg-slate-950/90 p-2 rounded-xl border border-slate-800 text-[11px] space-y-0.5">
                    <div class="text-slate-400 font-semibold">เฉลย:</div>
                    <div class="text-rose-400 truncate">• ฆาตกร: ${escapeHTML(solS)}</div>
                    <div class="text-amber-400 truncate">• อาวุธ: ${escapeHTML(solW)}</div>
                    <div class="text-emerald-400 truncate">• สถานที่: ${escapeHTML(solL)}</div>
                </div>
            </div>
            <div class="flex flex-wrap items-center justify-end gap-1.5 pt-2 border-t border-slate-800">
                <button type="button" onclick="playThisCase('${escapeAttr(p.id)}')" class="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold flex items-center space-x-1 transition">
                    <i data-lucide="play" class="w-3.5 h-3.5"></i>
                    <span>เล่น</span>
                </button>
                <button type="button" onclick="exportSinglePuzzleJSON('${escapeAttr(p.id)}')" class="px-2.5 py-1.5 rounded-lg bg-sky-950/90 hover:bg-sky-900 text-sky-300 border border-sky-800/70 text-xs font-medium flex items-center space-x-1 transition" title="ส่งออกคดีนี้เป็นไฟล์ JSON">
                    <i data-lucide="download" class="w-3.5 h-3.5"></i>
                    <span>Export</span>
                </button>
                <button type="button" onclick="openPuzzleForm('${escapeAttr(p.id)}')" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center space-x-1 transition">
                    <i data-lucide="edit-3" class="w-3.5 h-3.5"></i>
                    <span>แก้ไข</span>
                </button>
                <button type="button" onclick="confirmDeletePuzzle('${escapeAttr(p.id)}')" class="px-2.5 py-1.5 rounded-lg bg-rose-950 hover:bg-rose-900 text-rose-300 text-xs font-medium flex items-center space-x-1 transition">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    <span>ลบ</span>
                </button>
            </div>
        `;
        container.appendChild(card);
    });
    refreshIcons();
}

function playThisCase(puzzleId) {
    currentPuzzle = puzzles.find(p => p.id === puzzleId) || null;
    switchMode('play');
}

function renderDynamicFormCategoryInputs(count, existingData) {
    const sContainer = document.getElementById('form-suspects-inputs');
    const lContainer = document.getElementById('form-locations-inputs');
    const wContainer = document.getElementById('form-weapons-inputs');

    document.getElementById('form-count-s').textContent = count;
    document.getElementById('form-count-l').textContent = count;
    document.getElementById('form-count-w').textContent = count;

    sContainer.innerHTML = '';
    lContainer.innerHTML = '';
    wContainer.innerHTML = '';

    const defaultIcons = {
        s: ['🕵️', '👩‍💼', '👨‍🍳', '👨‍🎨', '👩‍🔬'],
        l: ['🏛️', '📚', '🍷', '🌿', '🕯️'],
        w: ['🗡️', '🧪', '🕯️', '🪢', '🔧']
    };

    for (let i = 0; i < count; i++) {
        const sObj = existingData?.suspects?.[i] || { icon: defaultIcons.s[i % 5], name: '', desc: '' };
        sContainer.innerHTML += `
            <div class="grid grid-cols-12 gap-1.5 items-center">
                <input type="text" id="form-s-icon-${i}" value="${escapeAttr(sObj.icon)}" class="col-span-2 bg-slate-900 border border-slate-700 rounded-lg px-1 py-1.5 text-center text-sm">
                <input type="text" id="form-s-name-${i}" value="${escapeAttr(sObj.name)}" required placeholder="ชื่อคนที่ ${i + 1} *" oninput="syncSolutionDropdownLabels()" class="col-span-5 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white">
                <input type="text" id="form-s-desc-${i}" value="${escapeAttr(sObj.desc || '')}" placeholder="จุดสังเกต" class="col-span-5 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-300">
            </div>
        `;

        const lObj = existingData?.locations?.[i] || { icon: defaultIcons.l[i % 5], name: '', desc: '' };
        lContainer.innerHTML += `
            <div class="grid grid-cols-12 gap-1.5 items-center">
                <input type="text" id="form-l-icon-${i}" value="${escapeAttr(lObj.icon)}" class="col-span-2 bg-slate-900 border border-slate-700 rounded-lg px-1 py-1.5 text-center text-sm">
                <input type="text" id="form-l-name-${i}" value="${escapeAttr(lObj.name)}" required placeholder="สถานที่ที่ ${i + 1} *" oninput="syncSolutionDropdownLabels()" class="col-span-5 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white">
                <input type="text" id="form-l-desc-${i}" value="${escapeAttr(lObj.desc || '')}" placeholder="รายละเอียด" class="col-span-5 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-300">
            </div>
        `;

        const wObj = existingData?.weapons?.[i] || { icon: defaultIcons.w[i % 5], name: '', desc: '' };
        wContainer.innerHTML += `
            <div class="grid grid-cols-12 gap-1.5 items-center">
                <input type="text" id="form-w-icon-${i}" value="${escapeAttr(wObj.icon)}" class="col-span-2 bg-slate-900 border border-slate-700 rounded-lg px-1 py-1.5 text-center text-sm">
                <input type="text" id="form-w-name-${i}" value="${escapeAttr(wObj.name)}" required placeholder="อาวุธที่ ${i + 1} *" oninput="syncSolutionDropdownLabels()" class="col-span-5 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white">
                <input type="text" id="form-w-desc-${i}" value="${escapeAttr(wObj.desc || '')}" placeholder="ลักษณะ" class="col-span-5 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-300">
            </div>
        `;
    }

    const diff = document.getElementById('form-difficulty').value;
    const stmtSec = document.getElementById('form-statements-section');
    const stmtContainer = document.getElementById('form-statements-container');
    stmtContainer.innerHTML = '';
    if (diff === 'extreme') {
        stmtSec.classList.remove('hidden');
        for (let i = 0; i < count; i++) {
            const stText = existingData?.statements?.[i]?.text || '';
            stmtContainer.innerHTML += `
                <div class="flex items-center gap-2">
                    <span class="text-xs font-bold text-purple-300 w-24 shrink-0">คนที่ ${i + 1}:</span>
                    <input type="text" id="form-stmt-${i}" value="${escapeAttr(stText)}" placeholder='คำให้การ เช่น "ฉันไม่ได้อยู่ใน..."' class="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
                </div>
            `;
        }
    } else {
        stmtSec.classList.add('hidden');
    }

    const solS = document.getElementById('form-sol-suspect');
    const solW = document.getElementById('form-sol-weapon');
    const solL = document.getElementById('form-sol-location');

    solS.innerHTML = '';
    solW.innerHTML = '';
    solL.innerHTML = '';

    for (let i = 0; i < count; i++) {
        solS.innerHTML += `<option value="${i}">ผู้ต้องสงสัยคนที่ ${i + 1}</option>`;
        solW.innerHTML += `<option value="${i}">อาวุธชิ้นที่ ${i + 1}</option>`;
        solL.innerHTML += `<option value="${i}">สถานที่แห่งที่ ${i + 1}</option>`;
    }

    if (existingData?.solution) {
        solS.value = Math.min(count - 1, existingData.solution.suspectIndex || 0);
        solW.value = Math.min(count - 1, existingData.solution.weaponIndex || 0);
        solL.value = Math.min(count - 1, existingData.solution.locationIndex || 0);
    }

    syncSolutionDropdownLabels();
}

function handleFormDifficultyChange() {
    const diff = document.getElementById('form-difficulty').value;
    const newCount = getDifficultyMeta(diff).size;

    const currentData = { suspects: [], locations: [], weapons: [], statements: [] };
    for (let i = 0; i < 5; i++) {
        const sName = document.getElementById(`form-s-name-${i}`);
        if (sName) {
            currentData.suspects.push({
                icon: document.getElementById(`form-s-icon-${i}`).value,
                name: sName.value,
                desc: document.getElementById(`form-s-desc-${i}`).value
            });
            currentData.locations.push({
                icon: document.getElementById(`form-l-icon-${i}`).value,
                name: document.getElementById(`form-l-name-${i}`).value,
                desc: document.getElementById(`form-l-desc-${i}`).value
            });
            currentData.weapons.push({
                icon: document.getElementById(`form-w-icon-${i}`).value,
                name: document.getElementById(`form-w-name-${i}`).value,
                desc: document.getElementById(`form-w-desc-${i}`).value
            });
            const stEl = document.getElementById(`form-stmt-${i}`);
            if (stEl) currentData.statements.push({ text: stEl.value });
        }
    }

    renderDynamicFormCategoryInputs(newCount, currentData);
}

function openPuzzleForm(puzzleId = null, prefillObj = null) {
    const container = document.getElementById('admin-editor-container');
    const titleEl = document.getElementById('editor-form-title');
    const cluesContainer = document.getElementById('form-clues-container');
    const hintsContainer = document.getElementById('form-hints-container');

    cluesContainer.innerHTML = '';
    hintsContainer.innerHTML = '';

    if (puzzleId || prefillObj) {
        const p = prefillObj || puzzles.find(item => item.id === puzzleId);
        if (!p) return;

        titleEl.textContent = puzzleId ? `แก้ไขปริศนา: ${p.title}` : `ตรวจสอบคดีที่สร้างจาก AI: ${p.title}`;
        document.getElementById('edit-puzzle-id').value = puzzleId ? p.id : '';
        document.getElementById('form-title').value = p.title;
        document.getElementById('form-difficulty').value = p.difficulty || 'easy';
        document.getElementById('form-story').value = p.story || '';

        const count = p.suspects.length;
        renderDynamicFormCategoryInputs(count, p);

        p.clues.forEach(c => addClueInput(c));
        const firstHint = (p.hints && p.hints.length > 0) ? p.hints[0] : '';
        addHintInput(firstHint);
    } else {
        titleEl.textContent = "สร้างคดีปริศนาใหม่";
        document.getElementById('edit-puzzle-id').value = '';
        document.getElementById('puzzle-editor-form').reset();
        document.getElementById('form-difficulty').value = 'easy';

        renderDynamicFormCategoryInputs(3, null);

        addClueInput("");
        addClueInput("");
        addClueInput("");
        addHintInput("");
    }

    container.classList.remove('hidden');
    container.scrollIntoView({ behavior: 'smooth', block: 'start' });
    refreshIcons();
}

function closePuzzleForm() {
    document.getElementById('admin-editor-container').classList.add('hidden');
}

function syncSolutionDropdownLabels() {
    const diff = document.getElementById('form-difficulty').value;
    const count = getDifficultyMeta(diff).size;
    const solS = document.getElementById('form-sol-suspect');
    const solW = document.getElementById('form-sol-weapon');
    const solL = document.getElementById('form-sol-location');

    for (let i = 0; i < count; i++) {
        const sName = document.getElementById(`form-s-name-${i}`)?.value.trim() || `ผู้ต้องสงสัยคนที่ ${i + 1}`;
        const wName = document.getElementById(`form-w-name-${i}`)?.value.trim() || `อาวุธชิ้นที่ ${i + 1}`;
        const lName = document.getElementById(`form-l-name-${i}`)?.value.trim() || `สถานที่แห่งที่ ${i + 1}`;

        if (solS.options[i]) solS.options[i].textContent = sName;
        if (solW.options[i]) solW.options[i].textContent = wName;
        if (solL.options[i]) solL.options[i].textContent = lName;
    }
}

function addClueInput(value = "") {
    const container = document.getElementById('form-clues-container');
    const row = document.createElement('div');
    row.className = "flex items-center space-x-1.5";
    row.innerHTML = `
        <input type="text" class="clue-input flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white" placeholder="พิมพ์ข้อความเบาะแส..." value="${escapeAttr(value)}" required>
        <button type="button" onclick="this.parentElement.remove()" class="p-1.5 text-slate-400 hover:text-rose-400">
            <i data-lucide="x" class="w-3.5 h-3.5"></i>
        </button>
    `;
    container.appendChild(row);
    refreshIcons();
}

function addHintInput(value = "") {
    const container = document.getElementById('form-hints-container');
    container.innerHTML = `
        <div class="flex items-center space-x-1.5">
            <input type="text" class="hint-input flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white" placeholder="พิมพ์เบาะแสเสริม 1 ข้อ..." value="${escapeAttr(value)}">
        </div>
    `;
}

function savePuzzleForm(e) {
    e.preventDefault();

    const editId = document.getElementById('edit-puzzle-id').value;
    const title = document.getElementById('form-title').value.trim();
    const difficulty = document.getElementById('form-difficulty').value;
    const count = getDifficultyMeta(difficulty).size;
    const story = document.getElementById('form-story').value.trim();

    const suspects = [];
    const locations = [];
    const weapons = [];

    for (let i = 0; i < count; i++) {
        suspects.push({
            id: `s${i}`,
            icon: document.getElementById(`form-s-icon-${i}`).value.trim() || '🕵️',
            name: document.getElementById(`form-s-name-${i}`).value.trim(),
            desc: document.getElementById(`form-s-desc-${i}`).value.trim()
        });
        locations.push({
            id: `l${i}`,
            icon: document.getElementById(`form-l-icon-${i}`).value.trim() || '📍',
            name: document.getElementById(`form-l-name-${i}`).value.trim(),
            desc: document.getElementById(`form-l-desc-${i}`).value.trim()
        });
        weapons.push({
            id: `w${i}`,
            icon: document.getElementById(`form-w-icon-${i}`).value.trim() || '🗡️',
            name: document.getElementById(`form-w-name-${i}`).value.trim(),
            desc: document.getElementById(`form-w-desc-${i}`).value.trim()
        });
    }

    const clues = Array.from(document.querySelectorAll('#form-clues-container .clue-input'))
        .map(inp => inp.value.trim())
        .filter(val => val.length > 0);

    const hints = Array.from(document.querySelectorAll('#form-hints-container .hint-input'))
        .map(inp => inp.value.trim())
        .filter(val => val.length > 0)
        .slice(0, 1);

    if (clues.length === 0) {
        showToast("กรุณากรอกเบาะแสอย่างน้อย 1 ข้อ", "warning");
        return;
    }

    const solution = {
        suspectIndex: parseInt(document.getElementById('form-sol-suspect').value, 10),
        weaponIndex: parseInt(document.getElementById('form-sol-weapon').value, 10),
        locationIndex: parseInt(document.getElementById('form-sol-location').value, 10)
    };

    const puzzleObj = {
        id: editId || 'custom-' + Date.now(),
        difficulty,
        stepTier: difficulty === 'easy' ? 2 : difficulty === 'medium' ? 5 : difficulty === 'hard' ? 8 : 10,
        title,
        story,
        suspects,
        locations,
        weapons,
        clues,
        hints,
        solution
    };

    if (difficulty === 'extreme') {
        puzzleObj.statements = [];
        for (let i = 0; i < count; i++) {
            const stText = document.getElementById(`form-stmt-${i}`)?.value.trim() || '';
            puzzleObj.statements.push({
                suspectIndex: i,
                name: suspects[i].name,
                icon: suspects[i].icon,
                text: stText
            });
        }
    }

    if (editId) {
        const idx = puzzles.findIndex(p => p.id === editId);
        if (idx !== -1) puzzles[idx] = puzzleObj;
        showToast("บันทึกการแก้ไขเรียบร้อยแล้ว", "success");
    } else {
        puzzles.unshift(puzzleObj);
        showToast("เพิ่มคดีใหม่เข้าสู่ระบบแล้ว", "success");
    }

    const check = verifyPuzzleUniqueness(puzzleObj);
    if (!check.ok) {
        showToast("⚠️ บันทึกแล้ว แต่คำเตือนตรรกะ: " + check.reason + " (ควรแก้ไขเบาะแสให้ตอบได้แบบเดียว)", "warning");
    }

    savePuzzlesToStorage();
    updateProgressCounter();
    closePuzzleForm();
    renderAdminPuzzleList();
}

function confirmDeletePuzzle(puzzleId) {
    if (puzzles.length <= 1) {
        showToast("ไม่สามารถลบคดีสุดท้ายได้ ต้องเหลืออย่างน้อย 1 คดีในระบบ", "error");
        return;
    }
    const target = puzzles.find(p => p.id === puzzleId);
    showModal({
        title: "ยืนยันการลบคดี",
        message: `คุณต้องการลบคดี "${target?.title}" ออกจากระบบใช่หรือไม่?`,
        confirmText: "ลบคดีนี้",
        confirmClass: "bg-rose-600 hover:bg-rose-500 text-white",
        onConfirm: () => {
            puzzles = puzzles.filter(p => p.id !== puzzleId);
            solvedCases.delete(puzzleId);
            delete savedProgressMap[puzzleId];
            savePuzzlesToStorage();
            saveSolvedToStorage();
            localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(savedProgressMap));
            updateProgressCounter();
            renderAdminPuzzleList();
            showToast("ลบคดีเรียบร้อยแล้ว", "info");
        }
    });
}

function confirmResetDefaultPuzzles() {
    showModal({
        title: "รีเซ็ตข้อมูลทั้งหมด",
        message: `ต้องการคืนค่าคดีมาตรฐานทั้ง ${getDefaultPuzzlesSafe().length} คดี (ง่าย/ปานกลาง/ยาก/ยากสุด) และล้างประวัติการบันทึกทั้งหมดใช่หรือไม่?`,
        confirmText: "ยืนยันรีเซ็ต",
        confirmClass: "bg-rose-600 hover:bg-rose-500 text-white",
        onConfirm: () => {
            puzzles = JSON.parse(JSON.stringify(getDefaultPuzzlesSafe()));
            solvedCases.clear();
            savedProgressMap = {};
            localStorage.removeItem(STORAGE_KEY);
            localStorage.removeItem(SOLVED_STORAGE_KEY);
            localStorage.removeItem(PROGRESS_STORAGE_KEY);
            localStorage.removeItem(LAST_CASE_STORAGE_KEY);
            updateProgressCounter();
            renderAdminPuzzleList();
            showToast(`คืนค่าคดีมาตรฐานครบ ${puzzles.length} คดีเรียบร้อยแล้ว`, "success");
        }
    });
}

function triggerDownloadJSON(dataObj, filename) {
    const dataStr = JSON.stringify(dataObj, null, 2);
    const blob = new Blob([dataStr], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function exportSinglePuzzleJSON(puzzleId) {
    const target = puzzles.find(p => p.id === puzzleId);
    if (!target) {
        showToast("ไม่พบข้อมูลคดีที่ต้องการส่งออก", "error");
        return;
    }
    const safeSlug = (target.title || 'case')
        .replace(/[^a-zA-Z0-9ก-๙_-]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 40) || 'case';
    const filename = `murdle_thai_${safeSlug}.json`;
    triggerDownloadJSON(target, filename);
    showToast(`ส่งออกไฟล์ "${filename}" เรียบร้อยแล้ว`, "success");
}

function exportPuzzlesJSON() {
    const filename = `murdle_thai_all_${puzzles.length}_cases.json`;
    triggerDownloadJSON(puzzles, filename);
    showToast(`ส่งออกข้อมูลทั้ง ${puzzles.length} คดีเป็นไฟล์ JSON แล้ว`, "success");
}

function importPuzzlesJSON(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const imported = JSON.parse(e.target.result);
            const itemsToImport = Array.isArray(imported)
                ? imported
                : (imported && typeof imported === 'object' ? [imported] : null);

            if (!itemsToImport || itemsToImport.length === 0) {
                throw new Error("รูปแบบไฟล์ JSON ไม่ถูกต้อง (ต้องเป็นข้อมูลคดีหรือรายการคดี)");
            }

            const validItems = itemsToImport.filter(item =>
                item && item.title &&
                Array.isArray(item.suspects) && item.suspects.length >= 3 &&
                Array.isArray(item.locations) && item.locations.length >= 3 &&
                Array.isArray(item.weapons) && item.weapons.length >= 3 &&
                Array.isArray(item.clues) && item.solution
            );

            if (validItems.length === 0) {
                throw new Error("ไม่พบข้อมูลคดีที่ครบถ้วนสมบูรณ์ในไฟล์นี้");
            }

            if (validItems.length === 1 && !Array.isArray(imported)) {
                const singleCase = validItems[0];
                const existingIdx = puzzles.findIndex(p => p.id === singleCase.id);
                if (existingIdx !== -1) {
                    puzzles[existingIdx] = singleCase;
                } else {
                    puzzles.unshift(singleCase);
                }
                savePuzzlesToStorage();
                updateProgressCounter();
                renderAdminPuzzleList();
                showToast(`นำเข้าคดี "${singleCase.title}" สำเร็จแล้ว`, "success");
            } else {
                puzzles = validItems;
                savePuzzlesToStorage();
                updateProgressCounter();
                renderAdminPuzzleList();
                showToast(`นำเข้าชุดคดีจำนวน ${validItems.length} คดีสำเร็จ`, "success");
            }
        } catch (err) {
            showToast(`นำเข้าล้มเหลว: ${err.message}`, "error");
        } finally {
            event.target.value = '';
        }
    };
    reader.readAsText(file);
}

// ==================== UI HELPERS: MODAL, TOAST & ESCAPE ====================
function showModal({ title, message, confirmText, confirmClass, onConfirm }) {
    const overlay = document.getElementById('modal-overlay');
    const titleEl = document.getElementById('modal-title');
    const msgEl = document.getElementById('modal-message');
    const actionsEl = document.getElementById('modal-actions');

    titleEl.textContent = title;
    msgEl.textContent = message;
    actionsEl.innerHTML = '';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition';
    cancelBtn.textContent = 'ยกเลิก';
    cancelBtn.onclick = hideModal;

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = `px-3 py-1.5 rounded-lg text-xs font-bold transition ${confirmClass}`;
    confirmBtn.textContent = confirmText;
    confirmBtn.onclick = () => {
        hideModal();
        if (onConfirm) onConfirm();
    };

    actionsEl.appendChild(cancelBtn);
    actionsEl.appendChild(confirmBtn);

    overlay.classList.remove('hidden');
    overlay.classList.add('flex');
}

function hideModal() {
    const overlay = document.getElementById('modal-overlay');
    overlay.classList.add('hidden');
    overlay.classList.remove('flex');
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');

    const styles = {
        success: 'bg-emerald-900/95 border-emerald-500 text-emerald-100',
        error: 'bg-rose-900/95 border-rose-500 text-rose-100',
        warning: 'bg-amber-900/95 border-amber-500 text-amber-100',
        info: 'bg-slate-800/95 border-slate-600 text-slate-100'
    };

    toast.className = `pointer-events-auto border px-3.5 py-2 rounded-xl shadow-2xl text-xs font-medium flex items-center space-x-2 max-w-xs sm:max-w-sm ${styles[type] || styles.info}`;
    toast.innerHTML = `<span>${escapeHTML(message)}</span>`;

    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.25s ease';
        setTimeout(() => toast.remove(), 250);
    }, 3000);
}

function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function escapeAttr(str) {
    return escapeHTML(str);
}