const field = document.getElementById("football-field");

if (field) {
    const ball = document.getElementById("football");
    const striker = document.getElementById("striker");
    const defender = document.getElementById("defender");
    const keeper = document.getElementById("keeper");
    const goal = document.getElementById("goal-post");
    const goalCount = document.getElementById("goal-count");
    const saveCount = document.getElementById("save-count");
    const message = document.getElementById("game-message");
    const resetButton = document.getElementById("reset-game");
    const shootButton = document.getElementById("shoot-ball");
    const controlButtons = document.querySelectorAll(".control-button");

    let goals = 0;
    let saves = 0;
    let playerX = 0;
    let playerY = 0;
    let ballX = 0;
    let ballY = 0;
    let defenderX = 0;
    let defenderY = 0;
    let defenderDirection = 1;
    let keeperX = 0;
    let keeperDirection = 1;
    let keeperDiveOffsetX = 0;
    let keeperDiveOffsetY = 0;
    let keeperDiveRotation = 0;
    let keeperDiveTimer = 0;
    let shotActive = false;
    let shotVX = 0;
    let shotVY = 0;
    let restartTimer = 0;
    let dribblePhase = 0;
    let lastMoveDX = 0;

    const step = 18;
    const defenderSpeed = 3.1;
    const keeperSpeed = 4.8;
    const keeperDiveDistance = 72;
    const shotLift = -9;
    const fieldPadding = 12;

    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

    function updateScore() {
        goalCount.textContent = goals;
        saveCount.textContent = saves;
    }

    function setMessage(text) {
        message.textContent = text;
    }

    function syncBallToPlayer() {
        const dribbleOffsetX = Math.sin(dribblePhase) * 8 + lastMoveDX * 4;
        const dribbleOffsetY = Math.abs(Math.cos(dribblePhase)) * 4;

        ballX =
            playerX +
            striker.offsetWidth / 2 -
            ball.offsetWidth / 2 +
            dribbleOffsetX;
        ballY = playerY - ball.offsetHeight + 10 + dribbleOffsetY;
        placeBall();
        ball.style.transform = `rotate(${Math.sin(dribblePhase) * 18}deg)`;
    }

    function placePlayer() {
        const maxX = field.clientWidth - striker.offsetWidth - fieldPadding;
        const minY = Math.max(field.clientHeight * 0.55, 220);
        const maxY = field.clientHeight - striker.offsetHeight - 26;

        playerX = clamp(playerX, fieldPadding, maxX);
        playerY = clamp(playerY, minY, maxY);

        striker.style.left = `${playerX}px`;
        striker.style.top = `${playerY}px`;

        if (!shotActive) {
            syncBallToPlayer();
        }
    }

    function placeBall() {
        const maxX = field.clientWidth - ball.offsetWidth;
        const maxY = field.clientHeight - ball.offsetHeight - 22;
        ballX = clamp(ballX, 0, maxX);
        ballY = clamp(ballY, 0, maxY);
        ball.style.left = `${ballX}px`;
        ball.style.top = `${ballY}px`;
    }

    function placeDefender() {
        const maxX = field.clientWidth - defender.offsetWidth - fieldPadding;
        const minY = 160;
        const maxY = field.clientHeight - defender.offsetHeight - 150;

        defenderX = clamp(defenderX, fieldPadding, maxX);
        defenderY = clamp(defenderY, minY, maxY);
        defender.style.left = `${defenderX}px`;
        defender.style.top = `${defenderY}px`;
    }

    function resetDefender() {
        defenderX = (field.clientWidth - defender.offsetWidth) / 2;
        defenderY = clamp(field.clientHeight * 0.48, 180, 260);
        defenderDirection = 1;
        placeDefender();
    }

    function resetPlayerAndBall(text) {
        shotActive = false;
        shotVX = 0;
        shotVY = 0;
        dribblePhase = 0;
        lastMoveDX = 0;
        window.clearTimeout(keeperDiveTimer);
        resetKeeperDive();
        playerX = (field.clientWidth - striker.offsetWidth) / 2;
        playerY = field.clientHeight - striker.offsetHeight - 34;
        resetDefender();
        placePlayer();

        if (text) {
            setMessage(text);
        }
    }

    function placeKeeper() {
        const maxX = field.clientWidth - keeper.offsetWidth - fieldPadding;
        keeperX = clamp(keeperX, fieldPadding, maxX);
        keeper.style.left = `${keeperX}px`;
    }

    function updateKeeperDive() {
        keeper.style.setProperty("--keeper-dive-x", `${keeperDiveOffsetX}px`);
        keeper.style.setProperty("--keeper-dive-y", `${keeperDiveOffsetY}px`);
        keeper.style.setProperty(
            "--keeper-dive-rotate",
            `${keeperDiveRotation}deg`,
        );
    }

    function resetKeeperDive() {
        keeperDiveOffsetX = 0;
        keeperDiveOffsetY = 0;
        keeperDiveRotation = 0;
        updateKeeperDive();
    }

    function triggerKeeperDive(targetX) {
        const keeperCenter = keeperX + keeper.offsetWidth / 2;
        const diveOffsetX = clamp(
            targetX - keeperCenter,
            -keeperDiveDistance,
            keeperDiveDistance,
        );
        const diveDirection = diveOffsetX === 0 ? 0 : Math.sign(diveOffsetX);
        const diveAmount = Math.abs(diveOffsetX) / keeperDiveDistance;

        keeperDiveOffsetX = diveOffsetX;
        keeperDiveOffsetY = 10 + diveAmount * 8;
        keeperDiveRotation = diveDirection * (8 + diveAmount * 14);
        updateKeeperDive();
    }

    function releaseKeeperDive() {
        window.clearTimeout(keeperDiveTimer);
        keeperDiveTimer = window.setTimeout(() => {
            resetKeeperDive();
        }, 340);
    }

    function resetKeeper() {
        keeperX = (field.clientWidth - keeper.offsetWidth) / 2;
        resetKeeperDive();
        placeKeeper();
    }

    function rectanglesOverlap(first, second) {
        return (
            first.right > second.left &&
            first.left < second.right &&
            first.bottom > second.top &&
            first.top < second.bottom
        );
    }

    function getDefenderBounds() {
        return {
            left: defenderX + 8,
            right: defenderX + defender.offsetWidth - 8,
            top: defenderY + 10,
            bottom: defenderY + defender.offsetHeight - 24,
        };
    }

    function playerHitsDefender() {
        return rectanglesOverlap(
            {
                left: playerX + 8,
                right: playerX + striker.offsetWidth - 8,
                top: playerY + 10,
                bottom: playerY + striker.offsetHeight - 24,
            },
            getDefenderBounds(),
        );
    }

    function ballHitsDefender() {
        return rectanglesOverlap(
            {
                left: ballX,
                right: ballX + ball.offsetWidth,
                top: ballY,
                bottom: ballY + ball.offsetHeight,
            },
            getDefenderBounds(),
        );
    }

    function ballHitsKeeper() {
        const ballLeft = ballX;
        const ballRight = ballX + ball.offsetWidth;
        const ballTop = ballY;
        const ballBottom = ballY + ball.offsetHeight;
        const keeperTop = keeper.offsetTop + keeperDiveOffsetY + 14;
        const keeperBottom = keeperTop + keeper.offsetHeight - 18;
        const keeperLeft = keeperX + keeperDiveOffsetX + 6;
        const keeperRight = keeperLeft + keeper.offsetWidth - 12;

        return (
            ballRight > keeperLeft &&
            ballLeft < keeperRight &&
            ballBottom > keeperTop &&
            ballTop < keeperBottom
        );
    }

    function ballIsGoal() {
        const goalLeft = (field.clientWidth - goal.offsetWidth) / 2;
        const goalRight = goalLeft + goal.offsetWidth;
        const ballCenter = ballX + ball.offsetWidth / 2;
        const ballTop = ballY + ball.offsetHeight / 2;

        return (
            ballTop <= goal.offsetTop + goal.offsetHeight &&
            ballCenter > goalLeft + 8 &&
            ballCenter < goalRight - 8
        );
    }

    function flashGoal() {
        field.classList.add("goal-flash");
        window.setTimeout(() => field.classList.remove("goal-flash"), 300);
    }

    function restartPlay(text) {
        window.clearTimeout(restartTimer);
        restartTimer = window.setTimeout(() => {
            resetPlayerAndBall(text);
        }, 320);
    }

    function resolveShot() {
        if (!shotActive) {
            return;
        }

        if (ballHitsDefender()) {
            shotActive = false;
            releaseKeeperDive();
            restartPlay("Ramos blocked the shot! Dribble around him first.");
            return;
        }

        if (ballHitsKeeper()) {
            shotActive = false;
            releaseKeeperDive();
            saves += 1;
            updateScore();
            restartPlay("Brilliant save by the goalkeeper!");
            return;
        }

        if (ballIsGoal()) {
            shotActive = false;
            releaseKeeperDive();
            goals += 1;
            updateScore();
            flashGoal();
            restartPlay("Goal! Fantastic finish from the striker!");
            return;
        }

        if (ballY + ball.offsetHeight / 2 <= 0) {
            shotActive = false;
            releaseKeeperDive();
            restartPlay("Shot missed the target. Try again!");
        }
    }

    function movePlayer(dx, dy) {
        if (shotActive) {
            return;
        }

        const previousX = playerX;
        const previousY = playerY;

        lastMoveDX = dx;
        dribblePhase += 0.85 + Math.abs(dx) * 0.5 + Math.abs(dy) * 0.3;
        playerX += dx * step;
        playerY += dy * step;
        placePlayer();

        if (playerHitsDefender()) {
            playerX = previousX;
            playerY = previousY;
            dribblePhase += 0.45;
            placePlayer();
            setMessage("Ramos stepped in. Dribble past him to create space!");
        }

        field.focus();
    }

    function shootBall() {
        if (shotActive) {
            return;
        }

        const goalCenter = field.clientWidth / 2;
        const ballCenter = ballX + ball.offsetWidth / 2;

        shotActive = true;
        shotVX = clamp((goalCenter - ballCenter) / 26, -3.2, 3.2);
        shotVY = shotLift;
        triggerKeeperDive(ballCenter);
        setMessage("Shot taken! Beat the goalkeeper!");
        field.focus();
    }

    function handleKeydown(event) {
        const moves = {
            ArrowUp: [0, -1],
            ArrowDown: [0, 1],
            ArrowLeft: [-1, 0],
            ArrowRight: [1, 0],
            w: [0, -1],
            s: [0, 1],
            a: [-1, 0],
            d: [1, 0],
            W: [0, -1],
            S: [0, 1],
            A: [-1, 0],
            D: [1, 0],
        };

        if (event.code === "Space") {
            event.preventDefault();
            shootBall();
            return;
        }

        if (!moves[event.key]) {
            return;
        }

        event.preventDefault();
        movePlayer(...moves[event.key]);
    }

    function animateKeeper() {
        const maxX = field.clientWidth - keeper.offsetWidth - fieldPadding;
        const activeKeeperSpeed = shotActive ? keeperSpeed * 1.15 : keeperSpeed;

        const defenderTargetX = shotActive
            ? ballX + ball.offsetWidth / 2 - defender.offsetWidth / 2
            : playerX + striker.offsetWidth / 2 - defender.offsetWidth / 2;
        const defenderTargetY = shotActive
            ? clamp(
                  ballY + 40,
                  170,
                  field.clientHeight - defender.offsetHeight - 150,
              )
            : clamp(
                  playerY - 120,
                  170,
                  field.clientHeight - defender.offsetHeight - 150,
              );
        const defenderDeltaX = defenderTargetX - defenderX;
        const defenderDeltaY = defenderTargetY - defenderY;

        if (Math.abs(defenderDeltaX) > 2) {
            defenderDirection = defenderDeltaX < 0 ? -1 : 1;
            defenderX +=
                defenderDirection *
                Math.min(defenderSpeed, Math.abs(defenderDeltaX));
        }

        if (Math.abs(defenderDeltaY) > 1) {
            defenderY +=
                Math.sign(defenderDeltaY) *
                Math.min(defenderSpeed * 0.55, Math.abs(defenderDeltaY));
        }

        placeDefender();

        if (shotActive) {
            ballX += shotVX;
            ballY += shotVY;
            shotVY += 0.05;
            placeBall();
            ball.style.transform = `rotate(${(ballX - ballY) * 1.4}deg)`;
            const ballCenter = ballX + ball.offsetWidth / 2;
            const keeperCenter = keeperX + keeper.offsetWidth / 2;

            if (Math.abs(ballCenter - keeperCenter) > 4) {
                keeperDirection = ballCenter < keeperCenter ? -1 : 1;
            }

            keeperX += keeperDirection * activeKeeperSpeed;
            keeperX = clamp(keeperX, fieldPadding, maxX);
            placeKeeper();
            triggerKeeperDive(ballCenter);
            resolveShot();
        } else {
            keeperX += keeperDirection * activeKeeperSpeed;

            if (keeperX <= fieldPadding || keeperX >= maxX) {
                keeperDirection *= -1;
                keeperX = clamp(keeperX, fieldPadding, maxX);
            }

            placeKeeper();
        }

        window.requestAnimationFrame(animateKeeper);
    }

    controlButtons.forEach((button) => {
        button.addEventListener("click", () => {
            movePlayer(Number(button.dataset.dx), Number(button.dataset.dy));
        });
    });

    shootButton.addEventListener("click", () => {
        shootBall();
    });

    resetButton.addEventListener("click", () => {
        window.clearTimeout(restartTimer);
        window.clearTimeout(keeperDiveTimer);
        goals = 0;
        saves = 0;
        updateScore();
        keeperDirection = 1;
        resetKeeper();
        resetPlayerAndBall("Game reset. Move the player and shoot!");
    });

    field.addEventListener("click", () => field.focus());
    window.addEventListener("resize", () => {
        window.clearTimeout(restartTimer);
        window.clearTimeout(keeperDiveTimer);
        resetKeeper();
        resetPlayerAndBall("Field resized. Line up another shot!");
    });
    document.addEventListener("keydown", handleKeydown);

    updateScore();
    resetKeeper();
    resetPlayerAndBall(
        "Use Arrow Keys or W A S D to move, then press Space or Shoot.",
    );
    animateKeeper();
}
