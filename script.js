const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const BOARD_SIZE = 8;
const CELL_SIZE = canvas.width / BOARD_SIZE;
const FILES = 'abcdefgh';

const COLORS = {
  light: '#f0d9b5',
  dark: '#b58863',
  selected: 'rgba(255, 215, 0, 0.55)',
  move: 'rgba(46, 204, 113, 0.55)',
  moveBorder: 'rgba(25, 135, 84, 0.9)'
};

const SYMBOLS = {
  king: '♚',
  queen: '♛',
  rook: '♜',
  bishop: '♝',
  horse: '♞',
  pawn: '♟'
};

const state = {
  piece: 'horse',
  color: 'white',
  placed: null
};

function isInside(row, col) {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

function getRayMoves(row, col, directions) {
  const moves = [];

  for (const [dr, dc] of directions) {
    let r = row + dr;
    let c = col + dc;

    while (isInside(r, c)) {
      moves.push({ row: r, col: c });
      r += dr;
      c += dc;
    }
  }

  return moves;
}

function getStepMoves(row, col, offsets) {
  const moves = [];

  for (const [dr, dc] of offsets) {
    const r = row + dr;
    const c = col + dc;

    if (isInside(r, c)) {
      moves.push({ row: r, col: c });
    }
  }

  return moves;
}

function getValidMoves(piece, color, row, col) {
  const straight = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const diagonal = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

  switch (piece) {
    case 'rook':
      return getRayMoves(row, col, straight);

    case 'bishop':
      return getRayMoves(row, col, diagonal);

    case 'queen':
      return getRayMoves(row, col, [...straight, ...diagonal]);

    case 'king':
      return getStepMoves(row, col, [...straight, ...diagonal]);

    case 'horse':
      return getStepMoves(row, col, [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1]
      ]);

    case 'pawn': {
      const moves = [];
      const dir = color === 'white' ? -1 : 1;
      const startRow = color === 'white' ? 6 : 1;

      if (isInside(row + dir, col)) {
        moves.push({ row: row + dir, col });
      }
      if (row === startRow && isInside(row + dir * 2, col)) {
        moves.push({ row: row + dir * 2, col });
      }
      return moves;
    }

    default:
      return [];
  }
}

function drawBoard() {
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const isLight = (row + col) % 2 === 0;
      ctx.fillStyle = isLight ? COLORS.light : COLORS.dark;
      ctx.fillRect(col * CELL_SIZE, row * CELL_SIZE, CELL_SIZE, CELL_SIZE);

      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillStyle = isLight ? COLORS.dark : COLORS.light;

      if (col === 0) {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(String(BOARD_SIZE - row), 4, row * CELL_SIZE + 4);
      }
      if (row === BOARD_SIZE - 1) {
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(FILES[col], (col + 1) * CELL_SIZE - 4, canvas.height - 4);
      }
    }
  }
}

function drawHighlights(moves) {
  if (!state.placed) return;

  ctx.fillStyle = COLORS.selected;
  ctx.fillRect(
    state.placed.col * CELL_SIZE,
    state.placed.row * CELL_SIZE,
    CELL_SIZE,
    CELL_SIZE
  );

  for (const { row, col } of moves) {
    const x = col * CELL_SIZE;
    const y = row * CELL_SIZE;

    ctx.fillStyle = COLORS.move;
    ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);

    ctx.strokeStyle = COLORS.moveBorder;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);
  }
}

function drawPiece() {
  if (!state.placed) return;

  const x = state.placed.col * CELL_SIZE + CELL_SIZE / 2;
  const y = state.placed.row * CELL_SIZE + CELL_SIZE / 2 + 2;

  ctx.font = `${CELL_SIZE * 0.72}px serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const symbol = SYMBOLS[state.piece];

  if (state.color === 'white') {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 2;
    ctx.fillText(symbol, x, y);
    ctx.strokeText(symbol, x, y);
  } else {
    ctx.fillStyle = '#1a1a1a';
    ctx.fillText(symbol, x, y);
  }
}

function render() {
  document.body.className = `theme-${state.color}`;

  const moves = state.placed
    ? getValidMoves(state.piece, state.color, state.placed.row, state.placed.col)
    : [];

  drawBoard();
  drawHighlights(moves);
  drawPiece();

  if (state.placed) {
    const square = `${FILES[state.placed.col]}${BOARD_SIZE - state.placed.row}`;
    statusEl.textContent = `Клітина ${square.toUpperCase()} — можливих ходів: ${moves.length}`;
  } else {
    statusEl.textContent = 'Оберіть фігуру та клікніть по будь-якій клітині дошки';
  }
}

canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  const col = Math.floor((event.clientX - rect.left) / (rect.width / BOARD_SIZE));
  const row = Math.floor((event.clientY - rect.top) / (rect.height / BOARD_SIZE));

  if (!isInside(row, col)) return;

  state.placed = { row, col };
  render();
});

document.getElementById('pieceGroup').addEventListener('click', (event) => {
  const btn = event.target.closest('[data-piece]');
  if (!btn) return;

  state.piece = btn.dataset.piece;
  document.querySelectorAll('#pieceGroup .btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  render();
});

document.getElementById('colorGroup').addEventListener('click', (event) => {
  const btn = event.target.closest('[data-color]');
  if (!btn) return;

  state.color = btn.dataset.color;
  document.querySelectorAll('#colorGroup .btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  render();
});

document.getElementById('clearBtn').addEventListener('click', () => {
  state.placed = null;
  render();
});

render();