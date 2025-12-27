/*
    Empire Forge - Travian-like browser strategy game
    Single-player, runs entirely in the browser with local storage persistence.
*/

(function () {
    'use strict';

    // Basic DOM references
    const menuToggle = document.getElementById('menuToggle');
    const mainMenu = document.getElementById('mainMenu');
    const header = document.getElementById('header');
    const viewLinks = document.querySelectorAll('.menu-item[data-view]');
    const views = document.querySelectorAll('.game-view');

    const resourceAmountEls = {
        wood: document.getElementById('woodAmount'),
        clay: document.getElementById('clayAmount'),
        iron: document.getElementById('ironAmount'),
        crop: document.getElementById('cropAmount')
    };

    const resourceRateEls = {
        wood: document.getElementById('woodRate'),
        clay: document.getElementById('clayRate'),
        iron: document.getElementById('ironRate'),
        crop: document.getElementById('cropRate')
    };

    const buildingListEl = document.getElementById('buildingList');
    const buildingQueueListEl = document.getElementById('buildingQueueList');
    const troopTotalsEl = document.getElementById('troopTotals');
    const trainingQueueListEl = document.getElementById('trainingQueueList');
    const trainingForm = document.getElementById('trainingForm');
    const infantryInput = document.getElementById('infantryCount');
    const cavalryInput = document.getElementById('cavalryCount');
    const infantryCostLabel = document.getElementById('infantryCostLabel');
    const cavalryCostLabel = document.getElementById('cavalryCostLabel');
    const mapTargetsEl = document.getElementById('mapTargets');
    const reportListEl = document.getElementById('reportList');
    const messageEl = document.getElementById('gameMessages');
    const resetGameBtn = document.getElementById('resetGameBtn');

    // If the game layout is not present, abort script
    if (!buildingListEl) {
        return;
    }

    // Mobile menu toggle
    if (menuToggle && mainMenu) {
        menuToggle.addEventListener('click', () => {
            menuToggle.classList.toggle('active');
            mainMenu.classList.toggle('active');
        });

        // Close mobile menu when clicking outside
        document.addEventListener('click', (event) => {
            if (!menuToggle.contains(event.target) && !mainMenu.contains(event.target)) {
                menuToggle.classList.remove('active');
                mainMenu.classList.remove('active');
            }
        });
    }

    function setActiveView(viewKey) {
        views.forEach((view) => {
            const key = view.dataset.view;
            view.classList.toggle('active', key === viewKey);
        });

        viewLinks.forEach((link) => {
            const key = link.dataset.view;
            link.classList.toggle('active', key === viewKey);
        });
    }

    // Top navigation: switch between views
    viewLinks.forEach((link) => {
        link.addEventListener('click', (event) => {
            const viewKey = link.dataset.view;
            if (!viewKey) return;
            event.preventDefault();
            setActiveView(viewKey);

            if (window.innerWidth <= 768 && menuToggle && mainMenu) {
                menuToggle.classList.remove('active');
                mainMenu.classList.remove('active');
            }
        });
    });

    // Header shadow on scroll
    window.addEventListener('scroll', () => {
        if (!header) return;
        if (window.scrollY > 10) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    // Game configuration
    const GAME_STORAGE_KEY = 'travian_like_game_state_v1';

    const RESOURCE_TYPES = ['wood', 'clay', 'iron', 'crop'];

    const BUILDINGS = [
        'townHall',
        'lumberCamp',
        'clayPit',
        'ironMine',
        'farm',
        'warehouse',
        'granary',
        'barracks',
        'wall'
    ];

    const BUILDING_CONFIG = {
        townHall: {
            id: 'townHall',
            name: 'Town Hall',
            description: 'Central building of your village. Slightly speeds up all construction.',
            baseCost: { wood: 70, clay: 70, iron: 40, crop: 0 },
            costFactor: 1.7,
            baseTime: 20,
            timeFactor: 1.25,
            maxLevel: 20
        },
        lumberCamp: {
            id: 'lumberCamp',
            name: 'Lumber Camp',
            description: 'Produces wood from the surrounding forests.',
            resourceType: 'wood',
            baseProduction: 30,
            baseCost: { wood: 50, clay: 60, iron: 20, crop: 5 },
            costFactor: 1.6,
            baseTime: 15,
            timeFactor: 1.3,
            maxLevel: 20
        },
        clayPit: {
            id: 'clayPit',
            name: 'Clay Pit',
            description: 'Produces clay for buildings and fortifications.',
            resourceType: 'clay',
            baseProduction: 30,
            baseCost: { wood: 60, clay: 40, iron: 20, crop: 5 },
            costFactor: 1.6,
            baseTime: 15,
            timeFactor: 1.3,
            maxLevel: 20
        },
        ironMine: {
            id: 'ironMine',
            name: 'Iron Mine',
            description: 'Produces iron to equip your troops.',
            resourceType: 'iron',
            baseProduction: 25,
            baseCost: { wood: 80, clay: 70, iron: 40, crop: 10 },
            costFactor: 1.6,
            baseTime: 18,
            timeFactor: 1.35,
            maxLevel: 20
        },
        farm: {
            id: 'farm',
            name: 'Farm',
            description: 'Produces crop to feed your population and troops.',
            resourceType: 'crop',
            baseProduction: 20,
            baseCost: { wood: 70, clay: 40, iron: 30, crop: 0 },
            costFactor: 1.6,
            baseTime: 18,
            timeFactor: 1.35,
            maxLevel: 20
        },
        warehouse: {
            id: 'warehouse',
            name: 'Warehouse',
            description: 'Increases storage capacity for wood, clay and iron.',
            baseCapacity: 800,
            capacityFactor: 1.8,
            baseCost: { wood: 130, clay: 160, iron: 90, crop: 0 },
            costFactor: 1.8,
            baseTime: 25,
            timeFactor: 1.4,
            maxLevel: 20
        },
        granary: {
            id: 'granary',
            name: 'Granary',
            description: 'Increases storage capacity for crop.',
            baseCapacity: 800,
            capacityFactor: 1.8,
            baseCost: { wood: 120, clay: 100, iron: 80, crop: 10 },
            costFactor: 1.8,
            baseTime: 25,
            timeFactor: 1.4,
            maxLevel: 20
        },
        barracks: {
            id: 'barracks',
            name: 'Barracks',
            description: 'Trains infantry and cavalry units faster at higher levels.',
            baseCost: { wood: 200, clay: 170, iron: 90, crop: 40 },
            costFactor: 1.8,
            baseTime: 30,
            timeFactor: 1.45,
            maxLevel: 20
        },
        wall: {
            id: 'wall',
            name: 'Village Wall',
            description: 'Strengthens your defenses against enemy attacks.',
            baseCost: { wood: 80, clay: 120, iron: 90, crop: 0 },
            costFactor: 1.7,
            baseTime: 20,
            timeFactor: 1.4,
            maxLevel: 20
        }
    };

    const TROOP_CONFIG = {
        infantry: {
            id: 'infantry',
            name: 'Infantry',
            power: 10,
            upkeep: 1,
            baseTrainingTime: 20, // seconds each
            cost: { wood: 80, clay: 50, iron: 30, crop: 1 }
        },
        cavalry: {
            id: 'cavalry',
            name: 'Cavalry',
            power: 20,
            upkeep: 2,
            baseTrainingTime: 35,
            cost: { wood: 120, clay: 80, iron: 100, crop: 2 }
        }
    };

    const MAP_TARGETS = [
        {
            id: 'camp1',
            name: 'Nearby Bandit Camp',
            description: 'Lightly defended camp. Good for early raids.',
            difficulty: 'Easy',
            enemyPower: 80,
            loot: { wood: 150, clay: 120, iron: 60, crop: 40 }
        },
        {
            id: 'camp2',
            name: 'Abandoned Storehouse',
            description: 'Almost undefended, but loot is modest.',
            difficulty: 'Easy',
            enemyPower: 50,
            loot: { wood: 100, clay: 80, iron: 50, crop: 30 }
        },
        {
            id: 'camp3',
            name: 'Hill Fort',
            description: 'Heavily fortified outpost. Bring a serious army.',
            difficulty: 'Hard',
            enemyPower: 260,
            loot: { wood: 400, clay: 360, iron: 320, crop: 200 }
        },
        {
            id: 'camp4',
            name: 'Caravan Ambush',
            description: 'Mobile traders with a small escort.',
            difficulty: 'Medium',
            enemyPower: 160,
            loot: { wood: 260, clay: 220, iron: 140, crop: 120 }
        }
    ];

    const MAX_BUILDING_QUEUE = 1;
    const MAX_TRAINING_QUEUE = 3;
    const MAX_REPORTS = 40;

    // State management
    function createNewState() {
        const now = Date.now();
        return {
            lastUpdate: now,
            resources: {
                wood: 750,
                clay: 750,
                iron: 500,
                crop: 500
            },
            buildings: {
                townHall: 1,
                lumberCamp: 1,
                clayPit: 1,
                ironMine: 0,
                farm: 1,
                warehouse: 1,
                granary: 1,
                barracks: 0,
                wall: 0
            },
            troops: {
                infantry: 0,
                cavalry: 0
            },
            buildingQueue: [],
            trainingQueue: [],
            reports: []
        };
    }

    function loadState() {
        try {
            const raw = localStorage.getItem(GAME_STORAGE_KEY);
            if (!raw) return createNewState();
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object') return createNewState();
            if (!parsed.resources || !parsed.buildings) return createNewState();

            const fresh = createNewState();

            parsed.lastUpdate =
                typeof parsed.lastUpdate === 'number' ? parsed.lastUpdate : Date.now();
            parsed.troops = parsed.troops || { infantry: 0, cavalry: 0 };
            parsed.buildingQueue = Array.isArray(parsed.buildingQueue)
                ? parsed.buildingQueue
                : [];
            parsed.trainingQueue = Array.isArray(parsed.trainingQueue)
                ? parsed.trainingQueue
                : [];
            parsed.reports = Array.isArray(parsed.reports) ? parsed.reports : [];

            BUILDINGS.forEach((id) => {
                if (typeof parsed.buildings[id] !== 'number') {
                    parsed.buildings[id] = fresh.buildings[id] || 0;
                }
            });

            RESOURCE_TYPES.forEach((type) => {
                if (typeof parsed.resources[type] !== 'number') {
                    parsed.resources[type] = fresh.resources[type];
                }
            });

            if (typeof parsed.troops.infantry !== 'number') parsed.troops.infantry = 0;
            if (typeof parsed.troops.cavalry !== 'number') parsed.troops.cavalry = 0;

            return parsed;
        } catch (err) {
            return createNewState();
        }
    }

    let state = loadState();

    function saveState() {
        try {
            localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(state));
        } catch (err) {
            // ignore storage failures
        }
    }

    // Utility helpers
    function formatNumber(value) {
        return Math.floor(value).toLocaleString();
    }

    function formatDuration(totalSeconds) {
        totalSeconds = Math.max(0, Math.round(totalSeconds));
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        if (minutes <= 0) {
            return `${seconds}s`;
        }
        return `${minutes}m ${seconds}s`;
    }

    function getTownHallSpeedModifier() {
        const level = state.buildings.townHall || 0;
        if (level <= 0) return 1;
        // +2% per level after level 1, capped at 40% faster
        return 1 - Math.min(0.02 * (level - 1), 0.4);
    }

    function getBuildingTimeSeconds(buildingId, level) {
        const config = BUILDING_CONFIG[buildingId];
        if (!config) return 10;
        const base = config.baseTime || 20;
        const factor = config.timeFactor || 1.3;
        let time = base * Math.pow(factor, Math.max(level - 1, 0));
        time *= getTownHallSpeedModifier();
        return Math.max(5, Math.round(time));
    }

    function getBuildingCost(buildingId, level) {
        const config = BUILDING_CONFIG[buildingId];
        if (!config || !config.baseCost) return {};
        const factor = config.costFactor || 1.6;
        const multiplier = Math.pow(factor, Math.max(level - 1, 0));
        const result = {};
        RESOURCE_TYPES.forEach((type) => {
            const base = config.baseCost[type] || 0;
            result[type] = Math.round(base * multiplier);
        });
        return result;
    }

    function canAfford(cost) {
        return RESOURCE_TYPES.every((type) => {
            const need = cost[type] || 0;
            return state.resources[type] >= need;
        });
    }

    function payResources(cost) {
        RESOURCE_TYPES.forEach((type) => {
            const value = cost[type] || 0;
            state.resources[type] -= value;
        });
    }

    function getBuildingProductionPerHour(buildingId, level) {
        if (!level) return 0;
        const config = BUILDING_CONFIG[buildingId];
        if (!config || !config.resourceType || !config.baseProduction) return 0;
        const growth = 1 + 0.18 * (level - 1);
        return config.baseProduction * level * growth;
    }

    function getStorageCapacityFor(type) {
        const warehouseLevel = state.buildings.warehouse || 0;
        const granaryLevel = state.buildings.granary || 0;
        const warehouseConfig = BUILDING_CONFIG.warehouse;
        const granaryConfig = BUILDING_CONFIG.granary;

        function capacityFor(config, level) {
            if (!config || !config.baseCapacity || level <= 0) return 800;
            return Math.round(config.baseCapacity * Math.pow(config.capacityFactor || 1.8, level - 1));
        }

        if (type === 'crop') {
            return capacityFor(granaryConfig, granaryLevel);
        }
        return capacityFor(warehouseConfig, warehouseLevel);
    }

    function getTotalProductionPerHour() {
        const result = {
            wood: 0,
            clay: 0,
            iron: 0,
            crop: 0
        };
        BUILDINGS.forEach((id) => {
            const level = state.buildings[id] || 0;
            if (!level) return;
            const config = BUILDING_CONFIG[id];
            if (!config || !config.resourceType) return;
            const perHour = getBuildingProductionPerHour(id, level);
            result[config.resourceType] += perHour;
        });
        return result;
    }

    function showMessage(text, type) {
        if (!messageEl) return;
        messageEl.textContent = text;
        messageEl.className = 'game-messages';
        if (type) {
            messageEl.classList.add(type);
        }
        if (showMessage._timer) {
            clearTimeout(showMessage._timer);
        }
        showMessage._timer = setTimeout(() => {
            messageEl.textContent = '';
            messageEl.className = 'game-messages';
        }, 4000);
    }

    function addReport(text, extra) {
        const entry = {
            id: Date.now() + Math.random(),
            time: Date.now(),
            text: text,
            extra: extra || null
        };
        state.reports.unshift(entry);
        if (state.reports.length > MAX_REPORTS) {
            state.reports.length = MAX_REPORTS;
        }
    }

    // Core game logic
    function updateResources(elapsedSeconds) {
        if (elapsedSeconds <= 0) return;
        const perHour = getTotalProductionPerHour();
        RESOURCE_TYPES.forEach((type) => {
            const gainPerSecond = (perHour[type] || 0) / 3600;
            const gained = gainPerSecond * elapsedSeconds;
            if (!gained) return;
            const cap = getStorageCapacityFor(type);
            state.resources[type] = Math.min(cap, (state.resources[type] || 0) + gained);
        });
    }

    function processBuildingQueue(now) {
        if (!state.buildingQueue.length) return;
        let changed = false;
        state.buildingQueue.sort((a, b) => a.finishAt - b.finishAt);
        while (state.buildingQueue.length && state.buildingQueue[0].finishAt <= now) {
            const job = state.buildingQueue.shift();
            if (BUILDING_CONFIG[job.buildingId]) {
                state.buildings[job.buildingId] = job.targetLevel;
                addReport(
                    `Construction complete: ${BUILDING_CONFIG[job.buildingId].name} level ${job.targetLevel}.`
                );
                changed = true;
            }
        }
        return changed;
    }

    function processTrainingQueue(now) {
        if (!state.trainingQueue.length) return;
        let changed = false;
        state.trainingQueue.sort((a, b) => a.finishAt - b.finishAt);
        while (state.trainingQueue.length && state.trainingQueue[0].finishAt <= now) {
            const order = state.trainingQueue.shift();
            const troopId = order.troopId;
            if (!TROOP_CONFIG[troopId]) {
                continue;
            }
            const prev = state.troops[troopId] || 0;
            state.troops[troopId] = prev + order.amount;
            addReport(`Training complete: ${order.amount} ${TROOP_CONFIG[troopId].name}.`);
            changed = true;
        }
        return changed;
    }

    function queueBuildingUpgrade(buildingId) {
        const config = BUILDING_CONFIG[buildingId];
        if (!config) return;
        const currentLevel = state.buildings[buildingId] || 0;
        if (currentLevel >= (config.maxLevel || 20)) {
            showMessage(`${config.name} is already at maximum level.`, 'warning');
            return;
        }
        if (state.buildingQueue.length >= MAX_BUILDING_QUEUE) {
            showMessage('Only one building can be upgraded at a time.', 'warning');
            return;
        }
        const nextLevel = currentLevel + 1;
        const cost = getBuildingCost(buildingId, nextLevel);
        if (!canAfford(cost)) {
            showMessage('Not enough resources for that upgrade.', 'warning');
            return;
        }
        payResources(cost);
        const duration = getBuildingTimeSeconds(buildingId, nextLevel);
        const job = {
            id: Date.now() + Math.random(),
            buildingId: buildingId,
            targetLevel: nextLevel,
            finishAt: Date.now() + duration * 1000
        };
        state.buildingQueue.push(job);
        addReport(`Started upgrading ${config.name} to level ${nextLevel}.`);
        showMessage(`Upgrading ${config.name} to level ${nextLevel}.`, 'success');
    }

    function queueTrainingOrders(infantryCount, cavalryCount) {
        const hasBarracks = (state.buildings.barracks || 0) > 0;
        if (!hasBarracks) {
            showMessage('Build a Barracks before training troops.', 'warning');
            return;
        }
        infantryCount = Math.max(0, Math.floor(infantryCount || 0));
        cavalryCount = Math.max(0, Math.floor(cavalryCount || 0));
        const total = infantryCount + cavalryCount;
        if (total <= 0) {
            showMessage('Enter how many units you want to train.', 'warning');
            return;
        }
        if (state.trainingQueue.length >= MAX_TRAINING_QUEUE) {
            showMessage('Training queue is full.', 'warning');
            return;
        }

        const totalCost = {
            wood: 0,
            clay: 0,
            iron: 0,
            crop: 0
        };

        if (infantryCount > 0) {
            const c = TROOP_CONFIG.infantry.cost;
            RESOURCE_TYPES.forEach((type) => {
                totalCost[type] += (c[type] || 0) * infantryCount;
            });
        }
        if (cavalryCount > 0) {
            const c = TROOP_CONFIG.cavalry.cost;
            RESOURCE_TYPES.forEach((type) => {
                totalCost[type] += (c[type] || 0) * cavalryCount;
            });
        }

        if (!canAfford(totalCost)) {
            showMessage('Not enough resources to train that many troops.', 'warning');
            return;
        }
        payResources(totalCost);

        const barracksLevel = state.buildings.barracks || 1;
        const speedBonus = 1 + 0.12 * (barracksLevel - 1); // 12% faster per level
        let queueStart = state.trainingQueue.length
            ? state.trainingQueue[state.trainingQueue.length - 1].finishAt
            : Date.now();

        function pushOrder(troopId, amount) {
            if (amount <= 0) return;
            const cfg = TROOP_CONFIG[troopId];
            const perUnit = cfg.baseTrainingTime / speedBonus;
            const duration = perUnit * amount;
            const order = {
                id: Date.now() + Math.random(),
                troopId: troopId,
                amount: amount,
                startAt: queueStart,
                finishAt: queueStart + duration * 1000
            };
            state.trainingQueue.push(order);
            queueStart = order.finishAt;
        }

        pushOrder('infantry', infantryCount);
        pushOrder('cavalry', cavalryCount);

        addReport(
            `Training started: ${infantryCount} Infantry and ${cavalryCount} Cavalry (queued).`
        );
        showMessage('Training order added to the queue.', 'success');
    }

    function calculateArmyPower() {
        const infantry = state.troops.infantry || 0;
        const cavalry = state.troops.cavalry || 0;
        return infantry * TROOP_CONFIG.infantry.power + cavalry * TROOP_CONFIG.cavalry.power;
    }

    function handleAttack(targetId) {
        const target = MAP_TARGETS.find((t) => t.id === targetId);
        if (!target) return;
        const totalUnits = (state.troops.infantry || 0) + (state.troops.cavalry || 0);
        if (totalUnits <= 0) {
            showMessage('You have no troops to send.', 'warning');
            return;
        }
        const power = calculateArmyPower();
        if (power <= 0) {
            showMessage('Your army is too weak to attack.', 'warning');
            return;
        }

        const effectiveEnemy = target.enemyPower * (0.85 + Math.random() * 0.3);
        const success = power >= effectiveEnemy;
        const infantryBefore = state.troops.infantry || 0;
        const cavalryBefore = state.troops.cavalry || 0;

        let infantryLoss = 0;
        let cavalryLoss = 0;
        if (success) {
            const lossRatio = Math.min(0.5, effectiveEnemy / (power * 2));
            const totalLoss = Math.round(totalUnits * lossRatio);
            infantryLoss = Math.min(infantryBefore, Math.round(totalLoss * 0.7));
            cavalryLoss = Math.min(cavalryBefore, totalLoss - infantryLoss);
            showMessage(`Victory against ${target.name}!`, 'success');
        } else {
            const lossRatio = 0.6 + Math.random() * 0.25;
            const totalLoss = Math.round(totalUnits * lossRatio);
            infantryLoss = Math.min(infantryBefore, Math.round(totalLoss * 0.7));
            cavalryLoss = Math.min(cavalryBefore, totalLoss - infantryLoss);
            showMessage(`Your troops were defeated at ${target.name}.`, 'warning');
        }

        state.troops.infantry = Math.max(0, infantryBefore - infantryLoss);
        state.troops.cavalry = Math.max(0, cavalryBefore - cavalryLoss);

        const lootMultiplier = success ? 1 : 0.4;
        const lootGained = {
            wood: 0,
            clay: 0,
            iron: 0,
            crop: 0
        };
        RESOURCE_TYPES.forEach((type) => {
            const cap = getStorageCapacityFor(type);
            const availableSpace = cap - (state.resources[type] || 0);
            const rawLoot = Math.round((target.loot[type] || 0) * lootMultiplier);
            const gained = Math.max(0, Math.min(rawLoot, availableSpace));
            state.resources[type] += gained;
            lootGained[type] = gained;
        });

        const reportText = success
            ? `Victory at ${target.name}. Looted resources and returned home.`
            : `Defeat at ${target.name}. Survivors brought back what they could.`;

        addReport(reportText, {
            target: target.name,
            success: success,
            loot: lootGained,
            losses: {
                infantry: infantryLoss,
                cavalry: cavalryLoss
            }
        });
    }

    // Rendering
    function renderResources() {
        const perHour = getTotalProductionPerHour();
        RESOURCE_TYPES.forEach((type) => {
            const amountEl = resourceAmountEls[type];
            const rateEl = resourceRateEls[type];
            if (amountEl) {
                amountEl.textContent = formatNumber(state.resources[type] || 0);
            }
            if (rateEl) {
                const per = Math.round(perHour[type] || 0);
                rateEl.textContent = `+${per}/h`;
            }
        });
    }

    function renderBuildings() {
        if (!buildingListEl) return;
        const now = Date.now();
        const queueByBuilding = {};
        state.buildingQueue.forEach((job) => {
            if (!queueByBuilding[job.buildingId]) {
                queueByBuilding[job.buildingId] = [];
            }
            queueByBuilding[job.buildingId].push(job);
        });

        let html = '';
        BUILDINGS.forEach((id) => {
            const config = BUILDING_CONFIG[id];
            const level = state.buildings[id] || 0;
            const nextLevel = level + 1;
            const maxLevel = config.maxLevel || 20;
            const isMax = level >= maxLevel;
            let subtitle = '';

            if (config.resourceType) {
                const currentProd = getBuildingProductionPerHour(id, level);
                const nextProd = getBuildingProductionPerHour(id, nextLevel);
                subtitle = level
                    ? `Production: ${Math.round(currentProd)} → ${Math.round(nextProd)} /h`
                    : `Production: ${Math.round(nextProd)} /h`;
            } else if (id === 'warehouse') {
                const currentCap = getStorageCapacityFor('wood');
                subtitle = `Capacity: ${formatNumber(currentCap)} resources`;
            } else if (id === 'granary') {
                const currentCap = getStorageCapacityFor('crop');
                subtitle = `Capacity: ${formatNumber(currentCap)} crop`;
            } else if (id === 'barracks') {
                const barracksLevel = level || 0;
                const speedPercent = Math.round(12 * Math.max(barracksLevel - 1, 0));
                subtitle = barracksLevel
                    ? `Training speed: +${speedPercent}%`
                    : 'Allows training of troops.';
            } else if (id === 'wall') {
                subtitle = level
                    ? `Defense bonus: +${level * 6}%`
                    : 'Basic defensive bonus for your village.';
            }

            const inQueue = queueByBuilding[id] && queueByBuilding[id].length > 0;
            let queueInfo = '';
            if (inQueue) {
                const job = queueByBuilding[id][0];
                const remaining = Math.max(0, (job.finishAt - now) / 1000);
                queueInfo = `Upgrading to level ${job.targetLevel} · ${formatDuration(
                    remaining
                )} left`;
            }

            let actionLabel = '';
            if (isMax) {
                actionLabel = 'Max level';
            } else if (level === 0) {
                actionLabel = 'Construct';
            } else {
                actionLabel = `Upgrade to Lv ${nextLevel}`;
            }

            const cost = !isMax ? getBuildingCost(id, nextLevel) : null;
            let costText = '';
            if (cost) {
                costText = `${formatNumber(cost.wood || 0)} W · ${formatNumber(
                    cost.clay || 0
                )} C · ${formatNumber(cost.iron || 0)} I · ${formatNumber(cost.crop || 0)} F`;
            }

            const disabledAttr = isMax ? 'disabled' : '';

            html += `
        <article class="card building-card" data-building="${id}">
            <header class="card-header">
                <h3>${config.name}</h3>
                <span class="badge-level">Lv ${level}</span>
            </header>
            <p class="card-description">${config.description}</p>
            ${subtitle ? `<p class="card-subtitle">${subtitle}</p>` : ''}
            ${
                costText
                    ? `<p class="card-cost"><span>Next level cost</span><span>${costText}</span></p>`
                    : ''
            }
            ${
                queueInfo
                    ? `<p class="card-queue">${queueInfo}</p>`
                    : '<p class="card-queue card-queue--idle">Idle</p>'
            }
            <button class="primary-button upgrade-btn" data-building="${id}" ${disabledAttr}>
                ${actionLabel}
            </button>
        </article>
      `;
        });

        buildingListEl.innerHTML = html.trim();

        const buttons = buildingListEl.querySelectorAll('.upgrade-btn');
        buttons.forEach((btn) => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-building');
                queueBuildingUpgrade(id);
                renderAll();
                saveState();
            });
        });
    }

    function renderBuildingQueue() {
        if (!buildingQueueListEl) return;
        const now = Date.now();
        if (!state.buildingQueue.length) {
            buildingQueueListEl.innerHTML =
                '<p class="muted">No buildings are currently under construction.</p>';
            return;
        }
        const sorted = [...state.buildingQueue].sort((a, b) => a.finishAt - b.finishAt);
        let html = '<ul class="queue">';
        sorted.forEach((job) => {
            const config = BUILDING_CONFIG[job.buildingId];
            const remaining = Math.max(0, (job.finishAt - now) / 1000);
            html += `
        <li class="queue-item">
            <span>${config ? config.name : job.buildingId} → Lv ${job.targetLevel}</span>
            <span>${formatDuration(remaining)}</span>
        </li>
      `;
        });
        html += '</ul>';
        buildingQueueListEl.innerHTML = html;
    }

    function renderTrainingQueue() {
        if (!trainingQueueListEl) return;
        const now = Date.now();
        if (!state.trainingQueue.length) {
            trainingQueueListEl.innerHTML =
                '<p class="muted">No units are training at the moment.</p>';
            return;
        }
        const sorted = [...state.trainingQueue].sort((a, b) => a.finishAt - b.finishAt);
        let html = '<ul class="queue">';
        sorted.forEach((order) => {
            const cfg = TROOP_CONFIG[order.troopId];
            const remaining = Math.max(0, (order.finishAt - now) / 1000);
            html += `
        <li class="queue-item">
            <span>${order.amount} × ${cfg ? cfg.name : order.troopId}</span>
            <span>${formatDuration(remaining)}</span>
        </li>
      `;
        });
        html += '</ul>';
        trainingQueueListEl.innerHTML = html;
    }

    function renderTroops() {
        if (!troopTotalsEl) return;
        const infantry = state.troops.infantry || 0;
        const cavalry = state.troops.cavalry || 0;
        const power = calculateArmyPower();
        troopTotalsEl.innerHTML = `
      <p><strong>Infantry:</strong> ${formatNumber(infantry)}</p>
      <p><strong>Cavalry:</strong> ${formatNumber(cavalry)}</p>
      <p class="muted">Total attack power: ${formatNumber(power)}</p>
    `;
    }

    function renderTrainingCosts() {
        if (infantryCostLabel) {
            const c = TROOP_CONFIG.infantry.cost;
            infantryCostLabel.textContent = `Cost each: ${c.wood} W · ${c.clay} C · ${c.iron} I · ${c.crop} F`;
        }
        if (cavalryCostLabel) {
            const c = TROOP_CONFIG.cavalry.cost;
            cavalryCostLabel.textContent = `Cost each: ${c.wood} W · ${c.clay} C · ${c.iron} I · ${c.crop} F`;
        }
    }

    function renderMap() {
        if (!mapTargetsEl) return;
        let html = '';
        const power = calculateArmyPower();
        MAP_TARGETS.forEach((target) => {
            const recommended = Math.round(target.enemyPower / 10);
            html += `
        <article class="card map-card">
            <header class="card-header">
                <h3>${target.name}</h3>
                <span class="badge-difficulty badge-difficulty--${target.difficulty.toLowerCase()}">${target.difficulty}</span>
            </header>
            <p class="card-description">${target.description}</p>
            <p class="card-subtitle">Enemy strength: ${target.enemyPower}</p>
            <p class="card-subtitle">Recommended minimum: ${recommended} infantry power</p>
            <p class="card-cost">
                <span>Potential loot</span>
                <span>
                    ${target.loot.wood} W ·
                    ${target.loot.clay} C ·
                    ${target.loot.iron} I ·
                    ${target.loot.crop} F
                </span>
            </p>
            <p class="card-queue card-queue--idle">
                Your current army power: ${power}
            </p>
            <button class="primary-button attack-btn" data-target="${target.id}">
                Send attack
            </button>
        </article>
      `;
        });
        mapTargetsEl.innerHTML = html.trim();
        const buttons = mapTargetsEl.querySelectorAll('.attack-btn');
        buttons.forEach((btn) => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-target');
                handleAttack(id);
                renderAll();
                saveState();
            });
        });
    }

    function renderReports() {
        if (!reportListEl) return;
        if (!state.reports.length) {
            reportListEl.innerHTML =
                '<p class="muted">You have no reports yet. Send your troops or start construction to generate activity.</p>';
            return;
        }
        let html = '';
        state.reports.forEach((report) => {
            const date = new Date(report.time);
            const timeStr = date.toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit'
            });
            html += `
        <article class="report">
            <div class="report-header">
                <span class="report-time">${timeStr}</span>
            </div>
            <p class="report-text">${report.text}</p>
        </article>
      `;
        });
        reportListEl.innerHTML = html.trim();
    }

    function renderAll() {
        renderResources();
        renderBuildings();
        renderBuildingQueue();
        renderTrainingQueue();
        renderTroops();
        renderTrainingCosts();
        renderMap();
        renderReports();
    }

    // Event wiring
    if (trainingForm) {
        trainingForm.addEventListener('submit', (event) => {
            event.preventDefault();
            const infantryCount = parseInt(infantryInput.value || '0', 10);
            const cavalryCount = parseInt(cavalryInput.value || '0', 10);
            queueTrainingOrders(infantryCount, cavalryCount);
            infantryInput.value = '0';
            cavalryInput.value = '0';
            renderAll();
            saveState();
        });
    }

    if (resetGameBtn) {
        resetGameBtn.addEventListener('click', () => {
            const sure = window.confirm(
                'Start a new game? This will erase your current progress in this browser.'
            );
            if (!sure) return;
            state = createNewState();
            saveState();
            renderAll();
            showMessage('New game started.', 'success');
            setActiveView('village');
        });
    }

    // Initial render and game loop
    renderAll();

    const TICK_MS = 1000;
    setInterval(() => {
        const now = Date.now();
        const elapsed = (now - state.lastUpdate) / 1000;
        if (elapsed > 0) {
            updateResources(elapsed);
            processBuildingQueue(now);
            processTrainingQueue(now);
            state.lastUpdate = now;
            renderResources();
            renderBuildingQueue();
            renderTrainingQueue();
            saveState();
        }
    }, TICK_MS);
})();