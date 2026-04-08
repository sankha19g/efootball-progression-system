// eFootball Progression System Logic | Elite Manager Engine 1.0 (X. Alonso 89)

// Fallback data in case of fetch failure (Now only Ronaldo)
const defaultPlayers = [
    {
        "id": "cristiano_ronaldo",
        "name": "C. Ronaldo",
        "meta": "Portugal • Centre Forward • Goal Poacher",
        "level": 31,
        "maxPoints": 60,
        "baseStats": {
            "off_awareness": 81, "ball_control": 78, "dribbling": 76, "tight_possession": 76,
            "low_pass": 66, "lofted_pass": 68, "finishing": 82, "heading": 88, 
            "set_piece": 78, "curl": 75, "speed": 80, "acceleration": 76,
            "kicking_power": 88, "jump": 89, "physical_contact": 80, "balance": 75, "stamina": 74,
            "def_awareness": 40, "def_engagement": 41, "tackling": 40, "aggression": 42,
            "gk_awareness": 40, "gk_catching": 40, "gk_parrying": 40, "gk_reflexes": 40, "gk_reach": 40
        },
        "boosters": ["off_awareness", "finishing", "heading", "jump"],
        "maxBuild": { "SHT": 8, "PAS": 0, "DRI": 4, "DEX": 12, "LBS": 8, "AER": 4, "DEF": 0 }
    },
    {
        "id": "michael_owen",
        "name": "Michael Owen",
        "meta": "England • Madrid Chamartin B • Centre Forward",
        "level": 32,
        "maxPoints": 62,
        "baseStats": {
            "off_awareness": 78, "ball_control": 79, "dribbling": 81, "tight_possession": 78,
            "low_pass": 67, "lofted_pass": 63, "finishing": 81, "heading": 72, 
            "set_piece": 58, "curl": 68, "speed": 81, "acceleration": 83,
            "kicking_power": 80, "jump": 72, "physical_contact": 67, "balance": 78, "stamina": 72,
            "def_awareness": 49, "def_engagement": 49, "tackling": 48, "aggression": 50,
            "gk_awareness": 40, "gk_catching": 40, "gk_parrying": 40, "gk_reflexes": 40, "gk_reach": 40
        },
        "boosters": ["off_awareness", "finishing", "speed", "acceleration"],
        "maxBuild": { "SHT": 8, "PAS": 0, "DRI": 4, "DEX": 13, "LBS": 9, "AER": 0, "DEF": 0 }
    }
];

let players = [];
let currentPlayer = null;
let baseStats = {};
let playerLevel = 31;
let maxPoints = 60;
let managerProf = 70; 
let spentPoints = 0;
let progression = { SHT: 0, PAS: 0, DRI: 0, DEX: 0, LBS: 0, AER: 0, DEF: 0 };
let boosts = { booster1: false, booster2: false, managerBooster: false };

const statDisplayCategories = [
    { id: 'attacking', label: 'Attacking', stats: ['off_awareness', 'ball_control', 'dribbling', 'tight_possession', 'low_pass', 'lofted_pass', 'finishing', 'heading', 'set_piece', 'curl'] },
    { id: 'defending', label: 'Defending', stats: ['def_awareness', 'def_engagement', 'tackling', 'aggression', 'gk_awareness', 'gk_catching', 'gk_parrying', 'gk_reflexes', 'gk_reach'] },
    { id: 'athleticism', label: 'Athleticism', stats: ['speed', 'acceleration', 'kicking_power', 'jump', 'physical_contact', 'balance', 'stamina'] }
];

const progTiers = [
    { id: 'SHT', label: 'Shooting', stats: ['finishing', 'set_piece', 'curl'] },
    { id: 'PAS', label: 'Passing', stats: ['low_pass', 'lofted_pass'] },
    { id: 'DRI', label: 'Dribbling', stats: ['ball_control', 'dribbling', 'tight_possession'] },
    { id: 'DEX', label: 'Dexterity', stats: ['off_awareness', 'acceleration', 'balance'] },
    { id: 'LBS', label: 'Lower Body', stats: ['speed', 'kicking_power', 'stamina'] },
    { id: 'AER', label: 'Aerial Strength', stats: ['heading', 'jump', 'physical_contact'] },
    { id: 'DEF', label: 'Defending', stats: ['def_awareness', 'def_engagement', 'tackling', 'aggression'] }
];

const statToProgTier = {};
progTiers.forEach(t => t.stats.forEach(s => statToProgTier[s] = t.id));

const coefficients = {
    off_awareness: 210, finishing: 358, ball_control: 123, acceleration: 123, kicking_power: 123,
    balance: 123, speed: 99, physical_contact: 86, jump: 86, dribbling: 62, heading: 62,
    tight_possession: 37, low_pass: 37, stamina: 37, lofted_pass: 12, def_engagement: 12,
    tackling: 12, aggression: 12, set_piece: 12, curl: 12, def_awareness: 0
};

// Official Algorithm: Subtotal-Tiered Bonus + Booster Synergy (+1 for Dotted Stats)
function getManagerBonus(val, prof, hasBooster = false) {
    if (prof <= 70) return 0;
    let bonus = 0;
    if (prof >= 88) {
        if (val >= 84) bonus = 3;
        else if (val >= 70) bonus = 2;
        else bonus = 1;
    } else {
        if (val >= 84) bonus = 2;
        else bonus = 1;
    }
    if (hasBooster) bonus += 1;
    return bonus;
}

function getStatValue(key, prog) {
    if (!currentPlayer) return 40;
    const base = baseStats[key] ?? 40;
    const progTierId = statToProgTier[key];
    const progBonus = (progTierId ? (prog[progTierId] || 0) : 0);
    const subtotal = base + progBonus;

    const isPlayerBoosted = (currentPlayer.boosters || []).includes(key) && (boosts.booster1 || boosts.booster2);
    const isManagerBoosted = boosts.managerBooster && (key === 'def_engagement' || key === 'lofted_pass');
    const hasAnyBooster = isPlayerBoosted || isManagerBoosted;

    const mBonus = getManagerBonus(subtotal, managerProf, hasAnyBooster);
    let finalVal = subtotal + mBonus;

    if (boosts.booster1 && (currentPlayer.boosters || []).includes(key)) finalVal += 2;
    if (boosts.booster2 && (currentPlayer.boosters || []).includes(key)) finalVal += 1;
    if (isManagerBoosted) finalVal += 1;

    return finalVal;
}

function getCost(current) {
    if (current < 4) return 1;
    if (current < 8) return 2;
    if (current < 12) return 3;
    if (current < 16) return 4;
    return 6;
}

function calculateRating(tempProg = null) {
    const prog = tempProg || progression;
    let weightedSum = 0;
    let totalWeights = 0;

    Object.keys(coefficients).forEach(key => {
        const val = getStatValue(key, prog);
        const weight = coefficients[key] || 0;
        weightedSum += val * weight;
        totalWeights += weight;
    });

    const weightedAvg = weightedSum / totalWeights;
    const POSITION_OFFSET = 9.8; 
    return weightedAvg + POSITION_OFFSET;
}

function render() {
    if (!currentPlayer) return;
    const ovr = Math.round(calculateRating());

    document.getElementById('ovr').innerText = ovr;
    document.getElementById('points').innerText = maxPoints - spentPoints;
    document.getElementById('level-val').innerText = playerLevel;
    document.getElementById('manager-val').innerText = managerProf;

    ['booster1', 'booster2', 'managerBooster'].forEach(type => {
        const btn = document.getElementById(`btn-${type}`);
        if (btn) (boosts[type] ? btn.classList.add('active') : btn.classList.remove('active'));
    });

    statDisplayCategories.forEach(cat => {
        const container = document.getElementById(`stats-${cat.id}`);
        if (!container) return;
        container.innerHTML = cat.stats.map(key => {
            const val = getStatValue(key, progression);
            const tierCls = val >= 90 ? 'blue' : val >= 80 ? 'green' : val >= 70 ? 'yellow' : 'red';
            const base = baseStats[key] || 40;
            const diff = val - base;
            const isPB = (currentPlayer.boosters || []).includes(key) && (boosts.booster1 || boosts.booster2);
            const isMB = boosts.managerBooster && (key === 'def_engagement' || key === 'lofted_pass');
            const hasDot = isPB || isMB;
            const displayName = key.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

            return `
                <div class="stat-row ${tierCls}">
                    <span class="name">${hasDot ? '<span class="dot" style="color:var(--accent); margin-right:4px;">•</span>' : ''}${displayName}</span>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        ${diff > 0 ? `<span style="font-size: 10px; font-weight: 800; color: #555;">+${diff}</span>` : ''}
                        <span class="val">${val}</span>
                    </div>
                </div>
            `;
        }).join('');
    });

    const progContainer = document.getElementById('prog-list');
    progContainer.innerHTML = progTiers.map(tier => {
        const val = progression[tier.id];
        return `
            <div class="prog-item">
                <span class="prog-label">${tier.id}</span>
                <div class="controls">
                    <button class="btn-mod" onclick="handleMod('${tier.id}', -1)">-</button>
                    <span class="prog-val-text">${val}</span>
                    <button class="btn-mod" onclick="handleMod('${tier.id}', 1)">+</button>
                </div>
            </div>
        `;
    }).join('');
}

function handleMod(tierId, dir) {
    const current = progression[tierId];
    if (dir === 1) {
        const cost = getCost(current);
        if (spentPoints + cost <= maxPoints) {
            progression[tierId]++;
            spentPoints += cost;
        }
    } else if (dir === -1 && current > 0) {
        const cost = getCost(current - 1);
        progression[tierId]--;
        spentPoints -= cost;
    }
    render();
}

function toggleBoost(type) {
    boosts[type] = !boosts[type];
    render();
}

function resetProg() {
    progression = { SHT: 0, PAS: 0, DRI: 0, DEX: 0, LBS: 0, AER: 0, DEF: 0 };
    spentPoints = 0;
    managerProf = 70;
    boosts = { booster1: false, booster2: false, managerBooster: false }; 
    document.getElementById('manager-range').value = 70;
    render();
}

function autoMax() {
    if (!currentPlayer) return;
    resetProg();
    managerProf = 89;
    document.getElementById('manager-range').value = 89;
    boosts = { booster1: true, booster2: true, managerBooster: true };

    const build = currentPlayer.maxBuild;
    progression = { ...build };
    
    // Recalculate spent points
    spentPoints = 0;
    Object.keys(progression).forEach(tierId => {
        for(let i=0; i<progression[tierId]; i++) spentPoints += getCost(i);
    });
    
    render();
}

function populateList() {
    const list = document.getElementById('modal-player-list');
    if (list && players.length > 0) {
        list.innerHTML = players.map(p => `
            <div class="player-list-item" onclick="loadPlayer('${p.id}')">
                <div>
                    <div class="name">${p.name}</div>
                    <div class="meta">${p.meta}</div>
                </div>
                <div style="font-size: 20px; color: var(--accent);">➔</div>
            </div>
        `).join('');
    }
}

async function init() {
    try {
        const res = await fetch(`players.json?v=${new Date().getTime()}`);
        if (!res.ok) throw new Error("Fetch failed");
        players = await res.json();
    } catch (e) {
        console.warn("Fetch failed, using fallback data", e);
        players = defaultPlayers;
    }
    
    populateList();
    loadPlayer(players[0].id);
}

function loadPlayer(id) {
    currentPlayer = players.find(p => p.id === id);
    if (!currentPlayer) return;

    baseStats = currentPlayer.baseStats;
    playerLevel = currentPlayer.level;
    maxPoints = currentPlayer.maxPoints;
    
    document.getElementById('player-display-name').innerText = currentPlayer.name;
    document.getElementById('player-meta').innerText = currentPlayer.meta;
    
    syncLevelSlider();
    closePlayerModal();
    resetProg();
}

function openPlayerModal() {
    document.getElementById('player-modal').classList.add('active');
}

function closePlayerModal() {
    const modal = document.getElementById('player-modal');
    if (modal) modal.classList.remove('active');
}

function syncLevelSlider() {
    const slider = document.getElementById('level-range');
    if (slider && currentPlayer) {
        slider.max = currentPlayer.level;
        slider.value = playerLevel;
    }
}

// Event Listeners
document.getElementById('manager-range').addEventListener('input', (e) => {
    managerProf = parseInt(e.target.value);
    render();
});

document.getElementById('level-range').addEventListener('input', (e) => {
    playerLevel = parseInt(e.target.value);
    render();
});

// Initialize on load
init();
