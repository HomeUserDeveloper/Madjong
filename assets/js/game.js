(function () {
  const boardEl = $("#board");
  const boardWrapEl = $(".board-wrap");
  const boardPerspectiveEl = $(".board-perspective");
  const gameShellEl = $(".game-shell");
  const scoreEl = $("#score");
  const tilesLeftEl = $("#tilesLeft");
  const pairsCountEl = $("#pairsCount");
  const timerEl = $("#timer");
  const messageModal = new bootstrap.Modal(document.getElementById("messageModal"));

  const SYMBOL_COUNT = 36;
  const TILE_W = 82;
  const TILE_H = 106;
  const STEP_X = 86;
  const STEP_Y = 110;
  const HALF_STEP_X = STEP_X / 2;
  const HALF_STEP_Y = STEP_Y / 2;
  const LEVEL_OFFSET_X = 14;
  const LEVEL_OFFSET_Y = -14;
  const SYMBOL_SETS = [
    {
      name: "Классика",
      glyphs: [
        "🀇", "🀈", "🀉", "🀊", "🀋", "🀌", "🀍", "🀎", "🀏",
        "🀐", "🀑", "🀒", "🀓", "🀔", "🀕", "🀖", "🀗", "🀘",
        "🀙", "🀚", "🀛", "🀜", "🀝", "🀞", "🀟", "🀠", "🀡",
        "🀀", "🀁", "🀂", "🀃", "🀄", "🀅", "🀆", "🀢", "🀣"
      ]
    },
    {
      name: "Животные",
      glyphs: [
        "🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨",
        "🐯", "🦁", "🐮", "🐷", "🐸", "🐵", "🐔", "🐧", "🐦",
        "🐤", "🦆", "🦅", "🦉", "🦇", "🐺", "🐗", "🐴", "🦄",
        "🐝", "🐛", "🦋", "🐌", "🐞", "🐢", "🐍", "🦎", "🦖"
      ]
    },
    {
      name: "Дом",
      glyphs: [
        "🏠", "🛋️", "🪑", "🛏️", "🛁", "🚿", "🪞", "🕰️", "🖼️",
        "🪟", "🚪", "🧹", "🧺", "🧻", "🪥", "🧴", "🧼", "🍽️",
        "🥄", "🍴", "🔪", "🍳", "🫖", "☕", "🧊", "🧯", "💡",
        "🔦", "🔌", "📺", "🖥️", "🖨️", "📱", "📷", "🗑️", "🧷"
      ]
    },
    {
      name: "Цветы",
      glyphs: [
        "🌹", "🌷", "🌺", "🌸", "🌼", "🌻", "🪻", "🏵️", "💐",
        "🌿", "☘️", "🍀", "🍃", "🍂", "🍁", "🌱", "🪴", "🌵",
        "🌴", "🎍", "🎋", "🍄", "🌾", "🌳", "🌲", "🥀", "🪸",
        "🍓", "🍒", "🍇", "🍉", "🍊", "🍋", "🍍", "🥝", "🌰"
      ]
    },
    {
      name: "Смайлы",
      glyphs: [
        "😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣", "🙂",
        "🙃", "😉", "😊", "😇", "🥰", "😍", "🤩", "😘", "😗",
        "😚", "😙", "😋", "😛", "😜", "🤪", "😝", "🤑", "🤗",
        "🤭", "🤫", "🤔", "🤐", "🤨", "😐", "😑", "😶", "🫥"
      ]
    }
  ];

  const state = {
    tiles: [],
    selectedTileId: null,
    score: 0,
    startTime: Date.now(),
    timerInterval: null,
    soundEnabled: true,
    audioCtx: null,
    fitMode: "fixed",
    symbolSetIndex: 0
  };

  function getAvailableBoardHeight(minHeight) {
    const wrapRect = boardWrapEl[0].getBoundingClientRect();
    let bottomLimit = window.innerHeight - 20;

    if (gameShellEl.length) {
      const shellRect = gameShellEl[0].getBoundingClientRect();
      bottomLimit = Math.min(bottomLimit, shellRect.bottom - 16);
    }

    return Math.max(minHeight, Math.floor(bottomLimit - wrapRect.top));
  }

  function addRow(positions, z, y, startX, count, step = 1) {
    for (let i = 0; i < count; i += 1) {
      positions.push({ x: startX + (i * step), y, z });
    }
  }

  function addCenteredRows(positions, widths, z, startY, centerX = 7.5) {
    widths.forEach((width, rowIndex) => {
      const y = startY + rowIndex;
      const startX = centerX - ((width - 1) / 2);

      for (let offset = 0; offset < width; offset += 1) {
        positions.push({ x: startX + offset, y, z });
      }
    });
  }

  function createLayout() {
    // Exact Turtle coordinates from cheshire137/Mahjong layouts/turtle.txt.
    // Their board uses a half-tile grid: x/y advance by 2 for adjacent tiles,
    // while odd values like 13,7,4 place the top tile centered over four below.
    const turtleCoords = [
      [0, 7, 0],
      [2, 0, 0], [2, 6, 0], [2, 8, 0], [2, 14, 0],
      [4, 0, 0], [4, 4, 0], [4, 6, 0], [4, 8, 0], [4, 10, 0], [4, 14, 0],
      [6, 0, 0], [6, 2, 0], [6, 4, 0], [6, 6, 0], [6, 8, 0], [6, 10, 0], [6, 12, 0], [6, 14, 0],
      [8, 0, 0], [8, 2, 0], [8, 4, 0], [8, 6, 0], [8, 8, 0], [8, 10, 0], [8, 12, 0], [8, 14, 0],
      [8, 2, 1], [8, 4, 1], [8, 6, 1], [8, 8, 1], [8, 10, 1], [8, 12, 1],
      [10, 0, 0], [10, 2, 0], [10, 4, 0], [10, 6, 0], [10, 8, 0], [10, 10, 0], [10, 12, 0], [10, 14, 0],
      [10, 2, 1], [10, 4, 1], [10, 6, 1], [10, 8, 1], [10, 10, 1], [10, 12, 1],
      [10, 4, 2], [10, 6, 2], [10, 8, 2], [10, 10, 2],
      [12, 0, 0], [12, 2, 0], [12, 4, 0], [12, 6, 0], [12, 8, 0], [12, 10, 0], [12, 12, 0], [12, 14, 0],
      [12, 2, 1], [12, 4, 1], [12, 6, 1], [12, 8, 1], [12, 10, 1], [12, 12, 1],
      [12, 4, 2], [12, 6, 2], [12, 8, 2], [12, 10, 2],
      [12, 6, 3], [12, 8, 3],
      [13, 7, 4],
      [14, 0, 0], [14, 2, 0], [14, 4, 0], [14, 6, 0], [14, 8, 0], [14, 10, 0], [14, 12, 0], [14, 14, 0],
      [14, 2, 1], [14, 4, 1], [14, 6, 1], [14, 8, 1], [14, 10, 1], [14, 12, 1],
      [14, 4, 2], [14, 6, 2], [14, 8, 2], [14, 10, 2],
      [14, 6, 3], [14, 8, 3],
      [16, 0, 0], [16, 2, 0], [16, 4, 0], [16, 6, 0], [16, 8, 0], [16, 10, 0], [16, 12, 0], [16, 14, 0],
      [16, 2, 1], [16, 4, 1], [16, 6, 1], [16, 8, 1], [16, 10, 1], [16, 12, 1],
      [16, 4, 2], [16, 6, 2], [16, 8, 2], [16, 10, 2],
      [18, 0, 0], [18, 2, 0], [18, 4, 0], [18, 6, 0], [18, 8, 0], [18, 10, 0], [18, 12, 0], [18, 14, 0],
      [18, 2, 1], [18, 4, 1], [18, 6, 1], [18, 8, 1], [18, 10, 1], [18, 12, 1],
      [20, 0, 0], [20, 2, 0], [20, 4, 0], [20, 6, 0], [20, 8, 0], [20, 10, 0], [20, 12, 0], [20, 14, 0],
      [22, 0, 0], [22, 4, 0], [22, 6, 0], [22, 8, 0], [22, 10, 0], [22, 14, 0],
      [24, 0, 0], [24, 6, 0], [24, 8, 0], [24, 14, 0],
      [26, 7, 0],
      [28, 7, 0]
    ];

    const positions = turtleCoords.map(([x, y, z]) => ({ x, y, z }));

    if (positions.length !== 144) {
      throw new Error(`Invalid mahjong layout size: ${positions.length}`);
    }

    return positions;
  }

  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = a[i];
      a[i] = a[j];
      a[j] = temp;
    }
    return a;
  }

  function getCurrentSymbolSet() {
    return SYMBOL_SETS[state.symbolSetIndex] || SYMBOL_SETS[0];
  }

  function symbolGlyph(symbolIndex) {
    const set = getCurrentSymbolSet();
    return set.glyphs[symbolIndex] || String(symbolIndex + 1);
  }

  function symbolColor(symbolIndex) {
    // Color palette applies only to the classic set; other sets keep native glyph look.
    if (getCurrentSymbolSet().name !== "Классика") {
      return "";
    }

    // Wan (Characters): mostly black/ink.
    if (symbolIndex >= 0 && symbolIndex <= 8) {
      return "#1e1f24";
    }

    // Bamboo: traditional green.
    if (symbolIndex >= 9 && symbolIndex <= 17) {
      if (symbolIndex === 9) {
        return "#b61f2d";
      }
      return "#1f7a36";
    }

    // Dots/Circles: primarily blue with red accents.
    if (symbolIndex >= 18 && symbolIndex <= 26) {
      const redAccents = new Set([18, 22, 26]);
      return redAccents.has(symbolIndex) ? "#bc2b2b" : "#1f4fa8";
    }

    // Winds: black.
    if (symbolIndex >= 27 && symbolIndex <= 30) {
      return "#1e1f24";
    }

    // Dragons: red / green / white-gray.
    if (symbolIndex === 31) {
      return "#c62020";
    }

    if (symbolIndex === 32) {
      return "#1f8a3d";
    }

    if (symbolIndex === 33) {
      return "#6f7682";
    }

    // Flowers/Seasons: colorful marking.
    if (symbolIndex === 34) {
      return "#c13d8f";
    }

    if (symbolIndex === 35) {
      return "#6a46c8";
    }

    return "#1e1f24";
  }

  function updateSymbolSetButton() {
    const set = getCurrentSymbolSet();
    const label = `Набор: ${set.name}`;
    $("#symbolSetBtn")
      .attr("title", label)
      .attr("data-tooltip", label)
      .attr("aria-label", label);
  }

  function buildPairSymbolPool(tileCount) {
    const pairCount = tileCount / 2;
    const pairSymbols = [];

    for (let i = 0; i < pairCount; i += 1) {
      const symbol = i % SYMBOL_COUNT;
      pairSymbols.push(symbol);
    }

    return shuffleArray(pairSymbols);
  }

  function buildPairSymbolPoolFromTiles(tiles) {
    const counts = new Map();

    tiles.forEach((tile) => {
      counts.set(tile.symbol, (counts.get(tile.symbol) || 0) + 1);
    });

    const pairSymbols = [];
    counts.forEach((count, symbol) => {
      const pairCount = Math.floor(count / 2);
      for (let i = 0; i < pairCount; i += 1) {
        pairSymbols.push(symbol);
      }
    });

    return shuffleArray(pairSymbols);
  }

  function isCoveredFromAboveInTiles(tile, tiles) {
    const tileBounds = tileRect(tile);

    return tiles.some((other) => {
      if (other.removed || other.id === tile.id) {
        return false;
      }

      if (other.z <= tile.z) {
        return false;
      }

      const otherBounds = tileRect(other);
      const overlapX = overlapSize(tileBounds.left, tileBounds.right, otherBounds.left, otherBounds.right);
      const overlapY = overlapSize(tileBounds.top, tileBounds.bottom, otherBounds.top, otherBounds.bottom);

      return overlapX > TILE_W * 0.34 && overlapY > TILE_H * 0.34;
    });
  }

  function isSideBlockedInTiles(tile, side, tiles) {
    const tileBounds = tileRect(tile);

    return tiles.some((other) => {
      if (other.removed || other.id === tile.id || other.z !== tile.z) {
        return false;
      }

      const otherBounds = tileRect(other);
      const overlapY = overlapSize(tileBounds.top, tileBounds.bottom, otherBounds.top, otherBounds.bottom);
      if (overlapY < TILE_H * 0.42) {
        return false;
      }

      if (side === "left") {
        const gap = tileBounds.left - otherBounds.right;
        return gap >= -14 && gap <= 8;
      }

      const gap = otherBounds.left - tileBounds.right;
      return gap >= -14 && gap <= 8;
    });
  }

  function isFreeInTiles(tile, tiles) {
    if (tile.removed) {
      return false;
    }

    if (isCoveredFromAboveInTiles(tile, tiles)) {
      return false;
    }

    return !isSideBlockedInTiles(tile, "left", tiles) || !isSideBlockedInTiles(tile, "right", tiles);
  }

  function assignSolvableSymbols(baseTiles, pairSymbols) {
    const maxAttempts = 160;

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      const tempTiles = baseTiles.map((tile) => ({
        id: tile.id,
        x: tile.x,
        y: tile.y,
        z: tile.z,
        removed: false
      }));
      const symbolById = new Map();
      const orderedPairs = shuffleArray(pairSymbols);
      let failed = false;

      orderedPairs.forEach((symbol) => {
        if (failed) {
          return;
        }

        const freeTiles = tempTiles.filter((tile) => isFreeInTiles(tile, tempTiles));
        if (freeTiles.length < 2) {
          failed = true;
          return;
        }

        const chosen = shuffleArray(freeTiles).slice(0, 2);
        chosen[0].removed = true;
        chosen[1].removed = true;
        symbolById.set(chosen[0].id, symbol);
        symbolById.set(chosen[1].id, symbol);
      });

      if (!failed && symbolById.size === baseTiles.length) {
        return symbolById;
      }
    }

    return null;
  }

  function tilePixelPos(tile) {
    return {
      left: tile.x * HALF_STEP_X + 24,
      top: tile.y * HALF_STEP_Y + 16
    };
  }

  function tileRect(tile) {
    const p = tilePixelPos(tile);
    return {
      left: p.left,
      right: p.left + TILE_W,
      top: p.top,
      bottom: p.top + TILE_H
    };
  }

  function overlapSize(aStart, aEnd, bStart, bEnd) {
    return Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart));
  }

  function updateBoardSize() {
    let maxX = 0;
    let maxY = 0;

    state.tiles.forEach((tile) => {
      if (tile.removed) {
        return;
      }

      const p = tilePixelPos(tile);
      maxX = Math.max(maxX, p.left);
      maxY = Math.max(maxY, p.top);
    });

    boardEl.css({
      minWidth: `${Math.max(980, maxX + TILE_W + 36)}px`,
      minHeight: `${Math.max(630, maxY + TILE_H + 32)}px`
    });

    fitBoardToViewport();
  }

  function fitBoardToViewport() {
    if (!boardWrapEl.length || !boardEl.length) {
      return;
    }

    if (state.fitMode !== "fixed") {
      const naturalW = boardEl[0].scrollWidth;
      const naturalH = boardEl[0].scrollHeight;
      const availableHeight = getAvailableBoardHeight(340);
      boardWrapEl.css("height", `${availableHeight}px`);
      const availW = Math.max(320, boardWrapEl.innerWidth() - 16);
      const availH = Math.max(240, boardWrapEl.innerHeight() - 20);
      const fixedScaleLimit = Math.min(1, Math.max(0.5, Number(state.fitMode) / 100));
      const scale = Math.min(availW / naturalW, availH / naturalH, fixedScaleLimit);
      const scaledW = Math.ceil(naturalW * scale);
      const scaledH = Math.ceil(naturalH * scale);
      const offsetX = Math.max(0, (availW - naturalW * scale) / 2);
      const offsetY = Math.max(0, (availH - naturalH * scale) / 2);

      boardWrapEl.css("overflow", "hidden");
      boardPerspectiveEl.css({
        transformOrigin: "top left",
        transform: `translate(${offsetX}px, ${offsetY}px) scale(${scale})`,
        width: `${scaledW}px`,
        height: `${scaledH}px`
      });
      return;
    }

    const availableHeight = getAvailableBoardHeight(360);
    boardWrapEl.css("height", `${availableHeight}px`);

    boardWrapEl.css("overflow", "hidden");
    boardPerspectiveEl.css({ transform: "none", width: "", height: "" });

    const naturalW = boardEl[0].scrollWidth;
    const naturalH = boardEl[0].scrollHeight;
    const availW = Math.max(320, boardWrapEl.innerWidth() - 16);
    const availH = Math.max(260, boardWrapEl.innerHeight() - 20);

    const scale = Math.min(availW / naturalW, availH / naturalH, 1);
    const offsetX = Math.max(0, (availW - naturalW * scale) / 2);
    const offsetY = Math.max(0, (availH - naturalH * scale) / 2);

    boardPerspectiveEl.css({
      transformOrigin: "top left",
      transform: `translate(${offsetX}px, ${offsetY}px) scale(${scale})`
    });
  }

  function buildTiles() {
    const layout = createLayout().map((p, index) => ({ id: index, x: p.x, y: p.y, z: p.z }));
    const pairSymbols = buildPairSymbolPool(layout.length);
    const symbolById = assignSolvableSymbols(layout, pairSymbols);

    if (!symbolById) {
      throw new Error("Не удалось сгенерировать решаемую раскладку.");
    }

    state.tiles = layout.map((p) => ({
      id: p.id,
      x: p.x,
      y: p.y,
      z: p.z,
      symbol: symbolById.get(p.id),
      removed: false
    }));
  }

  function findTileById(id) {
    return state.tiles.find((tile) => tile.id === id);
  }

  function isCoveredFromAbove(tile) {
    const tileBounds = tileRect(tile);

    return state.tiles.some((other) => {
      if (other.removed || other.id === tile.id) {
        return false;
      }

      if (other.z <= tile.z) {
        return false;
      }

      const otherBounds = tileRect(other);
      const overlapX = overlapSize(tileBounds.left, tileBounds.right, otherBounds.left, otherBounds.right);
      const overlapY = overlapSize(tileBounds.top, tileBounds.bottom, otherBounds.top, otherBounds.bottom);

      return overlapX > TILE_W * 0.34 && overlapY > TILE_H * 0.34;
    });
  }

  function isSideBlocked(tile, side) {
    const tileBounds = tileRect(tile);

    return state.tiles.some((other) => {
      if (other.removed || other.id === tile.id || other.z !== tile.z) {
        return false;
      }

      const otherBounds = tileRect(other);
      const overlapY = overlapSize(tileBounds.top, tileBounds.bottom, otherBounds.top, otherBounds.bottom);
      if (overlapY < TILE_H * 0.42) {
        return false;
      }

      if (side === "left") {
        const gap = tileBounds.left - otherBounds.right;
        return gap >= -14 && gap <= 8;
      }

      const gap = otherBounds.left - tileBounds.right;
      return gap >= -14 && gap <= 8;
    });
  }

  function hasLeftNeighbor(tile) {
    return isSideBlocked(tile, "left");
  }

  function hasRightNeighbor(tile) {
    return isSideBlocked(tile, "right");
  }

  function isFree(tile) {
    if (tile.removed) {
      return false;
    }

    if (isCoveredFromAbove(tile)) {
      return false;
    }

    return !hasLeftNeighbor(tile) || !hasRightNeighbor(tile);
  }

  function renderTiles() {
    boardEl.empty();

    const visibleTiles = state.tiles.filter((tile) => !tile.removed);
    visibleTiles.sort((a, b) => a.z - b.z);

    visibleTiles.forEach((tile, index) => {
      const p = tilePixelPos(tile);
      const free = isFree(tile);
      const isSelected = state.selectedTileId === tile.id;
      const glyph = symbolGlyph(tile.symbol);
      const glyphColor = symbolColor(tile.symbol);

      const tileNode = $("<button>")
        .attr("type", "button")
        .addClass(`tile level-${tile.z} symbol-${tile.symbol}`)
        .toggleClass("blocked", !free)
        .toggleClass("selected", isSelected)
        .css({
          left: `${p.left}px`,
          top: `${p.top}px`,
          "--lift": `${tile.z * 34}px`,
          zIndex: 10 + tile.z * 100 + index,
          animationDelay: `${Math.min(300, index * 5)}ms`
        })
        .attr("data-tile-id", tile.id)
        .attr("data-glyph", glyph)
        .css("--glyph-color", glyphColor || "")
        .attr("aria-label", `Фишка ${glyph}`);

      boardEl.append(tileNode);
    });

    updateBoardSize();
    updateStats();
  }

  function syncTileAvailability() {
    boardEl.find(".tile").each(function () {
      const tileId = Number($(this).attr("data-tile-id"));
      const tile = findTileById(tileId);

      if (!tile || tile.removed) {
        return;
      }

      $(this).toggleClass("blocked", !isFree(tile));
    });

    updateBoardSize();
    updateStats();
  }

  function syncSelectionClasses(previousSelectedId) {
    if (previousSelectedId !== null) {
      boardEl.find(`.tile[data-tile-id='${previousSelectedId}']`).removeClass("selected");
    }

    if (state.selectedTileId !== null) {
      boardEl.find(`.tile[data-tile-id='${state.selectedTileId}']`).addClass("selected");
    }
  }

  function setSelectedTile(tileId) {
    const previousSelectedId = state.selectedTileId;
    state.selectedTileId = tileId;
    syncSelectionClasses(previousSelectedId);
    updateStats();
  }

  function updateStats() {
    const left = state.tiles.filter((tile) => !tile.removed).length;
    const pairs = getAvailablePairs();

    scoreEl.text(state.score);
    tilesLeftEl.text(left);
    pairsCountEl.text(pairs.length);
  }

  function updateTimer() {
    const sec = Math.floor((Date.now() - state.startTime) / 1000);
    const min = Math.floor(sec / 60);
    const rest = sec % 60;
    const text = `${String(min).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
    timerEl.text(text);
  }

  function initTimer() {
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
    }

    state.startTime = Date.now();
    updateTimer();
    state.timerInterval = setInterval(updateTimer, 1000);
  }

  function showMessage(title, text) {
    $("#messageTitle").text(title);
    $("#messageText").text(text);
    messageModal.show();
  }

  function getAudioContext() {
    if (!state.audioCtx) {
      state.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    return state.audioCtx;
  }

  function playTone(type, frequency, duration, gainValue) {
    if (!state.soundEnabled) {
      return;
    }

    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.value = frequency;

    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  function playClickSound() {
    playTone("triangle", 420, 0.08, 0.06);
  }

  function playMatchSound() {
    playTone("sine", 660, 0.11, 0.09);
    setTimeout(() => playTone("sine", 860, 0.15, 0.07), 65);
  }

  function playBadSound() {
    playTone("sawtooth", 180, 0.1, 0.06);
  }

  function playWinSound() {
    playTone("triangle", 520, 0.12, 0.1);
    setTimeout(() => playTone("triangle", 760, 0.15, 0.09), 120);
    setTimeout(() => playTone("triangle", 980, 0.22, 0.08), 260);
  }

  function removePair(tileA, tileB) {
    const selA = $(`.tile[data-tile-id='${tileA.id}']`);
    const selB = $(`.tile[data-tile-id='${tileB.id}']`);

    selA.addClass("removing");
    selB.addClass("removing");

    playMatchSound();

    setTimeout(() => {
      tileA.removed = true;
      tileB.removed = true;
      state.score += 150;
      state.selectedTileId = null;
      selA.remove();
      selB.remove();
      syncTileAvailability();
      checkEndState();
    }, 180);
  }

  function onTileClick(tileId) {
    const tile = findTileById(tileId);
    if (!tile || tile.removed) {
      return;
    }

    if (!isFree(tile)) {
      playBadSound();
      return;
    }

    playClickSound();

    if (state.selectedTileId === null) {
      setSelectedTile(tile.id);
      return;
    }

    if (state.selectedTileId === tile.id) {
      setSelectedTile(null);
      return;
    }

    const selected = findTileById(state.selectedTileId);

    if (!selected || selected.removed || !isFree(selected)) {
      setSelectedTile(tile.id);
      return;
    }

    if (selected.symbol === tile.symbol) {
      removePair(selected, tile);
      return;
    }

    setSelectedTile(tile.id);
    state.score = Math.max(0, state.score - 10);
    playBadSound();
    updateStats();
  }

  function getFreeTiles() {
    return state.tiles.filter((tile) => !tile.removed && isFree(tile));
  }

  function getAvailablePairs() {
    const freeTiles = getFreeTiles();
    const map = new Map();

    freeTiles.forEach((tile) => {
      if (!map.has(tile.symbol)) {
        map.set(tile.symbol, []);
      }
      map.get(tile.symbol).push(tile);
    });

    const result = [];
    map.forEach((group) => {
      if (group.length > 1) {
        result.push([group[0], group[1]]);
      }
    });

    return result;
  }

  function flashHint(pair) {
    const [a, b] = pair;
    const aNode = $(`.tile[data-tile-id='${a.id}']`);
    const bNode = $(`.tile[data-tile-id='${b.id}']`);
    aNode.addClass("hint");
    bNode.addClass("hint");

    setTimeout(() => {
      aNode.removeClass("hint");
      bNode.removeClass("hint");
    }, 1700);
  }

  function showHint() {
    const pairs = getAvailablePairs();

    if (pairs.length === 0) {
      showMessage("Подсказка", "На поле нет доступных пар. Попробуй перемешать фишки.");
      return;
    }

    flashHint(pairs[Math.floor(Math.random() * pairs.length)]);
  }

  function cycleSymbolSet() {
    state.symbolSetIndex = (state.symbolSetIndex + 1) % SYMBOL_SETS.length;
    updateSymbolSetButton();
    renderTiles();
  }

  function shuffleRemaining() {
    const remaining = state.tiles.filter((tile) => !tile.removed);
    const pairSymbols = buildPairSymbolPoolFromTiles(remaining);
    const symbolById = assignSolvableSymbols(remaining, pairSymbols);

    if (!symbolById) {
      showMessage("Перемешивание", "Не удалось подобрать решаемое перемешивание. Попробуй еще раз.");
      return;
    }

    remaining.forEach((tile) => {
      tile.symbol = symbolById.get(tile.id);
    });

    state.selectedTileId = null;
    state.score = Math.max(0, state.score - 30);
    renderTiles();
    playClickSound();
  }

  function checkEndState() {
    const left = state.tiles.filter((tile) => !tile.removed).length;
    if (left === 0) {
      playWinSound();
      const elapsedSec = Math.floor((Date.now() - state.startTime) / 1000);
      showMessage("Победа", `Ты очистил поле. Время: ${elapsedSec} сек. Очки: ${state.score}.`);
      return;
    }

    const pairs = getAvailablePairs();
    if (pairs.length === 0) {
      showMessage("Ходов нет", "Доступные пары закончились. Нажми 'Перемешать' или начни новую игру.");
    }
  }

  function newGame() {
    state.selectedTileId = null;
    state.score = 0;
    try {
      buildTiles();
      renderTiles();
      initTimer();
    } catch (error) {
      showMessage("Ошибка", "Не удалось собрать решаемую раскладку. Нажми 'Новая игра' еще раз.");
      console.error(error);
    }
  }

  function bindEvents() {
    boardEl.on("click", ".tile", function () {
      const id = Number($(this).attr("data-tile-id"));
      onTileClick(id);
    });

    $("#newGameBtn").on("click", newGame);
    $("#hintBtn").on("click", showHint);
    $("#shuffleBtn").on("click", shuffleRemaining);
    $("#symbolSetBtn").on("click", cycleSymbolSet);
    $("#scaleToggleBtn").on("click", function () {
      const modes = ["fixed", "80", "60", "40", "100"];
      const currentIndex = modes.indexOf(state.fitMode);
      const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % modes.length;
      state.fitMode = modes[nextIndex];
      const label = `Масштаб: ${state.fitMode === "fixed" ? "Fixed" : `${state.fitMode}%`}`;
      $(this)
        .attr("title", label)
        .attr("data-tooltip", label)
        .attr("aria-label", label);
      fitBoardToViewport();
    });
    $("#soundBtn").on("click", function () {
      state.soundEnabled = !state.soundEnabled;
      const label = `Звук: ${state.soundEnabled ? "ВКЛ" : "ВЫКЛ"}`;
      $(this)
        .attr("title", label)
        .attr("data-tooltip", label)
        .attr("aria-label", label);
      if (state.soundEnabled) {
        playClickSound();
      }
    });

    $(window).on("resize", fitBoardToViewport);
  }

  function start() {
    const initialScaleLabel = `Масштаб: ${state.fitMode === "fixed" ? "Fixed" : `${state.fitMode}%`}`;
    $("#scaleToggleBtn")
      .attr("title", initialScaleLabel)
      .attr("data-tooltip", initialScaleLabel)
      .attr("aria-label", initialScaleLabel);

    updateSymbolSetButton();
    bindEvents();
    newGame();
  }

  start();
})();
