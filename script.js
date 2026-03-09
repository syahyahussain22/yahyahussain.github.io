const field = document.getElementById("football-field");

if (field) {
    const ball = document.getElementById("football");
    const topGoal = document.getElementById("goal-post");
    const bottomGoal = document.getElementById("home-goal-post");
    const homePlayerElement = document.getElementById("home-player");
    const awayPlayerElement = document.getElementById("away-player");
    const awayGoalkeeperElement = document.getElementById("away-goalkeeper");
    const homeGoalkeeperElement = document.getElementById("home-goalkeeper");
    const goalCount = document.getElementById("goal-count");
    const saveCount = document.getElementById("save-count");
    const prizeCard = document.getElementById("prize-card");
    const prizeIcon = document.getElementById("prize-icon");
    const prizeName = document.getElementById("prize-name");
    const prizeTier = document.getElementById("prize-tier");
    const broadcastScore = document.getElementById("broadcast-score");
    const broadcastMode = document.getElementById("broadcast-mode");
    const celebrationPopup = document.getElementById("celebration-popup");
    const celebrationPlayer = document.querySelector(".celebration-player");
    const celebrationText = document.getElementById("celebration-text");
    const celebrationPrize = document.getElementById("celebration-prize");
    const message = document.getElementById("game-message");
    const resetButton = document.getElementById("reset-game");
    const shootButton = document.getElementById("shoot-ball");
    const fullscreenButton = document.getElementById("toggle-fullscreen");
    const modeRule = document.getElementById("mode-rule");
    const modeButtons = document.querySelectorAll("[data-match-mode]");
    const fullscreenTarget = field.closest(".game-panel") || field;
    const secondaryControlTitle = document.getElementById(
        "secondary-control-title",
    );
    const secondaryControlMove = document.getElementById(
        "secondary-control-move",
    );
    const secondaryControlKick = document.getElementById(
        "secondary-control-kick",
    );
    const helperNote = document.getElementById("helper-note");

    if (
        !ball ||
        !topGoal ||
        !bottomGoal ||
        !homePlayerElement ||
        !awayPlayerElement ||
        !awayGoalkeeperElement ||
        !homeGoalkeeperElement ||
        !goalCount ||
        !saveCount ||
        !prizeCard ||
        !prizeIcon ||
        !prizeName ||
        !prizeTier ||
        !broadcastScore ||
        !broadcastMode ||
        !celebrationPopup ||
        !celebrationPlayer ||
        !celebrationText ||
        !celebrationPrize ||
        !message ||
        !resetButton ||
        !shootButton ||
        !fullscreenButton
    ) {
        throw new Error("2-player match markup is incomplete.");
    }

    const playerImages = {
        home: "https://commons.wikimedia.org/wiki/Special:FilePath/Neymar_PSG.jpg",
        away: "https://commons.wikimedia.org/wiki/Special:FilePath/Sergio_Ramos_Interview_2021.jpg",
    };
    const lockedPrize = {
        icon: "🔒",
        name: "Locked",
        tier: "Score to unlock",
        celebration: "Score to unlock the first reward!",
    };
    const prizeLevels = [
        { icon: "🥉", name: "Bronze Boot", tier: "Goal 1 Reward" },
        { icon: "🥈", name: "Silver Cup", tier: "Goal 2 Reward" },
        { icon: "🥇", name: "Golden Ball", tier: "Goal 3 Reward" },
        { icon: "💎", name: "Diamond Trophy", tier: "Goal 4 Reward" },
        { icon: "👑", name: "King of the Pitch", tier: "Goal 5 Reward" },
    ];
    const trackedKeys = new Set([
        "KeyW",
        "KeyA",
        "KeyS",
        "KeyD",
        "KeyF",
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "KeyL",
    ]);
    const pressedKeys = new Set();
    const ballSize = 36;
    const playerWidth = 72;
    const playerHeight = 104;
    const goalkeeperWidth = 72;
    const goalkeeperHeight = 104;
    const fieldPadding = 12;
    const stealDistance = 58;
    const ballPickupDistance = 54;
    const goalkeeperSaveDistance = 54;
    const kickSpeed = 7.8;
    let homeGoals = 0;
    let awayGoals = 0;
    let ballX = 0;
    let ballY = 0;
    let ballVX = 0;
    let ballVY = 0;
    let ballOwner = "home";
    let possessionCooldown = 0;
    let goalLock = false;
    let restartTimer = 0;
    let celebrationTimer = 0;
    let prizeTimer = 0;
    let cheerNoiseBuffer = null;
    let lastFrameTime = 0;
    let currentMatchMode = "local";
    let aiKickCooldown = 0;

    const matchModes = {
        local: {
            label: "Local Match",
            rule: "Local: Player 1 controls Neymar with W A S D + F. Player 2 controls Ramos with Arrow Keys + L.",
            readyMessage:
                "Match ready. Player 1 uses WASD + F, and Player 2 uses Arrow Keys + L.",
            resizeMessage: "Field resized. Keep playing the local match!",
            secondTitle: "Player 2",
            secondMove: "Move: Arrow Keys",
            secondKick: "Kick: `L`",
            helperText:
                "Click the field first so the keyboard controls stay locked to the match.",
        },
        solo: {
            label: "Play Alone",
            rule: "Play Alone: Control Neymar with W A S D + F while Ramos is controlled by the game.",
            readyMessage:
                "Play alone ready. Control Neymar with WASD + F while Ramos is AI.",
            resizeMessage: "Field resized. Keep playing alone!",
            secondTitle: "Opponent AI",
            secondMove: "Move: Automatic",
            secondKick: "Kick: Automatic",
            helperText:
                "Click the field first so your keyboard stays locked to Neymar.",
        },
    };

    const players = {
        home: {
            key: "home",
            name: "Neymar",
            element: homePlayerElement,
            image: playerImages.home,
            move: {
                up: "KeyW",
                down: "KeyS",
                left: "KeyA",
                right: "KeyD",
            },
            kick: "KeyF",
            baseSpeed: 4.7,
            x: 0,
            y: 0,
            lastDirX: 0,
            lastDirY: -1,
            defaultDirX: 0,
            defaultDirY: -1,
        },
        away: {
            key: "away",
            name: "Ramos",
            element: awayPlayerElement,
            image: playerImages.away,
            move: {
                up: "ArrowUp",
                down: "ArrowDown",
                left: "ArrowLeft",
                right: "ArrowRight",
            },
            kick: "KeyL",
            baseSpeed: 4.55,
            x: 0,
            y: 0,
            lastDirX: 0,
            lastDirY: 1,
            defaultDirX: 0,
            defaultDirY: 1,
        },
    };
    const goalkeepers = {
        away: {
            key: "away",
            name: "Away GK",
            element: awayGoalkeeperElement,
            goalElement: topGoal,
            goalSide: "top",
            baseSpeed: 4.2,
            x: 0,
            y: 0,
            lastDirX: 0,
            lastDirY: 1,
            defaultDirX: 0,
            defaultDirY: 1,
        },
        home: {
            key: "home",
            name: "Home GK",
            element: homeGoalkeeperElement,
            goalElement: bottomGoal,
            goalSide: "bottom",
            baseSpeed: 4.2,
            x: 0,
            y: 0,
            lastDirX: 0,
            lastDirY: -1,
            defaultDirX: 0,
            defaultDirY: -1,
        },
    };

    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

    function getCrowdAudioContext() {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) {
            return null;
        }

        if (!getCrowdAudioContext.context) {
            getCrowdAudioContext.context = new AudioContextClass();
        }

        return getCrowdAudioContext.context;
    }

    function unlockCrowdAudio() {
        const audioContext = getCrowdAudioContext();

        if (!audioContext || audioContext.state !== "suspended") {
            return;
        }

        audioContext.resume().catch(() => {});
    }

    function getCheerNoiseBuffer(audioContext) {
        if (cheerNoiseBuffer) {
            return cheerNoiseBuffer;
        }

        const noiseLength = audioContext.sampleRate * 1.8;
        cheerNoiseBuffer = audioContext.createBuffer(
            1,
            noiseLength,
            audioContext.sampleRate,
        );
        const channelData = cheerNoiseBuffer.getChannelData(0);

        for (let index = 0; index < noiseLength; index += 1) {
            channelData[index] = (Math.random() * 2 - 1) * 0.65;
        }

        return cheerNoiseBuffer;
    }

    function playCrowdCheer() {
        const audioContext = getCrowdAudioContext();

        if (!audioContext || audioContext.state !== "running") {
            return;
        }

        const startTime = audioContext.currentTime;
        const noiseSource = audioContext.createBufferSource();
        const bandPass = audioContext.createBiquadFilter();
        const lowPass = audioContext.createBiquadFilter();
        const noiseGain = audioContext.createGain();
        const masterGain = audioContext.createGain();

        noiseSource.buffer = getCheerNoiseBuffer(audioContext);
        bandPass.type = "bandpass";
        bandPass.frequency.value = 920;
        bandPass.Q.value = 0.7;
        lowPass.type = "lowpass";
        lowPass.frequency.value = 1800;
        noiseGain.gain.setValueAtTime(0.0001, startTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.28, startTime + 0.08);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.5);
        masterGain.gain.value = 0.5;
        noiseSource.connect(bandPass);
        bandPass.connect(lowPass);
        lowPass.connect(noiseGain);
        noiseGain.connect(masterGain);
        masterGain.connect(audioContext.destination);
        noiseSource.start(startTime);
        noiseSource.stop(startTime + 1.5);
    }

    function setMessage(text) {
        message.textContent = text;
    }

    function getCurrentMode() {
        return matchModes[currentMatchMode] || matchModes.local;
    }

    function syncMatchModeUI() {
        const mode = getCurrentMode();

        modeButtons.forEach((button) => {
            button.classList.toggle(
                "is-active",
                button.dataset.matchMode === currentMatchMode,
            );
        });

        if (modeRule) {
            modeRule.textContent = mode.rule;
        }

        if (secondaryControlTitle) {
            secondaryControlTitle.textContent = mode.secondTitle;
        }

        if (secondaryControlMove) {
            secondaryControlMove.textContent = mode.secondMove;
        }

        if (secondaryControlKick) {
            secondaryControlKick.textContent = mode.secondKick;
        }

        if (helperNote) {
            helperNote.textContent = mode.helperText;
        }
    }

    function setMatchMode(modeKey) {
        if (!matchModes[modeKey] || modeKey === currentMatchMode) {
            syncMatchModeUI();
            return;
        }

        currentMatchMode = modeKey;
        pressedKeys.clear();
        syncMatchModeUI();
        resetMatch();
        field.focus();
    }

    function updateScoreboard() {
        const mode = getCurrentMode();
        goalCount.textContent = String(homeGoals);
        saveCount.textContent = String(awayGoals);
        broadcastScore.textContent = `${homeGoals} : ${awayGoals}`;
        broadcastMode.textContent = mode.label;
    }

    function getPrizeForGoal(totalGoals, scorerName) {
        if (totalGoals <= 0) {
            return lockedPrize;
        }

        const basePrize =
            prizeLevels[Math.min(totalGoals, prizeLevels.length) - 1];

        if (basePrize) {
            return {
                ...basePrize,
                celebration: `${scorerName} unlocks the ${basePrize.name}!`,
            };
        }

        return {
            icon: "🏆",
            name: `Legend Trophy ${totalGoals}`,
            tier: `Goal ${totalGoals} Reward`,
            celebration: `${scorerName} unlocks Legend Trophy ${totalGoals}!`,
        };
    }

    function updatePrize(prize, unlocked) {
        prizeIcon.textContent = prize.icon;
        prizeName.textContent = prize.name;
        prizeTier.textContent = prize.tier;
        prizeCard.classList.toggle("is-unlocked", unlocked);
        prizeCard.classList.remove("is-upgrading");
        window.clearTimeout(prizeTimer);

        if (unlocked) {
            void prizeCard.offsetWidth;
            prizeCard.classList.add("is-upgrading");
            prizeTimer = window.setTimeout(() => {
                prizeCard.classList.remove("is-upgrading");
            }, 480);
        }
    }

    function hideCelebration() {
        celebrationPopup.classList.remove("is-active");
        celebrationPopup.setAttribute("aria-hidden", "true");
    }

    function showCelebration(teamKey, prize) {
        const player = players[teamKey];
        celebrationPlayer.style.background =
            `linear-gradient(rgba(0, 0, 0, 0.06), rgba(0, 0, 0, 0.06)), ` +
            `url("${player.image}") center 18% / cover no-repeat`;
        celebrationText.textContent = `${player.name} scores!`;
        celebrationPrize.textContent = prize.celebration;
        celebrationPopup.classList.add("is-active");
        celebrationPopup.setAttribute("aria-hidden", "false");
        window.clearTimeout(celebrationTimer);
        celebrationTimer = window.setTimeout(hideCelebration, 1600);
    }

    function renderPlayer(player) {
        player.element.style.left = `${player.x}px`;
        player.element.style.top = `${player.y}px`;
    }

    function renderBall() {
        ball.style.left = `${ballX}px`;
        ball.style.top = `${ballY}px`;
    }

    function getPlayerCenter(player) {
        return {
            x: player.x + playerWidth / 2,
            y: player.y + playerHeight / 2,
        };
    }

    function getBallCenter() {
        return {
            x: ballX + ballSize / 2,
            y: ballY + ballSize / 2,
        };
    }

    function getGoalkeeperHomeY(goalSide) {
        if (goalSide === "top") {
            return 28;
        }

        return field.clientHeight - goalkeeperHeight - 28;
    }

    function keepRamosOutOfGoalpost() {
        const ramos = players.away;
        const topGoalLeft = topGoal.offsetLeft;
        const topGoalRight = topGoalLeft + topGoal.offsetWidth;
        const bottomGoalLeft = bottomGoal.offsetLeft;
        const bottomGoalRight = bottomGoalLeft + bottomGoal.offsetWidth;
        const ramosLeft = ramos.x;
        const ramosRight = ramos.x + playerWidth;
        const overlapsTopGoal =
            ramosRight > topGoalLeft + 8 && ramosLeft < topGoalRight - 8;
        const overlapsBottomGoal =
            ramosRight > bottomGoalLeft + 8 && ramosLeft < bottomGoalRight - 8;

        if (overlapsTopGoal) {
            ramos.y = Math.max(
                ramos.y,
                topGoal.offsetTop + topGoal.offsetHeight + 6,
            );
        }

        if (overlapsBottomGoal) {
            ramos.y = Math.min(
                ramos.y,
                bottomGoal.offsetTop - playerHeight - 6,
            );
        }
    }

    function getDistance(pointA, pointB) {
        return Math.hypot(pointA.x - pointB.x, pointA.y - pointB.y);
    }

    function positionBallOnOwner() {
        if (!ballOwner) {
            return;
        }

        const owner = players[ballOwner];
        const boundsWidth = field.clientWidth;
        const boundsHeight = field.clientHeight;
        const dirX = owner.lastDirX || owner.defaultDirX;
        const dirY = owner.lastDirY || owner.defaultDirY;
        const ownerCenter = getPlayerCenter(owner);
        ballX = clamp(
            ownerCenter.x - ballSize / 2 + dirX * 18,
            fieldPadding,
            boundsWidth - ballSize - fieldPadding,
        );
        ballY = clamp(
            ownerCenter.y - ballSize / 2 + dirY * 18,
            fieldPadding,
            boundsHeight - ballSize - fieldPadding,
        );
    }

    function setBallOwner(teamKey, text) {
        ballOwner = teamKey;
        ballVX = 0;
        ballVY = 0;
        possessionCooldown = 14;
        field.classList.remove("is-shot-active");
        ball.classList.remove("is-striking");
        positionBallOnOwner();

        if (text) {
            setMessage(text);
        }
    }

    function getNearestPlayerToBall() {
        const ballCenter = getBallCenter();
        const homeDistance = getDistance(
            getPlayerCenter(players.home),
            ballCenter,
        );
        const awayDistance = getDistance(
            getPlayerCenter(players.away),
            ballCenter,
        );

        return homeDistance <= awayDistance ? players.home : players.away;
    }

    function maybeClaimLooseBall() {
        if (ballOwner || possessionCooldown > 0 || goalLock) {
            return;
        }

        const ballCenter = getBallCenter();
        const homeDistance = getDistance(
            getPlayerCenter(players.home),
            ballCenter,
        );
        const awayDistance = getDistance(
            getPlayerCenter(players.away),
            ballCenter,
        );

        if (
            homeDistance <= ballPickupDistance &&
            homeDistance <= awayDistance
        ) {
            setBallOwner(
                "home",
                "Neymar controls the ball. Attack the top goal!",
            );
            return;
        }

        if (awayDistance <= ballPickupDistance) {
            setBallOwner(
                "away",
                "Ramos controls the ball. Attack the bottom goal!",
            );
        }
    }

    function handleSteal() {
        if (!ballOwner || possessionCooldown > 0 || goalLock) {
            return;
        }

        const owner = players[ballOwner];
        const challenger = players[ballOwner === "home" ? "away" : "home"];

        if (
            getDistance(getPlayerCenter(owner), getPlayerCenter(challenger)) >
            stealDistance
        ) {
            return;
        }

        if (challenger.key === "home") {
            setBallOwner("home", "Neymar steals it! Shoot at the top goal!");
        } else {
            setBallOwner("away", "Ramos steals it! Shoot at the bottom goal!");
        }
    }

    function movePlayerToward(player, targetX, targetY, speed, frameScale) {
        const center = getPlayerCenter(player);
        const offsetX = targetX - center.x;
        const offsetY = targetY - center.y;
        const distance = Math.hypot(offsetX, offsetY);

        if (distance < 1) {
            return;
        }

        const normalizedX = offsetX / distance;
        const normalizedY = offsetY / distance;
        const maxX = field.clientWidth - playerWidth - fieldPadding;
        const maxY = field.clientHeight - playerHeight - fieldPadding;

        player.lastDirX = normalizedX;
        player.lastDirY = normalizedY;
        player.x = clamp(
            player.x + normalizedX * speed * frameScale,
            fieldPadding,
            maxX,
        );
        player.y = clamp(
            player.y + normalizedY * speed * frameScale,
            fieldPadding,
            maxY,
        );

        if (player === players.away) {
            keepRamosOutOfGoalpost();
        }
    }

    function updateAwayAi(frameScale) {
        const away = players.away;
        const goalCenterX = field.clientWidth / 2;
        const bottomTargetY = bottomGoal.offsetTop - 26;
        let targetX = goalCenterX;
        let targetY = bottomTargetY;
        let speedMultiplier = 1.05;

        if (ballOwner === "away") {
            speedMultiplier = 1.02;
        } else if (ballOwner === "home") {
            const homeCenter = getPlayerCenter(players.home);
            targetX = homeCenter.x;
            targetY = homeCenter.y;
            speedMultiplier = 1.12;
        } else {
            const ballCenter = getBallCenter();
            targetX = ballCenter.x;
            targetY = ballCenter.y;
            speedMultiplier = 1.08;
        }

        movePlayerToward(
            away,
            targetX,
            targetY,
            away.baseSpeed * speedMultiplier,
            frameScale,
        );

        if (aiKickCooldown > 0) {
            aiKickCooldown = Math.max(0, aiKickCooldown - frameScale);
        }

        if (ballOwner !== "away" || aiKickCooldown > 0) {
            return;
        }

        const awayCenter = getPlayerCenter(away);
        const alignedWithGoal = Math.abs(awayCenter.x - goalCenterX) < 120;
        const advancedEnough = awayCenter.y > field.clientHeight * 0.56;

        if (alignedWithGoal && advancedEnough) {
            aiKickCooldown = 34;
            kickBall("away");
        }
    }

    function updateGoalkeeper(keeper, frameScale) {
        const goalLeft = keeper.goalElement.offsetLeft;
        const goalRight = goalLeft + keeper.goalElement.offsetWidth;
        const trackMinX = Math.max(fieldPadding, goalLeft - 18);
        const trackMaxX = Math.min(
            field.clientWidth - goalkeeperWidth - fieldPadding,
            goalRight - goalkeeperWidth + 18,
        );
        const ballCenter = getBallCenter();
        const targetX = clamp(
            ballCenter.x - goalkeeperWidth / 2,
            trackMinX,
            trackMaxX,
        );
        const dangerBand = 170;
        const targetY =
            keeper.goalSide === "top"
                ? ballCenter.y < dangerBand
                    ? 54
                    : getGoalkeeperHomeY("top")
                : ballCenter.y > field.clientHeight - dangerBand
                  ? field.clientHeight - goalkeeperHeight - 54
                  : getGoalkeeperHomeY("bottom");

        movePlayerToward(
            keeper,
            targetX + goalkeeperWidth / 2,
            targetY + goalkeeperHeight / 2,
            keeper.baseSpeed,
            frameScale,
        );
    }

    function tryGoalkeeperSave(keeper) {
        if (goalLock || ballOwner) {
            return false;
        }

        const ballCenter = getBallCenter();
        const keeperCenter = getPlayerCenter(keeper);
        const isThreateningShot =
            keeper.goalSide === "top" ? ballVY < -0.35 : ballVY > 0.35;
        const inSaveZone =
            keeper.goalSide === "top"
                ? ballCenter.y <= 132
                : ballCenter.y >= field.clientHeight - 132;

        if (!isThreateningShot || !inSaveZone) {
            return false;
        }

        if (getDistance(keeperCenter, ballCenter) > goalkeeperSaveDistance) {
            return false;
        }

        const clearDirectionY = keeper.goalSide === "top" ? 1 : -1;
        const centerBias = clamp(
            (ballCenter.x - keeperCenter.x) / (goalkeeperWidth / 2),
            -0.9,
            0.9,
        );

        ballX = clamp(
            keeperCenter.x - ballSize / 2 + centerBias * 18,
            fieldPadding,
            field.clientWidth - ballSize - fieldPadding,
        );
        ballY = clamp(
            keeperCenter.y - ballSize / 2 + clearDirectionY * 30,
            fieldPadding,
            field.clientHeight - ballSize - fieldPadding,
        );
        ballVX = centerBias * 4.8;
        ballVY = clearDirectionY * 6.8;
        possessionCooldown = 12;
        setMessage(`${keeper.name} makes the save!`);
        return true;
    }

    function updateGoalkeepers(frameScale) {
        updateGoalkeeper(goalkeepers.away, frameScale);
        updateGoalkeeper(goalkeepers.home, frameScale);
    }

    function updatePlayerMovement(player, frameScale) {
        let moveX = 0;
        let moveY = 0;

        if (pressedKeys.has(player.move.left)) {
            moveX -= 1;
        }

        if (pressedKeys.has(player.move.right)) {
            moveX += 1;
        }

        if (pressedKeys.has(player.move.up)) {
            moveY -= 1;
        }

        if (pressedKeys.has(player.move.down)) {
            moveY += 1;
        }

        if (!moveX && !moveY) {
            return;
        }

        const magnitude = Math.hypot(moveX, moveY) || 1;
        const normalizedX = moveX / magnitude;
        const normalizedY = moveY / magnitude;
        const maxX = field.clientWidth - playerWidth - fieldPadding;
        const maxY = field.clientHeight - playerHeight - fieldPadding;

        player.lastDirX = normalizedX;
        player.lastDirY = normalizedY;
        player.x = clamp(
            player.x + normalizedX * player.baseSpeed * frameScale,
            fieldPadding,
            maxX,
        );
        player.y = clamp(
            player.y + normalizedY * player.baseSpeed * frameScale,
            fieldPadding,
            maxY,
        );

        if (player === players.away) {
            keepRamosOutOfGoalpost();
        }
    }

    function kickBall(teamKey) {
        if (goalLock) {
            return;
        }

        const kicker = teamKey ? players[teamKey] : getNearestPlayerToBall();

        if (!kicker) {
            return;
        }

        if (ballOwner && ballOwner !== kicker.key) {
            return;
        }

        if (!ballOwner) {
            const distanceToBall = getDistance(
                getPlayerCenter(kicker),
                getBallCenter(),
            );

            if (distanceToBall > ballPickupDistance + 10) {
                return;
            }
        }

        unlockCrowdAudio();
        ballOwner = null;
        possessionCooldown = 10;
        field.classList.add("is-shot-active");
        ball.classList.add("is-striking");

        const dirX = kicker.lastDirX || kicker.defaultDirX;
        const dirY = kicker.lastDirY || kicker.defaultDirY;
        const goalBiasY = kicker.key === "home" ? -1.08 : 1.08;
        const goalCenterX = field.clientWidth / 2;
        const kickerCenter = getPlayerCenter(kicker);
        const angleBiasX = clamp(
            (goalCenterX - kickerCenter.x) / (field.clientWidth / 2),
            -0.5,
            0.5,
        );

        ballX = clamp(
            kickerCenter.x - ballSize / 2 + dirX * 20,
            fieldPadding,
            field.clientWidth - ballSize - fieldPadding,
        );
        ballY = clamp(
            kickerCenter.y - ballSize / 2 + dirY * 20,
            fieldPadding,
            field.clientHeight - ballSize - fieldPadding,
        );
        ballVX = (dirX * 2.2 + angleBiasX * 3.1) * kickSpeed;
        ballVY = (dirY * 0.35 + goalBiasY) * kickSpeed;

        if (Math.abs(ballVY) < 5.8) {
            ballVY = goalBiasY * 5.8;
        }

        setMessage(
            `${kicker.name} shoots toward the ${kicker.key === "home" ? "top" : "bottom"} goal!`,
        );
    }

    function isBallInsideGoal(goalElement, side) {
        const goalLeft = goalElement.offsetLeft;
        const goalRight = goalLeft + goalElement.offsetWidth;
        const goalTop = goalElement.offsetTop;
        const goalBottom = goalTop + goalElement.offsetHeight;
        const ballCenterX = ballX + ballSize / 2;
        const ballTop = ballY;
        const ballBottom = ballY + ballSize;
        const withinGoalWidth =
            ballCenterX >= goalLeft + 8 && ballCenterX <= goalRight - 8;

        if (!withinGoalWidth) {
            return false;
        }

        if (side === "top") {
            return ballTop <= goalBottom + 6;
        }

        return ballBottom >= goalTop - 6;
    }

    function updateLooseBall(frameScale) {
        const maxX = field.clientWidth - ballSize - fieldPadding;
        const maxY = field.clientHeight - ballSize - fieldPadding;
        ballX += ballVX * frameScale;
        ballY += ballVY * frameScale;
        ballVX *= Math.pow(0.988, frameScale);
        ballVY *= Math.pow(0.988, frameScale);

        if (ballX <= fieldPadding) {
            ballX = fieldPadding;
            ballVX = Math.abs(ballVX) * 0.82;
        }

        if (ballX >= maxX) {
            ballX = maxX;
            ballVX = -Math.abs(ballVX) * 0.82;
        }

        if (ballY <= fieldPadding && !isBallInsideGoal(topGoal, "top")) {
            ballY = fieldPadding;
            ballVY = Math.abs(ballVY) * 0.82;
        }

        if (ballY >= maxY && !isBallInsideGoal(bottomGoal, "bottom")) {
            ballY = maxY;
            ballVY = -Math.abs(ballVY) * 0.82;
        }

        if (Math.abs(ballVX) < 0.06) {
            ballVX = 0;
        }

        if (Math.abs(ballVY) < 0.06) {
            ballVY = 0;
            field.classList.remove("is-shot-active");
            ball.classList.remove("is-striking");
        }
    }

    function scoreGoal(teamKey) {
        if (goalLock) {
            return;
        }

        goalLock = true;
        ballOwner = null;
        ballVX = 0;
        ballVY = 0;
        field.classList.remove("is-shot-active");
        ball.classList.remove("is-striking");

        if (teamKey === "home") {
            homeGoals += 1;
        } else {
            awayGoals += 1;
        }

        updateScoreboard();
        const totalGoals = homeGoals + awayGoals;
        const prize = getPrizeForGoal(totalGoals, players[teamKey].name);
        updatePrize(prize, true);
        showCelebration(teamKey, prize);
        playCrowdCheer();
        setMessage(
            `${players[teamKey].name} scores! ${players[teamKey].name} attacks again after the restart.`,
        );
        window.clearTimeout(restartTimer);
        restartTimer = window.setTimeout(() => {
            goalLock = false;
            resetPositions(teamKey, false);
        }, 1750);
    }

    function checkForGoal() {
        if (goalLock) {
            return;
        }

        if (isBallInsideGoal(topGoal, "top")) {
            scoreGoal("home");
            return;
        }

        if (isBallInsideGoal(bottomGoal, "bottom")) {
            scoreGoal("away");
        }
    }

    function resetPositions(ownerKey = "home", resetMessage = true) {
        const mode = getCurrentMode();
        const centerX = field.clientWidth / 2 - playerWidth / 2;
        players.home.x = centerX;
        players.home.y = field.clientHeight - playerHeight - 64;
        players.away.x = centerX;
        players.away.y = 64;
        players.home.lastDirX = 0;
        players.home.lastDirY = -1;
        players.away.lastDirX = 0;
        players.away.lastDirY = 1;
        goalkeepers.away.x = field.clientWidth / 2 - goalkeeperWidth / 2;
        goalkeepers.away.y = getGoalkeeperHomeY("top");
        goalkeepers.home.x = field.clientWidth / 2 - goalkeeperWidth / 2;
        goalkeepers.home.y = getGoalkeeperHomeY("bottom");
        ballOwner = ownerKey;
        possessionCooldown = 18;
        ballVX = 0;
        ballVY = 0;
        aiKickCooldown = 0;
        positionBallOnOwner();
        renderPlayer(players.home);
        renderPlayer(players.away);
        renderPlayer(goalkeepers.away);
        renderPlayer(goalkeepers.home);
        renderBall();

        if (resetMessage) {
            setMessage(mode.readyMessage);
        }
    }

    function resetMatch() {
        window.clearTimeout(restartTimer);
        window.clearTimeout(celebrationTimer);
        window.clearTimeout(prizeTimer);
        hideCelebration();
        homeGoals = 0;
        awayGoals = 0;
        goalLock = false;
        updateScoreboard();
        updatePrize(lockedPrize, false);
        resetPositions("home", true);
    }

    function animate(timestamp) {
        if (!lastFrameTime) {
            lastFrameTime = timestamp;
        }

        const frameScale = Math.min((timestamp - lastFrameTime) / 16.6667, 2.2);
        lastFrameTime = timestamp;

        if (possessionCooldown > 0) {
            possessionCooldown = Math.max(0, possessionCooldown - frameScale);
        }

        if (!goalLock) {
            updatePlayerMovement(players.home, frameScale);

            if (currentMatchMode === "solo") {
                updateAwayAi(frameScale);
            } else {
                updatePlayerMovement(players.away, frameScale);
            }

            updateGoalkeepers(frameScale);

            if (ballOwner) {
                positionBallOnOwner();
            } else {
                updateLooseBall(frameScale);
            }

            tryGoalkeeperSave(goalkeepers.away);
            tryGoalkeeperSave(goalkeepers.home);

            handleSteal();
            maybeClaimLooseBall();

            if (ballOwner) {
                positionBallOnOwner();
            }

            checkForGoal();
        }

        renderPlayer(players.home);
        renderPlayer(players.away);
        renderPlayer(goalkeepers.away);
        renderPlayer(goalkeepers.home);
        renderBall();
        window.requestAnimationFrame(animate);
    }

    function handleKeydown(event) {
        if (!trackedKeys.has(event.code)) {
            return;
        }

        if (
            currentMatchMode === "solo" &&
            (event.code === players.away.kick ||
                Object.values(players.away.move).includes(event.code))
        ) {
            return;
        }

        event.preventDefault();
        unlockCrowdAudio();

        if (pressedKeys.has(event.code)) {
            return;
        }

        pressedKeys.add(event.code);

        if (event.code === players.home.kick) {
            kickBall("home");
        }

        if (event.code === players.away.kick) {
            kickBall("away");
        }
    }

    function handleKeyup(event) {
        pressedKeys.delete(event.code);
    }

    function syncFullscreenButton() {
        const isFullscreen = document.fullscreenElement === fullscreenTarget;
        fullscreenButton.textContent = isFullscreen
            ? "Exit Fullscreen"
            : "Fullscreen";
        fullscreenButton.setAttribute("aria-pressed", String(isFullscreen));
    }

    function toggleFullscreen() {
        if (!document.fullscreenEnabled) {
            setMessage("Fullscreen is not supported in this browser.");
            return;
        }

        const fullscreenAction =
            document.fullscreenElement === fullscreenTarget
                ? document.exitFullscreen()
                : fullscreenTarget.requestFullscreen();

        fullscreenAction
            .then(() => {
                field.focus();
            })
            .catch(() => {
                setMessage("Could not switch fullscreen mode.");
            });
    }

    resetButton.addEventListener("click", () => {
        resetMatch();
    });

    modeButtons.forEach((button) => {
        button.addEventListener("click", () => {
            setMatchMode(button.dataset.matchMode);
        });
    });

    shootButton.addEventListener("click", () => {
        unlockCrowdAudio();
        kickBall(ballOwner || getNearestPlayerToBall().key);
        field.focus();
    });

    fullscreenButton.addEventListener("click", () => {
        toggleFullscreen();
    });

    field.addEventListener("click", () => {
        unlockCrowdAudio();
        field.focus();
    });

    document.addEventListener("fullscreenchange", () => {
        syncFullscreenButton();
        field.focus();
    });

    window.addEventListener("resize", () => {
        lastFrameTime = 0;
        resetPositions(ballOwner || "home", false);
        setMessage(getCurrentMode().resizeMessage);
    });

    document.addEventListener("keydown", handleKeydown);
    document.addEventListener("keyup", handleKeyup);

    syncFullscreenButton();
    syncMatchModeUI();
    updateScoreboard();
    updatePrize(lockedPrize, false);
    hideCelebration();
    resetPositions("home", true);
    window.requestAnimationFrame(animate);
}
