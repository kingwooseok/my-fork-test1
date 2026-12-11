const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = readFileSync(join(__dirname, '..', 'index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
let passed = 0;

function game() {
  const elements = new Map(), events = {}, pending = new Map();
  let id = 0;
  const drawing = new Proxy({}, {
    get: (target, key) => target[key] ?? (() => {}),
    set: (target, key, value) => { target[key] = value; return true; }
  });
  const document = {
    getElementById(key) {
      if (!elements.has(key)) elements.set(key, {
        width: 300, height: 600, textContent: '',
        classList: { add() {}, remove() {} },
        getContext: () => drawing,
        addEventListener: (type, callback) => { events[key + ':' + type] = callback; }
      });
      return elements.get(key);
    },
    addEventListener: (type, callback) => { events[type] = callback; }
  };
  const context = vm.createContext({ document, console,
    performance: { now: () => 5000 },
    requestAnimationFrame: callback => { pending.set(++id, callback); return id; },
    cancelAnimationFrame: key => pending.delete(key)
  });
  vm.runInContext(script, context);
  return {
    run: code => vm.runInContext(code, context),
    data: code => JSON.parse(vm.runInContext(`JSON.stringify(${code})`, context)),
    key(key, repeat = false) {
      events.keydown({ key, repeat, preventDefault() {} });
    }, elements, pending,
    frame(time) {
      const [key, callback] = pending.entries().next().value;
      pending.delete(key); callback(time);
    }
  };
}

function test(name, run) {
  run(game()); passed++;
  console.log(`PASS ${String(passed).padStart(2, '0')} ${name}`);
}

test('20 x 10 board has independent rows', g => {
  assert.equal(g.run('board.length'), 20);
  assert.equal(g.run('board.every(row => row.length === 10)'), true);
  g.run("board[0][0] = 'red'");
  assert.equal(g.run('board[1][0]'), null);
});
test('spawn is centered and copies the shape', g => {
  assert.deepEqual(g.data("makePiece('I')").shape, [[1,1,1,1]]);
  assert.equal(g.run("makePiece('I').x"), 3);
  g.run("const copy = makePiece('I'); copy.shape[0][0] = 0");
  assert.equal(g.run('SHAPES.I[0][0]'), 1);
});
test('left wall, right wall and floor collisions', g => {
  g.run("currentPiece = makePiece('O'); currentPiece.x = 0");
  assert.equal(g.run('isCollision(currentPiece, -1, 0)'), true);
  assert.equal(g.run('isCollision(currentPiece, 8, 0)'), false);
  assert.equal(g.run('isCollision(currentPiece, 9, 0)'), true);
  assert.equal(g.run('isCollision(currentPiece, 0, 18)'), false);
  assert.equal(g.run('isCollision(currentPiece, 0, 19)'), true);
});
test('collision ignores empty shape cells', g => {
  g.run("currentPiece = makePiece('T'); board[0][3] = 'red'");
  assert.equal(g.run('isCollision(currentPiece, 0, 0)'), false);
  g.run("board[0][4] = 'red'");
  assert.equal(g.run('isCollision(currentPiece, 0, 0)'), true);
});
test('four rotations restore every original shape', g => {
  assert.equal(g.run(`PIECE_TYPES.every(type => {
    let shape = SHAPES[type];
    for (let i = 0; i < 4; i++) shape = rotate(shape);
    return JSON.stringify(shape) === JSON.stringify(SHAPES[type]);
  })`), true);
});
test('blocked rotation leaves the current piece unchanged', g => {
  g.run("currentPiece = makePiece('I'); currentPiece.y = 19");
  const before = g.data('currentPiece'); g.key('ArrowUp');
  assert.deepEqual(g.data('currentPiece'), before);
});
test('next preview becomes the next active piece after locking', g => {
  g.run("currentPiece = makePiece('O'); currentPiece.y = 18; nextPiece = makePiece('T')");
  g.run('stepDown()');
  assert.equal(g.run('currentPiece.type'), 'T');
  assert.equal(g.run('currentPiece.y'), 0);
  assert.equal(g.run('board.flat().filter(Boolean).length'), 4);
});
test('two adjacent full lines disappear together', g => {
  g.run("board[18].fill('red'); board[19].fill('blue'); clearLines()");
  assert.equal(g.run('linesCleared'), 2);
  assert.equal(g.run('score'), 300);
  assert.equal(g.run('board.length'), 20);
  assert.equal(g.run('board.flat().some(Boolean)'), false);
});
test('four-line clear applies the current level multiplier', g => {
  g.run("level = 2; linesCleared = 10; for(let r=16;r<20;r++) board[r].fill('red'); clearLines()");
  assert.equal(g.run('score'), 1600);
  assert.equal(g.run('linesCleared'), 14);
});
test('10th line increases level and reduces drop interval', g => {
  g.run("linesCleared = 9; board[19].fill('red'); clearLines()");
  assert.equal(g.run('score'), 100);
  assert.equal(g.run('level'), 2);
  assert.equal(g.run('dropInterval'), 900);
});
test('hold stores a piece and can only be used once per lock', g => {
  g.run("currentPiece = makePiece('I'); nextPiece = makePiece('T'); holdPiece()");
  assert.equal(g.run('heldType'), 'I');
  assert.equal(g.run('currentPiece.type'), 'T');
  const held = g.data('currentPiece'); g.run('holdPiece()');
  assert.deepEqual(g.data('currentPiece'), held);
  g.run('currentPiece.y = ghostY(); stepDown()');
  assert.equal(g.run('holdUsed'), false);
  g.run('holdPiece()');
  assert.equal(g.run('currentPiece.type'), 'I');
  assert.equal(g.run('currentPiece.y'), 0);
});
test('swapped held piece returns with its original orientation', g => {
  g.run("heldType = 'L'; currentPiece = makePiece('T'); currentPiece.shape = rotate(currentPiece.shape); holdPiece()");
  assert.deepEqual(g.data('currentPiece.shape'), g.data('SHAPES.L'));
  assert.equal(g.run('heldType'), 'T');
});
test('ghost rests on a stack without changing piece or board', g => {
  g.run("currentPiece = makePiece('O'); board[19][4] = 'red'");
  const before = g.data('({board, currentPiece})');
  assert.equal(g.run('ghostY()'), 17);
  assert.deepEqual(g.data('({board, currentPiece})'), before);
});
test('blocked spawn ends the game and blocks movement', g => {
  g.run("board[0].fill('red'); nextPiece = makePiece('I'); createPiece()");
  assert.equal(g.run('gameOver'), true);
  const before = g.data('currentPiece'); g.key('ArrowLeft');
  assert.deepEqual(g.data('currentPiece'), before);
});
test('blocked hold spawn also ends the game', g => {
  g.run("heldType = 'O'; board[0][4] = 'red'; holdPiece()");
  assert.equal(g.run('gameOver'), true);
});
test('restarting repeatedly retains exactly one animation loop', g => {
  g.run('startGame(); startGame(); startGame()');
  assert.equal(g.pending.size, 1);
  assert.equal(g.run('score'), 0);
  assert.equal(g.run('heldType'), null);
  g.frame(5000); assert.equal(g.run('currentPiece.y'), 0);
  g.frame(6000); assert.equal(g.run('currentPiece.y'), 1);
  assert.equal(g.pending.size, 1);
});
test('down-key repeats work while hold repeats are ignored', g => {
  const y = g.run('currentPiece.y'); g.key('ArrowDown', true);
  assert.equal(g.run('currentPiece.y'), y + 1);
  g.key('c', true); assert.equal(g.run('heldType'), null);
});
console.log(`\n${passed}/${passed} tests passed.`);
