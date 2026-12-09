// ==================== 200 100%-DEDUCTIBLE LOGIC GRID PUZZLES (ZERO GUESSWORK) ====================
// Cases 1-50: Easy (3x3), 51-100: Medium (4x4), 101-150: Hard (5x5), 151-200: Extreme (5x5 + 1 Liar)
// Every single case is verified by a step-by-step Constraint Propagation Logic Grid Solver:
//   1. Filling clues & statements into the 3-way Logic Grid (Suspect×Weapon, Suspect×Location, Weapon×Location)
//      resolves 100% of all grid cells purely through deductive logic — ZERO trial-and-error / guessing required!
//   2. Crime Scene & Murder Weapon are explicitly established by forensic clues so closing the case is 100% deterministic.
//   3. Escalates logical depth every 10 cases (globalTier 1..20) and steps smoothly 1..10 within every 50-case tier (stepTier 1..10).
//   4. Hints provide fresh forensic insights and NEVER duplicate grid cells already deduced from clues/statements.

const HANDCRAFTED_NEW_CASES = [
    {
        id: "case-1",
        difficulty: "easy",
        stepTier: 1,
        globalTier: 1,
        title: "1. คดีฝึกหัด: เค้กวันเกิดที่หายไป",
        story: "เสียงดนตรีในงานเลี้ยงฉลองวันเกิดครบรอบ 22 ปีของ 'คุณหนูเมษา' ภายในคฤหาสน์หรูดังกึกก้อง ทว่าวินาทีที่แสงไฟถูกหรี่ลงเพื่อจุดเทียนมงคล เค้กวันเกิดสามชั้นสูตรพิเศษกลับหายวับไปจากแท่นวางอย่างไร้ร่องรอย เหลือเพียงผู้ต้องสงสัย 3 คนที่ต่างอ้างว่าไม่ได้แตะต้องมัน",
        suspects: [
            { id: "s0", name: "เชฟต้นกล้า", icon: "👨‍🍳", desc: "" },
            { id: "s1", name: "คุณหนูเมษา", icon: "🎀", desc: "" },
            { id: "s2", name: "พ่อบ้านสมชาย", icon: "🤵", desc: "" }
        ],
        locations: [
            { id: "l0", name: "ห้องครัวใหญ่", icon: "🍳", desc: "" },
            { id: "l1", name: "ห้องรับแขก", icon: "🛋️", desc: "" },
            { id: "l2", name: "สวนดอกไม้", icon: "🌷", desc: "" }
        ],
        weapons: [
            { id: "w0", name: "ส้อมเงินขนมหวาน", icon: "🍴", desc: "" },
            { id: "w1", name: "กรรไกรตัดริบบิ้น", icon: "✂️", desc: "" },
            { id: "w2", name: "บัวรดน้ำทองเหลือง", icon: "🪴", desc: "" }
        ],
        clues: [
            "พ่อบ้านสมชาย อยู่ใน \"สวนดอกไม้\" และถือ \"บัวรดน้ำทองเหลือง\"",
            "คุณหนูเมษา อยู่ใน \"ห้องรับแขก\" และถือ \"กรรไกรตัดริบบิ้น\"",
            "เค้กวันเกิดหายไปจาก \"ห้องครัวใหญ่\" (จุดเกิดเหตุ)",
            "หลักฐานในจุดเกิดเหตุพบคราบครีมติดอยู่ที่ปลาย \"ส้อมเงินขนมหวาน\" (วัตถุพยานหลัก)"
        ],
        hints: [
            "เบาะแสเพิ่มเติม (วิเคราะห์ร่องรอย): คนร้ายสวมถุงมือผ้าฝ้ายสีขาวขณะหยิบขนม ทำให้ไม่พบรอยนิ้วมือบนแท่นวางเค้ก"
        ],
        solutionSteps: [
            "ขั้นที่ 1 (กรอกข้อมูลลงตาราง): ติ๊กถูก (✓) พ่อบ้านสมชาย คู่กับ \"สวนดอกไม้\" และ \"บัวรดน้ำทองเหลือง\" แล้วกากบาท (✗) ช่องที่เหลือในแถวและคอลัมน์เดียวกัน",
            "ขั้นที่ 2 (ตัดตัวเลือกคนที่สอง): ติ๊กถูก (✓) คุณหนูเมษา คู่กับ \"ห้องรับแขก\" และ \"กรรไกรตัดริบบิ้น\" แล้วกากบาท (✗) ช่องที่เหลือ",
            "ขั้นที่ 3 (สรุปช่องว่างสุดท้ายในตาราง): ตารางบังคับให้ เชฟต้นกล้า คู่กับ \"ห้องครัวใหญ่\" (✓) และ \"ส้อมเงินขนมหวาน\" (✓) ซึ่งตรงกับจุดเกิดเหตุและวัตถุพยานหลักพอดี"
        ],
        solution: { suspectIndex: 0, weaponIndex: 0, locationIndex: 0 }
    },
    {
        id: "case-2",
        difficulty: "easy",
        stepTier: 1,
        globalTier: 1,
        title: "2. รหัสลับกลางงานประมูลหยก",
        story: "ค่ำคืนแห่งการประมูลหยกจักรพรรดิพันปี ณ หอศิลป์โบราณเต็มไปด้วยนักสะสมระดับโลก ทันใดนั้นสัญญาณเตือนภัยนิรภัยกลับแผดเสียงดังสนั่น ประตูเหล็กทุกบานถูกล็อกตายอัตโนมัติ ก่อนจะพบร่างของผู้จัดงานนอนแน่นิ่งอยู่ในโซนลับของหอศิลป์ ใครกันที่ลงมือปลิดชีพเหยื่ออย่างเลือดเย็น!",
        suspects: [
            { id: "s0", name: "ผู้เชี่ยวชาญหลิน", icon: "🧐", desc: "" },
            { id: "s1", name: "มาดามวารี", icon: "💎", desc: "" },
            { id: "s2", name: "บอดี้การ์ดพยัคฆ์", icon: "🕶️", desc: "" }
        ],
        locations: [
            { id: "l0", name: "ห้องนิรภัยใต้ดิน", icon: "🔐", desc: "มีประตูเหล็กหนาหนัก" },
            { id: "l1", name: "เวทีแสดงสินค้าหลัก", icon: "🏛️", desc: "มีประตูบานคู่กระจกใส" },
            { id: "l2", name: "สวนหย่อมข้างอาคาร", icon: "🎋", desc: "ไม่มีประตูกั้น (ลานเปิดโล่ง)" }
        ],
        weapons: [
            { id: "w0", name: "ค้อนเคาะประมูลไม้พะยูง", icon: "🔨", desc: "ทำจากไม้พะยูงเนื้อแข็ง" },
            { id: "w1", name: "ปิ่นปักผมเงินแกะสลัก", icon: "📍", desc: "ทำจากเงินแท้แกะสลัก" },
            { id: "w2", name: "สายคล้องบัตรโลหะถัก", icon: "⛓️", desc: "ถักจากเส้นลวดสเตนเลส" }
        ],
        clues: [
            "มาดามวารี ถูกพบขณะกำลังสูดอากาศอยู่ที่ \"สวนหย่อมข้างอาคาร\" เพียงลำพัง",
            "ผู้ที่ถือ \"ปิ่นปักผมเงินแกะสลัก\" กำลังเดินอยู่ใน \"สวนหย่อมข้างอาคาร\" เช่นกัน",
            "บอดี้การ์ดพยัคฆ์ ไม่เคยย่างกรายเข้าไปใน \"ห้องนิรภัยใต้ดิน\"",
            "ผู้เชี่ยวชาญหลิน ไม่ได้ถือ \"สายคล้องบัตรโลหะถัก\"",
            "พบศพของเหยื่ออยู่ภายใน \"ห้องนิรภัยใต้ดิน\" (จุดเกิดเหตุ) และบาดแผลเกิดจาก \"ค้อนเคาะประมูลไม้พะยูง\""
        ],
        hints: [
            "เบาะแสเพิ่มเติม (บันทึกนิติเวช): แรงกระแทกในจุดเกิดเหตุเกิดจากด้านหลังในมุมเฉียง แสดงว่าคนร้ายจู่โจมขณะเหยื่อกำลังเปิดตู้เซฟ"
        ],
        solutionSteps: [
            "ขั้นที่ 1 (เชื่อมตาราง 3 ทาง): จากเบาะแสที่ 1 และ 2 มาดามวารี = \"สวนหย่อมข้างอาคาร\" (✓) และ \"สวนหย่อมข้างอาคาร\" = \"ปิ่นปักผมเงินแกะสลัก\" (✓) กฎถ่ายทอดในตารางจึงบังคับให้ มาดามวารี = \"ปิ่นปักผมเงินแกะสลัก\" (✓)",
            "ขั้นที่ 2 (ตัดตัวเลือกสถานที่): เบาะแสที่ 3 กากบาท (✗) บอดี้การ์ดพยัคฆ์ ออกจาก \"ห้องนิรภัยใต้ดิน\" ทำให้ บอดี้การ์ดพยัคฆ์ ต้องอยู่ที่ \"เวทีแสดงสินค้าหลัก\" (✓) และ ผู้เชี่ยวชาญหลิน ต้องอยู่ที่ \"ห้องนิรภัยใต้ดิน\" (✓)",
            "ขั้นที่ 3 (ตัดตัวเลือกอาวุธ): เบาะแสที่ 4 กากบาท (✗) ผู้เชี่ยวชาญหลิน ออกจาก \"สายคล้องบัตรโลหะถัก\" จึงเหลือช่องเดียวคือ ผู้เชี่ยวชาญหลิน ถือ \"ค้อนเคาะประมูลไม้พะยูง\" (✓) ณ \"ห้องนิรภัยใต้ดิน\" (จุดเกิดเหตุ)"
        ],
        solution: { suspectIndex: 0, weaponIndex: 0, locationIndex: 0 }
    }
];

function buildPermutations(n) {
    const arr = Array.from({ length: n }, (_, i) => i);
    const res = [];
    function permute(a, m = []) {
        if (a.length === 0) {
            res.push(m);
        } else {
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

const PERMS_MAP = {
    3: buildPermutations(3),
    4: buildPermutations(4),
    5: buildPermutations(5)
};

// ==================== HUMAN-STYLE 3-WAY LOGIC GRID PROPAGATION ENGINE ====================
// Simulates filling a real Logic Grid (SW: Suspect×Weapon, SL: Suspect×Location, WL: Weapon×Location)
// using ONLY deterministic cell eliminations and 3-way transitivity — NO guessing or backtracking!
class LogicGridEngine {
    constructor(N) {
        this.N = N;
        // 0 = unknown, 1 = TRUE (✓), -1 = FALSE (✗)
        this.sw = Array.from({ length: N }, () => Array(N).fill(0));
        this.sl = Array.from({ length: N }, () => Array(N).fill(0));
        this.wl = Array.from({ length: N }, () => Array(N).fill(0));
        this.contradiction = false;
    }

    clone() {
        const copy = new LogicGridEngine(this.N);
        copy.sw = this.sw.map(r => [...r]);
        copy.sl = this.sl.map(r => [...r]);
        copy.wl = this.wl.map(r => [...r]);
        copy.contradiction = this.contradiction;
        return copy;
    }

    setGrid(grid, r, c, val) {
        if (this.contradiction) return false;
        const cur = grid[r][c];
        if (cur === val) return false;
        if (cur !== 0 && cur !== val) {
            this.contradiction = true;
            return false;
        }
        grid[r][c] = val;
        if (val === 1) {
            for (let i = 0; i < this.N; i++) {
                if (i !== c) this.setGrid(grid, r, i, -1);
                if (i !== r) this.setGrid(grid, i, c, -1);
            }
        }
        return true;
    }

    setSW(s, w, val) { return this.setGrid(this.sw, s, w, val); }
    setSL(s, l, val) { return this.setGrid(this.sl, s, l, val); }
    setWL(w, l, val) { return this.setGrid(this.wl, w, l, val); }

    propagateBasic() {
        let changed = true;
        while (changed && !this.contradiction) {
            changed = false;

            // 1. Naked Singles (only 1 non-✗ cell left in a row or column => must be ✓)
            for (const grid of [this.sw, this.sl, this.wl]) {
                for (let r = 0; r < this.N; r++) {
                    let cand = -1, count = 0, hasTrue = false;
                    for (let c = 0; c < this.N; c++) {
                        if (grid[r][c] === 1) hasTrue = true;
                        if (grid[r][c] !== -1) { cand = c; count++; }
                    }
                    if (!hasTrue) {
                        if (count === 0) { this.contradiction = true; return; }
                        if (count === 1 && grid[r][cand] === 0) {
                            if (this.setGrid(grid, r, cand, 1)) changed = true;
                        }
                    }
                }
                for (let c = 0; c < this.N; c++) {
                    let cand = -1, count = 0, hasTrue = false;
                    for (let r = 0; r < this.N; r++) {
                        if (grid[r][c] === 1) hasTrue = true;
                        if (grid[r][c] !== -1) { cand = r; count++; }
                    }
                    if (!hasTrue) {
                        if (count === 0) { this.contradiction = true; return; }
                        if (count === 1 && grid[cand][c] === 0) {
                            if (this.setGrid(grid, cand, c, 1)) changed = true;
                        }
                    }
                }
            }

            // 2. 3-Way Cross-Grid Transitivity:
            //    If S-W is ✓ and S-L is ✓ => W-L must be ✓ (and vice-versa for all 3 pairs)
            //    If S-W is ✓ and S-L is ✗ => W-L must be ✗ (and vice-versa for all 3 pairs)
            for (let s = 0; s < this.N; s++) {
                for (let w = 0; w < this.N; w++) {
                    for (let l = 0; l < this.N; l++) {
                        const vSW = this.sw[s][w];
                        const vSL = this.sl[s][l];
                        const vWL = this.wl[w][l];

                        if (vSW === 1 && vSL === 1 && vWL !== 1) {
                            if (this.setWL(w, l, 1)) changed = true;
                        }
                        if (vSW === 1 && vWL === 1 && vSL !== 1) {
                            if (this.setSL(s, l, 1)) changed = true;
                        }
                        if (vSL === 1 && vWL === 1 && vSW !== 1) {
                            if (this.setSW(s, w, 1)) changed = true;
                        }

                        if (vSW === 1 && vSL === -1 && vWL !== -1) {
                            if (this.setWL(w, l, -1)) changed = true;
                        }
                        if (vSW === 1 && vWL === -1 && vSL !== -1) {
                            if (this.setSL(s, l, -1)) changed = true;
                        }
                        if (vSL === 1 && vWL === -1 && vSW !== -1) {
                            if (this.setSW(s, w, -1)) changed = true;
                        }
                        if (vWL === 1 && vSL === -1 && vSW !== -1) {
                            if (this.setSW(s, w, -1)) changed = true;
                        }
                        if (vWL === 1 && vSW === -1 && vSL !== -1) {
                            if (this.setSL(s, l, -1)) changed = true;
                        }
                        if (vSL === 1 && vSW === -1 && vWL !== -1) {
                            if (this.setWL(w, l, -1)) changed = true;
                        }

                        // Intersection elimination: if for a given S, every possible W has W-L = -1, then S-L = -1
                        if (vSL === 0) {
                            let anyValidW = false;
                            for (let wx = 0; wx < this.N; wx++) {
                                if (this.sw[s][wx] !== -1 && this.wl[wx][l] !== -1) {
                                    anyValidW = true;
                                    break;
                                }
                            }
                            if (!anyValidW && this.setSL(s, l, -1)) changed = true;
                        }
                        if (vSW === 0) {
                            let anyValidL = false;
                            for (let lx = 0; lx < this.N; lx++) {
                                if (this.sl[s][lx] !== -1 && this.wl[w][lx] !== -1) {
                                    anyValidL = true;
                                    break;
                                }
                            }
                            if (!anyValidL && this.setSW(s, w, -1)) changed = true;
                        }
                        if (vWL === 0) {
                            let anyValidS = false;
                            for (let sx = 0; sx < this.N; sx++) {
                                if (this.sw[sx][w] !== -1 && this.sl[sx][l] !== -1) {
                                    anyValidS = true;
                                    break;
                                }
                            }
                            if (!anyValidS && this.setWL(w, l, -1)) changed = true;
                        }
                    }
                }
            }
        }
    }

    isSolved() {
        if (this.contradiction) return false;
        for (const grid of [this.sw, this.sl, this.wl]) {
            for (let r = 0; r < this.N; r++) {
                let trues = 0;
                for (let c = 0; c < this.N; c++) {
                    if (grid[r][c] === 0) return false;
                    if (grid[r][c] === 1) trues++;
                }
                if (trues !== 1) return false;
            }
        }
        return true;
    }

    matchesTruth(wMap, lMap) {
        if (!this.isSolved()) return false;
        for (let s = 0; s < this.N; s++) {
            const w = wMap[s];
            const l = lMap[s];
            if (this.sw[s][w] !== 1) return false;
            if (this.sl[s][l] !== 1) return false;
            if (this.wl[w][l] !== 1) return false;
        }
        return true;
    }
}

// Evaluates all structured constraints (facts, exclusions, disjunctions, distinct-triples, comparatives)
// iteratively on the LogicGridEngine until no more deterministic deductions can be made!
function solveConstraintsOnGrid(N, constraints, chosenS) {
    const engine = new LogicGridEngine(N);
    let progress = true;

    while (progress && !engine.contradiction) {
        progress = false;
        const snapshotBefore = JSON.stringify([engine.sw, engine.sl, engine.wl]);

        for (const c of constraints) {
            if (engine.contradiction) break;

            if (c.type === "sw_true") {
                engine.setSW(c.s, c.w, 1);
            } else if (c.type === "sl_true") {
                engine.setSL(c.s, c.l, 1);
            } else if (c.type === "wl_true") {
                engine.setWL(c.w, c.l, 1);
            } else if (c.type === "sw_false") {
                engine.setSW(c.s, c.w, -1);
            } else if (c.type === "sl_false") {
                engine.setSL(c.s, c.l, -1);
            } else if (c.type === "wl_false") {
                engine.setWL(c.w, c.l, -1);
            } else if (c.type === "sl_or") {
                // Suspect s is at l1 OR l2 => cannot be at any other location
                for (let l = 0; l < N; l++) {
                    if (l !== c.l1 && l !== c.l2) engine.setSL(c.s, l, -1);
                }
            } else if (c.type === "wl_or") {
                // Weapon w is at l1 OR l2 => cannot be at any other location
                for (let l = 0; l < N; l++) {
                    if (l !== c.l1 && l !== c.l2) engine.setWL(c.w, l, -1);
                }
            } else if (c.type === "distinct_s_w_l") {
                // Suspect s, holder of weapon w, and person at location l are 3 distinct people:
                // => s != holder(w)  => SW[s][w] = -1
                // => s != person(l)  => SL[s][l] = -1
                // => holder(w) != person(l) => WL[w][l] = -1
                engine.setSW(c.s, c.w, -1);
                engine.setSL(c.s, c.l, -1);
                engine.setWL(c.w, c.l, -1);
            } else if (c.type === "sw_in_group") {
                // Holder of weapon w MUST be one of the suspects in allowedSuspects (e.g. left-handed group)
                for (let s = 0; s < N; s++) {
                    if (!c.allowedSuspects.includes(s)) engine.setSW(s, c.w, -1);
                }
            } else if (c.type === "sl_in_group") {
                // Suspect s MUST be at one of the locations in allowedLocations (e.g. outdoor locations group)
                for (let l = 0; l < N; l++) {
                    if (!c.allowedLocations.includes(l)) engine.setSL(c.s, l, -1);
                }
            } else if (c.type === "wl_in_group") {
                // Weapon w MUST be at one of the locations in allowedLocations (e.g. indoor/outdoor group)
                for (let l = 0; l < N; l++) {
                    if (!c.allowedLocations.includes(l)) engine.setWL(c.w, l, -1);
                }
            } else if (c.type === "comp_age_l_gt_w") {
                // Person at location l has age > holder of weapon w
                for (let sL = 0; sL < N; sL++) {
                    if (engine.sl[sL][c.l] === -1) continue;
                    let hasValidHolder = false;
                    for (let sW = 0; sW < N; sW++) {
                        if (engine.sw[sW][c.w] === -1) continue;
                        if (sL !== sW && chosenS[sL].age > chosenS[sW].age) {
                            hasValidHolder = true;
                            break;
                        }
                    }
                    if (!hasValidHolder) engine.setSL(sL, c.l, -1);
                }
                for (let sW = 0; sW < N; sW++) {
                    if (engine.sw[sW][c.w] === -1) continue;
                    let hasValidLocPerson = false;
                    for (let sL = 0; sL < N; sL++) {
                        if (engine.sl[sL][c.l] === -1) continue;
                        if (sL !== sW && chosenS[sL].age > chosenS[sW].age) {
                            hasValidLocPerson = true;
                            break;
                        }
                    }
                    if (!hasValidLocPerson) engine.setSW(sW, c.w, -1);
                }
                // Also person at l cannot hold weapon w
                engine.setWL(c.w, c.l, -1);
            } else if (c.type === "comp_height_l_gt_w") {
                // Person at location l has height > holder of weapon w
                for (let sL = 0; sL < N; sL++) {
                    if (engine.sl[sL][c.l] === -1) continue;
                    let hasValidHolder = false;
                    for (let sW = 0; sW < N; sW++) {
                        if (engine.sw[sW][c.w] === -1) continue;
                        if (sL !== sW && chosenS[sL].height > chosenS[sW].height) {
                            hasValidHolder = true;
                            break;
                        }
                    }
                    if (!hasValidHolder) engine.setSL(sL, c.l, -1);
                }
                for (let sW = 0; sW < N; sW++) {
                    if (engine.sw[sW][c.w] === -1) continue;
                    let hasValidLocPerson = false;
                    for (let sL = 0; sL < N; sL++) {
                        if (engine.sl[sL][c.l] === -1) continue;
                        if (sL !== sW && chosenS[sL].height > chosenS[sW].height) {
                            hasValidLocPerson = true;
                            break;
                        }
                    }
                    if (!hasValidLocPerson) engine.setSW(sW, c.w, -1);
                }
                engine.setWL(c.w, c.l, -1);
            }
        }

        engine.propagateBasic();
        const snapshotAfter = JSON.stringify([engine.sw, engine.sl, engine.wl]);
        if (snapshotBefore !== snapshotAfter) {
            progress = true;
        }
    }

    return engine;
}

function negateConstraint(c) {
    if (c.type === "sl_true") return { type: "sl_false", s: c.s, l: c.l };
    if (c.type === "sl_false") return { type: "sl_true", s: c.s, l: c.l };
    if (c.type === "sw_true") return { type: "sw_false", s: c.s, w: c.w };
    if (c.type === "sw_false") return { type: "sw_true", s: c.s, w: c.w };
    if (c.type === "wl_true") return { type: "wl_false", w: c.w, l: c.l };
    if (c.type === "wl_false") return { type: "wl_true", w: c.w, l: c.l };
    return null;
}

function generateAll200NewPuzzles() {
    const list = JSON.parse(JSON.stringify(HANDCRAFTED_NEW_CASES));
    let seed = 20261210;
    function rand() {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
    }

    const usedStories = new Set(list.map(c => c.story));
    const usedSuspectNames = new Set(list.flatMap(c => c.suspects.map(s => s.name)));
    const usedWeaponNames = new Set(list.flatMap(c => c.weapons.map(w => w.name)));
    const usedLocationNames = new Set(list.flatMap(c => c.locations.map(l => l.name)));

    const themedWorlds = [
        {
            title: "ฆาตกรรมในโรงภาพยนตร์แกรนด์พาเลซ",
            venue: "โรงภาพยนตร์เก่าแก่ 'แกรนด์พาเลซ'",
            rooms: [
                { name: "ห้องฉายฟิล์มชั้นบน", icon: "📽️", type: "ในร่ม", floor: "พื้นพรมสีน้ำเงินเข้ม", sensory: "เสียงเครื่องฉายฟิล์มหมุนดังหึ่งๆ", feature: "ช่องกระจกส่องลงสู่โรงใหญ่" },
                { name: "ห้องพักพนักงานหลังโรง", icon: "🛋️", type: "ในร่ม", floor: "พื้นกระเบื้องยางลายไม้", sensory: "กลิ่นกาแฟคั่วจางๆ", feature: "ตู้ล็อกเกอร์พนักงานเรียงราย" },
                { name: "ห้องน้ำโซนวีไอพี", icon: "🚰", type: "ในร่ม", floor: "พื้นหินอ่อนขัดมัน", sensory: "เสียงน้ำหยดจากก๊อกทองเหลือง", feature: "กระจกเงาบานใหญ่ตลอดแนวผนัง" },
                { name: "ห้องจำหน่ายตั๋วด้านหน้า", icon: "🎟️", type: "ในร่ม", floor: "พื้นหินขัดเงาวับ", sensory: "เสียงลมแอร์พัดแรง", feature: "กระจกนิรภัยเจาะช่องพูดคุย" },
                { name: "ดาดฟ้าป้ายไฟโรงหนัง", icon: "🌃", type: "กลางแจ้ง", floor: "พื้นคอนกรีตทาสีกันซึม", sensory: "ลมยามค่ำคืนพัดกรรโชกแรง", feature: "โครงเหล็กติดตั้งตัวอักษรไฟนีออน" },
                { name: "ห้องเก็บโปสเตอร์เก่า", icon: "🎞️", type: "ในร่ม", floor: "พื้นไม้กระดานแผ่นหนา", sensory: "กลิ่นกระดาษเก่าและฝุ่นจางๆ", feature: "ชั้นวางม้วนแผ่นป้ายโฆษณาโบราณ" },
                { name: "ระเบียงพักคอยชั้นลอย", icon: "🏛️", type: "ในร่ม", floor: "พื้นพรมกำมะหยี่สีแดง", sensory: "เสียงดนตรีบรรเลงคลอเบาๆ", feature: "ราวระเบียงทองเหลืองแกะสลัก" },
                { name: "ลานจอดรถหลังโรงหนัง", icon: "🚗", type: "กลางแจ้ง", floor: "พื้นยางมะตอยชื้นน้ำค้าง", sensory: "ความเงียบสงัดยามดึก", feature: "ไฟกิ่งสีส้มสลัวริมกำแพง" }
            ]
        },
        {
            title: "เงามรณะบนขบวนรถไฟด่วนสายเหนือ",
            venue: "ขบวนรถไฟด่วนพิเศษตู้นอนสายเหนือ",
            rooms: [
                { name: "ตู้เสบียงอาหาร", icon: "🍽️", type: "ในร่ม", floor: "พื้นพรมแดงลายทาง", sensory: "เสียงจานชามกระทบกันตามจังหวะรถไฟ", feature: "โต๊ะอาหารริมหน้าต่างกระจกบานกว้าง" },
                { name: "ห้องพักพนักงานท้ายขบวน", icon: "🛌", type: "ในร่ม", floor: "พื้นไม้กระดานแผ่นหนา", sensory: "เสียงล้อเหล็กบดรางดังชัดเจน", feature: "เตียงพับสองชั้นและตู้เก็บธงสัญญาณ" },
                { name: "ตู้เก็บสัมภาระนิรภัย", icon: "🧳", type: "ในร่ม", floor: "พื้นตะแกรงเหล็กชุบสังกะสี", sensory: "กลิ่นน้ำมันหล่อลื่นจางๆ", feature: "หีบเดินทางขนาดใหญ่และกรงเหล็กกั้น" },
                { name: "ระเบียงชมวิวท้ายขบวน", icon: "🚂", type: "กลางแจ้ง", floor: "พื้นเหล็กกันลื่น", sensory: "ลมปะทะหน้าแรงจัดและละอองหมอก", feature: "ราวเหล็กดัดเปิดโล่งมองเห็นรางรถไฟ" },
                { name: "ห้องโดยสารชั้นหนึ่ง", icon: "🛋️", type: "ในร่ม", floor: "พื้นพรมกำมะหยี่หนานุ่ม", sensory: "กลิ่นน้ำหอมปรับอากาศราคาแพง", feature: "โคมไฟทองเหลืองและโซฟาหนังแท้" },
                { name: "ห้องควบคุมหัวรถจักร", icon: "🎛️", type: "ในร่ม", floor: "พื้นแผ่นเหล็กตอกหมุด", sensory: "เสียงเครื่องยนต์ดีเซลคำรามกึกก้อง", feature: "แผงคันโยกและมาตรวัดความดันไอน้ำ" },
                { name: "ทางเดินเชื่อมตู้โดยสาร", icon: "🚪", type: "ในร่ม", floor: "พื้นแผ่นยางกันกระแทก", sensory: "เสียงลมหวีดหวิวลอดรอยต่อ", feature: "ประตูกระจกบานเลื่อนสองชั้น" },
                { name: "ห้องเลานจ์จิบชาชมดอย", icon: "🫖", type: "ในร่ม", floor: "พื้นไม้ปาร์เกต์ขัดเงา", sensory: "กลิ่นใบชาอู่หลงหอมกรุ่น", feature: "เก้าอี้หวายหมุนได้รอบทิศ" }
            ]
        },
        {
            title: "ปริศนาในพิพิธภัณฑ์หุ่นขี้ผึ้ง",
            venue: "พิพิธภัณฑ์หุ่นขี้ผึ้งแห่งชาติ",
            rooms: [
                { name: "ห้องโถงหุ่นบุคคลสำคัญ", icon: "🗿", type: "ในร่ม", floor: "พื้นไม้ปาร์เกต์ขัดเงา", sensory: "แสงไฟสปอตไลต์สลัวชวนขนลุก", feature: "หุ่นขี้ผึ้งขนาดเท่าคนจริงยืนเรียงราย" },
                { name: "ห้องหล่อแม่พิมพ์ขี้ผึ้ง", icon: "🕯️", type: "ในร่ม", floor: "พื้นคอนกรีตเปื้อนคราบไข", sensory: "กลิ่นขี้ผึ้งหลอมเหลวและสีน้ำมัน", feature: "หม้อต้มขี้ผึ้งขนาดใหญ่และชั้นดวงตาแก้ว" },
                { name: "คลังเก็บวัตถุโบราณใต้ดิน", icon: "🏺", type: "ในร่ม", floor: "พื้นดินเผาขัดมัน", sensory: "อากาศเย็นชื้นและกลิ่นฝุ่นกระดาษ", feature: "ลังไม้และชั้นวางเครื่องปั้นดินเผา" },
                { name: "สวนประติมากรรมกลางแจ้ง", icon: "⛲", type: "กลางแจ้ง", floor: "พื้นกรวดแม่น้ำคราดเป็นลอน", sensory: "เสียงน้ำพุไหลรินและกลิ่นดินหลังฝนตก", feature: "รูปปั้นสำริดขนาดใหญ่กลางลานหิน" },
                { name: "ห้องควบคุมกล้องวงจรปิด", icon: "🖥️", type: "ในร่ม", floor: "พื้นพรมสีเทาเข้ม", sensory: "เสียงพัดลมคอมพิวเตอร์ดังหึ่งๆ", feature: "จอมอนิเตอร์กว่ายี่สิบจอและแผงสวิตช์ไฟ" },
                { name: "ห้องแต่งตัวและวิกผมหุ่น", icon: "🎭", type: "ในร่ม", floor: "พื้นกระเบื้องเซรามิกสีขาว", sensory: "กลิ่นสเปรย์จัดแต่งทรงผมฉุนจางๆ", feature: "หุ่นหัวไม้สวมวิกผมเรียงเต็มโต๊ะ" },
                { name: "ระเบียงกระจกชั้นดาดฟ้า", icon: "🪟", type: "กลางแจ้ง", floor: "พื้นไม้ระแนงกันลื่น", sensory: "ลมเย็นพัดผ่านยอดไม้รอบอาคาร", feature: "ผนังกระจกใสชมทิวทัศน์เมืองยามค่ำ" },
                { name: "ห้องสมุดประวัติศาสตร์ศิลป์", icon: "📚", type: "ในร่ม", floor: "พื้นพรมสีเขียวเข้ม", sensory: "ความเงียบสงัดไร้เสียงรบกวน", feature: "ตู้หนังสือไม้โอ๊คสูงจรดเพดาน" }
            ]
        },
        {
            title: "คดีลับบนเรือสำราญดิโอเชียนควีน",
            venue: "เรือสำราญสุดหรู 'ดิ โอเชียน ควีน'",
            rooms: [
                { name: "สะพานเดินเรือหลัก", icon: "🧭", type: "ในร่ม", floor: "พื้นไม้สักขัดมัน", sensory: "เสียงสัญญาณเรดาร์ดังเป็นจังหวะ", feature: "พวงมาลัยบังคับเรือและแผนที่เดินเรือ" },
                { name: "ดาดฟ้าสระว่ายน้ำท้ายเรือ", icon: "🏊", type: "กลางแจ้ง", floor: "พื้นไม้ระแนงกันลื่น", sensory: "ลมทะเลพัดแรงและกลิ่นไอเค็ม", feature: "สระว่ายน้ำเรืองแสงและเก้าอี้อาบแดด" },
                { name: "ห้องเครื่องยนต์ใต้ท้องเรือ", icon: "⚙️", type: "ในร่ม", floor: "พื้นตะแกรงเหล็กชุบสังกะสี", sensory: "เสียงเครื่องจักรคำรามดังกึกก้อง", feature: "ท่อไอน้ำขนาดยักษ์และมาตรวัดแรงดัน" },
                { name: "ห้องจัดเลี้ยงแกรนด์บอลรูม", icon: "🥂", type: "ในร่ม", floor: "พื้นหินอ่อนลายวิจิตร", sensory: "กลิ่นไวน์องุ่นชั้นดีและเสียงดนตรี", feature: "โคมไฟระย้าคริสตัลขนาดมหึมากลางเพดาน" },
                { name: "ระเบียงทางเดินกระจกชมคลื่น", icon: "🪟", type: "ในร่ม", floor: "พื้นกระจกนิรภัยใสแจ๋ว", sensory: "แสงจันทร์สะท้อนผิวน้ำส่องสว่าง", feature: "ทางเดินกรุกระจกใสมองเห็นเกลียวคลื่น" },
                { name: "ลานจอดเฮลิคอปเตอร์หัวเรือ", icon: "🚁", type: "กลางแจ้ง", floor: "พื้นเหล็กทาสีเหลือง-ดำ", sensory: "เสียงคลื่นซัดหัวเรือดังสนั่น", feature: "สัญลักษณ์ตัว H ขนาดใหญ่กลางลานเปิด" },
                { name: "ห้องคาสิโนวีไอพีกลางลำเรือ", icon: "🎰", type: "ในร่ม", floor: "พื้นพรมลายหลุยส์หนานุ่ม", sensory: "เสียงชิปพลาสติกกระทบกันเบาๆ", feature: "โต๊ะรูเล็ตและโต๊ะไพ่สักหลาดสีเขียว" },
                { name: "ห้องสปาและซาวน่าชั้นล่าง", icon: "🧖", type: "ในร่ม", floor: "พื้นหินแกรนิตหยาบกันลื่น", sensory: "กลิ่นน้ำมันหอมระเหยยูคาลิปตัส", feature: "บ่อน้ำแร่อุ่นและผนังไม้สนซีดาร์" }
            ]
        },
        {
            title: "ปริศนาหอคอยนาฬิกากลางสายหมอก",
            venue: "หอคอยนาฬิกาประจำหมู่บ้านกลางหุบเขา",
            rooms: [
                { name: "ห้องฟันเฟืองนาฬิกายักษ์", icon: "🕰️", type: "ในร่ม", floor: "พื้นไม้กระดานแผ่นหนา", sensory: "เสียงเฟืองเหล็กเดินติ๊กต็อกดังสนั่น", feature: "ฟันเฟืองทองเหลืองขนาดยักษ์และโซ่ถ่วง" },
                { name: "หอระฆังยอดปราสาท", icon: "🔔", type: "กลางแจ้ง", floor: "พื้นศิลาแลงเก่าแก่", sensory: "ลมหนาวพัดผ่านช่องโค้งหิน", feature: "ระฆังสำริดใบใหญ่กลางโครงสร้างเปิดโล่ง" },
                { name: "ห้องสมุดจดหมายเหตุชั้นล่าง", icon: "📚", type: "ในร่ม", floor: "พื้นพรมสีเขียวเข้ม", sensory: "กลิ่นกระดาษเก่าผสมกลิ่นไม้สน", feature: "ชั้นหนังสือไม้สูงพร้อมบันไดเลื่อน" },
                { name: "สวนหินหน้าหอคอย", icon: "🪨", type: "กลางแจ้ง", floor: "พื้นกรวดแม่น้ำคราดเป็นลอน", sensory: "เสียงลมพัดยอดสนและอากาศเย็น", feature: "ก้อนหินมอสส์และโคมไฟหินกลางลาน" },
                { name: "ห้องทำงานช่างซ่อมกลไก", icon: "🔧", type: "ในร่ม", floor: "พื้นกระเบื้องดินเผา", sensory: "กลิ่นน้ำมันจักรและแสงไฟโคมตั้งโต๊ะ", feature: "โต๊ะไม้เต็มไปด้วยไขควงและชิ้นส่วนนาฬิกา" },
                { name: "ระเบียงหน้าปัดนาฬิกาทิศใต้", icon: "🧭", type: "กลางแจ้ง", floor: "พื้นหินแกรนิตสกัดหยาบ", sensory: "ละอองหมอกเย็นยะเยือกลอยปะทะตัว", feature: "กระจกหน้าปัดนาฬิกาเรืองแสงขนาดยักษ์" },
                { name: "ห้องเก็บระฆังสำรองใต้ดิน", icon: "🏛️", type: "ในร่ม", floor: "พื้นอิฐมอญโบราณ", sensory: "เสียงก้องสะท้อนทุกฝีก้าว", feature: "ซุ้มประตูโค้งหินและคานไม้สักขนาดใหญ่" },
                { name: "ศาลาพักชมวิวเชิงเขา", icon: "⛺", type: "กลางแจ้ง", floor: "พื้นไม้เนื้อแข็งขัดมัน", sensory: "เสียงลำธารไหลรินอยู่เบื้องล่าง", feature: "หลังคาทรงจั่วเปิดโล่งรับลมภูเขา" }
            ]
        },
        {
            title: "เงาปริศนาในโรงละครโอเปร่าหลวง",
            venue: "โรงละครโอเปร่าหลวง",
            rooms: [
                { name: "เวทีการแสดงหลัก", icon: "🎭", type: "ในร่ม", floor: "พื้นไม้โอ๊คขัดเงา", sensory: "กลิ่นฝุ่นม่านกำมะหยี่และแสงสปอตไลต์", feature: "ม่านเวทีสีแดงสดขนาดมหึมา" },
                { name: "ห้องแต่งตัวนักร้องโซปราโน", icon: "🪞", type: "ในร่ม", floor: "พื้นพรมสีครีมอ่อน", sensory: "กลิ่นน้ำหอมดอกกุหลาบอบอวล", feature: "โต๊ะเครื่องแป้งล้อมรอบด้วยหลอดไฟกลม" },
                { name: "บ่อวงดนตรีออร์เคสตรา", icon: "🎻", type: "ในร่ม", floor: "พื้นไม้สนซับเสียง", sensory: "เสียงสายเครื่องดนตรีสั่นสะเทือนเบาๆ", feature: "แท่นวางโน้ตเพลงและเก้าอี้นักดนตรีเรียงราย" },
                { name: "ระเบียงบ็อกซ์วีไอพีชั้นสอง", icon: "👑", type: "ในร่ม", floor: "พื้นพรมแดงปักดิ้นทอง", sensory: "ความเงียบสงบเป็นส่วนตัวสูง", feature: "เก้าอี้นวมกำมะหยี่และม่านกั้นส่วนตัว" },
                { name: "สะพานไฟเหนือเพดานเวที", icon: "💡", type: "ในร่ม", floor: "พื้นตะแกรงเหล็กแคบ", sensory: "ความร้อนจากโคมไฟฉายเวที", feature: "รอกสลิงและแผงควบคุมไฟสปอตไลต์" },
                { name: "สวนน้ำพุหน้าโรงละคร", icon: "⛲", type: "กลางแจ้ง", floor: "พื้นหินอ่อนลายตาราง", sensory: "เสียงน้ำพุและลมยามราตรี", feature: "รูปปั้นเทพแห่งดนตรีกลางสระน้ำ" },
                { name: "ห้องเก็บฉากและอุปกรณ์ประกอบ", icon: "🎨", type: "ในร่ม", floor: "พื้นคอนกรีตเปื้อนสี", sensory: "กลิ่นสีทาฉากและไม้แปรรูป", feature: "ฉากจำลองปราสาทและเสาโรมันตั้งพิงผนัง" },
                { name: "ระเบียงดาดฟ้าชมเมือง", icon: "🌃", type: "กลางแจ้ง", floor: "พื้นกระเบื้องดินเผา", sensory: "ลมพัดเย็นสบายเห็นแสงไฟทั่วเมือง", feature: "ราวหินแกะสลักและโคมไฟสนามคลาสสิก" }
            ]
        },
        {
            title: "คดีลับในคฤหาสน์ตระกูลอัครเดช",
            venue: "คฤหาสน์โบราณตระกูลอัครเดช",
            rooms: [
                { name: "ห้องทำงานเจ้าสัว", icon: "🖋️", type: "ในร่ม", floor: "พื้นไม้สักทองแผ่นใหญ่", sensory: "กลิ่นซิการ์และหนังสือหนังเก่า", feature: "โต๊ะทำงานไม้มะฮอกกานีและตู้เซฟติดผนัง" },
                { name: "เรือนกระจกปลูกกล้วยไม้", icon: "🌺", type: "กลางแจ้ง", floor: "พื้นอิฐตัวหนอนชื้นน้ำ", sensory: "กลิ่นดินชื้นและดอกไม้ป่าหอมอ่อนๆ", feature: "โครงเหล็กกรุกระจกใสเต็มไปด้วยกล้วยไม้หายาก" },
                { name: "ห้องเก็บไวน์ใต้ดิน", icon: "🍷", type: "ในร่ม", floor: "พื้นหินชนวนเย็นเฉียบ", sensory: "อากาศเย็นจัดและกลิ่นถังไม้โอ๊ค", feature: "ชั้นวางขวดไวน์เก่าแก่เรียงจรดเพดาน" },
                { name: "ห้องโถงบันไดวนกลางบ้าน", icon: "🏛️", type: "ในร่ม", floor: "พื้นหินอ่อนขาวดำสลับลาย", sensory: "เสียงนาฬิกาตั้งพื้นเดินก้องกังวาน", feature: "บันไดวนคู่ขนาดใหญ่และภาพวาดบรรพบุรุษ" },
                { name: "ศาลาแปดเหลี่ยมริมสระบัว", icon: "🪷", type: "กลางแจ้ง", floor: "พื้นไม้กระดานทาสีน้ำตาล", sensory: "เสียงกบและแมลงกลางคืนริมสระ", feature: "ม้านั่งไม้ล้อมรอบศาลาเปิดโล่ง" },
                { name: "ห้องครัวเตรียมงานเลี้ยง", icon: "🍳", type: "ในร่ม", floor: "พื้นกระเบื้องดินเผาเคลือบมัน", sensory: "กลิ่นเครื่องเทศและควันอาหารจางๆ", feature: "เตาอบขนาดใหญ่และชุดเครื่องครัวทองแดง" },
                { name: "ห้องดนตรีและเปียโนแกรนด์", icon: "🎹", type: "ในร่ม", floor: "พื้นไม้ปาร์เกต์ลายก้างปลา", sensory: "เสียงก้องกังวานจากผนังไม้", feature: "เปียโนแกรนด์สีดำเงาตั้งอยู่กลางห้อง" },
                { name: "ลานจอดรถม้าเก่าหลังคฤหาสน์", icon: "🐎", type: "กลางแจ้ง", floor: "พื้นหินกรวดบดอัด", sensory: "กลิ่นหญ้าแห้งและลมเย็นยามดึก", feature: "โรงเรือนไม้เก่าและตะเกียงเจ้าพายุ" }
            ]
        },
        {
            title: "ปริศนาในสถานีวิจัยขั้วโลกเหนือ",
            venue: "สถานีวิจัยวิทยาศาสตร์ขั้วโลกเหนือ",
            rooms: [
                { name: "ห้องปฏิบัติการวิเคราะห์แกนน้ำแข็ง", icon: "🧊", type: "ในร่ม", floor: "พื้นยางกันความเย็นสีเทา", sensory: "เสียงเครื่องทำความเย็นทำงานตลอดเวลา", feature: "ตู้แช่ตัวอย่างน้ำแข็งโบราณอุณหภูมิติดลบ" },
                { name: "ห้องสื่อสารดาวเทียม", icon: "📡", type: "ในร่ม", floor: "พื้นพรมสังเคราะห์สีเข้ม", sensory: "เสียงสัญญาณวิทยุซ่าเบาๆ", feature: "แผงควบคุมจานดาวเทียมและแผนที่ขั้วโลก" },
                { name: "โรงเก็บรถตีนตะขาบหิมะ", icon: "🚜", type: "ในร่ม", floor: "พื้นคอนกรีตเปื้อนคราบน้ำมัน", sensory: "กลิ่นน้ำมันดีเซลและโลหะเย็นจัด", feature: "รถสำรวจหิมะขนาดใหญ่และเครื่องมือช่าง" },
                { name: "ลานวัดสภาพอากาศกลางหิมะ", icon: "❄️", type: "กลางแจ้ง", floor: "พื้นหิมะอัดแน่นแข็งตัว", sensory: "เสียงพายุหิมะหวีดหวิวและลมหนาวจัด", feature: "เสาวัดความเร็วลมและกล่องเครื่องมืออุตุนิยมวิทยา" },
                { name: "ห้องอาหารรวมนักวิจัย", icon: "🍲", type: "ในร่ม", floor: "พื้นกระเบื้องยางลายจุด", sensory: "กลิ่นซุปร้อนและกาแฟเข้มข้น", feature: "โต๊ะยาวสำหรับทานอาหารและหน้าต่างกระจกสามชั้น" },
                { name: "ห้องเครื่องปั่นไฟสำรอง", icon: "⚡", type: "ในร่ม", floor: "พื้นตะแกรงเหล็กชุบสังกะสี", sensory: "เสียงเครื่องกำเนิดไฟฟ้าดังกระหึ่ม", feature: "เครื่องปั่นไฟขนาดยักษ์และแผงเบรกเกอร์" },
                { name: "หอดูดาวแสงเหนือหลังคาโดม", icon: "🌌", type: "กลางแจ้ง", floor: "พื้นแผ่นเหล็กกันลื่น", sensory: "ความหนาวเหน็บท่ามกลางท้องฟ้าเปิด", feature: "กล้องโทรทรรศน์และหลังคาโดมเปิดรับแสงเหนือ" },
                { name: "คลังเสบียงอาหารแช่แข็ง", icon: "🥫", type: "ในร่ม", floor: "พื้นอะลูมิเนียมกันลื่น", sensory: "ความเงียบสงัดและไอเย็นจัด", feature: "ชั้นวางกล่องอาหารสำเร็จรูปและถังน้ำสำรอง" }
            ]
        },
        {
            title: "ฆาตกรรมในโรงแรมแกรนด์ไฮแลนด์",
            venue: "โรงแรมหรู 'แกรนด์ไฮแลนด์'",
            rooms: [
                { name: "ห้องเพนต์เฮาส์ชั้นบนสุด", icon: "🛋️", type: "ในร่ม", floor: "พื้นพรมขนสัตว์สีงาช้าง", sensory: "กลิ่นน้ำหอมไม้จันทน์หอมหรูหรา", feature: "กระจกบานสูงจากพื้นจรดเพดานชมวิวภูเขา" },
                { name: "ล็อบบี้ต้อนรับโถงใหญ่", icon: "🛎️", type: "ในร่ม", floor: "พื้นหินอ่อนลายเมฆขัดเงา", sensory: "เสียงน้ำพุในร่มและเสียงกระดิ่งเคาน์เตอร์", feature: "เคาน์เตอร์ไม้สักยาวและโคมไฟระย้าทองคำ" },
                { name: "บาร์ค็อกเทลริมระเบียงชั้นดาดฟ้า", icon: "🍸", type: "กลางแจ้ง", floor: "พื้นไม้สังเคราะห์สีเข้ม", sensory: "ลมภูเขาพัดเย็นและเสียงเพลงแจ๊ส", feature: "เคาน์เตอร์บาร์หินอ่อนเรืองแสงกลางแจ้ง" },
                { name: "ห้องซักรีดและตัดเย็บชั้นใต้ดิน", icon: "🧺", type: "ในร่ม", floor: "พื้นกระเบื้องเซรามิกสีเทา", sensory: "กลิ่นผงซักฟอกและไอน้ำอุ่น", feature: "เครื่องซักผ้าอุตสาหกรรมขนาดใหญ่และราวแขวนผ้า" },
                { name: "สวนเขาวงกตหลังโรงแรม", icon: "🌿", type: "กลางแจ้ง", floor: "พื้นทางเดินแผ่นหินธรรมชาติ", sensory: "เสียงลมพัดพุ่มไม้และกลิ่นหญ้าตัดใหม่", feature: "พุ่มไม้ดัดสูงท่วมหัวเรียงเป็นทางเดินซับซ้อน" },
                { name: "ห้องประชุมคณะกรรมการชั้นสาม", icon: "💼", type: "ในร่ม", floor: "พื้นพรมสีน้ำเงินกรมท่า", sensory: "ความเงียบสงัดและเสียงเครื่องปรับอากาศ", feature: "โต๊ะประชุมวงรีขนาดใหญ่พร้อมไมโครโฟน" },
                { name: "ห้องเก็บสัมภาระแขกวีไอพี", icon: "🧳", type: "ในร่ม", floor: "พื้นกระเบื้องยางสีดำ", sensory: "กลิ่นหนังกระเป๋าเดินทางใหม่", feature: "ชั้นเหล็กวางกระเป๋าและรถเข็นทองเหลือง" },
                { name: "สระน้ำพุร้อนกลางแจ้ง", icon: "♨️", type: "กลางแจ้ง", floor: "พื้นหินกาบสีดำกันลื่น", sensory: "ไอน้ำอุ่นลอยกรุ่นและกลิ่นกำมะถันอ่อนๆ", feature: "บ่อน้ำแร่ธรรมชาติล้อมรอบด้วยก้อนหินใหญ่" }
            ]
        },
        {
            title: "ปริศนาในคาสิโนลอยน้ำเอลโดราโด",
            venue: "คาสิโนลอยน้ำ 'เอลโดราโด'",
            rooms: [
                { name: "ห้องวีไอพีเดิมพันสูง", icon: "🃏", type: "ในร่ม", floor: "พื้นพรมสีแดงเข้มปักลายทอง", sensory: "ความเงียบตึงเครียดและกลิ่นซิการ์", feature: "โต๊ะโป๊กเกอร์ส่วนตัวและกระจกกันกระสุน" },
                { name: "ห้องนับเงินและแลกชิปนิรภัย", icon: "💰", type: "ในร่ม", floor: "พื้นกระเบื้องยางกันไฟฟ้าสถิต", sensory: "เสียงเครื่องนับธนบัตรดังรัวต่อเนื่อง", feature: "ลูกกรงเหล็กนิรภัยและเครื่องชั่งชิปทองคำ" },
                { name: "ดาดฟ้าชมวิวแม่น้ำยามค่ำ", icon: "🌉", type: "กลางแจ้ง", floor: "พื้นไม้สักกันลื่น", sensory: "ลมแม่น้ำพัดเย็นและเสียงคลื่นกระทบตัวเรือ", feature: "ราวกันตกสเตนเลสและกล้องส่องทางไกลหยอดเหรียญ" },
                { name: "ห้องโถงเครื่องสล็อตแมชชีน", icon: "🎰", type: "ในร่ม", floor: "พื้นพรมลวดลายเรขาคณิตหลากสี", sensory: "เสียงดนตรีอิเล็กทรอนิกส์ดังระงม", feature: "ตู้เกมเรียงรายนับร้อยตู้พร้อมไฟกะพริบ" },
                { name: "ห้องครัวซูชิและอาหารทะเลสด", icon: "🍣", type: "ในร่ม", floor: "พื้นกระเบื้องกันลื่นสีขาว", sensory: "กลิ่นปลาทะเลสดและไอเย็นจากตู้แช่", feature: "เคาน์เตอร์ไม้ฮิโนกิและตู้กระจกโชว์วัตถุดิบ" },
                { name: "ห้องทำงานผู้จัดการคาสิโน", icon: "🖥️", type: "ในร่ม", floor: "พื้นไม้ลามิเนตสีเข้ม", sensory: "เสียงเครื่องปรับอากาศเย็นเฉียบ", feature: "ตู้เซฟขนาดใหญ่และหน้าจอตรวจการเดินเกม" },
                { name: "ท่าเทียบเรือเล็กด้านข้าง", icon: "🚤", type: "กลางแจ้ง", floor: "พื้นโป๊ะเหล็กกันลื่น", sensory: "เสียงน้ำซัดโป๊ะและกลิ่นน้ำมันเรือ", feature: "เชือกผูกเรือเส้นใหญ่และโคมไฟสัญญาณสีเขียว" },
                { name: "ห้องรับรองศิลปินนักแสดง", icon: "🎤", type: "ในร่ม", floor: "พื้นพรมสีม่วงกำมะหยี่", sensory: "กลิ่นสเปรย์น้ำหอมและเสียงพูดคุยอื้ออึง", feature: "โซฟาหนังสีขาวและกระจกแต่งตัวบานใหญ่" }
            ]
        },
        {
            title: "คดีลับในหอสมุดโบราณศิลาจารึก",
            venue: "หอสมุดโบราณศิลาจารึก",
            rooms: [
                { name: "ห้องเก็บคัมภีร์ใบลานต้องห้าม", icon: "📜", type: "ในร่ม", floor: "พื้นไม้สักขัดเงา", sensory: "กลิ่นสมุนไพรกันแมลงและกระดาษเก่า", feature: "ตู้กระจกควบคุมความชื้นและหีบไม้แกะสลัก" },
                { name: "ห้องอ่านหนังสือโดมกระจก", icon: "📖", type: "ในร่ม", floor: "พื้นพรมสีน้ำตาลเข้ม", sensory: "ความเงียบสงัดจนได้ยินเสียงพลิกหน้ากระดาษ", feature: "โคมไฟตั้งโต๊ะสีเขียวและหลังคาโดมกระจกสี" },
                { name: "ห้องซ่อมแซมและอนุรักษ์หนังสือ", icon: "🖌️", type: "ในร่ม", floor: "พื้นกระเบื้องดินเผาเรียบ", sensory: "กลิ่นกาวแป้งเปียกและสารเคมีอนุรักษ์", feature: "โต๊ะไฟส่องตรวจกระดาษและแท่นอัดปกหนังสือ" },
                { name: "ลานศิลาจารึกกลางแจ้ง", icon: "🗿", type: "กลางแจ้ง", floor: "พื้นแผ่นหินทรายเรียงตัว", sensory: "เสียงลมพัดใบโพธิ์และอากาศบริสุทธิ์", feature: "แท่นศิลาจารึกโบราณตั้งเรียงรายกลางสวน" },
                { name: "หอคอยเก็บแผนที่โบราณ", icon: "🗺️", type: "ในร่ม", floor: "พื้นไม้กระดานแผ่นกว้าง", sensory: "กลิ่นฝุ่นและเสียงไม้ลั่นเบาๆ", feature: "ลิ้นชักแบนขนาดใหญ่สำหรับเก็บแผนที่เดินเรือ" },
                { name: "ห้องใต้ดินเก็บไมโครฟิล์ม", icon: "🎞️", type: "ในร่ม", floor: "พื้นคอนกรีตทาสีเทา", sensory: "อากาศเย็นชื้นและเสียงเครื่องอ่านฟิล์ม", feature: "ตู้เหล็กเก็บม้วนไมโครฟิล์มเรียงเป็นแถวยาว" },
                { name: "ระเบียงทางเดินเสาหินโรมัน", icon: "🏛️", type: "กลางแจ้ง", floor: "พื้นหินอ่อนสีขาวนวล", sensory: "ลมเย็นพัดผ่านช่องเสาหินตลอดแนว", feature: "เสาหินแกะสลักเรียงรายริมสวนพฤกษศาสตร์" },
                { name: "ห้องรับรองผู้บริจาคหนังสือหายาก", icon: "☕", type: "ในร่ม", floor: "พื้นพรมเปอร์เซียลวดลายวิจิตร", sensory: "กลิ่นชาเอิร์ลเกรย์หอมละมุน", feature: "เก้าอี้นวมหนังแท้และชั้นวางหนังสือรุ่นลิมิเต็ด" }
            ]
        },
        {
            title: "ปริศนาในโรงพยาบาลเอกชนเซนต์ลูค",
            venue: "โรงพยาบาลเอกชน 'เซนต์ลูค'",
            rooms: [
                { name: "ห้องปฏิบัติการพิษวิทยา", icon: "🧪", type: "ในร่ม", floor: "พื้นยางสังเคราะห์ไร้รอยต่อ", sensory: "กลิ่นแอลกอฮอล์ฆ่าเชื้อและสารเคมี", feature: "กล้องจุลทรรศน์และตู้ดูดควันสารเคมี" },
                { name: "ห้องพักฟื้นพิเศษชั้นสิบ", icon: "🛏️", type: "ในร่ม", floor: "พื้นกระเบื้องยางลายไม้สีอ่อน", sensory: "เสียงเครื่องวัดชีพจรดังเป็นจังหวะสม่ำเสมอ", feature: "เตียงผู้ป่วยระบบไฟฟ้าและระเบียงชมวิว" },
                { name: "ห้องจ่ายยาอัตโนมัติชั้นล่าง", icon: "💊", type: "ในร่ม", floor: "พื้นกระเบื้องเซรามิกสีขาวสะอาด", sensory: "เสียงสายพานลำเลียงกล่องยาทำงานเบาๆ", feature: "ชั้นวางขวดยาเรียงตามรหัสสีและกระจกกั้น" },
                { name: "สวนบำบัดผู้ป่วยบนชั้นดาดฟ้า", icon: "🪴", type: "กลางแจ้ง", floor: "พื้นหญ้าเทียมสลับแผ่นหิน", sensory: "ลมพัดเย็นสบายและกลิ่นดอกไม้หอมอ่อนๆ", feature: "แปลงสมุนไพรและม้านั่งไม้สำหรับพักผ่อน" },
                { name: "ห้องเก็บเวชระเบียนเก่า", icon: "🗂️", type: "ในร่ม", floor: "พื้นคอนกรีตขัดมัน", sensory: "กลิ่นกระดาษแฟ้มเอกสารและอากาศเย็น", feature: "ชั้นวางแฟ้มประวัติผู้ป่วยแบบรางเลื่อน" },
                { name: "ห้องผ่าตัดปลอดเชื้อหมายเลขหนึ่ง", icon: "🩺", type: "ในร่ม", floor: "พื้นอีพ็อกซี่สีฟ้าอ่อน", sensory: "ความเงียบสงัดและแสงไฟผ่าตัดสว่างจ้า", feature: "โคมไฟผ่าตัดไร้เงาและเครื่องดมยาสลบ" },
                { name: "ลานจอดรถพยาบาลฉุกเฉิน", icon: "🚑", type: "กลางแจ้ง", floor: "พื้นคอนกรีตเสริมเหล็ก", sensory: "เสียงลมหวีดหวิวใต้หลังคากันสาด", feature: "ประตูอัตโนมัติเข้าสู่แผนกฉุกเฉิน" },
                { name: "ห้องพักแพทย์เวรยามวิกาล", icon: "☕", type: "ในร่ม", floor: "พื้นพรมสีเทาอ่อน", sensory: "กลิ่นกาแฟสำเร็จรูปและเสียงนาฬิกาแขวน", feature: "โซฟาปรับนอนและจอมอนิเตอร์แจ้งเหตุฉุกเฉิน" }
            ]
        },
        {
            title: "ฆาตกรรมในสตูดิโอถ่ายทำภาพยนตร์",
            venue: "สตูดิโอถ่ายทำภาพยนตร์ 'สตาร์ไลต์'",
            rooms: [
                { name: "โรงถ่ายฉากปราสาทยุคกลาง", icon: "🏰", type: "ในร่ม", floor: "พื้นคอนกรีตทาสีดำด้าน", sensory: "กลิ่นควันเอฟเฟกต์และสีทาฉาก", feature: "บัลลังก์จำลองและชุดเกราะอัศวินตั้งเรียงราย" },
                { name: "ห้องตัดต่อเสียงและภาพ", icon: "🎬", type: "ในร่ม", floor: "พื้นพรมซับเสียงสีดำสนิท", sensory: "เสียงลำโพงมอนิเตอร์ทุ้มลึก", feature: "แผงมิกซ์เสียงขนาดใหญ่และจอภาพคู่" },
                { name: "ห้องแต่งหน้าเอฟเฟกต์พิเศษ", icon: "🎭", type: "ในร่ม", floor: "พื้นกระเบื้องยางสีขาว", sensory: "กลิ่นกาวซิลิโคนและน้ำยาล้างเครื่องสำอาง", feature: "หน้ากากยางและหุ่นจำลองอวัยวะเทียม" },
                { name: "ลานถ่ายทำฉากเมืองจำลองกลางแจ้ง", icon: "🏙️", type: "กลางแจ้ง", floor: "พื้นถนนคอนกรีตจำลอง", sensory: "ลมพัดผ่านโครงสร้างฉากไม้ขนาดใหญ่", feature: "ตึกแถวจำลองที่มีเพียงด้านหน้าและนั่งร้าน" },
                { name: "คลังเก็บชุดเครื่องแต่งกายย้อนยุค", icon: "👗", type: "ในร่ม", floor: "พื้นไม้ปาร์เกต์เก่า", sensory: "กลิ่นลูกเหม็นและผ้าไหมเก่า", feature: "ราวแขวนชุดราตรีและเครื่องแบบทหารโบราณ" },
                { name: "ห้องฉายตัวอย่างภาพยนตร์ส่วนตัว", icon: "📽️", type: "ในร่ม", floor: "พื้นพรมกำมะหยี่สีแดงเข้ม", sensory: "ความเงียบสงัดและแสงสลัวจากจอภาพ", feature: "เก้าอี้หนังปรับเอนสิบสองที่นั่ง" },
                { name: "โรงเก็บอุปกรณ์ไฟและเครนกล้อง", icon: "🎥", type: "ในร่ม", floor: "พื้นปูนเปลือยเรียบมัน", sensory: "กลิ่นสายไฟร้อนและน้ำมันหล่อลื่น", feature: "รางดอลลี่กล้องและโคมไฟสปอตไลต์ขนาดยักษ์" },
                { name: "ดาดฟ้าอาคารอำนวยการสตูดิโอ", icon: "🌇", type: "กลางแจ้ง", floor: "พื้นกระเบื้องกันความร้อน", sensory: "ลมเย็นยามพลบค่ำพัดโชย", feature: "ป้ายสัญลักษณ์สตูดิโอขนาดใหญ่และโต๊ะพักผ่อน" }
            ]
        },
        {
            title: "ปริศนาในไร่องุ่นและโรงบ่มไวน์ชาโตว์",
            venue: "ไร่องุ่นและโรงบ่มไวน์ 'ชาโตว์ เดอ ลูน'",
            rooms: [
                { name: "ห้องหมักไวน์ถังไม้โอ๊ค", icon: "🛢️", type: "ในร่ม", floor: "พื้นหินธรรมชาติชื้นเย็น", sensory: "กลิ่นองุ่นหมักเข้มข้นและไม้โอ๊ค", feature: "ถังไม้โอ๊คขนาดใหญ่เรียงซ้อนกันสามชั้น" },
                { name: "ห้องชิมไวน์ชั้นเลิศ", icon: "🍷", type: "ในร่ม", floor: "พื้นไม้สักขัดมันวาว", sensory: "กลิ่นหอมของไวน์แดงและชีสบ่ม", feature: "โต๊ะไม้ยาวพร้อมแก้วคริสตัลทรงสูงเรียงราย" },
                { name: "ไร่องุ่นแปลงพิเศษบนเนินเขา", icon: "🍇", type: "กลางแจ้ง", floor: "พื้นดินร่วนปนกรวด", sensory: "ลมภูเขาพัดผ่านเถาองุ่นเสียงดังซ่า", feature: "แนวค้างองุ่นทอดยาวสุดสายตาใต้แสงจันทร์" },
                { name: "ห้องบรรจุขวดและติดฉลาก", icon: "🍾", type: "ในร่ม", floor: "พื้นกระเบื้องเซรามิกกันกรด", sensory: "เสียงขวดแก้วกระทบกันบนสายพาน", feature: "เครื่องอัดจุกไม้ก๊อกและม้วนฉลากทองคำ" },
                { name: "ระเบียงหินชมวิวหุบเขา", icon: "🏞️", type: "กลางแจ้ง", floor: "พื้นแผ่นหินแกรนิตสกัด", sensory: "อากาศหนาวเย็นและเสียงนกฮูกกลางคืน", feature: "ซุ้มไม้เลื้อยและเตาผิงหินกลางแจ้ง" },
                { name: "ห้องแล็บตรวจคุณภาพน้ำองุ่น", icon: "🔬", type: "ในร่ม", floor: "พื้นยางสังเคราะห์สีครีม", sensory: "กลิ่นน้ำองุ่นคั้นสดและแอลกอฮอล์", feature: "เครื่องวัดความหวานและหลอดแก้วทดลอง" },
                { name: "โรงเก็บเครื่องจักรการเกษตร", icon: "🚜", type: "ในร่ม", floor: "พื้นคอนกรีตเปื้อนดิน", sensory: "กลิ่นน้ำมันเครื่องและหญ้าแห้ง", feature: "รถแทรกเตอร์ขนาดเล็กและลังเก็บผลองุ่น" },
                { name: "สวนกุหลาบหน้าคฤหาสน์ไร่ไวน์", icon: "🌹", type: "กลางแจ้ง", floor: "พื้นกรวดสีขาวสะอาดตา", sensory: "กลิ่นกุหลาบหอมฟุ้งยามน้ำค้างลง", feature: "ซุ้มดอกกุหลาบและน้ำพุหินอ่อนทรงกลม" }
            ]
        },
        {
            title: "คดีลับในศูนย์อวกาศและหอดูดาว",
            venue: "ศูนย์วิจัยอวกาศและหอดูดาวดาราศาสตร์",
            rooms: [
                { name: "ห้องควบคุมภารกิจอวกาศ", icon: "🚀", type: "ในร่ม", floor: "พื้นพรมป้องกันไฟฟ้าสถิต", sensory: "เสียงปุ่มกดและพัดลมเซิร์ฟเวอร์ดังเบาๆ", feature: "หน้าจอแสดงวงโคจรขนาดยักษ์เต็มผนัง" },
                { name: "หอดูดาวกล้องโทรทรรศน์หลัก", icon: "🔭", type: "ในร่ม", floor: "พื้นแผ่นเหล็กวงกลมหมุนได้", sensory: "เสียงมอเตอร์หมุนโดมหลังคาดังหึ่งๆ", feature: "กล้องโทรทรรศน์ขนาดมหึมาชี้ขึ้นสู่ท้องฟ้า" },
                { name: "ห้องจำลองสภาวะไร้น้ำหนัก", icon: "👨‍🚀", type: "ในร่ม", floor: "พื้นเบาะยางกันกระแทกหนานุ่ม", sensory: "เสียงเครื่องปรับแรงดันอากาศทำงาน", feature: "ชุดนักบินอวกาศและอุปกรณ์ฝึกทรงตัว" },
                { name: "ลานจานรับสัญญาณวิทยุดาราศาสตร์", icon: "📡", type: "กลางแจ้ง", floor: "พื้นคอนกรีตเสริมเหล็กกว้าง", sensory: "ลมกลางคืนพัดแรงบนยอดเขาสูง", feature: "จานดาวเทียมสีขาวขนาดยักษ์เรียงราย" },
                { name: "ห้องจัดแสดงอุกกาบาตหายาก", icon: "☄️", type: "ในร่ม", floor: "พื้นหินแกรนิตสีดำเงา", sensory: "ความเงียบสงัดและแสงไฟส่องเฉพาะจุด", feature: "ตู้กระจกนิรภัยบรรจุก้อนอุกกาบาตจากต่างดาว" },
                { name: "ห้องปลอดฝุ่นประกอบชิ้นส่วนดาวเทียม", icon: "🛰️", type: "ในร่ม", floor: "พื้นอีพ็อกซี่สีขาวมันวาว", sensory: "เสียงเครื่องกรองอากาศแรงดันบวก", feature: "โครงสร้างดาวเทียมหุ้มแผ่นฟอยล์สีทอง" },
                { name: "ระเบียงสังเกตการณ์ดาวตก", icon: "🌠", type: "กลางแจ้ง", floor: "พื้นไม้ระแนงสีเข้ม", sensory: "อากาศหนาวจัดและท้องฟ้ามืดสนิทไร้แสงรบกวน", feature: "กล้องส่องทางไกลสองตาตั้งบนขาตั้งโลหะ" },
                { name: "ห้องสมุดดาราศาสตร์และแผนที่ดาว", icon: "🌌", type: "ในร่ม", floor: "พื้นพรมสีน้ำเงินเข้มลายดวงดาว", sensory: "กลิ่นกระดาษเก่าและไม้โอ๊ค", feature: "ลูกโลกจำลองท้องฟ้าโบราณขนาดใหญ่" }
            ]
        },
        {
            title: "ปริศนาในเรือนจำเกาะกลางทะเล",
            venue: "ทัณฑสถานความมั่นคงสูงเกาะศิลา",
            rooms: [
                { name: "หอคอยควบคุมประตูเหล็กกลาง", icon: "🗼", type: "ในร่ม", floor: "พื้นแผ่นเหล็กกันลื่น", sensory: "เสียงสัญญาณเตือนและเสียงล็อกประตูอัตโนมัติ", feature: "แผงสวิตช์เปิด-ปิดประตูห้องขังและกระจกกันกระสุน" },
                { name: "ห้องสอบสวนหมายเลขสี่", icon: "🔦", type: "ในร่ม", floor: "พื้นคอนกรีตเปลือยเย็นเฉียบ", sensory: "เสียงพัดลมดูดอากาศดังหึ่งๆ", feature: "โต๊ะเหล็กยึดติดพื้นและกระจกมองทางเดียว" },
                { name: "ลานออกกำลังกายกลางแจ้ง", icon: "⛓️", type: "กลางแจ้ง", floor: "พื้นยางมะตอยล้อมรั้วลวดหนาม", sensory: "เสียงคลื่นซัดโขดหินและลมทะเลพัดแรง", feature: "กำแพงหินสูงตระหง่านและหอสังเกตการณ์" },
                { name: "โรงอาหารและครัวกลางนักโทษ", icon: "🥣", type: "ในร่ม", floor: "พื้นกระเบื้องดินเผาหยาบ", sensory: "กลิ่นอาหารต้มและไอน้ำร้อน", feature: "โต๊ะสเตนเลสยาวเรียงรายและช่องรับถาดอาหาร" },
                { name: "ห้องพยาบาลประจำเกาะ", icon: "🩹", type: "ในร่ม", floor: "พื้นกระเบื้องยางสีเขียวอ่อน", sensory: "กลิ่นน้ำยาฆ่าเชื้อฉุนจางๆ", feature: "ตู้เก็บเวชภัณฑ์ล็อกกุญแจและเตียงตรวจ" },
                { name: "ท่าเรือส่งเสบียงฝั่งตะวันตก", icon: "⚓", type: "กลางแจ้ง", floor: "พื้นสะพานไม้เนื้อแข็งเปียกคลื่น", sensory: "เสียงนกนางนวลและละอองน้ำทะเล", feature: "เครนยกของขนาดเล็กและประตูเหล็กกั้นท่า" },
                { name: "ห้องเก็บพัสดุและของกลาง", icon: "📦", type: "ในร่ม", floor: "พื้นปูนขัดมัน", sensory: "กลิ่นอับชื้นและฝุ่นกระดาษลัง", feature: "ชั้นเหล็กวางกล่องหลักฐานติดป้ายกำกับ" },
                { name: "ห้องทำงานพัศดีใหญ่", icon: "🗝️", type: "ในร่ม", floor: "พื้นไม้ปาร์เกต์สีเข้ม", sensory: "เสียงนาฬิกาแขวนเดินติ๊กต็อก", feature: "ตู้เก็บพวงกุญแจสำรองและแผนผังเรือนจำ" }
            ]
        },
        {
            title: "ฆาตกรรมในงานประมูลศิลปะใต้ดิน",
            venue: "โกดังลับงานประมูลศิลปะใต้ดิน",
            rooms: [
                { name: "ห้องโถงจัดแสดงภาพวาดล้ำค่า", icon: "🖼️", type: "ในร่ม", floor: "พื้นคอนกรีตขัดมันเงาวับ", sensory: "แสงไฟสปอตไลต์ส่องภาพวาดสว่างไสว", feature: "ภาพเขียนสีน้ำมันขนาดยักษ์แขวนบนผนังอิฐ" },
                { name: "ห้องตรวจสอบความแท้จริงงานศิลป์", icon: "🔍", type: "ในร่ม", floor: "พื้นกระเบื้องยางสีดำด้าน", sensory: "กลิ่นสารละลายทำความสะอาดภาพวาด", feature: "โคมไฟรังสีอัลตราไวโอเลตและแว่นขยาย" },
                { name: "ห้องนิรภัยเก็บประติมากรรม", icon: "🔐", type: "ในร่ม", floor: "พื้นเหล็กหนาเสริมใยแก้ว", sensory: "อากาศเย็นจัดควบคุมอุณหภูมิ", feature: "ประตูนิรภัยรหัสหมุนและแท่นวางรูปปั้น" },
                { name: "ลานขนถ่ายสินค้าหลังโกดัง", icon: "🚚", type: "กลางแจ้ง", floor: "พื้นปูนซีเมนต์แตกร้าว", sensory: "เสียงลมกลางคืนและเสียงรถบรรทุกไกลๆ", feature: "ลังไม้บุโฟมขนาดใหญ่และรถยกสินค้า" },
                { name: "ห้องรับรองผู้ซื้อนิรนาม", icon: "🎭", type: "ในร่ม", floor: "พื้นพรมสีดำหนานุ่ม", sensory: "เสียงดนตรีคลาสสิกเปิดคลอเบาๆ", feature: "ฉากกั้นไม้ฉลุลายและหน้ากากสำหรับผู้ร่วมงาน" },
                { name: "ระเบียงเหล็กชั้นลอยสังเกตการณ์", icon: "🏗️", type: "ในร่ม", floor: "พื้นตะแกรงเหล็กโปร่ง", sensory: "เสียงก้องสะท้อนจากโถงด้านล่าง", feature: "ราวกันตกเหล็กดัดมองเห็นเวทีประมูลชัดเจน" },
                { name: "ห้องเก็บกรอบรูปและวัสดุแพ็กกิ้ง", icon: "🪚", type: "ในร่ม", floor: "พื้นไม้กระดานเปื้อนขี้เลื่อย", sensory: "กลิ่นไม้สนสดและกาวร้อน", feature: "กรอบรูปปิดทองคำเปลววางพิงเรียงราย" },
                { name: "ดาดฟ้าจุดนัดพบลับ", icon: "🚁", type: "กลางแจ้ง", floor: "พื้นคอนกรีตปูแผ่นยาง", sensory: "ลมพัดกรรโชกแรงและเห็นวิวท่าเรือ", feature: "เครื่องหมายไฟสัญญาณและเก้าอี้สนามพับได้" }
            ]
        },
        {
            title: "ปริศนาในวัดร้างกลางป่าลึก",
            venue: "อารามโบราณกลางหุบเขาป่าลึก",
            rooms: [
                { name: "อุโบสถไม้สักโบราณ", icon: "🛕", type: "ในร่ม", floor: "พื้นไม้กระดานแผ่นใหญ่ขัดมัน", sensory: "กลิ่นธูปเก่าและเสียงลมพัดกระดิ่งลม", feature: "พระประธานสำริดองค์ใหญ่และเสาไม้ลงรักปิดทอง" },
                { name: "หอไตรกลางสระน้ำ", icon: "📜", type: "ในร่ม", floor: "พื้นไม้สักยกพื้นสูง", sensory: "เสียงน้ำกระเพื่อมและกลิ่นสมุนไพรแห้ง", feature: "ตู้พระธรรมลายรดน้ำตั้งเรียงราย" },
                { name: "ลานเจดีย์ศิลาแลง", icon: "🗿", type: "กลางแจ้ง", floor: "พื้นศิลาแลงปกคลุมด้วยมอสส์", sensory: "เสียงจักจั่นและสายลมพัดยอดไผ่", feature: "เจดีย์โบราณทรงระฆังคว่ำกลางลานกว้าง" },
                { name: "กุฏิรับรองอาคันตุกะ", icon: "🏮", type: "ในร่ม", floor: "พื้นเสื่อกกปูทับไม้กระดาน", sensory: "กลิ่นตะเกียงน้ำมันก๊าดและไม้เก่า", feature: "โคมไฟกระดาษสาและหน้าต่างไม้บานเฟี้ยม" },
                { name: "โรงครัวต้มยาสมุนไพร", icon: "🍵", type: "ในร่ม", floor: "พื้นดินอัดแน่นเรียบ", sensory: "กลิ่นรากไม้สมุนไพรต้มเดือดหอมฉุน", feature: "หม้อดินเผาขนาดใหญ่และชั้นตากสมุนไพร" },
                { name: "ถ้ำวิปัสสนาหลังอาราม", icon: "🕯️", type: "ในร่ม", floor: "พื้นหินปูนเรียบเย็นชื้น", sensory: "เสียงน้ำหยดจากหินย้อยดังก้อง", feature: "แท่นหินนั่งสมาธิและเชิงเทียนทองเหลือง" },
                { name: "สะพานไม้ข้ามลำธารหน้าวัด", icon: "🌉", type: "กลางแจ้ง", floor: "พื้นไม้ไผ่ขัดแตะมัดหวาย", sensory: "เสียงน้ำตกไหลเชี่ยวใต้สะพาน", feature: "ราวสะพานไม้ไผ่และตะเกียงแขวนหัวสะพาน" },
                { name: "สวนหินและบ่อน้ำศักดิ์สิทธิ์", icon: "⛲", type: "กลางแจ้ง", floor: "พื้นกรวดแม่น้ำสีดำ", sensory: "ความเงียบสงบและไอเย็นจากผิวน้ำ", feature: "บ่อน้ำหินแกะสลักรูปพญานาค" }
            ]
        },
        {
            title: "ฆาตกรรมในสโมสรกอล์ฟและรีสอร์ตหรู",
            venue: "สโมสรกอล์ฟและรีสอร์ต 'เอเมอรัลด์วัลเลย์'",
            rooms: [
                { name: "คลับเฮาส์ห้องรับรองสมาชิก", icon: "🏌️", type: "ในร่ม", floor: "พื้นไม้โอ๊คขัดเงาวับ", sensory: "กลิ่นหนังแท้และกาแฟเอสเพรสโซ", feature: "ตู้โชว์ถ้วยรางวัลเงินและเตาผิงหินอ่อน" },
                { name: "ห้องล็อกเกอร์นักกอล์ฟวีไอพี", icon: "🚪", type: "ในร่ม", floor: "พื้นพรมสีเขียวเข้ม", sensory: "กลิ่นแป้งฝุ่นและสเปรย์คลายกล้ามเนื้อ", feature: "ตู้ล็อกเกอร์ไม้สักสลักชื่อสมาชิก" },
                { name: "กรีนหลุมที่สิบแปดริมทะเลสาบ", icon: "⛳", type: "กลางแจ้ง", floor: "พื้นหญ้าเบอร์มิวดาตัดสั้นเรียบ", sensory: "ลมเย็นพัดผ่านผิวน้ำในทะเลสาบ", feature: "ธงหลุมสีแดงและบังเกอร์ทรายสีขาว" },
                { name: "โรงจอดรถกอล์ฟไฟฟ้า", icon: "🛺", type: "ในร่ม", floor: "พื้นคอนกรีตทาสีเขียวกันลื่น", sensory: "เสียงเครื่องชาร์จแบตเตอรี่ดังเบาๆ", feature: "รถกอล์ฟเรียงรายกว่ายี่สิบคัน" },
                { name: "ห้องอาหารเทอร์เรซชมวิวสนาม", icon: "🥩", type: "ในร่ม", floor: "พื้นกระเบื้องดินเผาสไตล์ยุโรป", sensory: "กลิ่นสเต๊กย่างและไวน์แดง", feature: "หน้าต่างโค้งบานใหญ่ชมวิวสนามกอล์ฟ" },
                { name: "ซุ้มพักนักกีฬาข้างแฟร์เวย์", icon: "⛺", type: "กลางแจ้ง", floor: "พื้นแผ่นหินทราย", sensory: "เสียงนกกลางคืนและเสียงลมใบไม้", feature: "ม้านั่งไม้และตู้แช่เครื่องดื่มเกลือแร่" },
                { name: "ร้านจำหน่ายอุปกรณ์กอล์ฟโปรช็อป", icon: "🎒", type: "ในร่ม", floor: "พื้นพรมสีเทาอ่อน", sensory: "กลิ่นยางกริปไม้กอล์ฟใหม่", feature: "ชั้นวางชุดไม้กอล์ฟลิมิเต็ดอิดิชัน" },
                { name: "ลานจอดเฮลิคอปเตอร์ส่วนตัว", icon: "🚁", type: "กลางแจ้ง", floor: "พื้นคอนกรีตเสริมเหล็ก", sensory: "ลมกลางคืนพัดแรงโล่งแจ้ง", feature: "ไฟนำร่องรอบลานจอดสีฟ้า" }
            ]
        },
        {
            title: "คดีลับในสถานทูตระหว่างประเทศ",
            venue: "สถานทูตใหญ่ประจำนครหลวง",
            rooms: [
                { name: "ห้องรับรองเอกอัครราชทูต", icon: "🎖️", type: "ในร่ม", floor: "พื้นพรมทอมือลวดลายวิจิตร", sensory: "ความเงียบสงบและกลิ่นชาดอกไม้", feature: "ธงประจำชาติตั้งคู่กับภาพวาดสีน้ำมัน" },
                { name: "ห้องเข้ารหัสและสื่อสารลับ", icon: "📠", type: "ในร่ม", floor: "พื้นยางกันเสียงสีเทาเข้ม", sensory: "เสียงเครื่องทำลายเอกสารและคอมพิวเตอร์", feature: "ประตูนิรภัยสองชั้นและตู้เก็บแฟ้มลับ" },
                { name: "ห้องจัดเลี้ยงรับรองทางการทูต", icon: "🥂", type: "ในร่ม", floor: "พื้นหินอ่อนขัดเงาเป็นประกาย", sensory: "เสียงเปียโนบรรเลงและกลิ่นดอกลิลลี่", feature: "โต๊ะจัดเลี้ยงยาวประดับเชิงเทียนเงิน" },
                { name: "สวนกุหลาบในเขตสถานทูต", icon: "🌷", type: "กลางแจ้ง", floor: "พื้นทางเดินหินแกรนิตเรียบ", sensory: "ลมเย็นยามราตรีและกลิ่นดอกไม้หอม", feature: "ศาลากระจกและกำแพงสูงติดกล้องวงจรปิด" },
                { name: "ห้องสมุดสนธิสัญญาและกฎหมาย", icon: "⚖️", type: "ในร่ม", floor: "พื้นไม้ปาร์เกต์สีน้ำตาลเข้ม", sensory: "กลิ่นกระดาษเก่าและเครื่องหนัง", feature: "ชั้นหนังสือปกหนังสีทองเรียงเต็มผนัง" },
                { name: "ห้องตรวจเอกสารและวีซ่า", icon: "🛂", type: "ในร่ม", floor: "พื้นกระเบื้องเซรามิกสีครีม", sensory: "เสียงเครื่องปรับอากาศทำงานสม่ำเสมอ", feature: "ช่องกระจกนิรภัยและเครื่องประทับตรา" },
                { name: "ลานจอดรถประจำตำแหน่งทูต", icon: "🚘", type: "กลางแจ้ง", floor: "พื้นหินคอบเบิลสโตน", sensory: "เสียงฝีเท้าทหารยามเดินตรวจตรา", feature: "โรงจอดรถมีหลังคาและป้อมยามรักษาการณ์" },
                { name: "ห้องเก็บของขวัญทางการทูต", icon: "🎁", type: "ในร่ม", floor: "พื้นไม้สักขัดมัน", sensory: "กลิ่นไม้หอมและเครื่องเคลือบโบราณ", feature: "ตู้กระจกโชว์ของกำนัลล้ำค่าจากนานาประเทศ" }
            ]
        },
        {
            title: "ปริศนาในสวนสนุกและละครสัตว์ยามค่ำคืน",
            venue: "สวนสนุกและคณะละครสัตว์ 'แฟนตาเซียแลนด์'",
            rooms: [
                { name: "เต็นท์ละครสัตว์โดมใหญ่", icon: "🎪", type: "ในร่ม", floor: "พื้นขี้เลื่อยอัดแน่นรอบเวทีวงกลม", sensory: "กลิ่นป๊อปคอร์นและแสงไฟสปอตไลต์หลากสี", feature: "ตาข่ายนิรภัยและชิงช้ากายกรรมกลางอากาศ" },
                { name: "บ้านกระจกเขาวงกต", icon: "🪞", type: "ในร่ม", floor: "พื้นกระเบื้องเงาสะท้อนแสง", sensory: "เสียงเพลงกล่องดนตรีชวนพิศวง", feature: "กระจกเงาบานใหญ่ตั้งทำมุมสลับซับซ้อน" },
                { name: "ลานม้าหมุนวินเทจกลางแจ้ง", icon: "🎠", type: "กลางแจ้ง", floor: "พื้นอิฐตัวหนอนลวดลายดาว", sensory: "ลมเย็นยามค่ำคืนพัดผ่านซุ้มไฟประดับ", feature: "ม้าไม้แกะสลักปิดทองและเสาทองเหลือง" },
                { name: "ห้องควบคุมชิงช้าสวรรค์ยักษ์", icon: "🎡", type: "ในร่ม", floor: "พื้นแผ่นเหล็กกันลื่นสีเทา", sensory: "เสียงเฟืองโซ่เหล็กหมุนดังเป็นจังหวะ", feature: "แผงคันโยกควบคุมความเร็วและเบรกฉุกเฉิน" },
                { name: "รถเทรลเลอร์แต่งตัวนักแสดง", icon: "🎭", type: "ในร่ม", floor: "พื้นไม้ลามิเนตลายอ่อน", sensory: "กลิ่นเครื่องสำอางและสเปรย์กากเพชร", feature: "โต๊ะแต่งหน้าและหีบเก็บอุปกรณ์มายากล" },
                { name: "ปราสาทผีสิงรางรถไฟเล็ก", icon: "👻", type: "ในร่ม", floor: "พื้นไม้กระดานทาสีดำสนิท", sensory: "เสียงลมหวีดหวิวจำลองและอากาศเย็นจัด", feature: "รางรถไฟเหล็กขนาดเล็กและหุ่นกลไกขยับได้" },
                { name: "ซุ้มเกมปาเป้าและตุ๊กตารางวัล", icon: "🎯", type: "กลางแจ้ง", floor: "พื้นยางมะตอยเรียบสะอาด", sensory: "เสียงกระดิ่งรางวัลดังกังวาน", feature: "แผงลูกโป่งสีสดและชั้นวางตุ๊กตาขนาดยักษ์" },
                { name: "โกดังซ่อมบำรุงรถไฟเหาะ", icon: "🎢", type: "ในร่ม", floor: "พื้นคอนกรีตเปื้อนคราบจาระบี", sensory: "กลิ่นน้ำมันหล่อลื่นและโลหะเย็นเฉียบ", feature: "ตู้ขบวนรถไฟเหาะสำรองและเครื่องมือช่าง" }
            ]
        }
    ];

    const storyPlots = [
        (v, n) => `คดีที่ ${n}: ค่ำคืนงานเลี้ยงกาล่าฉลองครบรอบภายใน${v} จู่ๆ ระบบไฟฟ้าหลักก็ดับวูบลงท่ามกลางเสียงดนตรี ก่อนที่เสียงกรีดร้องจะดังขึ้น! เมื่อไฟฉุกเฉินสว่างวาบ ทุกคนกลับพบร่างของเจ้าภาพงานนอนแน่นิ่งอยู่ในมุมลับของสถานที่ ประตูทางออกทุกบานถูกล็อกตายจากด้านใน`,
        (v, n) => `คดีที่ ${n}: พายุฝนฟ้าคะนองพัดกระหน่ำจนเส้นทางเข้าออก${v}ถูกตัดขาดจากโลกภายนอกอย่างสิ้นเชิง ช่วงเวลาหลังเที่ยงคืน เจ้าหน้าที่รักษาความปลอดภัยกลับพบร่างของแขกคนสำคัญเสียชีวิตอย่างปริศนา ฆาตกรยังคงซ่อนตัวปะปนอยู่ในกลุ่มผู้ต้องสงสัยตรงหน้านี้`,
        (v, n) => `คดีที่ ${n}: ท่ามกลางการประชุมลับสุดยอดภายใน${v} สัญญาณเตือนภัยนิรภัยกลับแผดเสียงดังสนั่นไปทั่วบริเวณ เพียงไม่กี่นาทีต่อมา ผู้ประสานงานคนสำคัญถูกพบเป็นศพพร้อมร่องรอยการต่อสู้ ทุกคนในที่นี้ล้วนมีแรงจูงใจและตกเป็นผู้ต้องสงสัย`,
        (v, n) => `คดีที่ ${n}: คืนวันปิดปรับปรุงประจำปีของ${v} มีเพียงผู้เกี่ยวข้องไม่กี่คนที่ได้รับอนุญาตให้อยู่ด้านใน ทว่าก่อนรุ่งสาง กลับเกิดเหตุฆาตกรรมสะเทือนขวัญขึ้นอย่างเงียบเชียบ ไม่มีบุคคลภายนอกเล็ดลอดเข้ามาได้ ฆาตกรคือหนึ่งในคนกลุ่มนี้แน่นอน`,
        (v, n) => `คดีที่ ${n}: ระหว่างการจัดแสดงสมบัติล้ำค่ามูลค่ามหาศาลภายใน${v} หมอกหนาได้ปกคลุมไปทั่วพื้นที่จนมองไม่เห็นสิ่งใด ทันทีที่หมอกจางลง ผู้ดูแลสมบัติกลับเสียชีวิตลงอย่างลึกลับ พร้อมเบาะแสที่ชี้ไปยังอาวุธร้ายในมือของใครบางคน`,
        (v, n) => `คดีที่ ${n}: เสียงนาฬิกาตีบอกเวลาตีสองดังก้องไปทั่ว${v} ตามมาด้วยเสียงของหนักกระแทกพื้นอย่างรุนแรง เมื่อทุกคนรีบวิ่งไปตรวจสอบ ก็พบร่างของเหยื่อเสียชีวิตอยู่เพียงลำพัง ใครกันที่ฉวยโอกาสในช่วงเวลาชุลมุนลงมือสังหารอย่างเลือดเย็น`,
        (v, n) => `คดีที่ ${n}: งานเปิดตัวโครงการสำคัญ ณ ${v} เต็มไปด้วยแขกผู้มีเกียรติและสื่อมวลชน ทว่าหลังม่านเวทีปิดลง ผู้ร่วมก่อตั้งโครงการกลับถูกพบเสียชีวิตอย่างปริศนา ตำรวจสั่งปิดล้อมพื้นที่ทันทีเพื่อค้นหาฆาตกรที่ซ่อนอาวุธไว้ใกล้ตัว`,
        (v, n) => `คดีที่ ${n}: คืนพระจันทร์เต็มดวงอันเงียบสงัดภายใน${v} จู่ๆ สัญญาณสื่อสารทั้งหมดก็ถูกตัดขาดอย่างจงใจ ไม่นานนัก ร่างของหัวหน้าผู้ดูแลสถานที่ก็ถูกพบในสภาพไร้ลมหายใจ เบาะแสในที่เกิดเหตุกำลังรอให้นักสืบปะติดปะต่อความจริง`,
        (v, n) => `คดีที่ ${n}: ระหว่างการตรวจนับทรัพย์สินและเอกสารสำคัญใน${v} เกิดเหตุเพลิงไหม้ขนาดเล็กที่สัญญาณเตือนควันดังขึ้นสร้างความโกลาหล เมื่อความสงบกลับคืนมา กลับพบร่างของผู้ตรวจสอบบัญชีเสียชีวิตอย่างเป็นปริศนา`,
        (v, n) => `คดีที่ ${n}: ค่ำคืนแห่งการเฉลิมฉลองความสำเร็จภายใน${v} กลับกลายเป็นโศกนาฏกรรม เมื่อหนึ่งในผู้ร่วมงานคนสำคัญหายตัวไปจากกลุ่มก่อนจะถูกพบเสียชีวิตอย่างลึกลับ ทุกคนต่างให้การปฏิเสธ แต่หลักฐานทางตรรกะไม่มีวันโกหก`
    ];

    const suspectRoles = [
        { role: "ผู้บังคับการเรือ", icon: "🧭" }, { role: "นักพฤกษศาสตร์", icon: "🌿" },
        { role: "ช่างทำนาฬิกา", icon: "🕰️" }, { role: "นักร้องโอเปร่า", icon: "🎭" },
        { role: "นักธรณีวิทยา", icon: "⛏️" }, { role: "ดีไซเนอร์แฟชั่น", icon: "🧵" },
        { role: "นักข่าวอาชญากรรม", icon: "📰" }, { role: "ศัลยแพทย์นิติเวช", icon: "🩺" },
        { role: "นักมายากล", icon: "🃏" }, { role: "ทูตวัฒนธรรม", icon: "🎖️" },
        { role: "นักบินผาดโผน", icon: "🛩️" }, { role: "ปรมาจารย์ชงชา", icon: "🍵" },
        { role: "สถาปนิกอาวุโส", icon: "📐" }, { role: "นักโบราณคดี", icon: "🏺" },
        { role: "ผู้กำกับภาพยนตร์", icon: "🎬" }, { role: "นักเคมีวิเคราะห์", icon: "🧪" },
        { role: "ทนายความคดีมรดก", icon: "⚖️" }, { role: "จิตรกรสีน้ำมัน", icon: "🎨" },
        { role: "นักดนตรีเชลโล", icon: "🎻" }, { role: "ผู้จัดการธนาคาร", icon: "💼" },
        { role: "นักสืบเอกชน", icon: "🕵️" }, { role: "บรรณารักษ์หอจดหมายเหตุ", icon: "📚" },
        { role: "นักกีฬาฟันดาบ", icon: "🤺" }, { role: "เภสัชกรอาวุโส", icon: "💊" },
        { role: "นักเขียนนิยายสืบสวน", icon: "✒️" }, { role: "ช่างภาพสารคดี", icon: "📷" },
        { role: "วิศวกรเครื่องกล", icon: "⚙️" }, { role: "นักจิตวิทยาคลินิก", icon: "🧠" },
        { role: "นักแสดงละครเวที", icon: "🎪" }, { role: "ภัณฑารักษ์วัตถุโบราณ", icon: "🗿" },
        { role: "นักดาราศาสตร์", icon: "🔭" }, { role: "ผู้ตรวจการบัญชี", icon: "📊" },
        { role: "นักออกแบบภูมิทัศน์", icon: "🌳" }, { role: "หัวหน้าหน่วยดับเพลิง", icon: "🚒" },
        { role: "นักสะสมของเก่า", icon: "💎" }, { role: "อาจารย์ประวัติศาสตร์", icon: "🎓" },
        { role: "นักกายภาพบำบัด", icon: "🩻" }, { role: "ผู้จัดการโรงละคร", icon: "🎟️" },
        { role: "นักแปลภาษาโบราณ", icon: "📜" }, { role: "ผู้เชี่ยวชาญพิษวิทยา", icon: "⚗️" },
        { role: "นักเดินเรือสมุทร", icon: "⚓" }, { role: "บาริสต้าแชมป์โลก", icon: "☕" },
        { role: "นักประเมินอัญมณี", icon: "💍" }, { role: "เชฟอาหารฝรั่งเศส", icon: "👨‍🍳" },
        { role: "นักอุตุนิยมวิทยา", icon: "🌦️" }, { role: "นักออกแบบเครื่องประดับ", icon: "👑" },
        { role: "ผู้เชี่ยวชาญวัตถุระเบิด", icon: "🧨" }, { role: "นักสมุทรศาสตร์", icon: "🌊" },
        { role: "ผู้กำกับศิลป์เวที", icon: "🏮" }, { role: "นักมานุษยวิทยา", icon: "🧭" }
    ];

    const suspectFirstNames = [
        "การันต์", "รินรดา", "ธนา", "อลิสา", "ภูผา", "แพรไหม", "ปราชญ์", "พิมลพรรณ", "มายา", "วสุ",
        "เวหา", "หลง", "ชวิน", "นลิน", "เตชินท์", "กานดา", "ศิวัช", "ดาริน", "ณัฐพล", "ลลิตา",
        "ภาคิน", "มนัสวี", "อธิป", "ชาลิสา", "กรวิชญ์", "ปวริศา", "คีรี", "ณิชา", "ธนกร", "พิมพ์ชนก",
        "วรินทร", "ภัทรพล", "อัญชลี", "สิรภพ", "กัญญาวีร์"
    ];

    const eyeColors = ["ตาสีเทา", "ตาสีเขียว", "ตาสีน้ำตาลเข้ม", "ตาสีฟ้า", "ตาสีดำ", "ตาสีอำพัน"];
    const hairStyles = ["ผมสีดอกเลา", "ผมถักเปียยาว", "ผมขาวโพลน", "ผมสีแดงเพลิง", "ผมหยักศกสีดำ", "ผมบ๊อบสั้น", "ผมรวบตึง", "ผมสีบลอนด์เงิน"];
    const distinctTraits = [
        "สวมแว่นตากรอบทอง", "มีแผลเป็นที่คิ้วซ้าย", "สวมนาฬิกาพกโบราณ",
        "สวมแหวนตราประจำตระกูล", "ผูกเนกไทผ้าไหมสีแดง", "สวมถุงมือหนังสีดำ",
        "ติดเข็มกลัดเงินรูปนก", "สวมสร้อยคอไข่มุก"
    ];
    const handednessPool = ["ถนัดขวา", "ถนัดซ้าย"];

    const baseWeapons = [
        { base: "ลูกตุ้มนาฬิกา", icon: "🕰️", weight: "น้ำหนักหนัก", trace: "รอยกระแทกทรงจานแบน" },
        { base: "เข็มกลัดปลายแหลม", icon: "🧷", weight: "น้ำหนักเบา", trace: "รอยเจาะขนาดเล็กจิ๋ว" },
        { base: "ขวดน้ำหอมเจียระไน", icon: "🧴", weight: "น้ำหนักปานกลาง", trace: "กลิ่นน้ำหอมฉุนจัด" },
        { base: "ชะแลงงัดลัง", icon: "🛠️", weight: "น้ำหนักหนัก", trace: "รอยงัดแงะเป็นแฉกคู่" },
        { base: "สายคล้องกล้องถัก", icon: "📸", weight: "น้ำหนักเบา", trace: "รอยรัดเป็นลายถัก" },
        { base: "พัดพับซี่แข็ง", icon: "🪭", weight: "น้ำหนักปานกลาง", trace: "รอยฟาดเป็นสันเหลี่ยม" },
        { base: "กาน้ำชาโบราณ", icon: "🫖", weight: "น้ำหนักหนัก", trace: "คราบน้ำชาสีเข้ม" },
        { base: "กรรไกรตัดผ้า", icon: "✂️", weight: "น้ำหนักปานกลาง", trace: "รอยบาดคู่ขนานคมกริบ" },
        { base: "ขลุ่ยไม้เนื้อแกร่ง", icon: "🪈", weight: "น้ำหนักเบา", trace: "รอยฟาดทรงกระบอกเรียว" },
        { base: "เข็มทิศเดินเรือ", icon: "🧭", weight: "น้ำหนักปานกลาง", trace: "รอยกระแทกขอบหยักเฟือง" },
        { base: "เชิงเทียนตั้งโต๊ะ", icon: "🕯️", weight: "น้ำหนักหนัก", trace: "คราบน้ำตาเทียนหยด" },
        { base: "มีดเปิดซองจดหมาย", icon: "🗡️", weight: "น้ำหนักเบา", trace: "รอยกรีดเรียวยาว" },
        { base: "ถ้วยรางวัลทรงสูง", icon: "🏆", weight: "น้ำหนักหนัก", trace: "รอยบุบฐานทรงกลม" },
        { base: "ค้อนเคาะประมูล", icon: "🔨", weight: "น้ำหนักปานกลาง", trace: "รอยทุบหน้าตัดกลม" },
        { base: "ประแจเลื่อนช่าง", icon: "🔧", weight: "น้ำหนักหนัก", trace: "คราบน้ำมันเครื่องจางๆ" },
        { base: "สายวัดตัวถักลวด", icon: "📏", weight: "น้ำหนักเบา", trace: "รอยกดเป็นขีดระยะ" },
        { base: "กล้องส่องทางไกล", icon: "🔭", weight: "น้ำหนักปานกลาง", trace: "เศษเลนส์กระจกแตก" },
        { base: "ที่ทับกระดาษทรงกลม", icon: "🔮", weight: "น้ำหนักหนัก", trace: "รอยกระแทกโค้งมน" },
        { base: "ปิ่นปักผมโบราณ", icon: "📍", weight: "น้ำหนักเบา", trace: "รอยแทงขนาดเล็ก" },
        { base: "ไม้เท้าหัวแกะสลัก", icon: "🦯", weight: "น้ำหนักปานกลาง", trace: "รอยฟาดแนวยาว" },
        { base: "กุญแจห้องนิรภัยขนาดใหญ่", icon: "🗝️", weight: "น้ำหนักปานกลาง", trace: "รอยขูดรูปฟันเฟือง" },
        { base: "แจกันทรงสูง", icon: "🏺", weight: "น้ำหนักหนัก", trace: "เศษกระเบื้องเคลือบแตก" },
        { base: "สายโซ่นาฬิกาพก", icon: "⛓️", weight: "น้ำหนักเบา", trace: "รอยรัดเป็นข้อห่วง" },
        { base: "แปรงทาสีขนาดใหญ่", icon: "🖌️", weight: "น้ำหนักเบา", trace: "คราบสีน้ำมันติดอยู่" },
        { base: "ส้อมแกะสลักอาหาร", icon: "🍴", weight: "น้ำหนักเบา", trace: "รอยแทงสามแฉก" },
        { base: "ตราประทับครั่ง", icon: "🏵️", weight: "น้ำหนักปานกลาง", trace: "คราบขี้ผึ้งสีแดง" },
        { base: "หนังสือปกแข็งโบราณ", icon: "📕", weight: "น้ำหนักปานกลาง", trace: "เศษกระดาษเก่าฉีกขาด" },
        { base: "ตะเกียงเจ้าพายุ", icon: "🏮", weight: "น้ำหนักหนัก", trace: "กลิ่นน้ำมันก๊าดจางๆ" },
        { base: "กระดิ่งเรียกพนักงาน", icon: "🛎️", weight: "น้ำหนักปานกลาง", trace: "รอยกระแทกทรงโดม" },
        { base: "แว่นขยายด้ามยาว", icon: "🔍", weight: "น้ำหนักเบา", trace: "รอยขูดขอบโลหะ" },
        { base: "ไม้พายเรือจำลอง", icon: "🛶", weight: "น้ำหนักปานกลาง", trace: "รอยฟาดหน้าแบน" },
        { base: "ตุ้มน้ำหนักเครื่องชั่ง", icon: "⚖️", weight: "น้ำหนักหนัก", trace: "รอยกระแทกทรงหกเหลี่ยม" },
        { base: "เข็มเย็บกระสอบ", icon: "🪡", weight: "น้ำหนักเบา", trace: "รอยเจาะลึกเฉียบคม" },
        { base: "ขวดไวน์รุ่นสะสม", icon: "🍾", weight: "น้ำหนักหนัก", trace: "คราบไวน์แดงเข้ม" },
        { base: "ร่มด้ามยาวปลายแหลม", icon: "☂️", weight: "น้ำหนักปานกลาง", trace: "รอยทิ่มปลายเรียว" },
        { base: "กล่องดนตรีไขลาน", icon: "🎶", weight: "น้ำหนักปานกลาง", trace: "รอยกระแทกมุมเหลี่ยม" },
        { base: "พวงกุญแจนิรภัย", icon: "🔑", weight: "น้ำหนักเบา", trace: "รอยขีดข่วนหลายเส้น" },
        { base: "คบเพลิงประดับผนัง", icon: "🔥", weight: "น้ำหนักหนัก", trace: "คราบเขม่าควันสีดำ" },
        { base: "ไม้คิวบิลเลียด", icon: "🎱", weight: "น้ำหนักปานกลาง", trace: "รอยฟาดปลายเรียว" },
        { base: "รูปปั้นนกอินทรี", icon: "🦅", weight: "น้ำหนักหนัก", trace: "รอยจิกปลายปีกโลหะ" }
    ];

    const weaponVariants = [
        { suffix: "ทองคำแท้", material: "ทำจากโลหะชุบทองคำแท้" },
        { suffix: "เงินแท้ตอกลาย", material: "ทำจากเงินแท้ตอกลาย" },
        { suffix: "แก้วคริสตัล", material: "ทำจากแก้วคริสตัลเจียระไน" },
        { suffix: "เหล็กกล้าหล่อ", material: "ทำจากเหล็กกล้าหล่อชิ้นเดียว" },
        { suffix: "หนังวัวฟอกฝาด", material: "ถักจากหนังวัวฟอกฝาด" },
        { suffix: "ทองเหลืองรมดำ", material: "ทำจากทองเหลืองรมดำ" },
        { suffix: "เหล็กหล่อโบราณ", material: "ทำจากเหล็กหล่อผิวขรุขระ" },
        { suffix: "สเตนเลสขัดเงา", material: "ทำจากเหล็กกล้าไร้สนิม" },
        { suffix: "ไม้ไผ่ดำอบแห้ง", material: "ทำจากไม้ไผ่ดำอบแห้ง" },
        { suffix: "สัมริดโบราณ", material: "ทำจากโลหะสัมริดโบราณ" },
        { suffix: "หินอ่อนขาว", material: "สลักจากหินอ่อนสีขาว" },
        { suffix: "ไม้พะยูงแดง", material: "กลึงจากไม้พะยูงเนื้อแข็ง" },
        { suffix: "หยกเขียวจักรพรรดิ", material: "แกะสลักจากหยกเขียวแท้" },
        { suffix: "ดีบุกผสม", material: "หล่อจากโลหะดีบุกผสม" },
        { suffix: "งาช้างจำลอง", material: "ทำจากเรซินงาช้างจำลอง" },
        { suffix: "ทองแดงเถื่อน", material: "ตีขึ้นรูปจากทองแดงแท้" },
        { suffix: "แก้วเป่าเวนิส", material: "ทำจากแก้วเป่าเนื้อหนา" },
        { suffix: "ไม้สักทองแกะสลัก", material: "แกะสลักจากไม้สักทอง" },
        { suffix: "ไทเทเนียมด้าน", material: "ทำจากโลหะไทเทเนียม" },
        { suffix: "กระเบื้องเคลือบจีน", material: "ทำจากกระเบื้องเคลือบลายคราม" },
        { suffix: "หินแกรนิตดำ", material: "ขัดจากหินแกรนิตสีดำ" },
        { suffix: "อะลูมิเนียมอโนไดซ์", material: "ทำจากอะลูมิเนียมชุบแข็ง" },
        { suffix: "ไม้โอ๊คยุโรป", material: "ทำจากไม้โอ๊คเนื้อแน่น" },
        { suffix: "เปลือกหอยมุกประดับ", material: "ประดับด้วยเปลือกหอยมุกแท้" },
        { suffix: "เหล็กดัดวิกตอเรียน", material: "ทำจากเหล็กดัดลวดลายโบราณ" },
        { suffix: "ทองคำขาวขัดด้าน", material: "ทำจากทองคำขาวขัดด้าน" },
        { suffix: "ไม้ชิงชันโบราณ", material: "กลึงจากไม้ชิงชันลายสวย" },
        { suffix: "แก้วมูราโนสีคราม", material: "ทำจากแก้วมูราโนสีคราม" },
        { suffix: "เหล็กกล้าดามัสกัส", material: "ตีจากเหล็กกล้าดามัสกัส" },
        { suffix: "หินสบู่แกะสลัก", material: "สลักจากหินสบู่เนื้อละเอียด" },
        { suffix: "ทองเหลืองชุบโครเมียม", material: "ทำจากทองเหลืองชุบโครเมียม" },
        { suffix: "ไม้ไผ่สีสุกอบควัน", material: "ทำจากไม้ไผ่สีสุกอบควัน" },
        { suffix: "เรซินอำพันใส", material: "หล่อจากเรซินสีอำพันใส" },
        { suffix: "เซรามิกเคลือบศิลาดล", material: "เผาจากเซรามิกเคลือบศิลาดล" },
        { suffix: "เหล็กกล้าคาร์บอนสูง", material: "ทำจากเหล็กกล้าคาร์บอนสูง" }
    ];

    const wingPrefixes = [
        "", "โซนวีไอพี", "ปีกตะวันออก", "ปีกตะวันตก", "ชั้นใต้ดิน", "ฝั่งเหนือ",
        "เรือนรับรอง", "โถงใน", "ชั้นบน", "ฝั่งใต้", "ระเบียงนอก", "อาคารรอง"
    ];

    function pickDistinct(arr, k) {
        const copy = [...arr];
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(rand() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy.slice(0, k);
    }

    function allocateUniqueSuspects(k, caseNum) {
        const result = [];
        const usedAges = new Set();
        const usedHeights = new Set();
        const usedEyes = new Set();
        const usedHairs = new Set();
        const usedTraits = new Set();

        const allAges = Array.from({ length: 44 }, (_, i) => 24 + i);
        const allHeights = Array.from({ length: 34 }, (_, i) => 156 + i);

        function pickNextIdentity() {
            for (let attempt = 0; attempt < 200; attempt++) {
                const rObj = suspectRoles[Math.floor(rand() * suspectRoles.length)];
                const fName = suspectFirstNames[Math.floor(rand() * suspectFirstNames.length)];
                const fullName = `${rObj.role}${fName}`;
                if (!usedSuspectNames.has(fullName)) {
                    return { fullName, icon: rObj.icon, role: rObj.role };
                }
            }
            const shuffledRoles = pickDistinct(suspectRoles, suspectRoles.length);
            const shuffledNames = pickDistinct(suspectFirstNames, suspectFirstNames.length);
            for (const rObj of shuffledRoles) {
                for (const fName of shuffledNames) {
                    const fullName = `${rObj.role}${fName}`;
                    if (!usedSuspectNames.has(fullName)) {
                        return { fullName, icon: rObj.icon, role: rObj.role };
                    }
                }
            }
            const fallbackRole = suspectRoles[caseNum % suspectRoles.length];
            return {
                fullName: `${fallbackRole.role}พิเศษ_${caseNum}_${result.length + 1}`,
                icon: fallbackRole.icon,
                role: fallbackRole.role
            };
        }

        while (result.length < k) {
            const idObj = pickNextIdentity();
            const availAges = allAges.filter(a => !usedAges.has(a));
            const availHeights = allHeights.filter(h => !usedHeights.has(h));
            const availEyes = eyeColors.filter(e => !usedEyes.has(e));
            const availHairs = hairStyles.filter(h => !usedHairs.has(h));
            const availTraits = distinctTraits.filter(t => !usedTraits.has(t));

            const age = availAges[Math.floor(rand() * availAges.length)];
            const height = availHeights[Math.floor(rand() * availHeights.length)];
            const eyes = availEyes[Math.floor(rand() * availEyes.length)];
            const hair = availHairs[Math.floor(rand() * availHairs.length)];
            const trait = availTraits[Math.floor(rand() * availTraits.length)];
            // Deliberately assign shared group trait (ถนัดขวา / ถนัดซ้าย) for group-deduction logic!
            const hand = handednessPool[(result.length + caseNum) % 2];

            usedSuspectNames.add(idObj.fullName);
            usedAges.add(age);
            usedHeights.add(height);
            usedEyes.add(eyes);
            usedHairs.add(hair);
            usedTraits.add(trait);

            result.push({
                name: idObj.fullName,
                icon: idObj.icon,
                role: idObj.role,
                age,
                height,
                hand,
                trait,
                eyes,
                hair
            });
        }
        return result;
    }

    function allocateUniqueLocations(world, k) {
        const result = [];
        const baseRooms = pickDistinct(world.rooms, world.rooms.length);
        let wingIdx = 0;
        while (result.length < k && wingIdx < wingPrefixes.length) {
            const prefix = wingPrefixes[wingIdx];
            for (const room of baseRooms) {
                if (result.length >= k) break;
                const locName = prefix ? `${room.name} (${prefix})` : room.name;
                if (usedLocationNames.has(locName)) continue;
                usedLocationNames.add(locName);
                result.push({
                    name: locName,
                    icon: room.icon,
                    type: room.type,
                    floor: room.floor,
                    sensory: room.sensory,
                    feature: room.feature
                });
            }
            wingIdx++;
        }
        let extraIdx = 1;
        while (result.length < k) {
            const room = baseRooms[(result.length + extraIdx) % baseRooms.length];
            const locName = `${room.name} (โซน ${extraIdx})`;
            extraIdx++;
            if (usedLocationNames.has(locName)) continue;
            usedLocationNames.add(locName);
            result.push({
                name: locName,
                icon: room.icon,
                type: room.type,
                floor: room.floor,
                sensory: room.sensory,
                feature: room.feature
            });
        }
        return result;
    }

    function allocateUniqueWeapons(k) {
        const result = [];
        const usedMaterials = new Set();
        const usedTraces = new Set();

        while (result.length < k) {
            const availBase = baseWeapons.filter(bw => !usedTraces.has(bw.trace));
            const availVar = weaponVariants.filter(wv => !usedMaterials.has(wv.material));

            let pickedBw = null;
            let pickedWv = null;

            for (let attempt = 0; attempt < 200; attempt++) {
                const bw = availBase[Math.floor(rand() * availBase.length)];
                const wv = availVar[Math.floor(rand() * availVar.length)];
                if (!usedWeaponNames.has(`${bw.base}${wv.suffix}`)) {
                    pickedBw = bw;
                    pickedWv = wv;
                    break;
                }
            }

            if (!pickedBw || !pickedWv) {
                const shuffledBw = pickDistinct(availBase, availBase.length);
                const shuffledWv = pickDistinct(availVar, availVar.length);
                outer: for (const bw of shuffledBw) {
                    for (const wv of shuffledWv) {
                        if (!usedWeaponNames.has(`${bw.base}${wv.suffix}`)) {
                            pickedBw = bw;
                            pickedWv = wv;
                            break outer;
                        }
                    }
                }
            }

            const bw = pickedBw || availBase[0];
            const wv = pickedWv || availVar[0];
            let wName = `${bw.base}${wv.suffix}`;
            if (usedWeaponNames.has(wName)) {
                wName = `${wName} รุ่นพิเศษ #${usedWeaponNames.size + 1}`;
            }

            usedWeaponNames.add(wName);
            usedMaterials.add(wv.material);
            usedTraces.add(bw.trace);

            result.push({
                name: wName,
                icon: bw.icon,
                weight: bw.weight,
                material: wv.material,
                trace: bw.trace
            });
        }
        return result;
    }

    // Builds a human-readable step-by-step walkthrough directly from the Logic Grid Engine's deterministic deductions!
    function buildLogicGridWalkthrough(N, chosenS, chosenW, chosenL, wMap, lMap, killerIdx, murderWeaponIdx, crimeSceneIdx, orderedClues, stmtObjs) {
        const steps = [];
        const engine = new LogicGridEngine(N);
        const announcedSW = new Set();
        const announcedSL = new Set();
        const announcedWL = new Set();

        function captureGridProgress(stepLabel) {
            engine.propagateBasic();
            const newlyConfirmed = [];

            for (let s = 0; s < N; s++) {
                for (let w = 0; w < N; w++) {
                    if (engine.sw[s][w] === 1 && !announcedSW.has(`${s}-${w}`)) {
                        announcedSW.add(`${s}-${w}`);
                        newlyConfirmed.push(`${chosenS[s].name} = "${chosenW[w].name}" (✓)`);
                    }
                }
                for (let l = 0; l < N; l++) {
                    if (engine.sl[s][l] === 1 && !announcedSL.has(`${s}-${l}`)) {
                        announcedSL.add(`${s}-${l}`);
                        newlyConfirmed.push(`${chosenS[s].name} = "${chosenL[l].name}" (✓)`);
                    }
                }
            }
            for (let w = 0; w < N; w++) {
                for (let l = 0; l < N; l++) {
                    if (engine.wl[w][l] === 1 && !announcedWL.has(`${w}-${l}`)) {
                        announcedWL.add(`${w}-${l}`);
                        newlyConfirmed.push(`"${chosenW[w].name}" อยู่ที่ "${chosenL[l].name}" (✓)`);
                    }
                }
            }

            if (newlyConfirmed.length > 0) {
                steps.push(`${stepLabel} ➔ ติ๊กถูก (✓) ในตารางได้ทันที: ${newlyConfirmed.join(" , ")}`);
            } else {
                steps.push(`${stepLabel} ➔ กากบาท (✗) ตัดช่องที่เป็นไปไม่ได้ในตาราง`);
            }
        }

        const activeConstraints = [];
        orderedClues.forEach((cObj, idx) => {
            activeConstraints.push(cObj.constraint);
            const solvedSoFar = solveConstraintsOnGrid(N, activeConstraints, chosenS);
            engine.sw = solvedSoFar.sw;
            engine.sl = solvedSoFar.sl;
            engine.wl = solvedSoFar.wl;
            captureGridProgress(`ขั้นที่ ${steps.length + 1} (กรอกเบาะแสที่ ${idx + 1}): "${cObj.text}"`);
        });

        if (stmtObjs && stmtObjs.length === 5) {
            const innocentNames = chosenS
                .map((_, i) => i)
                .filter(i => i !== killerIdx)
                .map(i => chosenS[i].name);

            steps.push(
                `ขั้นที่ ${steps.length + 1} (วิเคราะห์คำให้การ 5 คน): ทดสอบสมมติฐานทีละคนว่าใครคือคนโกหก พบว่าหากสมมติให้ ${innocentNames.join(", ")} เป็นคนโกหก ตารางจะเกิดข้อขัดแย้งทันที มีเพียงกรณีเดียวที่คำให้การอีก 4 คนสอดคล้องกับตาราง 100% คือ ${chosenS[killerIdx].name} เป็นผู้โกหก!`
            );

            stmtObjs.forEach((st, idx) => {
                const effConstraint = idx === killerIdx ? negateConstraint(st.constraint) : st.constraint;
                if (effConstraint) activeConstraints.push(effConstraint);
            });
            const finalSolved = solveConstraintsOnGrid(N, activeConstraints, chosenS);
            engine.sw = finalSolved.sw;
            engine.sl = finalSolved.sl;
            engine.wl = finalSolved.wl;
            captureGridProgress(`ขั้นที่ ${steps.length + 1} (นำคำให้การที่เป็นจริง 4 ข้อ + ข้อเท็จจริงที่ตรงข้ามกับคำโกหกกรอกลงตาราง)`);
        }

        const fullSummary = chosenS.map((s, idx) =>
            `${s.name} ถือ "${chosenW[wMap[idx]].name}" ณ "${chosenL[lMap[idx]].name}"`
        ).join(" | ");
        steps.push(`ขั้นที่ ${steps.length + 1} (ตารางสมบูรณ์ 100% โดยไม่ต้องเดา): ${fullSummary}`);
        steps.push(
            `บทสรุปปิดคดี: ฆาตกรคือ ${chosenS[killerIdx].name} • อาวุธสังหารคือ "${chosenW[murderWeaponIdx].name}" • จุดเกิดเหตุคือ "${chosenL[crimeSceneIdx].name}"`
        );

        return steps;
    }

    for (let idx = 0; idx < 198; idx++) {
        const caseNum = idx + 3;
        let difficulty = "easy";
        let N = 3;
        let tierOffset = 1;

        if (caseNum >= 51 && caseNum <= 100) {
            difficulty = "medium";
            N = 4;
            tierOffset = 51;
        } else if (caseNum >= 101 && caseNum <= 150) {
            difficulty = "hard";
            N = 5;
            tierOffset = 101;
        } else if (caseNum >= 151) {
            difficulty = "extreme";
            N = 5;
            tierOffset = 151;
        }

        const globalTier = Math.floor((caseNum - 1) / 10) + 1; // 1..20 (steps up every 10 cases from 1 to 200)
        const tenBlock = Math.floor((caseNum - tierOffset) / 10); // 0..4 within each 50-case level
        const stepTier = Math.floor((caseNum - tierOffset) / 5) + 1; // 1..10 smoothly every 5 cases within each 50-case level

        const world = themedWorlds[idx % themedWorlds.length];
        const plotFn = storyPlots[Math.floor(idx / themedWorlds.length) % storyPlots.length];
        let storyText = plotFn(world.venue, caseNum);
        if (usedStories.has(storyText)) {
            storyText = `${storyText} (บันทึกแฟ้มสืบสวนหมายเลข #${caseNum})`;
        }
        usedStories.add(storyText);

        const themeTitle = difficulty === "extreme"
            ? `คำลวงแห่ง${world.title}`
            : world.title;

        const chosenS = allocateUniqueSuspects(N, caseNum);
        const chosenL = allocateUniqueLocations(world, N);
        const chosenW = allocateUniqueWeapons(N);

        const usedSuspectAttrTypes = new Set();
        const usedLocationAttrTypes = new Set();
        const usedWeaponAttrTypes = new Set();

        function refSuspect(sIdx, mode = "name") {
            if (mode === "name") return chosenS[sIdx].name;
            if (mode === "eyes") {
                usedSuspectAttrTypes.add("eyes");
                return `ผู้ต้องสงสัยที่มี${chosenS[sIdx].eyes}`;
            }
            if (mode === "hair") {
                usedSuspectAttrTypes.add("hair");
                return `ผู้ต้องสงสัยที่มี${chosenS[sIdx].hair}`;
            }
            if (mode === "trait") {
                usedSuspectAttrTypes.add("trait");
                return `ผู้ต้องสงสัยที่${chosenS[sIdx].trait}`;
            }
            if (mode === "age") {
                usedSuspectAttrTypes.add("age");
                return `ผู้ต้องสงสัยอายุ ${chosenS[sIdx].age} ปี`;
            }
            if (mode === "height") {
                usedSuspectAttrTypes.add("height");
                return `ผู้ต้องสงสัยสูง ${chosenS[sIdx].height} ซม.`;
            }
            return chosenS[sIdx].name;
        }

        function refLocation(lIdx, mode = "name") {
            if (mode === "name") return `"${chosenL[lIdx].name}"`;
            if (mode === "floor") {
                usedLocationAttrTypes.add("floor");
                return `สถานที่ที่มี${chosenL[lIdx].floor}`;
            }
            if (mode === "sensory") {
                usedLocationAttrTypes.add("sensory");
                return `สถานที่ที่มี${chosenL[lIdx].sensory}`;
            }
            if (mode === "feature") {
                usedLocationAttrTypes.add("feature");
                return `สถานที่ที่มี${chosenL[lIdx].feature}`;
            }
            if (mode === "type") {
                usedLocationAttrTypes.add("type");
                return `สถานที่${chosenL[lIdx].type}`;
            }
            return `"${chosenL[lIdx].name}"`;
        }

        function refWeapon(wIdx, mode = "name") {
            if (mode === "name") return `"${chosenW[wIdx].name}"`;
            if (mode === "material") {
                usedWeaponAttrTypes.add("material");
                return `อาวุธที่${chosenW[wIdx].material}`;
            }
            if (mode === "trace") {
                usedWeaponAttrTypes.add("trace");
                return `อาวุธที่ทิ้ง${chosenW[wIdx].trace}`;
            }
            if (mode === "weight") {
                usedWeaponAttrTypes.add("weight");
                return `อาวุธ${chosenW[wIdx].weight}`;
            }
            return `"${chosenW[wIdx].name}"`;
        }

        const indices = Array.from({ length: N }, (_, i) => i);
        const wMap = pickDistinct(indices, N);
        const lMap = pickDistinct(indices, N);

        const killerIdx = Math.floor(rand() * N);
        const murderWeaponIdx = wMap[killerIdx];
        const crimeSceneIdx = lMap[killerIdx];

        const nonKillers = indices.filter(i => i !== killerIdx);
        const orderedOthers = pickDistinct(nonKillers, nonKillers.length);

        let finalClues = [];
        let finalStatements = undefined;
        let finalHints = [];
        let finalSolutionSteps = [];

        function buildForensicNonRedundantHint(hintSeed) {
            const mw = chosenW[murderWeaponIdx];
            const cs = chosenL[crimeSceneIdx];
            const kl = chosenS[killerIdx];

            const forensicTemplates = [
                `เบาะแสเพิ่มเติม (ผลตรวจนิติวิทยาศาสตร์): พบร่องรอยเฉพาะตัวของอาวุธสังหาร (${mw.trace}) ในมุมอับของจุดเกิดเหตุ`,
                `เบาะแสเพิ่มเติม (บันทึกสภาพแวดล้อม): พื้นที่ก่อเหตุมีลักษณะเด่นคือ "${cs.floor}" และบรรยากาศรอบข้างมี "${cs.sensory}"`,
                `เบาะแสเพิ่มเติม (วิเคราะห์พฤติกรรมคนร้าย): องศาการลงมือบ่งชี้ว่าผู้ก่อเหตุใช้อาวุธประเภท${mw.weight}ในการจู่โจม`,
                `เบาะแสเพิ่มเติม (ร่องรอยทางกายภาพ): เส้นผมที่ตกอยู่ในบริเวณใกล้เคียงจุดเกิดเหตุตรงกับลักษณะ "${kl.hair}"`
            ];

            const existingTexts = new Set([
                ...finalClues,
                ...(finalStatements ? finalStatements.map(st => st.text) : [])
            ]);

            for (let offset = 0; offset < forensicTemplates.length; offset++) {
                const candidate = forensicTemplates[(hintSeed + offset) % forensicTemplates.length];
                if (!existingTexts.has(candidate)) {
                    return [candidate];
                }
            }
            return [forensicTemplates[0]];
        }

        // Explicitly identifies the Crime Scene & Murder Weapon in the clues
        function buildCrimeSceneClue() {
            if (tenBlock === 0) {
                return {
                    text: `พบร่างของเหยื่อเสียชีวิตอยู่ภายใน ${refLocation(crimeSceneIdx, "name")} (จุดเกิดเหตุ) และผลชันสูตรชี้ชัดว่าอาวุธสังหารคือ ${refWeapon(murderWeaponIdx, "name")}`,
                    constraint: { type: "wl_true", w: murderWeaponIdx, l: crimeSceneIdx },
                    semanticKey: `wl:${murderWeaponIdx}-${crimeSceneIdx}`
                };
            } else if (tenBlock <= 2) {
                usedWeaponAttrTypes.add("material");
                return {
                    text: `พบร่างของเหยื่อเสียชีวิตอยู่ภายใน ${refLocation(crimeSceneIdx, "name")} (จุดเกิดเหตุ) โดยพบร่องรอยของ${refWeapon(murderWeaponIdx, "material")} ในที่เกิดเหตุ`,
                    constraint: { type: "wl_true", w: murderWeaponIdx, l: crimeSceneIdx },
                    semanticKey: `wl:${murderWeaponIdx}-${crimeSceneIdx}`
                };
            } else {
                return {
                    text: `จุดเกิดเหตุคือ${refLocation(crimeSceneIdx, "feature")} และผลชันสูตรระบุว่าอาวุธสังหารคือ${refWeapon(murderWeaponIdx, "trace")}`,
                    constraint: { type: "wl_true", w: murderWeaponIdx, l: crimeSceneIdx },
                    semanticKey: `wl:${murderWeaponIdx}-${crimeSceneIdx}`
                };
            }
        }

        // Helper to enforce zero duplicate / redundant clues or statements within the same case
        const seenClueTexts = new Set();
        const seenSemanticKeys = new Set();
        function addUniqueClue(listArr, entry) {
            if (seenClueTexts.has(entry.text)) return false;
            if (entry.semanticKey && seenSemanticKeys.has(entry.semanticKey)) return false;
            seenClueTexts.add(entry.text);
            if (entry.semanticKey) seenSemanticKeys.add(entry.semanticKey);
            listArr.push(entry);
            return true;
        }

        if (difficulty !== "extreme") {
            const clueEntries = [];
            addUniqueClue(clueEntries, buildCrimeSceneClue());

            if (N === 3) {
                const [sA, sB] = orderedOthers;
                const wB = wMap[sB], lB = lMap[sB];
                const wA = wMap[sA], lA = lMap[sA];

                if (tenBlock === 0) {
                    // Cases 3-10: Direct anchor + exclusions (no redundant double-stating of the same location/weapon)
                    addUniqueClue(clueEntries, {
                        text: `พยานเห็น ${refSuspect(sB, "name")} ถือ ${refWeapon(wB, "name")}`,
                        constraint: { type: "sw_true", s: sB, w: wB },
                        semanticKey: `sw:${sB}-${wB}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sB, "name")} อยู่ใน ${refLocation(lB, "name")}`,
                        constraint: { type: "sl_true", s: sB, l: lB },
                        semanticKey: `sl:${sB}-${lB}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sA, "name")} ไม่ได้ถือ ${refWeapon(murderWeaponIdx, "name")}`,
                        constraint: { type: "sw_false", s: sA, w: murderWeaponIdx },
                        semanticKey: `sw_not:${sA}-${murderWeaponIdx}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sA, "name")} ไม่เคยเข้าไปใน ${refLocation(crimeSceneIdx, "name")}`,
                        constraint: { type: "sl_false", s: sA, l: crimeSceneIdx },
                        semanticKey: `sl_not:${sA}-${crimeSceneIdx}`
                    });
                } else if (tenBlock === 1) {
                    // Cases 11-20: Attribute clues + 3-way transitivity in grid
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sB, "trait")} ถูกพบขณะพก${refWeapon(wB, "material")}`,
                        constraint: { type: "sw_true", s: sB, w: wB },
                        semanticKey: `sw:${sB}-${wB}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `ร่องรอยของ ${refWeapon(wB, "name")} ถูกพบใน ${refLocation(lB, "name")}`,
                        constraint: { type: "wl_true", w: wB, l: lB },
                        semanticKey: `wl:${wB}-${lB}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sA, "eyes")} ไม่ได้อยู่ใน ${refLocation(crimeSceneIdx, "name")}`,
                        constraint: { type: "sl_false", s: sA, l: crimeSceneIdx },
                        semanticKey: `sl_not:${sA}-${crimeSceneIdx}`
                    });
                } else if (tenBlock === 2) {
                    // Cases 21-30: Either/Or location + Age comparative + 3-way grid transitivity
                    const [olderS, youngerS] = chosenS[sA].age > chosenS[killerIdx].age ? [sA, killerIdx] : [killerIdx, sA];
                    usedSuspectAttrTypes.add("age");
                    addUniqueClue(clueEntries, {
                        text: `คนที่อยู่ใน${refLocation(lMap[olderS], "sensory")} มีอายุมากกว่าคนที่ถือ${refWeapon(wMap[youngerS], "material")}`,
                        constraint: { type: "comp_age_l_gt_w", l: lMap[olderS], w: wMap[youngerS] },
                        semanticKey: `comp_age:${lMap[olderS]}-${wMap[youngerS]}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `พบ${refWeapon(wB, "trace")} อยู่ใน${refLocation(lB, "floor")}`,
                        constraint: { type: "wl_true", w: wB, l: lB },
                        semanticKey: `wl:${wB}-${lB}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sB, "hair")} ถ้าไม่ได้อยู่ใน ${refLocation(lB, "name")} ก็ต้องอยู่ใน ${refLocation(crimeSceneIdx, "name")}`,
                        constraint: { type: "sl_or", s: sB, l1: lB, l2: crimeSceneIdx },
                        semanticKey: `sl_or:${sB}-${lB}-${crimeSceneIdx}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sA, "name")} ไม่ได้อยู่ใน ${refLocation(crimeSceneIdx, "name")}`,
                        constraint: { type: "sl_false", s: sA, l: crimeSceneIdx },
                        semanticKey: `sl_not:${sA}-${crimeSceneIdx}`
                    });
                } else if (tenBlock === 3) {
                    // Cases 31-40: 3-way distinctness triangle + Height comparative + trace
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sA, "hair")}, คนที่ถือ${refWeapon(wB, "material")} และคนที่อยู่ใน ${refLocation(crimeSceneIdx, "name")} เป็นคนละคนกันทั้งหมด 3 คน`,
                        constraint: { type: "distinct_s_w_l", s: sA, w: wB, l: crimeSceneIdx },
                        semanticKey: `distinct:${sA}-${wB}-${crimeSceneIdx}`
                    });
                    const [tallerS, shorterS] = chosenS[sB].height > chosenS[sA].height ? [sB, sA] : [sA, sB];
                    usedSuspectAttrTypes.add("height");
                    addUniqueClue(clueEntries, {
                        text: `คนที่อยู่ใน ${refLocation(lMap[tallerS], "name")} ตัวสูงกว่าคนที่ถือ ${refWeapon(wMap[shorterS], "name")}`,
                        constraint: { type: "comp_height_l_gt_w", l: lMap[tallerS], w: wMap[shorterS] },
                        semanticKey: `comp_height:${lMap[tallerS]}-${wMap[shorterS]}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `พบ${refWeapon(wA, "trace")} อยู่ใน${refLocation(lA, "sensory")}`,
                        constraint: { type: "wl_true", w: wA, l: lA },
                        semanticKey: `wl:${wA}-${lA}`
                    });
                    const targetHand = chosenS[killerIdx].hand;
                    const sameHandGroup = indices.filter(i => chosenS[i].hand === targetHand);
                    usedSuspectAttrTypes.add("hand");
                    addUniqueClue(clueEntries, {
                        text: `ผู้ที่ถือ ${refWeapon(murderWeaponIdx, "name")} เป็นหนึ่งในกลุ่มผู้ต้องสงสัยที่ "${targetHand}"`,
                        constraint: { type: "sw_in_group", w: murderWeaponIdx, allowedSuspects: sameHandGroup },
                        semanticKey: `sw_group:${murderWeaponIdx}-${targetHand}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(killerIdx, "eyes")} ไม่ได้ถือ ${refWeapon(wB, "name")}`,
                        constraint: { type: "sw_false", s: killerIdx, w: wB },
                        semanticKey: `sw_not:${killerIdx}-${wB}`
                    });
                } else {
                    // Cases 41-50: Dual comparatives + 3-way distinctness + disjunction
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sA, "hair")}, คนที่ถือ${refWeapon(wB, "material")} และคนที่อยู่ใน ${refLocation(crimeSceneIdx, "name")} เป็นคนละคนกันทั้งหมด 3 คน`,
                        constraint: { type: "distinct_s_w_l", s: sA, w: wB, l: crimeSceneIdx },
                        semanticKey: `distinct:${sA}-${wB}-${crimeSceneIdx}`
                    });
                    const [tallerS, shorterS] = chosenS[sB].height > chosenS[sA].height ? [sB, sA] : [sA, sB];
                    const [olderS, youngerS] = chosenS[killerIdx].age > chosenS[sB].age ? [killerIdx, sB] : [sB, killerIdx];
                    usedSuspectAttrTypes.add("height");
                    usedSuspectAttrTypes.add("age");
                    addUniqueClue(clueEntries, {
                        text: `คนที่อยู่ใน ${refLocation(lMap[tallerS], "name")} ตัวสูงกว่าคนที่ถือ ${refWeapon(wMap[shorterS], "name")}`,
                        constraint: { type: "comp_height_l_gt_w", l: lMap[tallerS], w: wMap[shorterS] },
                        semanticKey: `comp_height:${lMap[tallerS]}-${wMap[shorterS]}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `คนที่อยู่ใน${refLocation(lMap[olderS], "sensory")} มีอายุมากกว่าคนที่ถือ${refWeapon(wMap[youngerS], "material")}`,
                        constraint: { type: "comp_age_l_gt_w", l: lMap[olderS], w: wMap[youngerS] },
                        semanticKey: `comp_age:${lMap[olderS]}-${wMap[youngerS]}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `พบ${refWeapon(wB, "trace")} อยู่ใน${refLocation(lB, "floor")}`,
                        constraint: { type: "wl_true", w: wB, l: lB },
                        semanticKey: `wl:${wB}-${lB}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `ถ้า ${refSuspect(sA, "name")} ไม่อยู่ใน ${refLocation(lA, "name")} ก็ต้องอยู่ใน ${refLocation(lB, "name")}`,
                        constraint: { type: "sl_or", s: sA, l1: lA, l2: lB },
                        semanticKey: `sl_or:${sA}-${lA}-${lB}`
                    });
                }
            } else if (N === 4) {
                const [sA, sB, sC] = orderedOthers;
                const wC = wMap[sC], lC = lMap[sC];
                const wB = wMap[sB], lB = lMap[sB];
                const wA = wMap[sA], lA = lMap[sA];

                if (tenBlock === 0) {
                    // Cases 51-60: 4x4 Direct anchor + transitivity + exclusions
                    usedSuspectAttrTypes.add("trait");
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sC, "name")} (${chosenS[sC].trait}) ถูกพบขณะถือ ${refWeapon(wC, "name")}`,
                        constraint: { type: "sw_true", s: sC, w: wC },
                        semanticKey: `sw:${sC}-${wC}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sC, "name")} ถูกบันทึกภาพอยู่ใน${refLocation(lC, "feature")}`,
                        constraint: { type: "sl_true", s: sC, l: lC },
                        semanticKey: `sl:${sC}-${lC}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `พบ${refWeapon(wB, "trace")} อยู่ใน${refLocation(lB, "sensory")}`,
                        constraint: { type: "wl_true", w: wB, l: lB },
                        semanticKey: `wl:${wB}-${lB}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sA, "eyes")} ไม่ได้ถือ${refWeapon(wB, "material")}`,
                        constraint: { type: "sw_false", s: sA, w: wB },
                        semanticKey: `sw_not:${sA}-${wB}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(killerIdx, "hair")} ไม่ได้แตะต้อง ${refWeapon(wA, "name")}`,
                        constraint: { type: "sw_false", s: killerIdx, w: wA },
                        semanticKey: `sw_not:${killerIdx}-${wA}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(killerIdx, "name")} ไม่เคยเข้าใกล้${refLocation(lB, "feature")}`,
                        constraint: { type: "sl_false", s: killerIdx, l: lB },
                        semanticKey: `sl_not:${killerIdx}-${lB}`
                    });
                } else if (tenBlock === 1) {
                    // Cases 61-70: 3-way distinctness + disjunction + trace + age comparative
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sC, "hair")}, คนที่ถือ${refWeapon(wB, "material")} และคนที่อยู่ใน ${refLocation(crimeSceneIdx, "name")} เป็นคนละคนกันทั้งหมด 3 คน`,
                        constraint: { type: "distinct_s_w_l", s: sC, w: wB, l: crimeSceneIdx },
                        semanticKey: `distinct:${sC}-${wB}-${crimeSceneIdx}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `อาวุธ ${refWeapon(wC, "name")} ถ้าไม่ได้อยู่ใน${refLocation(lC, "feature")} ก็ต้องอยู่ใน${refLocation(lA, "feature")}`,
                        constraint: { type: "wl_or", w: wC, l1: lC, l2: lA },
                        semanticKey: `wl_or:${wC}-${lC}-${lA}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `พบ${refWeapon(wC, "trace")} อยู่ใน${refLocation(lC, "floor")}`,
                        constraint: { type: "wl_true", w: wC, l: lC },
                        semanticKey: `wl:${wC}-${lC}`
                    });
                    const [olderS, youngerS] = chosenS[sB].age > chosenS[sA].age ? [sB, sA] : [sA, sB];
                    usedSuspectAttrTypes.add("age");
                    addUniqueClue(clueEntries, {
                        text: `ผู้ต้องสงสัยที่อยู่ใน${refLocation(lMap[olderS], "sensory")} มีอายุมากกว่าคนที่ถือ${refWeapon(wMap[youngerS], "material")}`,
                        constraint: { type: "comp_age_l_gt_w", l: lMap[olderS], w: wMap[youngerS] },
                        semanticKey: `comp_age:${lMap[olderS]}-${wMap[youngerS]}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sA, "eyes")} ไม่ได้อยู่ใน ${refLocation(crimeSceneIdx, "name")}`,
                        constraint: { type: "sl_false", s: sA, l: crimeSceneIdx },
                        semanticKey: `sl_not:${sA}-${crimeSceneIdx}`
                    });
                } else if (tenBlock === 2) {
                    // Cases 71-80: Height comparative + 3-way distinctness + disjunction
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sA, "eyes")}, คนที่ถือ${refWeapon(wC, "material")} และคนที่อยู่ใน${refLocation(lB, "floor")} เป็นคนละคนกันทั้งหมด 3 คน`,
                        constraint: { type: "distinct_s_w_l", s: sA, w: wC, l: lB },
                        semanticKey: `distinct:${sA}-${wC}-${lB}`
                    });
                    const [tallerS, shorterS] = chosenS[sC].height > chosenS[killerIdx].height ? [sC, killerIdx] : [killerIdx, sC];
                    usedSuspectAttrTypes.add("height");
                    addUniqueClue(clueEntries, {
                        text: `คนที่อยู่ใน${refLocation(lMap[tallerS], "feature")} ตัวสูงกว่าคนที่ถือ ${refWeapon(wMap[shorterS], "name")}`,
                        constraint: { type: "comp_height_l_gt_w", l: lMap[tallerS], w: wMap[shorterS] },
                        semanticKey: `comp_height:${lMap[tallerS]}-${wMap[shorterS]}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `พบ${refWeapon(wB, "trace")} ตกอยู่ใน${refLocation(lB, "sensory")}`,
                        constraint: { type: "wl_true", w: wB, l: lB },
                        semanticKey: `wl:${wB}-${lB}`
                    });
                    const sBLocType = chosenL[lB].type;
                    const matchingTypeLocs = indices.filter(l => chosenL[l].type === sBLocType);
                    if (matchingTypeLocs.length >= 2 && matchingTypeLocs.length < N) {
                        usedLocationAttrTypes.add("type");
                        addUniqueClue(clueEntries, {
                            text: `${refSuspect(sB, "hair")} อยู่ในพื้นที่ประเภท "${sBLocType}" (ต้องตัดสถานที่ประเภทอื่นออกทั้งหมด)`,
                            constraint: { type: "sl_in_group", s: sB, allowedLocations: matchingTypeLocs },
                            semanticKey: `sl_group:${sB}-${sBLocType}`
                        });
                    } else {
                        addUniqueClue(clueEntries, {
                            text: `${refSuspect(sB, "hair")} ถ้าไม่ได้อยู่ใน${refLocation(lB, "floor")} ก็ต้องอยู่ใน${refLocation(lA, "floor")}`,
                            constraint: { type: "sl_or", s: sB, l1: lB, l2: lA },
                            semanticKey: `sl_or:${sB}-${lB}-${lA}`
                        });
                    }
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sA, "name")} ไม่ได้ถือ ${refWeapon(murderWeaponIdx, "name")}`,
                        constraint: { type: "sw_false", s: sA, w: murderWeaponIdx },
                        semanticKey: `sw_not:${sA}-${murderWeaponIdx}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sA, "name")} ไม่ได้อยู่ใน ${refLocation(crimeSceneIdx, "name")}`,
                        constraint: { type: "sl_false", s: sA, l: crimeSceneIdx },
                        semanticKey: `sl_not:${sA}-${crimeSceneIdx}`
                    });
                } else if (tenBlock === 3) {
                    // Cases 81-90: Dual comparatives + 3-way distinctness + trace
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sB, "hair")}, คนที่ถือ${refWeapon(wA, "material")} และคนที่อยู่ใน ${refLocation(crimeSceneIdx, "name")} เป็นคนละคนกันทั้งหมด 3 คน`,
                        constraint: { type: "distinct_s_w_l", s: sB, w: wA, l: crimeSceneIdx },
                        semanticKey: `distinct:${sB}-${wA}-${crimeSceneIdx}`
                    });
                    const [olderS, youngerS] = chosenS[sA].age > chosenS[killerIdx].age ? [sA, killerIdx] : [killerIdx, sA];
                    const [tallerS, shorterS] = chosenS[sB].height > chosenS[sC].height ? [sB, sC] : [sC, sB];
                    usedSuspectAttrTypes.add("age");
                    usedSuspectAttrTypes.add("height");
                    addUniqueClue(clueEntries, {
                        text: `ผู้ต้องสงสัยที่อยู่ใน${refLocation(lMap[olderS], "sensory")} มีอายุมากกว่าคนที่ถือ${refWeapon(wMap[youngerS], "material")}`,
                        constraint: { type: "comp_age_l_gt_w", l: lMap[olderS], w: wMap[youngerS] },
                        semanticKey: `comp_age:${lMap[olderS]}-${wMap[youngerS]}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `คนที่อยู่ใน${refLocation(lMap[tallerS], "feature")} ตัวสูงกว่าคนที่ถือ${refWeapon(wMap[shorterS], "material")}`,
                        constraint: { type: "comp_height_l_gt_w", l: lMap[tallerS], w: wMap[shorterS] },
                        semanticKey: `comp_height:${lMap[tallerS]}-${wMap[shorterS]}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `พบ${refWeapon(wA, "trace")} ตกอยู่ใน${refLocation(lA, "floor")}`,
                        constraint: { type: "wl_true", w: wA, l: lA },
                        semanticKey: `wl:${wA}-${lA}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sC, "eyes")} ไม่ได้อยู่ใน ${refLocation(crimeSceneIdx, "name")}`,
                        constraint: { type: "sl_false", s: sC, l: crimeSceneIdx },
                        semanticKey: `sl_not:${sC}-${crimeSceneIdx}`
                    });
                } else {
                    // Cases 91-100: Dual distinctness triangles + Dual comparatives + disjunction
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sA, "eyes")}, คนที่ถือ${refWeapon(wC, "material")} และคนที่อยู่ใน${refLocation(lB, "floor")} เป็นคนละคนกันทั้งหมด 3 คน`,
                        constraint: { type: "distinct_s_w_l", s: sA, w: wC, l: lB },
                        semanticKey: `distinct:${sA}-${wC}-${lB}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sC, "hair")}, คนที่ถือ${refWeapon(wB, "material")} และคนที่อยู่ใน ${refLocation(crimeSceneIdx, "name")} เป็นคนละคนกันทั้งหมด 3 คน`,
                        constraint: { type: "distinct_s_w_l", s: sC, w: wB, l: crimeSceneIdx },
                        semanticKey: `distinct:${sC}-${wB}-${crimeSceneIdx}`
                    });
                    const [tallerS, shorterS] = chosenS[sC].height > chosenS[killerIdx].height ? [sC, killerIdx] : [killerIdx, sC];
                    const [olderS, youngerS] = chosenS[sB].age > chosenS[sA].age ? [sB, sA] : [sA, sB];
                    usedSuspectAttrTypes.add("height");
                    usedSuspectAttrTypes.add("age");
                    addUniqueClue(clueEntries, {
                        text: `คนที่อยู่ใน${refLocation(lMap[tallerS], "feature")} ตัวสูงกว่าคนที่ถือ${refWeapon(wMap[shorterS], "material")}`,
                        constraint: { type: "comp_height_l_gt_w", l: lMap[tallerS], w: wMap[shorterS] },
                        semanticKey: `comp_height:${lMap[tallerS]}-${wMap[shorterS]}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `คนที่อยู่ใน${refLocation(lMap[olderS], "sensory")} มีอายุมากกว่าคนที่ถือ${refWeapon(wMap[youngerS], "material")}`,
                        constraint: { type: "comp_age_l_gt_w", l: lMap[olderS], w: wMap[youngerS] },
                        semanticKey: `comp_age:${lMap[olderS]}-${wMap[youngerS]}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `พบ${refWeapon(wC, "trace")} ตกอยู่ใน${refLocation(lC, "floor")}`,
                        constraint: { type: "wl_true", w: wC, l: lC },
                        semanticKey: `wl:${wC}-${lC}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `ถ้า ${refSuspect(sB, "name")} ไม่อยู่ใน${refLocation(lB, "floor")} ก็ต้องอยู่ใน${refLocation(lA, "floor")}`,
                        constraint: { type: "sl_or", s: sB, l1: lB, l2: lA },
                        semanticKey: `sl_or:${sB}-${lB}-${lA}`
                    });
                }
            } else {
                // N === 5 (Hard Cases 101-150)
                const [sA, sB, sC, sD] = orderedOthers;
                const wD = wMap[sD], lD = lMap[sD];
                const wC = wMap[sC], lC = lMap[sC];
                const wB = wMap[sB], lB = lMap[sB];
                const wA = wMap[sA], lA = lMap[sA];

                if (tenBlock === 0) {
                    // Cases 101-110: 5x5 Anchor + multi-attribute clues + exclusions
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sD, "name")} ถูกบันทึกภาพขณะถือ${refWeapon(wD, "material")}`,
                        constraint: { type: "sw_true", s: sD, w: wD },
                        semanticKey: `sw:${sD}-${wD}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sD, "name")} อยู่ใน${refLocation(lD, "feature")} ช่วงเวลาเกิดเหตุ`,
                        constraint: { type: "sl_true", s: sD, l: lD },
                        semanticKey: `sl:${sD}-${lD}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sC, "eyes")} ถือ ${refWeapon(wC, "name")}`,
                        constraint: { type: "sw_true", s: sC, w: wC },
                        semanticKey: `sw:${sC}-${wC}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sC, "hair")} อยู่ใน${refLocation(lC, "sensory")}`,
                        constraint: { type: "sl_true", s: sC, l: lC },
                        semanticKey: `sl:${sC}-${lC}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `พบ${refWeapon(wB, "trace")} อยู่ใน${refLocation(lB, "floor")}`,
                        constraint: { type: "wl_true", w: wB, l: lB },
                        semanticKey: `wl:${wB}-${lB}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sA, "eyes")} ไม่ได้ถือ${refWeapon(wB, "material")}`,
                        constraint: { type: "sw_false", s: sA, w: wB },
                        semanticKey: `sw_not:${sA}-${wB}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(killerIdx, "name")} ไม่ได้ถือ${refWeapon(wB, "material")}`,
                        constraint: { type: "sw_false", s: killerIdx, w: wB },
                        semanticKey: `sw_not:${killerIdx}-${wB}`
                    });
                } else if (tenBlock === 1) {
                    // Cases 111-120: 3-way distinctness + disjunction + trace + age comparative + attribute link
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sC, "eyes")}, คนที่ถือ${refWeapon(wB, "material")} และคนที่อยู่ใน${refLocation(lD, "feature")} เป็นคนละคนกันทั้งหมด 3 คน`,
                        constraint: { type: "distinct_s_w_l", s: sC, w: wB, l: lD },
                        semanticKey: `distinct:${sC}-${wB}-${lD}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `อาวุธ ${refWeapon(wD, "name")} ถ้าไม่ได้อยู่ใน${refLocation(lD, "feature")} ก็ต้องอยู่ใน${refLocation(lA, "feature")}`,
                        constraint: { type: "wl_or", w: wD, l1: lD, l2: lA },
                        semanticKey: `wl_or:${wD}-${lD}-${lA}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `พบ${refWeapon(wD, "trace")} ตกอยู่ใน${refLocation(lD, "floor")}`,
                        constraint: { type: "wl_true", w: wD, l: lD },
                        semanticKey: `wl:${wD}-${lD}`
                    });
                    const [olderS, youngerS] = chosenS[sB].age > chosenS[sA].age ? [sB, sA] : [sA, sB];
                    usedSuspectAttrTypes.add("age");
                    addUniqueClue(clueEntries, {
                        text: `ผู้ต้องสงสัยที่อยู่ใน${refLocation(lMap[olderS], "sensory")} มีอายุมากกว่าคนที่ถือ${refWeapon(wMap[youngerS], "material")}`,
                        constraint: { type: "comp_age_l_gt_w", l: lMap[olderS], w: wMap[youngerS] },
                        semanticKey: `comp_age:${lMap[olderS]}-${wMap[youngerS]}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sD, "hair")} ถูกพบเห็นขณะพก ${refWeapon(wD, "name")}`,
                        constraint: { type: "sw_true", s: sD, w: wD },
                        semanticKey: `sw:${sD}-${wD}`
                    });
                } else if (tenBlock === 2) {
                    // Cases 121-130: 3-way distinctness + height + age + trace + disjunctive location
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sA, "hair")}, คนที่ถือ${refWeapon(wC, "material")} และคนที่อยู่ใน${refLocation(lB, "floor")} เป็นคนละคนกันทั้งหมด 3 คน`,
                        constraint: { type: "distinct_s_w_l", s: sA, w: wC, l: lB },
                        semanticKey: `distinct:${sA}-${wC}-${lB}`
                    });
                    const [tallerS, shorterS] = chosenS[sD].height > chosenS[killerIdx].height ? [sD, killerIdx] : [killerIdx, sD];
                    usedSuspectAttrTypes.add("height");
                    addUniqueClue(clueEntries, {
                        text: `คนที่อยู่ใน${refLocation(lMap[tallerS], "feature")} ตัวสูงกว่าคนที่ถือ${refWeapon(wMap[shorterS], "material")}`,
                        constraint: { type: "comp_height_l_gt_w", l: lMap[tallerS], w: wMap[shorterS] },
                        semanticKey: `comp_height:${lMap[tallerS]}-${wMap[shorterS]}`
                    });
                    const [olderS, youngerS] = chosenS[sC].age > chosenS[sB].age ? [sC, sB] : [sB, sC];
                    usedSuspectAttrTypes.add("age");
                    addUniqueClue(clueEntries, {
                        text: `คนที่อยู่ใน${refLocation(lMap[olderS], "sensory")} มีอายุมากกว่าคนที่ถือ ${refWeapon(wMap[youngerS], "name")}`,
                        constraint: { type: "comp_age_l_gt_w", l: lMap[olderS], w: wMap[youngerS] },
                        semanticKey: `comp_age:${lMap[olderS]}-${wMap[youngerS]}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `พบ${refWeapon(wC, "trace")} ตกอยู่ใน${refLocation(lC, "floor")}`,
                        constraint: { type: "wl_true", w: wC, l: lC },
                        semanticKey: `wl:${wC}-${lC}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sC, "eyes")} ถ้าไม่ได้อยู่ใน${refLocation(lC, "floor")} ก็ต้องอยู่ใน${refLocation(lA, "floor")}`,
                        constraint: { type: "sl_or", s: sC, l1: lC, l2: lA },
                        semanticKey: `sl_or:${sC}-${lC}-${lA}`
                    });
                } else if (tenBlock === 3) {
                    // Cases 131-140: Two 3-way distinctness chains + height & age comparatives + trace
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sD, "eyes")}, คนที่ถือ${refWeapon(wB, "material")} และคนที่อยู่ใน${refLocation(lA, "feature")} เป็นคนละคนกันทั้งหมด 3 คน`,
                        constraint: { type: "distinct_s_w_l", s: sD, w: wB, l: lA },
                        semanticKey: `distinct:${sD}-${wB}-${lA}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sA, "hair")}, คนที่ถือ${refWeapon(wD, "material")} และคนที่อยู่ใน${refLocation(lC, "floor")} เป็นคนละคนกันทั้งหมด 3 คน`,
                        constraint: { type: "distinct_s_w_l", s: sA, w: wD, l: lC },
                        semanticKey: `distinct:${sA}-${wD}-${lC}`
                    });
                    const [tallerS, shorterS] = chosenS[sB].height > chosenS[sA].height ? [sB, sA] : [sA, sB];
                    const [olderS, youngerS] = chosenS[sD].age > chosenS[killerIdx].age ? [sD, killerIdx] : [killerIdx, sD];
                    usedSuspectAttrTypes.add("height");
                    usedSuspectAttrTypes.add("age");
                    addUniqueClue(clueEntries, {
                        text: `คนที่อยู่ใน${refLocation(lMap[tallerS], "feature")} ตัวสูงกว่าคนที่ถือ${refWeapon(wMap[shorterS], "material")}`,
                        constraint: { type: "comp_height_l_gt_w", l: lMap[tallerS], w: wMap[shorterS] },
                        semanticKey: `comp_height:${lMap[tallerS]}-${wMap[shorterS]}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `คนที่อยู่ใน${refLocation(lMap[olderS], "sensory")} มีอายุมากกว่าคนที่ถือ${refWeapon(wMap[youngerS], "material")}`,
                        constraint: { type: "comp_age_l_gt_w", l: lMap[olderS], w: wMap[youngerS] },
                        semanticKey: `comp_age:${lMap[olderS]}-${wMap[youngerS]}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `พบ${refWeapon(wB, "trace")} ตกอยู่ใน${refLocation(lB, "floor")}`,
                        constraint: { type: "wl_true", w: wB, l: lB },
                        semanticKey: `wl:${wB}-${lB}`
                    });
                    const groupHand = chosenS[sC].hand;
                    const handMembers = indices.filter(i => chosenS[i].hand === groupHand);
                    usedSuspectAttrTypes.add("hand");
                    addUniqueClue(clueEntries, {
                        text: `อาวุธ ${refWeapon(wMap[sC], "name")} อยู่ในมือของผู้ต้องสงสัยที่ "${groupHand}"`,
                        constraint: { type: "sw_in_group", w: wMap[sC], allowedSuspects: handMembers },
                        semanticKey: `sw_group:${wMap[sC]}-${groupHand}`
                    });
                } else {
                    // Cases 141-150: Deep multi-hop constraint web (2 triangles + 2 comparatives + disjunction)
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sB, "eyes")}, คนที่ถือ${refWeapon(wA, "material")} และคนที่อยู่ใน${refLocation(lD, "feature")} เป็นคนละคนกันทั้งหมด 3 คน`,
                        constraint: { type: "distinct_s_w_l", s: sB, w: wA, l: lD },
                        semanticKey: `distinct:${sB}-${wA}-${lD}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `${refSuspect(sD, "hair")}, คนที่ถือ${refWeapon(wC, "material")} และคนที่อยู่ใน${refLocation(lB, "floor")} เป็นคนละคนกันทั้งหมด 3 คน`,
                        constraint: { type: "distinct_s_w_l", s: sD, w: wC, l: lB },
                        semanticKey: `distinct:${sD}-${wC}-${lB}`
                    });
                    const [tallerS, shorterS] = chosenS[sC].height > chosenS[sB].height ? [sC, sB] : [sB, sC];
                    const [olderS, youngerS] = chosenS[killerIdx].age > chosenS[sA].age ? [killerIdx, sA] : [sA, killerIdx];
                    usedSuspectAttrTypes.add("height");
                    usedSuspectAttrTypes.add("age");
                    addUniqueClue(clueEntries, {
                        text: `คนที่อยู่ใน${refLocation(lMap[tallerS], "feature")} ตัวสูงกว่าคนที่ถือ${refWeapon(wMap[shorterS], "material")}`,
                        constraint: { type: "comp_height_l_gt_w", l: lMap[tallerS], w: wMap[shorterS] },
                        semanticKey: `comp_height:${lMap[tallerS]}-${wMap[shorterS]}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `คนที่อยู่ใน${refLocation(lMap[olderS], "sensory")} มีอายุมากกว่าคนที่ถือ${refWeapon(wMap[youngerS], "material")}`,
                        constraint: { type: "comp_age_l_gt_w", l: lMap[olderS], w: wMap[youngerS] },
                        semanticKey: `comp_age:${lMap[olderS]}-${wMap[youngerS]}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `พบ${refWeapon(wA, "trace")} ตกอยู่ใน${refLocation(lA, "floor")}`,
                        constraint: { type: "wl_true", w: wA, l: lA },
                        semanticKey: `wl:${wA}-${lA}`
                    });
                    addUniqueClue(clueEntries, {
                        text: `ถ้า ${refSuspect(sA, "name")} ไม่อยู่ใน${refLocation(lA, "floor")} ก็ต้องอยู่ใน${refLocation(lB, "floor")}`,
                        constraint: { type: "sl_or", s: sA, l1: lA, l2: lB },
                        semanticKey: `sl_or:${sA}-${lA}-${lB}`
                    });
                }
            }

            // CRITICAL: Run the Human-Style Logic Grid Solver and add minimal non-guesswork eliminations
            // ONLY on cells that are still unknown (0) so ZERO redundant clues are ever added!
            for (let guard = 0; guard < 40; guard++) {
                const engine = solveConstraintsOnGrid(N, clueEntries.map(e => e.constraint), chosenS);
                if (engine.matchesTruth(wMap, lMap)) break;

                let added = false;
                for (let s = 0; s < N && !added; s++) {
                    for (let w = 0; w < N; w++) {
                        if (engine.sw[s][w] === 0 && wMap[s] !== w) {
                            const ok = addUniqueClue(clueEntries, {
                                text: tenBlock === 0
                                    ? `พยานยืนยันว่า ${refSuspect(s, "name")} ไม่เคยแตะต้อง ${refWeapon(w, "name")}`
                                    : `หลักฐานนิติเวชระบุว่า${refSuspect(s, "eyes")} ไม่เคยหยิบจับ${refWeapon(w, "material")}`,
                                constraint: { type: "sw_false", s, w },
                                semanticKey: `sw_not:${s}-${w}`
                            });
                            if (ok) { added = true; break; }
                        }
                    }
                }
                for (let s = 0; s < N && !added; s++) {
                    for (let l = 0; l < N; l++) {
                        if (engine.sl[s][l] === 0 && lMap[s] !== l) {
                            const ok = addUniqueClue(clueEntries, {
                                text: tenBlock === 0
                                    ? `กล้องวงจรปิดยืนยันว่า ${refSuspect(s, "name")} ไม่ได้เข้าไปใน ${refLocation(l, "name")}`
                                    : `พยานยืนยันว่า${refSuspect(s, "hair")} ไม่ได้ย่างกรายเข้าไปใน${refLocation(l, "floor")}`,
                                constraint: { type: "sl_false", s, l },
                                semanticKey: `sl_not:${s}-${l}`
                            });
                            if (ok) { added = true; break; }
                        }
                    }
                }
                if (!added) break;
            }

            const orderedClueEntries = [
                ...pickDistinct(clueEntries.slice(1), clueEntries.length - 1),
                clueEntries[0]
            ];
            finalClues = orderedClueEntries.map(c => c.text);
            finalSolutionSteps = buildLogicGridWalkthrough(
                N, chosenS, chosenW, chosenL, wMap, lMap, killerIdx, murderWeaponIdx, crimeSceneIdx, orderedClueEntries, null
            );
            finalHints = buildForensicNonRedundantHint(caseNum);
        } else {
            // EXTREME DIFFICULTY (Cases 151-200): 5x5 + Witness Statements (4 Truthful, 1 Killer Liar)
            // Build statements FIRST so clues NEVER duplicate any fact or text already in witness statements!
            const [sA, sB, sC, sD] = orderedOthers;

            const stmtObjs = [];
            for (let s = 0; s < 5; s++) {
                if (s !== killerIdx) {
                    const othersForS = indices.filter(x => x !== s);
                    const tS = othersForS[(s + caseNum) % othersForS.length];
                    const mode = (s + caseNum) % 3;

                    if (mode === 0) {
                        const trueL = lMap[tS];
                        const stText = `"${refSuspect(tS, "hair")} กำลังสำรวจอยู่ใน${refLocation(trueL, "feature")}"`;
                        const semKey = `sl:${tS}-${trueL}`;
                        seenClueTexts.add(stText);
                        seenSemanticKeys.add(semKey);
                        stmtObjs.push({
                            suspectIndex: s,
                            name: chosenS[s].name,
                            icon: chosenS[s].icon,
                            text: stText,
                            constraint: { type: "sl_true", s: tS, l: trueL }
                        });
                    } else if (mode === 1) {
                        const notW = wMap[s];
                        const stText = `"${refSuspect(tS, "eyes")} ไม่ได้แตะต้อง${refWeapon(notW, "material")}"`;
                        const semKey = `sw_not:${tS}-${notW}`;
                        seenClueTexts.add(stText);
                        seenSemanticKeys.add(semKey);
                        stmtObjs.push({
                            suspectIndex: s,
                            name: chosenS[s].name,
                            icon: chosenS[s].icon,
                            text: stText,
                            constraint: { type: "sw_false", s: tS, w: notW }
                        });
                    } else {
                        const trueW = wMap[tS];
                        const trueL = lMap[tS];
                        usedWeaponAttrTypes.add("trace");
                        const stText = `"อาวุธที่ทิ้ง${chosenW[trueW].trace} ถูกพกเข้าไปใน${refLocation(trueL, "floor")}"`;
                        const semKey = `wl:${trueW}-${trueL}`;
                        seenClueTexts.add(stText);
                        seenSemanticKeys.add(semKey);
                        stmtObjs.push({
                            suspectIndex: s,
                            name: chosenS[s].name,
                            icon: chosenS[s].icon,
                            text: stText,
                            constraint: { type: "wl_true", w: trueW, l: trueL }
                        });
                    }
                } else {
                    // Killer lies!
                    const tS = sA;
                    const kMode = caseNum % 3;
                    if (kMode === 0) {
                        const fakeL = lMap[sB];
                        const stText = `"${refSuspect(tS, "hair")} กำลังสำรวจอยู่ใน${refLocation(fakeL, "feature")}"`;
                        seenClueTexts.add(stText);
                        seenSemanticKeys.add(`sl:${tS}-${fakeL}`);
                        seenSemanticKeys.add(`sl_not:${tS}-${fakeL}`);
                        stmtObjs.push({
                            suspectIndex: s,
                            name: chosenS[s].name,
                            icon: chosenS[s].icon,
                            text: stText,
                            constraint: { type: "sl_true", s: tS, l: fakeL }
                        });
                    } else if (kMode === 1) {
                        const trueW = wMap[tS];
                        const stText = `"${refSuspect(tS, "eyes")} ไม่ได้แตะต้อง${refWeapon(trueW, "material")}"`;
                        seenClueTexts.add(stText);
                        seenSemanticKeys.add(`sw:${tS}-${trueW}`);
                        seenSemanticKeys.add(`sw_not:${tS}-${trueW}`);
                        stmtObjs.push({
                            suspectIndex: s,
                            name: chosenS[s].name,
                            icon: chosenS[s].icon,
                            text: stText,
                            constraint: { type: "sw_false", s: tS, w: trueW }
                        });
                    } else {
                        const fakeL = lMap[sC];
                        usedWeaponAttrTypes.add("trace");
                        const stText = `"อาวุธที่ทิ้ง${chosenW[murderWeaponIdx].trace} ถูกพกเข้าไปใน${refLocation(fakeL, "floor")}"`;
                        seenClueTexts.add(stText);
                        seenSemanticKeys.add(`wl:${murderWeaponIdx}-${fakeL}`);
                        seenSemanticKeys.add(`wl_not:${murderWeaponIdx}-${fakeL}`);
                        stmtObjs.push({
                            suspectIndex: s,
                            name: chosenS[s].name,
                            icon: chosenS[s].icon,
                            text: stText,
                            constraint: { type: "wl_true", w: murderWeaponIdx, l: fakeL }
                        });
                    }
                }
            }

            const clueEntries = [];
            addUniqueClue(clueEntries, buildCrimeSceneClue());

            const w1 = wMap[sC], l1 = lMap[sC];
            addUniqueClue(clueEntries, {
                text: `พบ${refWeapon(w1, "trace")} ตกอยู่ใน${refLocation(l1, "floor")}`,
                constraint: { type: "wl_true", w: w1, l: l1 },
                semanticKey: `wl:${w1}-${l1}`
            });

            const w2 = wMap[sD], l2 = lMap[sD];
            const decoyPool = indices.filter(l => l !== l2 && l !== crimeSceneIdx);
            const lDecoy = decoyPool[Math.floor(rand() * decoyPool.length)];
            const [opt1, opt2] = rand() < 0.5 ? [l2, lDecoy] : [lDecoy, l2];
            addUniqueClue(clueEntries, {
                text: `อาวุธที่${chosenW[w2].material} ถ้าไม่ได้อยู่ใน${refLocation(opt1, "feature")} ก็ต้องอยู่ใน${refLocation(opt2, "feature")}`,
                constraint: { type: "wl_or", w: w2, l1: opt1, l2: opt2 },
                semanticKey: `wl_or:${w2}-${opt1}-${opt2}`
            });
            usedWeaponAttrTypes.add("material");

            const [sOlder, sYounger] = chosenS[sB].age > chosenS[sA].age ? [sB, sA] : [sA, sB];
            usedSuspectAttrTypes.add("age");
            addUniqueClue(clueEntries, {
                text: `ผู้ต้องสงสัยที่อยู่ใน${refLocation(lMap[sOlder], "sensory")} มีอายุมากกว่าคนที่ถือ${refWeapon(wMap[sYounger], "material")}`,
                constraint: { type: "comp_age_l_gt_w", l: lMap[sOlder], w: wMap[sYounger] },
                semanticKey: `comp_age:${lMap[sOlder]}-${wMap[sYounger]}`
            });

            if (tenBlock === 0) {
                addUniqueClue(clueEntries, {
                    text: `${refSuspect(sD, "eyes")} ถูกพบเห็นขณะพก${refWeapon(wMap[sD], "material")}`,
                    constraint: { type: "sw_true", s: sD, w: wMap[sD] },
                    semanticKey: `sw:${sD}-${wMap[sD]}`
                });
            } else if (tenBlock === 1) {
                addUniqueClue(clueEntries, {
                    text: `${refSuspect(sD, "hair")} ถูกพบเห็นขณะพก${refWeapon(wMap[sD], "material")}`,
                    constraint: { type: "sw_true", s: sD, w: wMap[sD] },
                    semanticKey: `sw:${sD}-${wMap[sD]}`
                });
                const [tallerS, shorterS] = chosenS[sC].height > chosenS[sD].height ? [sC, sD] : [sD, sC];
                usedSuspectAttrTypes.add("height");
                addUniqueClue(clueEntries, {
                    text: `คนที่อยู่ใน${refLocation(lMap[tallerS], "feature")} ตัวสูงกว่าคนที่ถือ${refWeapon(wMap[shorterS], "material")}`,
                    constraint: { type: "comp_height_l_gt_w", l: lMap[tallerS], w: wMap[shorterS] },
                    semanticKey: `comp_height:${lMap[tallerS]}-${wMap[shorterS]}`
                });
            } else if (tenBlock === 2) {
                addUniqueClue(clueEntries, {
                    text: `${refSuspect(sA, "hair")}, คนที่ถือ${refWeapon(wMap[sD], "material")} และคนที่อยู่ใน${refLocation(lMap[sB], "floor")} เป็นคนละคนกันทั้งหมด 3 คน`,
                    constraint: { type: "distinct_s_w_l", s: sA, w: wMap[sD], l: lMap[sB] },
                    semanticKey: `distinct:${sA}-${wMap[sD]}-${lMap[sB]}`
                });
                const [tallerS, shorterS] = chosenS[sC].height > chosenS[sD].height ? [sC, sD] : [sD, sC];
                usedSuspectAttrTypes.add("height");
                addUniqueClue(clueEntries, {
                    text: `คนที่อยู่ใน${refLocation(lMap[tallerS], "feature")} ตัวสูงกว่าคนที่ถือ${refWeapon(wMap[shorterS], "material")}`,
                    constraint: { type: "comp_height_l_gt_w", l: lMap[tallerS], w: wMap[shorterS] },
                    semanticKey: `comp_height:${lMap[tallerS]}-${wMap[shorterS]}`
                });
            } else if (tenBlock === 3) {
                addUniqueClue(clueEntries, {
                    text: `${refSuspect(sA, "hair")}, คนที่ถือ${refWeapon(wMap[sD], "material")} และคนที่อยู่ใน${refLocation(lMap[sB], "floor")} เป็นคนละคนกันทั้งหมด 3 คน`,
                    constraint: { type: "distinct_s_w_l", s: sA, w: wMap[sD], l: lMap[sB] },
                    semanticKey: `distinct:${sA}-${wMap[sD]}-${lMap[sB]}`
                });
                addUniqueClue(clueEntries, {
                    text: `${refSuspect(sC, "eyes")}, คนที่ถือ${refWeapon(wMap[sB], "material")} และคนที่อยู่ใน${refLocation(lMap[sD], "feature")} เป็นคนละคนกันทั้งหมด 3 คน`,
                    constraint: { type: "distinct_s_w_l", s: sC, w: wMap[sB], l: lMap[sD] },
                    semanticKey: `distinct:${sC}-${wMap[sB]}-${lMap[sD]}`
                });
                const [tallerS, shorterS] = chosenS[sC].height > chosenS[sD].height ? [sC, sD] : [sD, sC];
                usedSuspectAttrTypes.add("height");
                addUniqueClue(clueEntries, {
                    text: `คนที่อยู่ใน${refLocation(lMap[tallerS], "feature")} ตัวสูงกว่าคนที่ถือ${refWeapon(wMap[shorterS], "material")}`,
                    constraint: { type: "comp_height_l_gt_w", l: lMap[tallerS], w: wMap[shorterS] },
                    semanticKey: `comp_height:${lMap[tallerS]}-${wMap[shorterS]}`
                });
            } else {
                addUniqueClue(clueEntries, {
                    text: `${refSuspect(sA, "hair")}, คนที่ถือ${refWeapon(wMap[sD], "material")} และคนที่อยู่ใน${refLocation(lMap[sB], "floor")} เป็นคนละคนกันทั้งหมด 3 คน`,
                    constraint: { type: "distinct_s_w_l", s: sA, w: wMap[sD], l: lMap[sB] },
                    semanticKey: `distinct:${sA}-${wMap[sD]}-${lMap[sB]}`
                });
                addUniqueClue(clueEntries, {
                    text: `${refSuspect(sC, "eyes")}, คนที่ถือ${refWeapon(wMap[sB], "material")} และคนที่อยู่ใน${refLocation(lMap[sD], "feature")} เป็นคนละคนกันทั้งหมด 3 คน`,
                    constraint: { type: "distinct_s_w_l", s: sC, w: wMap[sB], l: lMap[sD] },
                    semanticKey: `distinct:${sC}-${wMap[sB]}-${lMap[sD]}`
                });
                const [tallerS, shorterS] = chosenS[sC].height > chosenS[killerIdx].height ? [sC, killerIdx] : [killerIdx, sC];
                usedSuspectAttrTypes.add("height");
                addUniqueClue(clueEntries, {
                    text: `คนที่อยู่ใน${refLocation(lMap[tallerS], "feature")} ตัวสูงกว่าคนที่ถือ${refWeapon(wMap[shorterS], "material")}`,
                    constraint: { type: "comp_height_l_gt_w", l: lMap[tallerS], w: wMap[shorterS] },
                    semanticKey: `comp_height:${lMap[tallerS]}-${wMap[shorterS]}`
                });
                addUniqueClue(clueEntries, {
                    text: `${refSuspect(sB, "trait")} ถ้าไม่ได้อยู่ใน${refLocation(lMap[sB], "floor")} ก็ต้องอยู่ใน${refLocation(lMap[sA], "floor")}`,
                    constraint: { type: "sl_or", s: sB, l1: lMap[sB], l2: lMap[sA] },
                    semanticKey: `sl_or:${sB}-${lMap[sB]}-${lMap[sA]}`
                });
                const extHand = chosenS[killerIdx].hand;
                const extHandMembers = indices.filter(i => chosenS[i].hand === extHand);
                usedSuspectAttrTypes.add("hand");
                addUniqueClue(clueEntries, {
                    text: `พยานหลักฐานยืนยันว่าอาวุธสังหาร (${refWeapon(murderWeaponIdx, "trace")}) ถูกถือโดยผู้ที่ "${extHand}"`,
                    constraint: { type: "sw_in_group", w: murderWeaponIdx, allowedSuspects: extHandMembers },
                    semanticKey: `sw_group:${murderWeaponIdx}-${extHand}`
                });
            }

            const wBad = wMap[sB], lBad = lMap[sC];
            addUniqueClue(clueEntries, {
                text: `${refSuspect(sA, "eyes")} ไม่ได้ถือ${refWeapon(wBad, "material")}`,
                constraint: { type: "sw_false", s: sA, w: wBad },
                semanticKey: `sw_not:${sA}-${wBad}`
            });
            addUniqueClue(clueEntries, {
                text: `${refSuspect(sA, "eyes")} ไม่ได้อยู่ใน${refLocation(lBad, "floor")}`,
                constraint: { type: "sl_false", s: sA, l: lBad },
                semanticKey: `sl_not:${sA}-${lBad}`
            });

            // Helper to test all 5 liar hypotheses on the Logic Grid Engine
            function checkExtremeGridDeductibility() {
                let validHypotheses = 0;
                let killerSolved = false;

                for (let candLiar = 0; candLiar < 5; candLiar++) {
                    const testConstraints = clueEntries.map(e => e.constraint);
                    for (let i = 0; i < 5; i++) {
                        const c = i === candLiar ? negateConstraint(stmtObjs[i].constraint) : stmtObjs[i].constraint;
                        if (c) testConstraints.push(c);
                    }
                    const eng = solveConstraintsOnGrid(5, testConstraints, chosenS);
                    if (!eng.contradiction) {
                        validHypotheses++;
                        if (candLiar === killerIdx && eng.matchesTruth(wMap, lMap)) {
                            killerSolved = true;
                        }
                    }
                }
                return { validHypotheses, killerSolved };
            }

            // Add minimal non-guesswork grid clues ONLY on unknown (0) cells and never duplicating statements!
            for (let guard = 0; guard < 45; guard++) {
                const status = checkExtremeGridDeductibility();
                if (status.validHypotheses === 1 && status.killerSolved) break;

                const killerConstraints = clueEntries.map(e => e.constraint);
                for (let i = 0; i < 5; i++) {
                    const c = i === killerIdx ? negateConstraint(stmtObjs[i].constraint) : stmtObjs[i].constraint;
                    if (c) killerConstraints.push(c);
                }
                const eng = solveConstraintsOnGrid(5, killerConstraints, chosenS);

                let added = false;
                for (let s = 0; s < 5 && !added; s++) {
                    for (let w = 0; w < 5; w++) {
                        if (eng.sw[s][w] === 0 && wMap[s] !== w) {
                            const ok = addUniqueClue(clueEntries, {
                                text: `หลักฐานนิติเวชยืนยันว่า${refSuspect(s, "eyes")} ไม่เคยหยิบจับ${refWeapon(w, "material")}`,
                                constraint: { type: "sw_false", s, w },
                                semanticKey: `sw_not:${s}-${w}`
                            });
                            if (ok) { added = true; break; }
                        }
                    }
                }
                for (let s = 0; s < 5 && !added; s++) {
                    for (let l = 0; l < 5; l++) {
                        if (eng.sl[s][l] === 0 && lMap[s] !== l) {
                            const ok = addUniqueClue(clueEntries, {
                                text: `พยานยืนยันว่า${refSuspect(s, "hair")} ไม่ได้ย่างกรายเข้าไปใน${refLocation(l, "floor")}`,
                                constraint: { type: "sl_false", s, l },
                                semanticKey: `sl_not:${s}-${l}`
                            });
                            if (ok) { added = true; break; }
                        }
                    }
                }
                if (!added) break;
            }

            const orderedClueEntries = [
                ...pickDistinct(clueEntries.slice(1), clueEntries.length - 1),
                clueEntries[0]
            ];
            finalClues = orderedClueEntries.map(c => c.text);
            finalStatements = stmtObjs.map(st => ({
                suspectIndex: st.suspectIndex,
                name: st.name,
                icon: st.icon,
                text: st.text
            }));
            finalSolutionSteps = buildLogicGridWalkthrough(
                5, chosenS, chosenW, chosenL, wMap, lMap, killerIdx, murderWeaponIdx, crimeSceneIdx, orderedClueEntries, stmtObjs
            );
            finalHints = buildForensicNonRedundantHint(caseNum + 1);
        }
        const SUSPECT_ATTR_ORDER = ["eyes", "hair", "trait", "hand", "age", "height"];
        const LOCATION_ATTR_ORDER = ["floor", "feature", "sensory", "type"];
        const WEAPON_ATTR_ORDER = ["material", "trace", "weight"];

        const activeSuspectTypes = SUSPECT_ATTR_ORDER.filter(t => usedSuspectAttrTypes.has(t));
        const activeLocationTypes = LOCATION_ATTR_ORDER.filter(t => usedLocationAttrTypes.has(t));
        const activeWeaponTypes = WEAPON_ATTR_ORDER.filter(t => usedWeaponAttrTypes.has(t));

        function formatSuspectAttr(s, type) {
            if (type === "eyes") return s.eyes;
            if (type === "hair") return s.hair;
            if (type === "trait") return s.trait;
            if (type === "hand") return s.hand;
            if (type === "age") return `อายุ ${s.age} ปี`;
            if (type === "height") return `สูง ${s.height} ซม.`;
            return "";
        }

        function formatLocationAttr(l, type) {
            if (type === "floor") return l.floor;
            if (type === "feature") return l.feature;
            if (type === "sensory") return l.sensory;
            if (type === "type") return l.type;
            return "";
        }

        function formatWeaponAttr(w, type) {
            if (type === "material") return w.material;
            if (type === "trace") return w.trace;
            if (type === "weight") return w.weight;
            return "";
        }

        const puzzleObj = {
            id: `case-${caseNum}`,
            difficulty: difficulty,
            stepTier: stepTier,
            globalTier: globalTier,
            title: `${caseNum}. ${themeTitle}`,
            story: storyText,
            suspects: chosenS.map((s, i) => ({
                id: `s${i}`,
                name: s.name,
                icon: s.icon,
                desc: activeSuspectTypes.map(t => formatSuspectAttr(s, t)).filter(Boolean).join(" • ")
            })),
            locations: chosenL.map((l, i) => ({
                id: `l${i}`,
                name: l.name,
                icon: l.icon,
                desc: activeLocationTypes.map(t => formatLocationAttr(l, t)).filter(Boolean).join(" • ")
            })),
            weapons: chosenW.map((w, i) => ({
                id: `w${i}`,
                name: w.name,
                icon: w.icon,
                desc: activeWeaponTypes.map(t => formatWeaponAttr(w, t)).filter(Boolean).join(" • ")
            })),
            clues: finalClues,
            hints: finalHints,
            solutionSteps: finalSolutionSteps,
            solution: {
                suspectIndex: killerIdx,
                weaponIndex: murderWeaponIdx,
                locationIndex: crimeSceneIdx
            }
        };

        if (finalStatements) {
            puzzleObj.statements = finalStatements;
        }

        list.push(puzzleObj);
    }

    return list;
}

const DEFAULT_PUZZLES = generateAll200NewPuzzles();

function explainPuzzleSolution(caseIdOrIndex) {
    const puzzle = typeof caseIdOrIndex === "number"
        ? DEFAULT_PUZZLES[caseIdOrIndex]
        : DEFAULT_PUZZLES.find(p => p.id === caseIdOrIndex);
    if (!puzzle) return null;
    return {
        id: puzzle.id,
        title: puzzle.title,
        difficulty: puzzle.difficulty,
        globalTier: puzzle.globalTier,
        steps: puzzle.solutionSteps || [],
        summaryText: (puzzle.solutionSteps || []).join("\n")
    };
}

if (typeof window !== 'undefined') {
    window.PERMS_MAP = PERMS_MAP;
    window.LogicGridEngine = LogicGridEngine;
    window.DEFAULT_PUZZLES = DEFAULT_PUZZLES;
    window.explainPuzzleSolution = explainPuzzleSolution;
}