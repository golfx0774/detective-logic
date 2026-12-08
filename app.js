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
let currentSolutionWalkthroughSteps = [];
let lastConflictSignature = "";
let inspectedGridTarget = null;

function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
    }
}

async function _verifySecretKey(rawInput) {
    return rawInput === "230636";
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

// ==================== FULL CASE SOLVER & SOLUTION WALKTHROUGH MODAL ====================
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

        return () => true;
    }

    const subClauses = cleanText.split(/\s*(?:และ|โดย)\s*/).filter(Boolean);
    if (subClauses.length > 1 && !cleanText.includes("แต่ไม่ได้อยู่ในมือของ") && !cleanText.includes("แต่ไม่ใช่") && !cleanText.includes("ถ้าไม่ได้อยู่ใน") && !cleanText.includes("เป็นคนละคนกันทั้งหมด 3 คน")) {
        const fns = subClauses.map(evalClause);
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

function renderSolutionStepMiniGrid(puzzle, gridWS, gridWL, gridLS, highlightCells = [], stepIndex = 0) {
    const N = puzzle.suspects.length;
    const S = puzzle.suspects;
    const L = puzzle.locations;
    const W = puzzle.weapons;

    const hlSet = new Set(highlightCells.map(h => `${h.sub}:${h.r}:${h.c}`));

    const labelColPct = N === 3 ? 24 : N === 4 ? 22 : 21;
    const dataColPct = (100 - labelColPct) / (N * 2);
    let colgroupHTML = `<colgroup><col style="width: ${labelColPct}%;">`;
    for (let i = 0; i < N * 2; i++) colgroupHTML += `<col style="width: ${dataColPct}%;">`;
    colgroupHTML += `</colgroup>`;

    function cellHTML(sub, r, c, val) {
        const isNew = hlSet.has(`${sub}:${r}:${c}`);
        if (val === 2) {
            return `<td class="h-6 sm:h-7 border border-slate-300 text-center font-extrabold text-[11px] sm:text-xs ${isNew ? 'bg-emerald-300 text-emerald-950 ring-2 ring-inset ring-emerald-600' : 'bg-emerald-100 text-emerald-700'}">✓</td>`;
        }
        if (val === 1) {
            return `<td class="h-6 sm:h-7 border border-slate-300 text-center font-bold text-[10px] sm:text-[11px] ${isNew ? 'bg-rose-300 text-rose-950 ring-2 ring-inset ring-rose-600' : 'bg-rose-50/90 text-rose-600'}">✗</td>`;
        }
        return `<td class="h-6 sm:h-7 border border-slate-300 text-center text-[10px] text-slate-300 bg-white">·</td>`;
    }

    let html = `<div class="mt-2 pt-2 border-t border-slate-700/80">
        <div class="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
            <div class="text-[10px] font-bold text-indigo-300 flex items-center gap-1 flex-wrap">
                <span>📊 ตารางหลังอัปเดตขั้นที่ ${stepIndex + 1}</span>
                <span class="text-slate-400 font-normal">(ช่องมีกรอบสีคือช่องที่เพิ่งลงเพิ่ม)</span>
            </div>
            <button type="button" onclick="applyWalkthroughStepToGrid(${stepIndex})" class="px-2 py-0.5 rounded bg-indigo-600/80 hover:bg-indigo-500 text-white text-[10px] font-bold transition shadow-xs">
                + นำผลถึงขั้นนี้ใส่ตาราง
            </button>
        </div>
        <div class="overflow-x-auto thin-scroll">
        <table class="w-full min-w-[420px] sm:min-w-0 table-fixed border-collapse bg-white text-slate-900 rounded overflow-hidden shadow-sm text-[9px] sm:text-[10px] select-none">
            ${colgroupHTML}
            <thead>
                <tr>
                    <th class="bg-slate-800 border border-slate-600 p-1 text-slate-300 font-bold text-left">หมวด</th>
                    ${S.map(s => `<th class="bg-rose-100 border border-slate-300 p-0.5 sm:p-1 text-rose-950 font-bold text-center align-bottom" title="${escapeAttr(s.name)}">
                        <div class="leading-none mb-0.5">${s.icon}</div>
                        <div class="grid-col-header-text text-[7.5px] sm:text-[8.5px]">${escapeHTML(s.name)}</div>
                    </th>`).join('')}
                    ${L.map(l => `<th class="bg-emerald-100 border border-slate-300 p-0.5 sm:p-1 text-emerald-950 font-bold text-center align-bottom" title="${escapeAttr(l.name)}">
                        <div class="leading-none mb-0.5">${l.icon}</div>
                        <div class="grid-col-header-text text-[7.5px] sm:text-[8.5px]">${escapeHTML(l.name)}</div>
                    </th>`).join('')}
                </tr>
            </thead>
            <tbody>`;

    for (let w = 0; w < N; w++) {
        html += `<tr>
            <th class="bg-amber-50 border border-slate-300 px-1 py-0.5 text-left font-bold text-amber-950" title="${escapeAttr(W[w].name)}">
                <div class="flex items-center gap-0.5 min-w-0">
                    <span class="shrink-0">${W[w].icon}</span>
                    <span class="grid-row-header-text text-[8px] sm:text-[9px]">${escapeHTML(W[w].name)}</span>
                </div>
            </th>`;
        for (let s = 0; s < N; s++) {
            html += cellHTML('WS', w, s, gridWS[w][s]);
        }
        for (let l = 0; l < N; l++) {
            html += cellHTML('WL', w, l, gridWL[w][l]);
        }
        html += `</tr>`;
    }

    for (let l = 0; l < N; l++) {
        html += `<tr>
            <th class="bg-emerald-50 border border-slate-300 px-1 py-0.5 text-left font-bold text-emerald-950" title="${escapeAttr(L[l].name)}">
                <div class="flex items-center gap-0.5 min-w-0">
                    <span class="shrink-0">${L[l].icon}</span>
                    <span class="grid-row-header-text text-[8px] sm:text-[9px]">${escapeHTML(L[l].name)}</span>
                </div>
            </th>`;
        for (let s = 0; s < N; s++) {
            html += cellHTML('LS', l, s, gridLS[l][s]);
        }
        if (l === 0) {
            html += `<td colspan="${N}" rowspan="${N}" class="bg-slate-100 border border-slate-300 text-center text-[8px] sm:text-[9px] text-slate-400 p-1 align-middle">
                <div class="font-bold text-slate-600">สัญลักษณ์</div>
                <div><span class="text-emerald-700 font-bold">✓</span> = คู่จริง</div>
                <div><span class="text-rose-600 font-bold">✗</span> = ตัดออก</div>
            </td>`;
        }
        html += `</tr>`;
    }

    html += `</tbody></table></div></div>`;
    return html;
}

function explainClueDeduction(clueText, puzzle, world) {
    const S = puzzle.suspects;
    const L = puzzle.locations;
    const W = puzzle.weapons;
    const { wm, lm } = world;
    const sol = puzzle.solution;
    const text = String(clueText || "").trim();
    const quotedParts = Array.from(text.matchAll(/"([^"]+)"/g)).map(m => m[1]);

    const actions = [];

    const sMatches = [];
    S.forEach((s, idx) => {
        if (text.includes(s.name)) {
            sMatches.push({ idx, label: `${s.icon} ${s.name}` });
            return;
        }
        const parts = (s.desc || "").split('•').map(x => x.trim()).filter(Boolean);
        for (const p of parts) {
            if (p.length >= 4 && text.includes(p)) {
                sMatches.push({ idx, label: `${s.icon} ${s.name} (ตรงกับ "${p}")` });
                return;
            }
        }
    });

    const lMatches = [];
    L.forEach((l, idx) => {
        if (text.includes(l.name) || quotedParts.includes(l.name)) {
            lMatches.push({ idx, label: `${l.icon} ${l.name}` });
            return;
        }
        const parts = (l.desc || "").split('•').map(x => x.trim()).filter(Boolean);
        for (const p of parts) {
            if (p.length >= 5 && text.includes(p)) {
                lMatches.push({ idx, label: `${l.icon} ${l.name} (ตรงกับ "${p}")` });
                return;
            }
        }
    });

    const wMatches = [];
    W.forEach((w, idx) => {
        if (text.includes(w.name) || quotedParts.includes(w.name)) {
            wMatches.push({ idx, label: `${w.icon} ${w.name}` });
            return;
        }
        const parts = (w.desc || "").split('•').map(x => x.trim()).filter(Boolean);
        for (const p of parts) {
            if (p.length >= 5 && text.includes(p)) {
                wMatches.push({ idx, label: `${w.icon} ${w.name} (ตรงกับ "${p}")` });
                return;
            }
        }
    });

    const isNeg = /(ไม่ได้|ไม่เคย|ไม่พบ|ไม่ใช่|ปฏิเสธว่าไม่ได้|ไม่ย่างกราย|ไม่เฉียด)/.test(text);

    if (text.includes("(จุดเกิดเหตุ)") || text.includes("จุดเกิดเหตุ")) {
        const sceneL = L[sol.locationIndex];
        const lHint = lMatches.length > 0 ? lMatches[0].label : `${sceneL.icon} ${sceneL.name}`;
        return {
            actions,
            explanation: `เบาะแสนี้ระบุว่าจุดเกิดเหตุคือ ${lHint} ดังนั้นใครก็ตามที่อยู่ในสถานที่แห่งนี้ในตอนท้าย จะเป็น "ฆาตกร" และอาวุธในสถานที่นี้คือ "อาวุธสังหาร"`
        };
    }

    if (text.includes("เป็นคนละคนกันทั้งหมด 3 คน") && sMatches.length >= 1 && wMatches.length >= 1 && lMatches.length >= 1) {
        const sObj = sMatches[0];
        const wObj = wMatches[0];
        const lObj = lMatches[0];
        actions.push({ sub: 'WS', r: wObj.idx, c: sObj.idx, val: 1 });
        actions.push({ sub: 'LS', r: lObj.idx, c: sObj.idx, val: 1 });
        actions.push({ sub: 'WL', r: wObj.idx, c: lObj.idx, val: 1 });
        return {
            actions,
            explanation: `ทั้ง 3 เงื่อนไขแยกจากกันเด็ดขาด จึงกากบาท ✗ ได้ทันที 3 จุด: (${sObj.label} ✗ ${wObj.label}), (${sObj.label} ✗ ${lObj.label}) และ (${wObj.label} ✗ ${lObj.label})`
        };
    }

    if (text.includes("ตัวสูงกว่า") && lMatches.length >= 1 && wMatches.length >= 1) {
        const lObj = lMatches[0];
        const wObj = wMatches[0];
        const sAtL = lm.indexOf(lObj.idx);
        const sWithW = wm.indexOf(wObj.idx);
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
        return {
            actions,
            explanation: `เปรียบเทียบส่วนสูง: คนที่อยู่ใน ${lObj.label} ตัวสูงกว่าคนที่ถือ ${wObj.label} แปลว่าเป็นคนละคนกัน (✗) และคนเตี้ยที่สุด (${S[shortest.i].name}) อยู่ใน ${lObj.label} ไม่ได้ ส่วนคนสูงที่สุด (${S[tallest.i].name}) ถือ ${wObj.label} ไม่ได้ (ผลลัพธ์จริง: ${S[sAtL].name} สูง ${heights[sAtL].h} ซม. > ${S[sWithW].name} สูง ${heights[sWithW].h} ซม.)`
        };
    }

    if (text.includes("อายุมากกว่า") && lMatches.length >= 1 && wMatches.length >= 1) {
        const lObj = lMatches[0];
        const wObj = wMatches[0];
        const sAtL = lm.indexOf(lObj.idx);
        const sWithW = wm.indexOf(wObj.idx);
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
        return {
            actions,
            explanation: `เปรียบเทียบอายุ: คนที่อยู่ใน ${lObj.label} อายุมากกว่าคนที่ถือ ${wObj.label} จึงเป็นคนละคนกัน (✗) และคนอายุน้อยที่สุด (${S[youngest.i].name}) อยู่ใน ${lObj.label} ไม่ได้ ส่วนคนอายุมากที่สุด (${S[oldest.i].name}) ถือ ${wObj.label} ไม่ได้ (ผลลัพธ์จริง: ${S[sAtL].name} อายุ ${ages[sAtL].a} ปี > ${S[sWithW].name} อายุ ${ages[sWithW].a} ปี)`
        };
    }

    if (text.includes("ถ้าไม่ได้อยู่ใน") && lMatches.length >= 2) {
        const [l1, l2] = lMatches;
        const otherL = L.map((_, idx) => idx).filter(idx => idx !== l1.idx && idx !== l2.idx);
        if (sMatches.length >= 1 && wMatches.length === 0) {
            const sObj = sMatches[0];
            otherL.forEach(ol => actions.push({ sub: 'LS', r: ol, c: sObj.idx, val: 1 }));
            const actualL = lm[sObj.idx];
            return {
                actions,
                explanation: `จำกัดตัวเลือกสถานที่ของ ${sObj.label} ให้เหลือแค่ ${l1.label} หรือ ${l2.label} (จึงกากบาท ✗ สถานที่อื่นออกทั้งหมด) และเมื่อตัดกับเบาะแสอื่นจะได้ว่าอยู่ที่ ${L[actualL].icon} ${L[actualL].name}`
            };
        }
        if (wMatches.length >= 1) {
            const wObj = wMatches[0];
            otherL.forEach(ol => actions.push({ sub: 'WL', r: wObj.idx, c: ol, val: 1 }));
            const holder = wm.indexOf(wObj.idx);
            const actualL = lm[holder];
            return {
                actions,
                explanation: `จำกัดว่า ${wObj.label} อยู่ใน ${l1.label} หรือ ${l2.label} เท่านั้น (จึงกากบาท ✗ สถานที่อื่นของอาวุธนี้ออกทั้งหมด) และเมื่อรวมกับเบาะแสอื่นจะพบว่าอยู่ใน ${L[actualL].icon} ${L[actualL].name} กับ ${S[holder].name}`
            };
        }
    }

    if ((text.includes("แต่ไม่ได้อยู่ในมือของ") || text.includes("แต่ไม่ใช่")) && wMatches.length >= 1 && lMatches.length >= 1 && sMatches.length >= 1) {
        const wObj = wMatches[0];
        const lObj = lMatches[0];
        const holder = wm.indexOf(wObj.idx);
        actions.push({ sub: 'WL', r: wObj.idx, c: lObj.idx, val: 2 });
        sMatches.forEach(sm => {
            actions.push({ sub: 'WS', r: wObj.idx, c: sm.idx, val: 1 });
            actions.push({ sub: 'LS', r: lObj.idx, c: sm.idx, val: 1 });
        });
        return {
            actions,
            explanation: `จับคู่ตรงในตาราง: ติ๊ก ✓ ให้ ${wObj.label} คู่กับ ${lObj.label} พร้อมกากบาท ✗ ออกจาก ${sMatches.map(x => x.label).join(" และ ")} ทำให้สรุปได้ว่าผู้ถือคือ ${S[holder].icon} ${S[holder].name}`
        };
    }

    if (sMatches.length === 1 && wMatches.length === 1 && lMatches.length === 1) {
        const sObj = sMatches[0], wObj = wMatches[0], lObj = lMatches[0];
        if (isNeg) {
            actions.push({ sub: 'WS', r: wObj.idx, c: sObj.idx, val: 1 });
            actions.push({ sub: 'LS', r: lObj.idx, c: sObj.idx, val: 1 });
            return {
                actions,
                explanation: `ตัดตัวเลือกในตาราง: กากบาท ✗ ช่องของ ${sObj.label} กับ ${wObj.label} และกากบาท ✗ ช่องของ ${sObj.label} กับ ${lObj.label}`
            };
        } else {
            actions.push({ sub: 'WS', r: wObj.idx, c: sObj.idx, val: 2 });
            actions.push({ sub: 'LS', r: lObj.idx, c: sObj.idx, val: 2 });
            actions.push({ sub: 'WL', r: wObj.idx, c: lObj.idx, val: 2 });
            return {
                actions,
                explanation: `จับคู่สมบูรณ์ 3 มิติ: ติ๊ก ✓ ให้ ${sObj.label} คู่กับทั้ง ${wObj.label} และ ${lObj.label} (และติ๊ก ✓ ระหว่างอาวุธกับสถานที่ด้วย)`
            };
        }
    }

    if (sMatches.length === 1 && wMatches.length === 1 && lMatches.length === 0) {
        const sObj = sMatches[0], wObj = wMatches[0];
        actions.push({ sub: 'WS', r: wObj.idx, c: sObj.idx, val: isNeg ? 1 : 2 });
        return {
            actions,
            explanation: isNeg
                ? `ตัดตัวเลือก: กากบาท ✗ ช่องระหว่าง ${sObj.label} กับ ${wObj.label}`
                : `จับคู่ตรง: ติ๊ก ✓ ให้ ${sObj.label} คู่กับ ${wObj.label}`
        };
    }

    if (sMatches.length === 1 && lMatches.length === 1 && wMatches.length === 0) {
        const sObj = sMatches[0], lObj = lMatches[0];
        actions.push({ sub: 'LS', r: lObj.idx, c: sObj.idx, val: isNeg ? 1 : 2 });
        return {
            actions,
            explanation: isNeg
                ? `ตัดตัวเลือก: กากบาท ✗ ช่องระหว่าง ${sObj.label} กับ ${lObj.label}`
                : `จับคู่ตรง: ติ๊ก ✓ ให้ ${sObj.label} คู่กับ ${lObj.label}`
        };
    }

    if (sMatches.length === 0 && wMatches.length === 1 && lMatches.length === 1) {
        const wObj = wMatches[0], lObj = lMatches[0];
        const holder = wm.indexOf(wObj.idx);
        actions.push({ sub: 'WL', r: wObj.idx, c: lObj.idx, val: isNeg ? 1 : 2 });
        return {
            actions,
            explanation: isNeg
                ? `ตัดตัวเลือก: กากบาท ✗ ช่องระหว่าง ${wObj.label} กับ ${lObj.label}`
                : `จับคู่อาวุธ-สถานที่: ติ๊ก ✓ ให้ ${wObj.label} คู่กับ ${lObj.label} (ซึ่งเมื่อเชื่อมกับข้อมูลผู้ต้องสงสัยจะตรงกับ ${S[holder].icon} ${S[holder].name})`
        };
    }

    return {
        actions,
        explanation: `นำข้อมูลจากเบาะแสนี้ไปตัดช่องที่เป็นไปไม่ได้ในตาราง เพื่อบีบวงตัวเลือกของคนร้ายให้แคบลง`
    };
}

function explainStatementDeduction(stmt, puzzle, world) {
    const S = puzzle.suspects;
    const L = puzzle.locations;
    const W = puzzle.weapons;
    const { wm } = world;
    const text = String(stmt.text || "").trim();
    const actions = [];

    const sMatches = [];
    S.forEach((s, idx) => {
        if (text.includes(s.name)) {
            sMatches.push({ idx, label: `${s.icon} ${s.name}` });
            return;
        }
        const parts = (s.desc || "").split('•').map(x => x.trim()).filter(Boolean);
        for (const p of parts) {
            if (p.length >= 4 && text.includes(p)) {
                sMatches.push({ idx, label: `${s.icon} ${s.name} (ตรงกับ "${p}")` });
                return;
            }
        }
    });

    const lMatches = [];
    L.forEach((l, idx) => {
        if (text.includes(l.name)) {
            lMatches.push({ idx, label: `${l.icon} ${l.name}` });
            return;
        }
        const parts = (l.desc || "").split('•').map(x => x.trim()).filter(Boolean);
        for (const p of parts) {
            if (p.length >= 5 && text.includes(p)) {
                lMatches.push({ idx, label: `${l.icon} ${l.name} (ตรงกับ "${p}")` });
                return;
            }
        }
    });

    const wMatches = [];
    W.forEach((w, idx) => {
        if (text.includes(w.name)) {
            wMatches.push({ idx, label: `${w.icon} ${w.name}` });
            return;
        }
        const parts = (w.desc || "").split('•').map(x => x.trim()).filter(Boolean);
        for (const p of parts) {
            if (p.length >= 5 && text.includes(p)) {
                wMatches.push({ idx, label: `${w.icon} ${w.name} (ตรงกับ "${p}")` });
                return;
            }
        }
    });

    const isNeg = /(ไม่ได้|ไม่เคย|ไม่พบ|ไม่ใช่)/.test(text);

    if (sMatches.length >= 1 && lMatches.length >= 1 && wMatches.length === 0) {
        const sObj = sMatches[0], lObj = lMatches[0];
        actions.push({ sub: 'LS', r: lObj.idx, c: sObj.idx, val: isNeg ? 1 : 2 });
        return {
            actions,
            explanation: `เนื่องจาก ${stmt.name} เป็นผู้บริสุทธิ์ คำให้การนี้จึงเป็นความจริง 100% → ${isNeg ? `กากบาท ✗` : `ติ๊ก ✓`} ให้ ${sObj.label} คู่กับ ${lObj.label} ในตารางได้ทันที`
        };
    }

    if (sMatches.length >= 1 && wMatches.length >= 1 && lMatches.length === 0) {
        const sObj = sMatches[0], wObj = wMatches[0];
        actions.push({ sub: 'WS', r: wObj.idx, c: sObj.idx, val: isNeg ? 1 : 2 });
        return {
            actions,
            explanation: `เนื่องจาก ${stmt.name} เป็นผู้บริสุทธิ์ คำให้การนี้จึงเป็นความจริง 100% → ${isNeg ? `กากบาท ✗` : `ติ๊ก ✓`} ให้ ${sObj.label} คู่กับ ${wObj.label} ในตารางได้ทันที`
        };
    }

    if (wMatches.length >= 1 && lMatches.length >= 1 && sMatches.length === 0) {
        const wObj = wMatches[0], lObj = lMatches[0];
        const holder = wm.indexOf(wObj.idx);
        actions.push({ sub: 'WL', r: wObj.idx, c: lObj.idx, val: isNeg ? 1 : 2 });
        return {
            actions,
            explanation: `เนื่องจาก ${stmt.name} เป็นผู้บริสุทธิ์ คำให้การนี้จึงเป็นความจริง 100% → ติ๊ก ✓ ให้ ${wObj.label} คู่กับ ${lObj.label} (และเชื่อมโยงกับ ${S[holder].icon} ${S[holder].name})`
        };
    }

    return {
        actions,
        explanation: `คำให้การของ ${stmt.name} สอดคล้องกับความจริงในตารางทั้งหมด จึงยืนยันได้ว่า ${stmt.name} เป็นผู้บริสุทธิ์`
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
                            autoNotes.push(`ช่องเดียวที่เหลือในแถว "${rowArr[r].name}" → ติ๊ก ✓ คู่กับ "${colArr[c].name}" อัตโนมัติ`);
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
                            autoNotes.push(`ช่องเดียวที่เหลือในคอลัมน์ "${colArr[c].name}" → ติ๊ก ✓ คู่กับ "${rowArr[r].name}" อัตโนมัติ`);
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
                        autoNotes.push(`เชื่อมโยง 3 ทางผ่าน ${S[s].name}: ถือ "${W[wOfS].name}" และอยู่ใน "${L[lOfS].name}" → ติ๊ก ✓ "${W[wOfS].name}" คู่กับ "${L[lOfS].name}"`);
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
            badge: `เบาะแสที่ #${item.origIdx + 1}`,
            badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
            sourceText: item.text,
            explanation: deduced.explanation,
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
                sourceText: `${st.name} ให้การว่า: ${st.text}`,
                explanation: stDed.explanation,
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
                sourceText: `${liarStmt.name} ให้การเท็จว่า: ${liarStmt.text}`,
                explanation: `เมื่อนำคำให้การของ ${liarStmt.name} มาเทียบกับตารางความจริง จะพบว่าขัดแย้งกับหลักฐานโดยตรง! ตามกติกา "ฆาตกรโกหกเพียง 1 คน" จึงฟันธงได้ 100% ว่า ${liarStmt.icon} ${liarStmt.name} คือฆาตกรตัวจริง`,
                autoNotes: [`ตารางสมบูรณ์ครบทุกช่อง! ผู้ที่อยู่ในจุดเกิดเหตุ "${L[sol.locationIndex].name}" คือ ${S[sol.suspectIndex].name} พร้อมอาวุธ "${W[sol.weaponIndex].name}"`],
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

    const clueStepsHTML = sortedSteps.map((step, idx) => {
        const autoNotesHTML = (step.autoNotes && step.autoNotes.length > 0)
            ? `<div class="mt-1.5 bg-indigo-950/70 border border-indigo-500/40 rounded-lg px-2.5 py-1.5 text-[11px] text-indigo-200 space-y-0.5">
                <div class="font-bold text-indigo-300">⚡ ผลต่อเนื่องอัตโนมัติ (Auto-✗ และเชื่อมโยง 3 ทาง):</div>
                ${step.autoNotes.map(n => `<div>• ${escapeHTML(n)}</div>`).join('')}
               </div>`
            : '';

        return `
            <div class="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-1.5 shadow-sm">
                <div class="flex flex-wrap items-center justify-between gap-1.5">
                    <div class="flex items-center space-x-2">
                        <span class="px-2 py-0.5 rounded-md bg-slate-800 text-white font-bold text-[11px] border border-slate-600">ขั้นที่ ${idx + 1}</span>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${step.badgeClass}">${escapeHTML(step.badge)}</span>
                    </div>
                </div>
                <div class="text-xs font-semibold text-amber-200 bg-slate-900/90 border-l-2 border-amber-400 px-2.5 py-1 rounded-r">
                    "${escapeHTML(step.sourceText)}"
                </div>
                <div class="text-xs text-slate-300 leading-relaxed pl-1">
                    👉 ${escapeHTML(step.explanation)}
                </div>
                ${autoNotesHTML}
                ${renderSolutionStepMiniGrid(p, step.snapshotWS, step.snapshotWL, step.snapshotLS, step.highlightCells, idx)}
            </div>
        `;
    }).join('');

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
                                ? `<span class="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">🚨 ฆาตกรตัวจริง</span>`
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
                            ${isLiar ? '❌ คำให้การเท็จ (ฆาตกรโกหก)' : '✅ คำให้การจริง (ผู้บริสุทธิ์)'}
                        </span>
                    </div>
                    <div class="text-slate-200 italic">${escapeHTML(st.text)}</div>
                </div>
            `;
        }).join('');

        statementsAnalysisHTML = `
            <div class="bg-purple-950/30 border border-purple-500/40 rounded-xl p-3.5 space-y-2">
                <h4 class="font-bold text-purple-300 text-xs sm:text-sm flex items-center space-x-1.5">
                    <i data-lucide="message-square-warning" class="w-4 h-4"></i>
                    <span>3. เฉลยการจับโกหกจากคำให้การผู้ต้องสงสัย</span>
                </h4>
                <p class="text-[11px] text-purple-200">ตามกติกาของด่านยากสุด ผู้บริสุทธิ์ทุกคนพูดความจริง มีเพียงฆาตกรคนเดียวเท่านั้นที่ให้การเท็จ:</p>
                <div class="space-y-1.5">${stmtItems}</div>
            </div>
        `;
    }

    body.innerHTML = `
        <div class="bg-gradient-to-r from-rose-950/80 via-slate-950 to-amber-950/60 border border-rose-500/60 rounded-xl p-3.5 sm:p-4 space-y-2.5 shadow-lg">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-bold uppercase tracking-wider text-rose-400">🎯 บทสรุปคำตอบที่ถูกต้อง (3 ข้อ)</span>
                <button type="button" onclick="applySolutionToGrid(false)" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center space-x-1 shadow transition">
                    <i data-lucide="grid-2x2-check" class="w-3.5 h-3.5"></i>
                    <span>นำคำตอบเพิ่มเข้าตารางวิเคราะห์ทันที</span>
                </button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div class="bg-slate-900/95 border border-rose-500/50 rounded-xl p-2.5">
                    <div class="text-[10px] text-rose-400 font-bold">1. ฆาตกรตัวจริง</div>
                    <div class="text-sm font-bold text-white mt-0.5">${killer.icon} ${escapeHTML(killer.name)}</div>
                </div>
                <div class="bg-slate-900/95 border border-amber-500/50 rounded-xl p-2.5">
                    <div class="text-[10px] text-amber-400 font-bold">2. อาวุธสังหาร</div>
                    <div class="text-sm font-bold text-white mt-0.5">${weapon.icon} ${escapeHTML(weapon.name)}</div>
                </div>
                <div class="bg-slate-900/95 border border-emerald-500/50 rounded-xl p-2.5">
                    <div class="text-[10px] text-emerald-400 font-bold">3. สถานที่เกิดเหตุ</div>
                    <div class="text-sm font-bold text-white mt-0.5">${scene.icon} ${escapeHTML(scene.name)}</div>
                </div>
            </div>
        </div>

        <div class="bg-slate-900/90 border border-slate-700 rounded-xl p-3.5 space-y-2">
            <h4 class="font-bold text-emerald-400 text-xs sm:text-sm flex items-center space-x-1.5">
                <i data-lucide="users" class="w-4 h-4"></i>
                <span>1. ตารางเฉลยความสัมพันธ์ทั้งหมด (ใคร • ถืออาวุธอะไร • อยู่ที่ไหน)</span>
            </h4>
            <div class="space-y-1.5">${peopleRowsHTML}</div>
        </div>

        <div class="bg-slate-900/90 border border-slate-700 rounded-xl p-3.5 space-y-2.5">
            <h4 class="font-bold text-amber-400 text-xs sm:text-sm flex items-center space-x-1.5">
                <i data-lucide="list-checks" class="w-4 h-4"></i>
                <span>2. แนวคิดวิเคราะห์เบาะแสทีละข้อ (กดปุ่ม "+ นำผลถึงขั้นนี้ใส่ตาราง" ในแต่ละขั้นได้)</span>
            </h4>
            <p class="text-[11px] text-slate-400">เรียงลำดับการคิดจาก <strong>จุดเกิดเหตุ → คู่ที่ระบุตรง (✓) → การตัดตัวเลือก (✗) → เงื่อนไขเปรียบเทียบ</strong> พร้อมจำลองหน้าตาตารางในแต่ละขั้น:</p>
            <div class="space-y-2.5">${clueStepsHTML}</div>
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
                            <li><strong>คลิกที่การ์ดผู้ต้องสงสัย / สถานที่ / อาวุธ:</strong> เพื่อ <strong>ปักหมุด (📌 ปักหมุด)</strong> การ์ดที่กำลังเพ่งเล็งให้ลอยเด่นขึ้นและเด้งไปอยู่ด้านหน้าสุด! คลิกซ้ำเพื่อถอนหมุด</li>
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

// ==================== DOSSIER TABS & INTERACTIVE CARD PINNING ====================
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
    } else {
        pinnedCards[category].add(itemId);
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
            ringColor: 'ring-rose-500 border-rose-500 bg-rose-50/95',
            iconBoxClass: 'bg-rose-50 border-rose-200/80 text-rose-700',
            pinBadgeBg: 'bg-rose-600 text-white'
        },
        {
            key: 'locations',
            items: currentPuzzle.locations,
            ringColor: 'ring-emerald-500 border-emerald-500 bg-emerald-50/95',
            iconBoxClass: 'bg-emerald-50 border-emerald-200/80 text-emerald-700',
            pinBadgeBg: 'bg-emerald-600 text-white'
        },
        {
            key: 'weapons',
            items: currentPuzzle.weapons,
            ringColor: 'ring-amber-500 border-amber-500 bg-amber-50/95',
            iconBoxClass: 'bg-amber-50 border-amber-200/80 text-amber-800',
            pinBadgeBg: 'bg-amber-600 text-white'
        }
    ];

    categories.forEach(cat => {
        const container = document.getElementById(`${cat.key}-list`);
        if (!container) return;

        const sorted = cat.items
            .map((item, origIdx) => ({ item, origIdx, isPinned: pinnedCards[cat.key].has(item.id) }))
            .sort((a, b) => {
                if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
                return a.origIdx - b.origIdx;
            });

        const cardsHTML = sorted.map(({ item, isPinned }) => {
            const descParts = (item.desc || '')
                .split('•')
                .map(s => s.trim())
                .filter(Boolean);

            const activeStyle = isPinned
                ? `${cat.ringColor} ring-2 shadow-md`
                : 'bg-white hover:bg-amber-50/60 shadow-sm';

            const pinIndicator = isPinned
                ? `<span class="inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-bold ${cat.pinBadgeBg} shrink-0 shadow-xs">📌 ปักหมุด</span>`
                : `<span class="text-[10px] text-slate-400 opacity-50 group-hover:opacity-100 shrink-0 transition" aria-hidden="true">📌</span>`;

            const attributesHTML = descParts.length > 0
                ? `<div class="flex flex-wrap gap-1 mt-1.5">
                    ${descParts.map(attr => `<span class="inline-block px-1.5 py-0.5 rounded bg-slate-100/95 border border-slate-200/90 text-[10px] text-slate-700 font-medium leading-tight break-words">${escapeHTML(attr)}</span>`).join('')}
                   </div>`
                : '';

            return `
                <div onclick="togglePinCard('${cat.key}', '${escapeAttr(item.id)}')"
                     title="คลิกเพื่อ${isPinned ? 'ถอนหมุด' : 'ปักหมุดการ์ดนี้ขึ้นด้านบน'}"
                     class="dossier-item group relative cursor-pointer ${activeStyle} p-2 rounded-xl flex items-start gap-2.5 h-full">
                    <div class="w-8 h-8 rounded-lg border ${cat.iconBoxClass} flex items-center justify-center text-base leading-none shrink-0 mt-0.5">
                        ${item.icon || '❓'}
                    </div>
                    <div class="flex-1 min-w-0">
                        <div class="flex items-start justify-between gap-1.5">
                            <div class="font-bold text-slate-900 text-xs leading-snug break-words">${escapeHTML(item.name)}</div>
                            ${pinIndicator}
                        </div>
                        ${attributesHTML}
                    </div>
                </div>
            `;
        }).join('');

        // มือถือจอเล็กเรียง 1 คอลัมน์เต็มความกว้าง แท็บเล็ตเรียง 2 คอลัมน์ และคอมพิวเตอร์เรียง 1 คอลัมน์เต็มความกว้างในแถบซ้าย
        container.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2 items-stretch">${cardsHTML}</div>`;
    });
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
            let stmtLongPressTimer = null;
            let stmtDidLongPress = false;

            li.addEventListener('click', (e) => {
                if (stmtDidLongPress) {
                    e.preventDefault();
                    stmtDidLongPress = false;
                    return;
                }
                toggleStatementState(li);
            });

            li.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                toggleStatementSuspectState(li);
            });

            li.addEventListener('touchstart', () => {
                stmtDidLongPress = false;
                stmtLongPressTimer = setTimeout(() => {
                    stmtDidLongPress = true;
                    toggleStatementSuspectState(li);
                }, 420);
            }, { passive: true });

            li.addEventListener('touchend', () => {
                if (stmtLongPressTimer) {
                    clearTimeout(stmtLongPressTimer);
                    stmtLongPressTimer = null;
                }
            });

            li.addEventListener('touchmove', () => {
                if (stmtLongPressTimer) {
                    clearTimeout(stmtLongPressTimer);
                    stmtLongPressTimer = null;
                }
            }, { passive: true });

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
        summaryTextEl.className = 'text-slate-400 italic truncate';
        summaryTextEl.textContent = 'ยังไม่ได้เลือกคำตอบ';
        return;
    }

    const parts = [];
    if (sObj) parts.push(`<span class="text-rose-300 font-semibold">${sObj.icon} ${escapeHTML(sObj.name)}</span>`);
    if (wObj) parts.push(`<span class="text-amber-300 font-semibold">${wObj.icon} ${escapeHTML(wObj.name)}</span>`);
    if (lObj) parts.push(`<span class="text-emerald-300 font-semibold">${lObj.icon} ${escapeHTML(lObj.name)}</span>`);

    summaryTextEl.className = 'text-slate-200 truncate';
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
        hintBtn.disabled = true;
        hintBtn.classList.add('opacity-50', 'cursor-not-allowed');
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

    // จัดสรรสัดส่วนความกว้างคอลัมน์ให้สมดุลทั้งบนมือถือและคอมพิวเตอร์
    const labelColPct = N === 3 ? 26 : N === 4 ? 24 : 22;
    const dataColPct = (100 - labelColPct) / (N * 2);

    // บนมือถือจอแคบ (< 640px) กำหนดความกว้างขั้นต่ำของตารางให้กดง่ายและอ่านหัวตารางชัด ส่วนตั้งแต่ 640px/Desktop พอดีกรอบ 100%
    const minTableWidthClass = N === 3
        ? 'min-w-[400px] sm:min-w-0'
        : N === 4
            ? 'min-w-[480px] sm:min-w-0'
            : 'min-w-[560px] sm:min-w-0';

    // ปรับความสูงช่องให้พอดีหน้าจอ Desktop (100vh) และแตะง่ายบนมือถือ
    const cellSize = N === 3
        ? 'h-9 sm:h-10 lg:h-9 xl:h-10 text-sm sm:text-base'
        : N === 4
            ? 'h-8 sm:h-8 lg:h-[30px] xl:h-8 text-xs sm:text-sm'
            : 'h-7 sm:h-7 lg:h-[26px] xl:h-[28px] text-[11px] sm:text-xs';

    // ขนาดตัวอักษรหัวตารางด้านบนและด้านข้างร่วมกับ line-clamp-2 เพื่อไม่ให้สูงล้นหน้าจอ
    const colHeaderTextClass = N === 3
        ? 'text-[9.5px] sm:text-[10.5px] xl:text-[11px]'
        : N === 4
            ? 'text-[8.5px] sm:text-[9.5px] xl:text-[10px]'
            : 'text-[8px] sm:text-[8.5px] xl:text-[9px]';

    const rowHeaderTextClass = N === 3
        ? 'text-[10px] sm:text-[10.5px] xl:text-[11px]'
        : N === 4
            ? 'text-[9px] sm:text-[9.5px] xl:text-[10px]'
            : 'text-[8.5px] sm:text-[8.5px] xl:text-[9.5px]';

    const headerIconClass = N === 3
        ? 'text-xs sm:text-sm'
        : N === 4
            ? 'text-[11px] sm:text-xs'
            : 'text-[10px] sm:text-[11px]';

    const headerPadClass = N === 5 ? 'px-1 py-1' : 'p-1 sm:p-1';

    let colgroupHTML = `<colgroup><col style="width: ${labelColPct}%;">`;
    for (let i = 0; i < N * 2; i++) {
        colgroupHTML += `<col style="width: ${dataColPct}%;">`;
    }
    colgroupHTML += `</colgroup>`;

    let html = `<table class="logic-grid-table ${minTableWidthClass} select-none shadow-sm mx-auto">${colgroupHTML}`;

    html += `
        <thead>
            <tr>
                <th class="grid-sticky-col bg-slate-800 text-slate-200 p-1 text-[9.5px] sm:text-[10.5px] font-bold text-center grid-thick-right">หมวด</th>
                <th colspan="${N}" class="bg-rose-700 text-white py-0.5 px-1 text-[10px] sm:text-xs font-bold text-center tracking-wide grid-thick-right">ผู้ต้องสงสัย</th>
                <th colspan="${N}" class="bg-emerald-700 text-white py-0.5 px-1 text-[10px] sm:text-xs font-bold text-center tracking-wide">สถานที่</th>
            </tr>
            <tr class="grid-thick-bottom">
                <th class="grid-sticky-col bg-slate-100 p-1 text-[9px] sm:text-[10px] text-slate-500 font-semibold text-center grid-thick-right grid-thick-bottom">รายการ</th>
    `;

    S.forEach((s, idx) => {
        const thickBorder = (idx === N - 1) ? 'grid-thick-right' : '';
        html += `
            <th data-inspect-key="suspect:${idx}" onclick="inspectGridItem('suspect', ${idx})" class="bg-rose-50 hover:bg-rose-100 cursor-pointer ${headerPadClass} text-center align-bottom transition ${thickBorder} grid-thick-bottom" title="${escapeAttr(s.name)} ${s.desc ? '- ' + escapeAttr(s.desc) : ''}">
                <div class="${headerIconClass} leading-none mb-0.5">${s.icon || '👤'}</div>
                <div class="grid-col-header-text ${colHeaderTextClass} font-bold text-slate-800">${escapeHTML(s.name)}</div>
            </th>`;
    });

    L.forEach((l, idx) => {
        html += `
            <th data-inspect-key="location:${idx}" onclick="inspectGridItem('location', ${idx})" class="bg-emerald-50 hover:bg-emerald-100 cursor-pointer ${headerPadClass} text-center align-bottom transition grid-thick-bottom" title="${escapeAttr(l.name)} ${l.desc ? '- ' + escapeAttr(l.desc) : ''}">
                <div class="${headerIconClass} leading-none mb-0.5">${l.icon || '📍'}</div>
                <div class="grid-col-header-text ${colHeaderTextClass} font-bold text-slate-800">${escapeHTML(l.name)}</div>
            </th>`;
    });

    html += `</tr></thead><tbody>`;

    W.forEach((w, wIdx) => {
        const isLastWeapon = (wIdx === N - 1);
        const rowThickBottom = isLastWeapon ? 'grid-thick-bottom' : '';
        html += `<tr>`;
        html += `
            <th data-inspect-key="weapon:${wIdx}" onclick="inspectGridItem('weapon', ${wIdx})" class="grid-sticky-col bg-amber-50 hover:bg-amber-100 cursor-pointer px-1.5 py-0.5 text-left transition grid-thick-right ${rowThickBottom}" title="${escapeAttr(w.name)} ${w.desc ? '- ' + escapeAttr(w.desc) : ''}">
                <div class="flex items-center space-x-1 min-w-0">
                    <span class="${headerIconClass} shrink-0 leading-none">${w.icon || '🗡️'}</span>
                    <span class="grid-row-header-text ${rowHeaderTextClass} font-bold text-slate-800">${escapeHTML(w.name)}</span>
                </div>
            </th>`;

        for (let sIdx = 0; sIdx < N; sIdx++) {
            const val = gridState.WS[wIdx][sIdx];
            const thickRight = (sIdx === N - 1) ? 'grid-thick-right' : '';
            const isConflict = conflictCellSet.has(`WS:${wIdx}:${sIdx}`);
            html += `<td class="p-0 ${thickRight} ${rowThickBottom}">${renderCellHTML('WS', wIdx, sIdx, val, cellSize, isConflict)}</td>`;
        }

        for (let lIdx = 0; lIdx < N; lIdx++) {
            const val = gridState.WL[wIdx][lIdx];
            const isConflict = conflictCellSet.has(`WL:${wIdx}:${lIdx}`);
            html += `<td class="p-0 ${rowThickBottom}">${renderCellHTML('WL', wIdx, lIdx, val, cellSize, isConflict)}</td>`;
        }

        html += `</tr>`;
    });

    L.forEach((l, lIdx) => {
        html += `<tr>`;
        html += `
            <th data-inspect-key="location:${lIdx}" onclick="inspectGridItem('location', ${lIdx})" class="grid-sticky-col bg-emerald-50 hover:bg-emerald-100 cursor-pointer px-1.5 py-0.5 text-left transition grid-thick-right" title="${escapeAttr(l.name)} ${l.desc ? '- ' + escapeAttr(l.desc) : ''}">
                <div class="flex items-center space-x-1 min-w-0">
                    <span class="${headerIconClass} shrink-0 leading-none">${l.icon || '📍'}</span>
                    <span class="grid-row-header-text ${rowHeaderTextClass} font-bold text-slate-800">${escapeHTML(l.name)}</span>
                </div>
            </th>`;

        for (let sIdx = 0; sIdx < N; sIdx++) {
            const val = gridState.LS[lIdx][sIdx];
            const thickRight = (sIdx === N - 1) ? 'grid-thick-right' : '';
            const isConflict = conflictCellSet.has(`LS:${lIdx}:${sIdx}`);
            html += `<td class="p-0 ${thickRight}">${renderCellHTML('LS', lIdx, sIdx, val, cellSize, isConflict)}</td>`;
        }

        if (lIdx === 0) {
            html += `
                <td colspan="${N}" rowspan="${N}" class="bg-slate-100/90 text-center p-1 align-middle">
                    <div class="text-slate-400 text-[9px] sm:text-[10px] leading-tight">
                        <div class="font-bold text-slate-500">ตาราง</div>
                        <div>${N}×${N}</div>
                    </div>
                </td>`;
        }

        html += `</tr>`;
    });

    html += `</tbody></table>`;
    wrapper.innerHTML = html;
    updateInspectedHeaderHighlight();

    wrapper.querySelectorAll('.grid-cell').forEach(cell => {
        const sub = cell.dataset.sub;
        const r = parseInt(cell.dataset.r, 10);
        const c = parseInt(cell.dataset.c, 10);

        let longPressTimer = null;
        let didLongPress = false;

        cell.addEventListener('click', (e) => {
            if (didLongPress) {
                e.preventDefault();
                didLongPress = false;
                return;
            }
            toggleGridCell(sub, r, c);
        });

        cell.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            toggleMaybeCell(sub, r, c);
        });

        cell.addEventListener('touchstart', () => {
            didLongPress = false;
            longPressTimer = setTimeout(() => {
                didLongPress = true;
                toggleMaybeCell(sub, r, c);
            }, 420);
        }, { passive: true });

        cell.addEventListener('touchend', () => {
            if (longPressTimer) {
                clearTimeout(longPressTimer);
                longPressTimer = null;
            }
        });

        cell.addEventListener('touchmove', () => {
            if (longPressTimer) {
                clearTimeout(longPressTimer);
                longPressTimer = null;
            }
        }, { passive: true });
    });

    updateGridCheckedSummary();
}

function renderCellHTML(subgrid, row, col, val, sizeClass, isConflict = false) {
    let symbol = '';
    let colorClass = '';

    if (val === 1) {
        symbol = '✗';
        colorClass = 'text-rose-600 bg-rose-50/70';
    } else if (val === 2) {
        symbol = '✓';
        colorClass = 'text-emerald-700 bg-emerald-100';
    } else if (val === 3) {
        symbol = '?';
        colorClass = 'text-sky-600 bg-sky-100/80';
    } else if (val === 11) {
        symbol = '✗';
        colorClass = 'text-purple-700 bg-purple-100/85 ring-1 ring-inset ring-purple-300';
    } else if (val === 12) {
        symbol = '✓';
        colorClass = 'text-purple-900 bg-purple-200 ring-1 ring-inset ring-purple-400';
    } else if (val === 13) {
        symbol = '?';
        colorClass = 'text-purple-700 bg-purple-50 ring-1 ring-inset ring-purple-300';
    }

    const conflictClass = isConflict ? 'grid-cell-conflict' : '';
    return `<div data-sub="${subgrid}" data-r="${row}" data-c="${col}" class="grid-cell ${sizeClass} ${colorClass} ${conflictClass}">${symbol}</div>`;
}

function toggleTestInkMode() {
    isTestInkMode = !isTestInkMode;
    updateTestInkButtonUI();
    playSoundEffect(isTestInkMode ? 'toggle-on' : 'mark-x');
    showToast(
        isTestInkMode
            ? "เปิดโหมดหมึกทด (สีม่วง) สำหรับสมมติคำให้การแล้ว"
            : "กลับสู่โหมดหมึกปกติแล้ว",
        "info"
    );
}

function updateTestInkButtonUI() {
    const btn = document.getElementById('btn-test-ink-toggle');
    if (!btn) return;
    if (isTestInkMode) {
        btn.className = "flex-1 sm:flex-none flex items-center justify-center space-x-1 text-[10px] sm:text-[11px] bg-purple-600 text-white border border-purple-700 px-2 py-0.5 rounded font-bold shadow-sm transition";
        btn.innerHTML = `<span>🖊️ หมึกทด (ม่วง): เปิดอยู่</span>`;
    } else {
        btn.className = "flex-1 sm:flex-none flex items-center justify-center space-x-1 text-[10px] sm:text-[11px] bg-white hover:bg-purple-50 text-slate-700 border border-slate-300 px-2 py-0.5 rounded font-bold transition";
        btn.innerHTML = `<span>🖊️ หมึกทด (ม่วง)</span>`;
    }
}

function clearTestInkOnly() {
    if (!currentPuzzle) return;
    let clearedCount = 0;
    ['WS', 'WL', 'LS'].forEach(sub => {
        const mat = gridState[sub];
        for (let r = 0; r < mat.length; r++) {
            for (let c = 0; c < mat[r].length; c++) {
                if (mat[r][c] >= 10) {
                    clearedCount++;
                }
            }
        }
    });

    if (clearedCount === 0) {
        showToast("ยังไม่มีช่องที่ติ๊กด้วยหมึกสีม่วงในตาราง", "info");
        return;
    }

    pushGridUndoSnapshot();
    ['WS', 'WL', 'LS'].forEach(sub => {
        const mat = gridState[sub];
        for (let r = 0; r < mat.length; r++) {
            for (let c = 0; c < mat[r].length; c++) {
                if (mat[r][c] >= 10) {
                    mat[r][c] = 0;
                }
            }
        }
    });

    renderLogicGrid();
    saveCurrentCaseProgress();
    playSoundEffect('mark-x');
    showToast(`ลบช่องหมึกทดสีม่วงออกแล้ว (${clearedCount} ช่อง)`, "info");
}

function pushGridUndoSnapshot() {
    gridUndoStack.push(JSON.parse(JSON.stringify(gridState)));
    if (gridUndoStack.length > 35) {
        gridUndoStack.shift();
    }
    updateUndoButtonState();
}

function undoGrid() {
    if (gridUndoStack.length === 0) return;
    gridState = gridUndoStack.pop();
    updateUndoButtonState();
    renderLogicGrid();
    saveCurrentCaseProgress();
    showToast("ย้อนกลับ 1 ขั้นแล้ว", "info");
}

function updateUndoButtonState() {
    const btn = document.getElementById('btn-grid-undo');
    if (btn) {
        btn.disabled = gridUndoStack.length === 0;
    }
}

function toggleGridCell(subgrid, row, col) {
    pushGridUndoSnapshot();
    const matrix = gridState[subgrid];
    const currentVal = matrix[row][col];
    const autoCross = document.getElementById('auto-cross-toggle').checked;
    const N = matrix.length;

    const baseVal = currentVal >= 10 ? currentVal - 10 : currentVal;
    const nextBase = (baseVal === 0 || baseVal === 3) ? 1 : (baseVal === 1 ? 2 : 0);
    const nextVal = nextBase === 0 ? 0 : (isTestInkMode ? nextBase + 10 : nextBase);

    matrix[row][col] = nextVal;

    if (nextBase === 1) playSoundEffect('mark-x');
    else if (nextBase === 2) playSoundEffect('mark-check');

    if (nextBase === 2 && autoCross) {
        const crossCode = isTestInkMode ? 11 : 1;
        for (let c = 0; c < N; c++) {
            if (c !== col && (matrix[row][c] === 0 || matrix[row][c] === 3 || matrix[row][c] === 13)) {
                matrix[row][c] = crossCode;
            }
        }
        for (let r = 0; r < N; r++) {
            if (r !== row && (matrix[r][col] === 0 || matrix[r][col] === 3 || matrix[r][col] === 13)) {
                matrix[r][col] = crossCode;
            }
        }
    }

    renderLogicGrid();
    saveCurrentCaseProgress();
}

function toggleMaybeCell(subgrid, row, col) {
    pushGridUndoSnapshot();
    const matrix = gridState[subgrid];
    const currentVal = matrix[row][col];
    const baseVal = currentVal >= 10 ? currentVal - 10 : currentVal;

    if (baseVal === 3) {
        matrix[row][col] = 0;
    } else {
        matrix[row][col] = isTestInkMode ? 13 : 3;
        playSoundEffect('mark-maybe');
    }
    renderLogicGrid();
    saveCurrentCaseProgress();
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
    isTestInkMode = false;
    updateTestInkButtonUI();
    renderLogicGrid();
    saveCurrentCaseProgress();
    showToast("ล้างตารางเรียบร้อยแล้ว", "info");
}

function checkGridConflicts() {
    const warnBox = document.getElementById('grid-conflict-warning');
    const warnText = document.getElementById('grid-conflict-text');
    const conflictCells = new Set();
    if (!currentPuzzle) return conflictCells;

    const S = currentPuzzle.suspects;
    const L = currentPuzzle.locations;
    const W = currentPuzzle.weapons;
    const N = S.length;
    const conflicts = [];
    const isCheckVal = (v) => v === 2 || v === 12;
    const isCrossVal = (v) => v === 1 || v === 11;

    for (let w = 0; w < N; w++) {
        const cols = [];
        for (let s = 0; s < N; s++) if (isCheckVal(gridState.WS[w][s])) cols.push(s);
        if (cols.length > 1) {
            cols.forEach(s => conflictCells.add(`WS:${w}:${s}`));
            conflicts.push(`อาวุธ "${W[w].name}" ถูกติ๊ก ✓ ให้ผู้ต้องสงสัยมากกว่า 1 คน`);
        }
    }
    for (let s = 0; s < N; s++) {
        const rows = [];
        for (let w = 0; w < N; w++) if (isCheckVal(gridState.WS[w][s])) rows.push(w);
        if (rows.length > 1) {
            rows.forEach(w => conflictCells.add(`WS:${w}:${s}`));
            conflicts.push(`"${S[s].name}" ถูกติ๊ก ✓ ว่าถืออาวุธมากกว่า 1 ชิ้น`);
        }
    }

    for (let w = 0; w < N; w++) {
        const cols = [];
        for (let l = 0; l < N; l++) if (isCheckVal(gridState.WL[w][l])) cols.push(l);
        if (cols.length > 1) {
            cols.forEach(l => conflictCells.add(`WL:${w}:${l}`));
            conflicts.push(`อาวุธ "${W[w].name}" ถูกติ๊ก ✓ ในสถานที่มากกว่า 1 แห่ง`);
        }
    }
    for (let l = 0; l < N; l++) {
        const rows = [];
        for (let w = 0; w < N; w++) if (isCheckVal(gridState.WL[w][l])) rows.push(w);
        if (rows.length > 1) {
            rows.forEach(w => conflictCells.add(`WL:${w}:${l}`));
            conflicts.push(`สถานที่ "${L[l].name}" ถูกติ๊ก ✓ คู่กับอาวุธมากกว่า 1 ชิ้น`);
        }
    }

    for (let l = 0; l < N; l++) {
        const cols = [];
        for (let s = 0; s < N; s++) if (isCheckVal(gridState.LS[l][s])) cols.push(s);
        if (cols.length > 1) {
            cols.forEach(s => conflictCells.add(`LS:${l}:${s}`));
            conflicts.push(`สถานที่ "${L[l].name}" ถูกติ๊ก ✓ ให้ผู้ต้องสงสัยมากกว่า 1 คน`);
        }
    }
    for (let s = 0; s < N; s++) {
        const rows = [];
        for (let l = 0; l < N; l++) if (isCheckVal(gridState.LS[l][s])) rows.push(l);
        if (rows.length > 1) {
            rows.forEach(l => conflictCells.add(`LS:${l}:${s}`));
            conflicts.push(`"${S[s].name}" ถูกติ๊ก ✓ ว่าอยู่ในสถานที่มากกว่า 1 แห่ง`);
        }
    }

    for (let s = 0; s < N; s++) {
        for (let w = 0; w < N; w++) {
            if (!isCheckVal(gridState.WS[w][s])) continue;
            for (let l1 = 0; l1 < N; l1++) {
                if (!isCheckVal(gridState.LS[l1][s])) continue;
                for (let l2 = 0; l2 < N; l2++) {
                    if (l1 !== l2 && isCheckVal(gridState.WL[w][l2])) {
                        conflictCells.add(`WS:${w}:${s}`);
                        conflictCells.add(`LS:${l1}:${s}`);
                        conflictCells.add(`WL:${w}:${l2}`);
                        conflicts.push(`ขัดแย้ง 3 ทาง: "${S[s].name}" ถือ "${W[w].name}" และอยู่ใน "${L[l1].name}" แต่อาวุธ "${W[w].name}" ถูกติ๊ก ✓ ว่าอยู่ใน "${L[l2].name}"`);
                    }
                }
            }
        }
    }

    for (let w = 0; w < N; w++) {
        for (let l = 0; l < N; l++) {
            if (!isCheckVal(gridState.WL[w][l])) continue;
            for (let s1 = 0; s1 < N; s1++) {
                if (!isCheckVal(gridState.WS[w][s1])) continue;
                for (let s2 = 0; s2 < N; s2++) {
                    if (s1 !== s2 && isCheckVal(gridState.LS[l][s2])) {
                        conflictCells.add(`WL:${w}:${l}`);
                        conflictCells.add(`WS:${w}:${s1}`);
                        conflictCells.add(`LS:${l}:${s2}`);
                        conflicts.push(`ขัดแย้ง 3 ทาง: "${W[w].name}" อยู่ใน "${L[l].name}" ร่วมกับ "${S[s2].name}" แต่อาวุธ "${W[w].name}" ถูกติ๊ก ✓ ว่าอยู่กับ "${S[s1].name}"`);
                    }
                }
            }
        }
    }

    for (let l = 0; l < N; l++) {
        for (let s = 0; s < N; s++) {
            if (!isCheckVal(gridState.LS[l][s])) continue;
            for (let w1 = 0; w1 < N; w1++) {
                if (!isCheckVal(gridState.WS[w1][s])) continue;
                for (let w2 = 0; w2 < N; w2++) {
                    if (w1 !== w2 && isCheckVal(gridState.WL[w2][l])) {
                        conflictCells.add(`LS:${l}:${s}`);
                        conflictCells.add(`WS:${w1}:${s}`);
                        conflictCells.add(`WL:${w2}:${l}`);
                        conflicts.push(`ขัดแย้ง 3 ทาง: "${S[s].name}" อยู่ใน "${L[l].name}" และถือ "${W[w1].name}" แต่ "${L[l].name}" ถูกติ๊ก ✓ ว่ามี "${W[w2].name}"`);
                    }
                }
            }
        }
    }

    for (let s = 0; s < N; s++) {
        for (let w = 0; w < N; w++) {
            if (!isCheckVal(gridState.WS[w][s])) continue;
            for (let l = 0; l < N; l++) {
                if (isCheckVal(gridState.LS[l][s]) && isCrossVal(gridState.WL[w][l])) {
                    conflictCells.add(`WS:${w}:${s}`);
                    conflictCells.add(`LS:${l}:${s}`);
                    conflictCells.add(`WL:${w}:${l}`);
                    conflicts.push(`ขัดแย้ง 3 ทาง: "${S[s].name}" ถือ "${W[w].name}" และอยู่ใน "${L[l].name}" แต่ช่องระหว่างอาวุธกับสถานที่ถูกกากบาท ✗`);
                }
                if (isCheckVal(gridState.WL[w][l]) && isCrossVal(gridState.LS[l][s])) {
                    conflictCells.add(`WS:${w}:${s}`);
                    conflictCells.add(`WL:${w}:${l}`);
                    conflictCells.add(`LS:${l}:${s}`);
                    conflicts.push(`ขัดแย้ง 3 ทาง: "${S[s].name}" ถือ "${W[w].name}" และ "${W[w].name}" อยู่ใน "${L[l].name}" แต่ช่องของ "${S[s].name}" กับ "${L[l].name}" ถูกกากบาท ✗`);
                }
            }
        }
    }
    for (let l = 0; l < N; l++) {
        for (let s = 0; s < N; s++) {
            if (!isCheckVal(gridState.LS[l][s])) continue;
            for (let w = 0; w < N; w++) {
                if (isCheckVal(gridState.WL[w][l]) && isCrossVal(gridState.WS[w][s])) {
                    conflictCells.add(`LS:${l}:${s}`);
                    conflictCells.add(`WL:${w}:${l}`);
                    conflictCells.add(`WS:${w}:${s}`);
                    conflicts.push(`ขัดแย้ง 3 ทาง: "${S[s].name}" และ "${W[w].name}" ต่างอยู่ใน "${L[l].name}" แต่ช่องของ "${S[s].name}" กับ "${W[w].name}" ถูกกากบาท ✗`);
                }
            }
        }
    }

    const uniqueConflicts = Array.from(new Set(conflicts));
    const currentSignature = uniqueConflicts.join("|");

    if (warnBox && warnText) {
        if (uniqueConflicts.length > 0) {
            const shownList = uniqueConflicts.slice(0, 2).map(msg => `<div>• ${escapeHTML(msg)}</div>`).join('');
            const extraCount = uniqueConflicts.length > 2
                ? `<div class="text-[10px] text-rose-200 font-normal">...และอีก ${uniqueConflicts.length - 2} จุดที่ขัดแย้งกันในตาราง</div>`
                : '';
            warnText.innerHTML = shownList + extraCount;
            warnBox.classList.remove('hidden');

            if (currentSignature !== lastConflictSignature) {
                playSoundEffect('fail');
                showToast(`⚠️ พบการติ๊กข้อมูลขัดแย้งกันในตาราง!`, "error");
            }
        } else {
            warnBox.classList.add('hidden');
            warnText.innerHTML = '';
        }
    }

    lastConflictSignature = currentSignature;
    return conflictCells;
}

function updateGridCheckedSummary() {
    const listEl = document.getElementById('grid-checked-summary-list');
    const countBadge = document.getElementById('grid-checked-count-badge');
    if (!listEl || !currentPuzzle) return;

    const S = currentPuzzle.suspects;
    const L = currentPuzzle.locations;
    const W = currentPuzzle.weapons;
    const N = S.length;
    const pairs = [];
    const isCheckVal = (v) => v === 2 || v === 12;

    for (let w = 0; w < N; w++) {
        for (let s = 0; s < N; s++) {
            if (isCheckVal(gridState.WS[w][s])) {
                const isPurple = gridState.WS[w][s] === 12;
                pairs.push({
                    isPurple,
                    html: `<span class="font-bold text-rose-700">${S[s].icon} ${escapeHTML(S[s].name)}</span> <span class="text-slate-400">↔</span> <span class="font-bold text-amber-800">${W[w].icon} ${escapeHTML(W[w].name)}</span>`
                });
            }
        }
    }

    for (let l = 0; l < N; l++) {
        for (let s = 0; s < N; s++) {
            if (isCheckVal(gridState.LS[l][s])) {
                const isPurple = gridState.LS[l][s] === 12;
                pairs.push({
                    isPurple,
                    html: `<span class="font-bold text-rose-700">${S[s].icon} ${escapeHTML(S[s].name)}</span> <span class="text-slate-400">↔</span> <span class="font-bold text-emerald-800">${L[l].icon} ${escapeHTML(L[l].name)}</span>`
                });
            }
        }
    }

    for (let w = 0; w < N; w++) {
        for (let l = 0; l < N; l++) {
            if (isCheckVal(gridState.WL[w][l])) {
                const isPurple = gridState.WL[w][l] === 12;
                pairs.push({
                    isPurple,
                    html: `<span class="font-bold text-amber-800">${W[w].icon} ${escapeHTML(W[w].name)}</span> <span class="text-slate-400">↔</span> <span class="font-bold text-emerald-800">${L[l].icon} ${escapeHTML(L[l].name)}</span>`
                });
            }
        }
    }

    if (countBadge) {
        countBadge.textContent = String(pairs.length);
    }

    if (pairs.length === 0) {
        listEl.className = 'text-[11px] text-slate-600 italic overflow-y-auto thin-scroll flex-1 min-h-0 pr-1 pb-1';
        listEl.textContent = 'ยังไม่มีการติ๊กถูก ✓ ในตาราง';
        return;
    }

    listEl.className = 'not-italic overflow-y-auto thin-scroll flex-1 min-h-0 pr-1 pb-1 flex flex-col gap-1';
    listEl.innerHTML = pairs.map(p =>
        `<div class="${p.isPurple ? 'bg-purple-50 border-purple-300 ring-1 ring-inset ring-purple-200' : 'bg-white border-indigo-100'} border rounded-md px-2 py-1 text-[11px] leading-snug break-words flex items-center justify-between gap-1 shrink-0">
            <div>${p.html}</div>
            ${p.isPurple ? '<span class="text-[9px] font-bold text-purple-700 bg-purple-100 px-1 rounded shrink-0">ทด</span>' : ''}
        </div>`
    ).join('');
}

// ==================== ANSWER VERIFICATION ====================
function checkAnswer() {
    if (!currentPuzzle) return;

    const sVal = document.getElementById('ans-suspect').value;
    const wVal = document.getElementById('ans-weapon').value;
    const lVal = document.getElementById('ans-location').value;

    if (sVal === "" || wVal === "" || lVal === "") {
        showToast("กรุณาเลือกคำตอบให้ครบทั้ง 3 ช่องก่อนส่ง", "warning");
        return;
    }

    const sol = currentPuzzle.solution;
    const sCorrect = parseInt(sVal, 10) === sol.suspectIndex;
    const wCorrect = parseInt(wVal, 10) === sol.weaponIndex;
    const lCorrect = parseInt(lVal, 10) === sol.locationIndex;
    const isCorrect = sCorrect && wCorrect && lCorrect;

    const banner = document.getElementById('result-banner');
    banner.classList.remove('hidden');

    if (isCorrect) {
        playSoundEffect('win');
        solvedCases.add(currentPuzzle.id);
        saveSolvedToStorage();
        updateProgressCounter();
        updateStatusBadge(true);
        populatePuzzleSelector();
        document.getElementById('puzzle-selector').value = currentPuzzle.id;

        const suspect = currentPuzzle.suspects[sol.suspectIndex];
        const weapon = currentPuzzle.weapons[sol.weaponIndex];
        const location = currentPuzzle.locations[sol.locationIndex];

        banner.className = "p-2 rounded-lg bg-emerald-950/90 border border-emerald-500 text-emerald-100 text-[11px] space-y-1 shadow-md";
        banner.innerHTML = `
            <div class="flex items-center space-x-1.5 text-emerald-400 font-bold text-xs">
                <i data-lucide="award" class="w-4 h-4 shrink-0"></i>
                <span>🎉 ปิดคดีสำเร็จ! ยอดเยี่ยมมากนักสืบ</span>
            </div>
            <p class="leading-snug">
                <strong>${escapeHTML(suspect.name)}</strong> ใช้ <strong>${escapeHTML(weapon.name)}</strong> ใน <strong>${escapeHTML(location.name)}</strong>
            </p>
            <div class="pt-0.5">
                <button type="button" onclick="navigateCase(1)" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-1 px-2.5 rounded-md text-[11px] flex items-center justify-center space-x-1 transition">
                    <span>ลุยคดีถัดไป</span>
                    <i data-lucide="arrow-right" class="w-3 h-3"></i>
                </button>
            </div>
        `;
        showToast("ไขปริศนาสำเร็จ! ปิดคดีเรียบร้อย", "success");
    } else {
        playSoundEffect('fail');
        banner.className = "p-2 rounded-lg bg-rose-950/90 border border-rose-500 text-rose-100 text-[11px] space-y-1 shadow-md";
        banner.innerHTML = `
            <div class="flex items-center space-x-1.5 text-rose-400 font-bold text-xs">
                <i data-lucide="x-circle" class="w-4 h-4 shrink-0"></i>
                <span>❌ ข้อสันนิษฐานยังไม่ถูกต้อง!</span>
            </div>
            <p class="text-[10px] text-rose-200 leading-snug">ลองทบทวนเบาะแสและตารางวิเคราะห์อีกครั้ง หรือกดปุ่ม <strong>"ปิดคดีไม่ลง"</strong> เพื่อดูแนวคิดเฉลย</p>
        `;
        showToast("คำตอบยังไม่ถูกต้อง ลองวิเคราะห์ใหม่อีกครั้ง", "error");
    }
    refreshIcons();
}

// ==================== FULL-TEXT COPY / SHARE HELPER ====================
function buildFullCaseShareText(puzzle) {
    if (!puzzle) return "";
    const diffMeta = getDifficultyMeta(puzzle.difficulty);
    const lines = [];

    lines.push(`🕵️‍♂️ [นักสืบตรรกะ] ${puzzle.title}`);
    lines.push(`ระดับ: ${diffMeta.label}`);
    lines.push("");

    if (puzzle.story) {
        lines.push("📖 แฟ้มบันทึกเหตุการณ์:");
        lines.push(puzzle.story.trim());
        lines.push("");
    }

    lines.push(`👤 ผู้ต้องสงสัย (${puzzle.suspects.length} คน):`);
    puzzle.suspects.forEach((s, i) => {
        lines.push(`  ${i + 1}. ${s.icon || '👤'} ${s.name}${s.desc ? ` (${s.desc})` : ''}`);
    });
    lines.push("");

    lines.push(`📍 สถานที่ (${puzzle.locations.length} แห่ง):`);
    puzzle.locations.forEach((l, i) => {
        lines.push(`  ${i + 1}. ${l.icon || '📍'} ${l.name}${l.desc ? ` (${l.desc})` : ''}`);
    });
    lines.push("");

    lines.push(`🗡️ อาวุธ (${puzzle.weapons.length} ชิ้น):`);
    puzzle.weapons.forEach((w, i) => {
        lines.push(`  ${i + 1}. ${w.icon || '🗡️'} ${w.name}${w.desc ? ` (${w.desc})` : ''}`);
    });
    lines.push("");

    lines.push("🔎 เบาะแส & หลักฐาน:");
    (puzzle.clues || []).forEach((c, i) => {
        lines.push(`  ${i + 1}. ${c}`);
    });

    if (Array.isArray(puzzle.statements) && puzzle.statements.length > 0) {
        lines.push("");
        lines.push("🗣️ คำให้การผู้ต้องสงสัย (ผู้บริสุทธิ์พูดจริง • ฆาตกรโกหก 1 คน):");
        puzzle.statements.forEach((st, i) => {
            lines.push(`  ${i + 1}. ${st.icon || '🗣️'} ${st.name}: ${st.text}`);
        });
    }

    lines.push("");
    lines.push("❓ คำถาม: ใครคือฆาตกร, ใช้อาวุธอะไร และก่อเหตุที่สถานที่ใด?");
    return lines.join("\n");
}

function copyFullCaseShareText() {
    if (!currentPuzzle) return;
    const fullText = buildFullCaseShareText(currentPuzzle);

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(fullText)
            .then(() => {
                playSoundEffect('pin');
                showToast("คัดลอกเนื้อเรื่อง ตัวละคร สถานที่ อาวุธ และเบาะแสครบถ้วนแล้ว!", "success");
            })
            .catch(() => fallbackCopyText(fullText));
    } else {
        fallbackCopyText(fullText);
    }
}

function fallbackCopyText(text) {
    try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        playSoundEffect('pin');
        showToast("คัดลอกข้อมูลคดีครบถ้วนแล้ว!", "success");
    } catch (e) {
        showToast("ไม่สามารถคัดลอกข้อความอัตโนมัติได้", "error");
    }
}

// ==================== AI CASE GENERATOR (GEMINI API) ====================
function openAIGeneratorModal() {
    const modal = document.getElementById('ai-generator-modal');
    const keyInput = document.getElementById('ai-api-key-input');
    try {
        const savedKey = localStorage.getItem(GEMINI_API_KEY_STORAGE);
        if (savedKey && keyInput) keyInput.value = savedKey;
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

function setAIThemePreset(themeStr) {
    const input = document.getElementById('ai-gen-theme');
    if (input) input.value = themeStr;
}

function updateAIDifficultyHint() {
    const diff = document.getElementById('ai-gen-difficulty')?.value || 'easy';
    const hintEl = document.getElementById('ai-diff-count-hint');
    if (!hintEl) return;

    const countMap = {
        easy: 'ระดับง่ายใช้ 3 รายการ (หากใส่ไม่ครบ AI จะคิดเพิ่มให้ครบ)',
        medium: 'ระดับปานกลางใช้ 4 รายการ (หากใส่ไม่ครบ AI จะคิดเพิ่มให้ครบ)',
        hard: 'ระดับยากใช้ 5 รายการ (หากใส่ไม่ครบ AI จะคิดเพิ่มให้ครบ)',
        extreme: 'ระดับยากสุดใช้ 5 รายการ + คำให้การลวง (หากใส่ไม่ครบ AI จะคิดเพิ่มให้ครบ)'
    };
    hintEl.textContent = countMap[diff] || countMap.easy;
}

function clearAICustomFields() {
    const ids = ['ai-gen-theme', 'ai-gen-story', 'ai-gen-suspects', 'ai-gen-killer', 'ai-gen-locations', 'ai-gen-weapons'];
    ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    showToast("ล้างช่องกำหนดรายละเอียดเองเรียบร้อยแล้ว", "info");
}

function parseCommaList(rawText, maxCount) {
    if (!rawText || !rawText.trim()) return [];
    return rawText
        .split(/[,،\n]+/)
        .map(item => item.trim())
        .filter(Boolean)
        .slice(0, maxCount);
}

async function generateCaseWithAI() {
    const apiKey = (document.getElementById('ai-api-key-input')?.value || '').trim();
    if (!apiKey) {
        showToast("กรุณากรอก Gemini API Key ก่อนสร้างคดี", "warning");
        document.getElementById('ai-api-key-input')?.focus();
        return;
    }

    try {
        localStorage.setItem(GEMINI_API_KEY_STORAGE, apiKey);
    } catch (e) {}

    const diff = document.getElementById('ai-gen-difficulty')?.value || 'easy';
    const theme = (document.getElementById('ai-gen-theme')?.value || '').trim();
    const customStory = (document.getElementById('ai-gen-story')?.value || '').trim();
    const customKiller = (document.getElementById('ai-gen-killer')?.value || '').trim();
    const autoSave = document.getElementById('ai-auto-save-check')?.checked ?? true;
    const N = getDifficultyMeta(diff).size;

    const customSuspects = parseCommaList(document.getElementById('ai-gen-suspects')?.value || '', N);
    const customLocations = parseCommaList(document.getElementById('ai-gen-locations')?.value || '', N);
    const customWeapons = parseCommaList(document.getElementById('ai-gen-weapons')?.value || '', N);

    if (customKiller && customSuspects.length >= N) {
        const killerFound = customSuspects.some(s => s.includes(customKiller) || customKiller.includes(s));
        if (!killerFound) {
            customSuspects[customSuspects.length - 1] = customKiller;
        }
    }

    const btn = document.getElementById('btn-run-ai-gen');
    const originalHTML = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<i data-lucide="loader-2" class="w-3.5 h-3.5 animate-spin"></i><span>AI กำลังแต่งคดี...</span>`;
    refreshIcons();

    const customConstraints = [];
    if (theme) customConstraints.push(`- ธีม/ฉากหลังที่ต้องการ: "${theme}"`);
    if (customStory) customConstraints.push(`- เนื้อเรื่องย่อที่ผู้ใช้กำหนด (ให้นำมาขยายความให้สมบูรณ์และสอดคล้องกับเบาะแส): "${customStory}"`);
    if (customSuspects.length > 0) {
        customConstraints.push(`- รายชื่อผู้ต้องสงสัยที่ผู้ใช้กำหนดไว้ (${customSuspects.length}/${N} คน): [${customSuspects.join(', ')}] (ต้องใช้ชื่อเหล่านี้ทั้งหมด หากยังไม่ครบ ${N} คน ให้คิดเพิ่มให้ครบ ${N} คน)`);
    }
    if (customKiller) {
        customConstraints.push(`- ฆาตกรตัวจริงที่ผู้ใช้ระบุ: "${customKiller}" (ต้องให้คนนี้เป็นผู้ต้องสงสัยในรายการ และตั้ง solution.suspectIndex ให้ตรงกับคนนี้ 100%)`);
    }
    if (customLocations.length > 0) {
        customConstraints.push(`- รายชื่อสถานที่ที่ผู้ใช้กำหนดไว้ (${customLocations.length}/${N} แห่ง): [${customLocations.join(', ')}] (ต้องใช้ชื่อเหล่านี้ทั้งหมด หากยังไม่ครบ ${N} แห่ง ให้คิดเพิ่มให้ครบ ${N} แห่ง)`);
    }
    if (customWeapons.length > 0) {
        customConstraints.push(`- รายชื่ออาวุธที่ผู้ใช้กำหนดไว้ (${customWeapons.length}/${N} ชิ้น): [${customWeapons.join(', ')}] (ต้องใช้ชื่อเหล่านี้ทั้งหมด หากยังไม่ครบ ${N} ชิ้น ให้คิดเพิ่มให้ครบ ${N} ชิ้น)`);
    }

    const promptText = `สร้างโจทย์เกมปริศนาสืบสวนเชิงตรรกะ (Murdle Logic Grid Puzzle) ภาษาไทย 1 คดี
ระดับความยาก: ${diff} (ต้องมี suspects ${N} คน, locations ${N} แห่ง, weapons ${N} ชิ้น)
${customConstraints.length > 0 ? `\nเงื่อนไขเฉพาะที่ผู้ใช้กำหนด (ต้องปฏิบัติตามอย่างเคร่งครัด):\n${customConstraints.join('\n')}` : '- ธีม: สุ่มธีมสืบสวนที่น่าตื่นเต้นและไม่ซ้ำใคร'}

กฎการออกแบบโจทย์สำคัญมาก:
1. จับคู่ความสัมพันธ์แบบ 1 ต่อ 1 (ผู้ต้องสงสัย 1 คน : อาวุธ 1 ชิ้น : สถานที่ 1 แห่ง)
2. ฆาตกร (suspectIndex) คือคนที่อยู่ในจุดเกิดเหตุ (locationIndex) และถืออาวุธสังหาร (weaponIndex)
3. ในช่อง "desc" ของแต่ละรายการ ให้ใส่เฉพาะคุณสมบัติที่ถูกอ้างถึงในเบาะแส (เช่น "ตาสีฟ้า • ถนัดซ้าย" หรือ "พื้นไม้สัก") หากไม่ถูกอ้างถึงในเบาะแสให้ใส่ ""
4. เบาะแส (clues) ต้องมีเหตุผลทางตรรกะที่สามารถไขคำตอบได้เพียงคำตอบเดียวเท่านั้น
${diff === 'extreme' ? `5. สำหรับระดับ extreme ต้องสร้าง "statements" จำนวน 5 ข้อ (1 ข้อต่อผู้ต้องสงสัยแต่ละคน เรียงตาม suspectIndex 0..4) โดยผู้บริสุทธิ์ 4 คนพูดความจริง และฆาตกรตัวจริง (suspectIndex) โกหกเพียงคนเดียว!` : ''}

ตอบกลับเป็น JSON เท่านั้นตามโครงสร้างนี้:
{
  "title": "ชื่อคดีสั้นๆ น่าสนใจ",
  "story": "บทนำคดี 2-3 ประโยคบรรยากาศสืบสวน",
  "suspects": [{"name": "ชื่อ", "icon": "อีโมจิ 1 ตัว", "desc": "คุณสมบัติหรือว่าง"}],
  "locations": [{"name": "ชื่อสถานที่", "icon": "อีโมจิ 1 ตัว", "desc": "คุณสมบัติหรือว่าง"}],
  "weapons": [{"name": "ชื่ออาวุธ", "icon": "อีโมจิ 1 ตัว", "desc": "คุณสมบัติหรือว่าง"}],
  "clues": ["เบาะแสข้อ 1", "เบาะแสข้อ 2", "..."],
  ${diff === 'extreme' ? `"statements": [{"suspectIndex": 0, "name": "ชื่อผู้ต้องสงสัย 0", "icon": "อีโมจิ", "text": "\\"คำให้การ\\""}],` : ''}
  "hints": ["เบาะแสเสริมช่วยใบ้ 1 ข้อ"],
  "solution": {"suspectIndex": 0, "weaponIndex": 0, "locationIndex": 0}
}`;

    try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: promptText }] }],
                generationConfig: {
                    temperature: 0.75,
                    responseMimeType: "application/json"
                }
            })
        });

        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData?.error?.message || `HTTP Error ${res.status}`);
        }

        const data = await res.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const cleanedJson = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
        const generated = JSON.parse(cleanedJson);

        if (!generated.title || !Array.isArray(generated.suspects) || generated.suspects.length !== N) {
            throw new Error("โครงสร้างข้อมูลที่ AI ส่งกลับมาไม่ครบตามจำนวนที่กำหนด");
        }

        const nextCaseNum = puzzles.length + 1;
        const newPuzzle = {
            id: "ai-case-" + Date.now(),
            difficulty: diff,
            stepTier: diff === 'extreme' ? 9 : (diff === 'hard' ? 7 : (diff === 'medium' ? 5 : 3)),
            title: `${nextCaseNum}. ${generated.title.replace(/^\d+\.\s*/, '')}`,
            story: generated.story || "",
            suspects: generated.suspects.map((s, i) => ({ id: `s${i}`, name: s.name, icon: s.icon || '👤', desc: s.desc || '' })),
            locations: generated.locations.map((l, i) => ({ id: `l${i}`, name: l.name, icon: l.icon || '📍', desc: l.desc || '' })),
            weapons: generated.weapons.map((w, i) => ({ id: `w${i}`, name: w.name, icon: w.icon || '🗡️', desc: w.desc || '' })),
            clues: Array.isArray(generated.clues) ? generated.clues : [],
            hints: Array.isArray(generated.hints) && generated.hints.length > 0 ? generated.hints : ["ตรวจสอบความสัมพันธ์ของจุดเกิดเหตุในตารางให้ครบ"],
            solution: {
                suspectIndex: Math.min(N - 1, Math.max(0, parseInt(generated.solution?.suspectIndex || 0, 10))),
                weaponIndex: Math.min(N - 1, Math.max(0, parseInt(generated.solution?.weaponIndex || 0, 10))),
                locationIndex: Math.min(N - 1, Math.max(0, parseInt(generated.solution?.locationIndex || 0, 10)))
            }
        };

        if (diff === 'extreme' && Array.isArray(generated.statements)) {
            newPuzzle.statements = generated.statements.slice(0, N).map((st, i) => ({
                suspectIndex: i,
                name: newPuzzle.suspects[i].name,
                icon: newPuzzle.suspects[i].icon,
                text: st.text || '""'
            }));
        }

        closeAIGeneratorModal();

        if (autoSave) {
            puzzles.push(newPuzzle);
            savePuzzlesToStorage();
            updateProgressCounter();
            renderAdminPuzzleList();
            showToast(`AI สร้างและบันทึก "${newPuzzle.title}" เรียบร้อย!`, "success");
        } else {
            openPuzzleForm(null, newPuzzle);
            showToast("AI สร้างโครงร่างคดีเสร็จแล้ว ตรวจสอบและกดบันทึกได้เลย", "info");
        }
    } catch (err) {
        showToast(`สร้างคดีไม่สำเร็จ: ${err.message}`, "error");
    } finally {
        btn.disabled = false;
        btn.innerHTML = originalHTML;
        refreshIcons();
    }
}

// ==================== ADMIN VIEW & CRUD MANAGEMENT ====================
function renderAdminPuzzleList() {
    const container = document.getElementById('admin-puzzle-list');
    const searchVal = (document.getElementById('admin-search-input')?.value || '').trim().toLowerCase();
    const diffFilter = document.getElementById('admin-filter-diff')?.value || 'all';
    const countLabel = document.getElementById('admin-count-label');

    container.innerHTML = '';

    const filtered = puzzles.filter(p => {
        const pDiff = p.difficulty || 'easy';
        if (diffFilter !== 'all' && pDiff !== diffFilter) return false;
        if (searchVal) {
            const inTitle = p.title.toLowerCase().includes(searchVal);
            const inStory = (p.story || '').toLowerCase().includes(searchVal);
            if (!inTitle && !inStory) return false;
        }
        return true;
    });

    if (countLabel) {
        countLabel.textContent = `แสดง ${filtered.length} จาก ${puzzles.length} คดี`;
    }

    if (filtered.length === 0) {
        container.innerHTML = `<div class="col-span-full text-center py-10 text-slate-400">ไม่พบปริศนาที่ตรงกับเงื่อนไขการค้นหา</div>`;
        return;
    }

    const displayLimit = 60;
    const itemsToShow = filtered.slice(0, displayLimit);

    itemsToShow.forEach(p => {
        const s = p.suspects[p.solution.suspectIndex];
        const w = p.weapons[p.solution.weaponIndex];
        const l = p.locations[p.solution.locationIndex];
        const diffMeta = getDifficultyMeta(p.difficulty);
        const isSolved = solvedCases.has(p.id);

        const card = document.createElement('div');
        card.className = "bg-slate-900 border border-slate-700 rounded-2xl p-4 flex flex-col justify-between space-y-3 shadow-lg hover:border-slate-500 transition";
        card.innerHTML = `
            <div class="space-y-2">
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <div class="flex flex-wrap items-center gap-1.5 mb-1">
                            <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${diffMeta.darkBadgeClass}">${diffMeta.label}</span>
                            ${isSolved ? '<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">✅ ผ่านแล้ว</span>' : ''}
                        </div>
                        <h3 class="text-sm font-bold text-white leading-snug">${escapeHTML(p.title)}</h3>
                    </div>
                    <div class="flex items-center space-x-1 shrink-0">
                        <button type="button" onclick="openPuzzleForm('${p.id}')" class="p-1.5 bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-300 rounded-lg transition" title="แก้ไขปริศนา">
                            <i data-lucide="edit-3" class="w-4 h-4"></i>
                        </button>
                        <button type="button" onclick="deletePuzzle('${p.id}')" class="p-1.5 bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white rounded-lg transition" title="ลบปริศนา">
                            <i data-lucide="trash-2" class="w-4 h-4"></i>
                        </button>
                    </div>
                </div>
                <p class="text-[11px] text-slate-400 line-clamp-2">${escapeHTML(p.story || '')}</p>
            </div>

            <div class="bg-slate-950/90 border border-slate-800 rounded-xl p-2.5 text-xs space-y-1">
                <div class="text-slate-400 font-semibold text-[11px]">เฉลยที่ตั้งไว้:</div>
                <div class="text-rose-400 truncate">• ฆาตกร: <span class="text-white font-medium">${s ? s.icon + ' ' + escapeHTML(s.name) : '-'}</span></div>
                <div class="text-amber-400 truncate">• อาวุธ: <span class="text-white font-medium">${w ? w.icon + ' ' + escapeHTML(w.name) : '-'}</span></div>
                <div class="text-emerald-400 truncate">• สถานที่: <span class="text-white font-medium">${l ? l.icon + ' ' + escapeHTML(l.name) : '-'}</span></div>
            </div>
        `;
        container.appendChild(card);
    });

    if (filtered.length > displayLimit) {
        const moreBanner = document.createElement('div');
        moreBanner.className = "col-span-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-center text-xs text-slate-300";
        moreBanner.innerHTML = `แสดง ${displayLimit} คดีแรก (จากทั้งหมด ${filtered.length} คดี) — ใช้ช่องค้นหาด้านบนเพื่อค้นหาคดีเฉพาะเจาะจง`;
        container.appendChild(moreBanner);
    }

    refreshIcons();
}

function getFormDimensionCount() {
    const diff = document.getElementById('form-difficulty')?.value || 'easy';
    return getDifficultyMeta(diff).size;
}

function handleFormDifficultyChange() {
    const N = getFormDimensionCount();
    const diff = document.getElementById('form-difficulty')?.value || 'easy';
    document.getElementById('form-count-s').textContent = N;
    document.getElementById('form-count-l').textContent = N;
    document.getElementById('form-count-w').textContent = N;

    const currentS = readCategoryInputs('s');
    const currentL = readCategoryInputs('l');
    const currentW = readCategoryInputs('w');

    renderCategoryInputs('form-suspects-inputs', 's', N, currentS, ['🕵️', '👩‍💼', '👨‍🎨', '🧑‍🔬', '🤵']);
    renderCategoryInputs('form-locations-inputs', 'l', N, currentL, ['🏛️', '📚', '🌿', '🍷', '🕯️']);
    renderCategoryInputs('form-weapons-inputs', 'w', N, currentW, ['🗡️', '🧪', '🕯️', '🪢', '🏺']);

    const stmtSection = document.getElementById('form-statements-section');
    if (diff === 'extreme') {
        stmtSection.classList.remove('hidden');
        renderStatementInputs(N, currentS, []);
    } else {
        stmtSection.classList.add('hidden');
    }

    syncSolutionDropdowns();
    refreshIcons();
}

function readCategoryInputs(prefix) {
    const rows = document.querySelectorAll(`#form-${prefix === 's' ? 'suspects' : prefix === 'l' ? 'locations' : 'weapons'}-inputs > div`);
    return Array.from(rows).map(row => ({
        icon: row.querySelector(`.${prefix}-icon`)?.value || '',
        name: row.querySelector(`.${prefix}-name`)?.value || '',
        desc: row.querySelector(`.${prefix}-desc`)?.value || ''
    }));
}

function renderCategoryInputs(containerId, prefix, count, existingItems, defaultIcons) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    for (let i = 0; i < count; i++) {
        const item = existingItems[i] || { icon: defaultIcons[i % defaultIcons.length], name: '', desc: '' };
        container.innerHTML += `
            <div class="bg-slate-900 p-2 rounded-lg border border-slate-700 space-y-1.5">
                <div class="flex space-x-1.5">
                    <input type="text" placeholder="ไอคอน" value="${escapeAttr(item.icon)}" class="${prefix}-icon w-12 text-center bg-slate-950 border border-slate-700 rounded px-1 py-1 text-sm text-white">
                    <input type="text" placeholder="ชื่อรายการที่ ${i + 1}" value="${escapeAttr(item.name)}" oninput="syncSolutionDropdowns()" required class="${prefix}-name flex-1 bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-white">
                </div>
                <input type="text" placeholder="คุณสมบัติเพิ่มเติม (เฉพาะที่อ้างในเบาะแส)" value="${escapeAttr(item.desc)}" class="${prefix}-desc w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-300">
            </div>`;
    }
}

function renderStatementInputs(count, suspectsData, existingStatements) {
    const container = document.getElementById('form-statements-container');
    container.innerHTML = '';
    for (let i = 0; i < count; i++) {
        const sName = suspectsData[i]?.name || `ผู้ต้องสงสัยที่ ${i + 1}`;
        const stText = existingStatements[i]?.text || '';
        container.innerHTML += `
            <div class="flex items-center gap-2">
                <span class="text-xs font-bold text-purple-300 w-36 truncate shrink-0">${i + 1}. ${escapeHTML(sName)}</span>
                <input type="text" placeholder="คำให้การของ ${escapeAttr(sName)}" value="${escapeAttr(stText)}" class="stmt-input flex-1 bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white">
            </div>`;
    }
}

function openPuzzleForm(puzzleId = null, prefillObj = null) {
    const editor = document.getElementById('admin-editor-container');
    const formTitle = document.getElementById('editor-form-title');
    editor.classList.remove('hidden');

    let data = prefillObj || null;
    if (puzzleId) {
        data = puzzles.find(p => p.id === puzzleId);
        formTitle.textContent = "แก้ไขปริศนา: " + data.title;
        document.getElementById('edit-puzzle-id').value = data.id;
    } else {
        formTitle.textContent = prefillObj ? "ตรวจสอบคดีที่สร้างโดย AI ก่อนบันทึก" : "สร้างคดีปริศนาใหม่";
        document.getElementById('edit-puzzle-id').value = "";
    }

    const diff = data ? (data.difficulty || 'easy') : 'easy';
    const N = getDifficultyMeta(diff).size;

    document.getElementById('form-title').value = data ? data.title : "";
    document.getElementById('form-difficulty').value = diff;
    document.getElementById('form-story').value = data ? (data.story || "") : "";
    document.getElementById('form-count-s').textContent = N;
    document.getElementById('form-count-l').textContent = N;
    document.getElementById('form-count-w').textContent = N;

    renderCategoryInputs('form-suspects-inputs', 's', N, data ? data.suspects : [], ['🕵️', '👩‍💼', '👨‍🎨', '🧑‍🔬', '🤵']);
    renderCategoryInputs('form-locations-inputs', 'l', N, data ? data.locations : [], ['🏛️', '📚', '🌿', '🍷', '🕯️']);
    renderCategoryInputs('form-weapons-inputs', 'w', N, data ? data.weapons : [], ['🗡️', '🧪', '🕯️', '🪢', '🏺']);

    const stmtSection = document.getElementById('form-statements-section');
    if (diff === 'extreme') {
        stmtSection.classList.remove('hidden');
        renderStatementInputs(N, data ? data.suspects : [], data?.statements || []);
    } else {
        stmtSection.classList.add('hidden');
    }

    const cluesContainer = document.getElementById('form-clues-container');
    cluesContainer.innerHTML = '';
    const cluesToRender = data ? data.clues : ["", "", ""];
    cluesToRender.forEach(c => addClueInput(c));

    const hintsContainer = document.getElementById('form-hints-container');
    hintsContainer.innerHTML = '';
    const singleHint = (data && data.hints && data.hints.length > 0) ? data.hints[0] : "";
    addHintInput(singleHint);

    syncSolutionDropdowns(data ? data.solution : null);
    editor.scrollIntoView({ behavior: 'smooth' });
    refreshIcons();
}

function closePuzzleForm() {
    document.getElementById('admin-editor-container').classList.add('hidden');
}

function addClueInput(value = "") {
    const container = document.getElementById('form-clues-container');
    const div = document.createElement('div');
    div.className = "flex items-center space-x-1.5";
    div.innerHTML = `
        <input type="text" placeholder="ระบุข้อความเบาะแส..." value="${escapeAttr(value)}" required class="clue-input flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
        <button type="button" onclick="this.parentElement.remove()" class="p-1.5 bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white rounded-lg">
            <i data-lucide="x" class="w-3.5 h-3.5"></i>
        </button>
    `;
    container.appendChild(div);
    refreshIcons();
}

function addHintInput(value = "") {
    const container = document.getElementById('form-hints-container');
    container.innerHTML = `
        <div class="flex items-center space-x-1.5">
            <input type="text" placeholder="ระบุเบาะแสเสริม 1 ข้อ..." value="${escapeAttr(value)}" class="hint-input flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
        </div>
    `;
}

function syncSolutionDropdowns(presetSolution = null) {
    const sNames = Array.from(document.querySelectorAll('.s-name')).map((el, i) => el.value || `ผู้ต้องสงสัยที่ ${i + 1}`);
    const wNames = Array.from(document.querySelectorAll('.w-name')).map((el, i) => el.value || `อาวุธที่ ${i + 1}`);
    const lNames = Array.from(document.querySelectorAll('.l-name')).map((el, i) => el.value || `สถานที่ที่ ${i + 1}`);

    const sSel = document.getElementById('form-sol-suspect');
    const wSel = document.getElementById('form-sol-weapon');
    const lSel = document.getElementById('form-sol-location');

    const prevS = presetSolution ? presetSolution.suspectIndex : (sSel.value || 0);
    const prevW = presetSolution ? presetSolution.weaponIndex : (wSel.value || 0);
    const prevL = presetSolution ? presetSolution.locationIndex : (lSel.value || 0);

    sSel.innerHTML = sNames.map((n, i) => `<option value="${i}">${escapeHTML(n)}</option>`).join('');
    wSel.innerHTML = wNames.map((n, i) => `<option value="${i}">${escapeHTML(n)}</option>`).join('');
    lSel.innerHTML = lNames.map((n, i) => `<option value="${i}">${escapeHTML(n)}</option>`).join('');

    sSel.value = Math.min(sNames.length - 1, prevS);
    wSel.value = Math.min(wNames.length - 1, prevW);
    lSel.value = Math.min(lNames.length - 1, prevL);
}

function savePuzzleForm(e) {
    e.preventDefault();
    const editId = document.getElementById('edit-puzzle-id').value;
    const title = document.getElementById('form-title').value.trim();
    const difficulty = document.getElementById('form-difficulty').value;
    const story = document.getElementById('form-story').value.trim();

    const sIcons = Array.from(document.querySelectorAll('.s-icon')).map(el => el.value.trim() || '👤');
    const sNames = Array.from(document.querySelectorAll('.s-name')).map(el => el.value.trim());
    const sDescs = Array.from(document.querySelectorAll('.s-desc')).map(el => el.value.trim());

    const lIcons = Array.from(document.querySelectorAll('.l-icon')).map(el => el.value.trim() || '📍');
    const lNames = Array.from(document.querySelectorAll('.l-name')).map(el => el.value.trim());
    const lDescs = Array.from(document.querySelectorAll('.l-desc')).map(el => el.value.trim());

    const wIcons = Array.from(document.querySelectorAll('.w-icon')).map(el => el.value.trim() || '🗡️');
    const wNames = Array.from(document.querySelectorAll('.w-name')).map(el => el.value.trim());
    const wDescs = Array.from(document.querySelectorAll('.w-desc')).map(el => el.value.trim());

    const clues = Array.from(document.querySelectorAll('.clue-input')).map(el => el.value.trim()).filter(Boolean);
    const hints = Array.from(document.querySelectorAll('.hint-input')).map(el => el.value.trim()).filter(Boolean).slice(0, 1);

    const newPuzzleObj = {
        id: editId || ("custom-" + Date.now()),
        difficulty: difficulty,
        stepTier: difficulty === 'extreme' ? 9 : (difficulty === 'hard' ? 7 : (difficulty === 'medium' ? 5 : 3)),
        title,
        story,
        suspects: sNames.map((name, i) => ({ id: `s${i}`, name, icon: sIcons[i], desc: sDescs[i] })),
        locations: lNames.map((name, i) => ({ id: `l${i}`, name, icon: lIcons[i], desc: lDescs[i] })),
        weapons: wNames.map((name, i) => ({ id: `w${i}`, name, icon: wIcons[i], desc: wDescs[i] })),
        clues,
        hints,
        solution: {
            suspectIndex: parseInt(document.getElementById('form-sol-suspect').value, 10),
            weaponIndex: parseInt(document.getElementById('form-sol-weapon').value, 10),
            locationIndex: parseInt(document.getElementById('form-sol-location').value, 10)
        }
    };

    if (difficulty === 'extreme') {
        const stmtInputs = Array.from(document.querySelectorAll('.stmt-input'));
        newPuzzleObj.statements = sNames.map((name, i) => ({
            suspectIndex: i,
            name,
            icon: sIcons[i],
            text: (stmtInputs[i]?.value || '').trim() || `""`
        }));
    }

    if (editId) {
        const idx = puzzles.findIndex(p => p.id === editId);
        if (idx !== -1) puzzles[idx] = newPuzzleObj;
        showToast("บันทึกการแก้ไขเรียบร้อยแล้ว", "success");
    } else {
        puzzles.push(newPuzzleObj);
        showToast("เพิ่มคดีใหม่เข้าสู่ระบบเรียบร้อยแล้ว", "success");
    }

    savePuzzlesToStorage();
    updateProgressCounter();
    closePuzzleForm();
    renderAdminPuzzleList();
}

function deletePuzzle(id) {
    if (puzzles.length <= 1) {
        showToast("ต้องมีคดีเหลืออยู่อย่างน้อย 1 คดีในระบบ", "error");
        return;
    }
    showConfirmModal(
        "ยืนยันการลบปริศนา",
        "คุณต้องการลบคดีนี้ออกจากคลังข้อมูลใช่หรือไม่?",
        () => {
            puzzles = puzzles.filter(p => p.id !== id);
            savePuzzlesToStorage();
            updateProgressCounter();
            renderAdminPuzzleList();
            showToast("ลบคดีออกจากคลังแล้ว", "info");
        }
    );
}

function exportPuzzlesJSON() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(puzzles, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "murdle-thai-200-cases.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast("ส่งออกไฟล์ JSON คลังปริศนาเรียบร้อยแล้ว", "success");
}

function importPuzzlesJSON(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const imported = JSON.parse(e.target.result);
            if (!Array.isArray(imported) || imported.length === 0) {
                throw new Error("รูปแบบไฟล์ไม่ถูกต้อง");
            }
            for (const item of imported) {
                if (!item.title || !Array.isArray(item.suspects) || !Array.isArray(item.weapons) || !Array.isArray(item.locations) || !item.solution) {
                    throw new Error("ข้อมูลบางรายการไม่สมบูรณ์");
                }
            }
            puzzles = imported;
            savePuzzlesToStorage();
            updateProgressCounter();
            renderAdminPuzzleList();
            showToast(`นำเข้าคดีปริศนาสำเร็จ (${puzzles.length} คดี)`, "success");
        } catch (err) {
            showToast("ไม่สามารถนำเข้าไฟล์ได้: " + err.message, "error");
        }
        event.target.value = "";
    };
    reader.readAsText(file);
}

function confirmResetDefault() {
    showConfirmModal(
        "คืนค่าคลังคดีเริ่มต้น (200 คดี)",
        "การกระทำนี้จะลบคดีที่สร้างเองทั้งหมดและคืนค่าปริศนาต้นฉบับทั้ง 200 คดี ยืนยันหรือไม่?",
        () => {
            localStorage.removeItem(STORAGE_KEY);
            puzzles = JSON.parse(JSON.stringify(getDefaultPuzzlesSafe()));
            updateProgressCounter();
            renderAdminPuzzleList();
            showToast("คืนค่าคลังคดีเริ่มต้น 200 คดีเรียบร้อย", "info");
        }
    );
}

// ==================== UI HELPERS (TOAST, MODAL, ESCAPE) ====================
function showToast(message, type = "info") {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');

    const styles = {
        success: "bg-emerald-600 text-white border-emerald-400",
        error: "bg-rose-600 text-white border-rose-400",
        warning: "bg-amber-500 text-slate-950 border-amber-300 font-bold",
        info: "bg-slate-800 text-slate-100 border-slate-600"
    };

    toast.className = `px-3.5 py-2 rounded-xl border shadow-xl text-xs flex items-center space-x-2 transition-all duration-300 transform translate-y-2 opacity-0 ${styles[type] || styles.info}`;
    toast.innerHTML = `<span>${escapeHTML(message)}</span>`;
    container.appendChild(toast);

    requestAnimationFrame(() => {
        toast.classList.remove('translate-y-2', 'opacity-0');
    });

    setTimeout(() => {
        toast.classList.add('opacity-0', 'translate-y-2');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function showConfirmModal(title, message, onConfirm) {
    const modal = document.getElementById('custom-modal');
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-message').textContent = message;

    const iconDiv = document.getElementById('modal-icon');
    iconDiv.className = "p-2 rounded-full bg-rose-500/20 text-rose-400";
    iconDiv.innerHTML = `<i data-lucide="alert-triangle" class="w-5 h-5"></i>`;

    const cancelBtn = document.getElementById('modal-btn-cancel');
    const confirmBtn = document.getElementById('modal-btn-confirm');
    cancelBtn.classList.remove('hidden');

    cancelBtn.onclick = () => hideModal();
    confirmBtn.onclick = () => {
        hideModal();
        if (onConfirm) onConfirm();
    };

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    refreshIcons();
}

function hideModal() {
    const modal = document.getElementById('custom-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function escapeHTML(str) {
    if (!str) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function escapeAttr(str) {
    return escapeHTML(str);
}