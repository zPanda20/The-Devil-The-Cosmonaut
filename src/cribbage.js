/* Cribbage: you against Doc, first to 121. Discard to the crib, cut, peg to 31, then the show.
 * Core (rules and scoring) is pure and seat-based: seat 0 = you, seat 1 = Doc (drawn at the top). */
(function () {
  'use strict';
  var T = window.Table, K = window.Tricks, App = window.App, $ = T.$;
  var GAME_KEY = 'cribbage:game:v1', STATS_KEY = 'cribbage:stats:v1', PREFS_KEY = 'cribbage:prefs:v1';
  var NAMES = ['You', 'Doc'], WIN = 121, SKUNK = 91;

  function val(c) { return Math.min(10, c.v); }
  function sortHand(h) { return h.slice().sort(function (a, b) { return a.v - b.v || 'SHDC'.indexOf(a.suit) - 'SHDC'.indexOf(b.suit); }); }
  function same(a, b) { return a.rank === b.rank && a.suit === b.suit; }
  function without(h, c) { return h.filter(function (x) { return !same(x, c); }); }

  /* ---------- scoring ---------- */
  // Show score for a 4-card hand plus starter. Returns { total, items: [[label, points]] }.
  function scoreHand(hand, starter, isCrib) {
    var cards = hand.concat(starter ? [starter] : []), n = cards.length, items = [], i, mask;
    var fifteens = 0;
    for (mask = 1; mask < (1 << n); mask++) {
      var sum = 0;
      for (i = 0; i < n; i++) if (mask & (1 << i)) sum += val(cards[i]);
      if (sum === 15) fifteens++;
    }
    if (fifteens) items.push(['Fifteen' + (fifteens > 1 ? 's ×' + fifteens : ''), fifteens * 2]);
    var pairs = 0;
    for (i = 0; i < n; i++) for (var j = i + 1; j < n; j++) if (cards[i].v === cards[j].v) pairs++;
    if (pairs) items.push([pairs === 1 ? 'Pair' : pairs === 3 ? 'Three of a kind' : pairs === 6 ? 'Four of a kind' : 'Pairs ×' + pairs, pairs * 2]);
    for (var len = n; len >= 3; len--) {
      var runs = 0;
      for (mask = 1; mask < (1 << n); mask++) {
        var vs = [];
        for (i = 0; i < n; i++) if (mask & (1 << i)) vs.push(cards[i].v);
        if (vs.length !== len) continue;
        vs.sort(function (a, b) { return a - b; });
        var ok = true;
        for (i = 1; i < len; i++) if (vs[i] !== vs[i - 1] + 1) { ok = false; break; }
        if (ok) runs++;
      }
      if (runs) { items.push(['Run of ' + len + (runs > 1 ? ' ×' + runs : ''), runs * len]); break; }
    }
    var s0 = hand[0].suit;
    if (hand.every(function (c) { return c.suit === s0; })) {
      if (starter && starter.suit === s0) items.push(['Flush of 5', 5]);
      else if (!isCrib) items.push(['Flush', 4]);
    }
    if (starter && hand.some(function (c) { return c.rank === 'J' && c.suit === starter.suit; })) items.push(['Nobs', 1]);
    return { total: items.reduce(function (t, x) { return t + x[1]; }, 0), items: items };
  }
  // Points for the card just played onto the pegging sequence.
  function pegScore(seq, count) {
    var items = [];
    if (count === 15) items.push(['Fifteen', 2]);
    if (count === 31) items.push(['Thirty-one', 2]);
    var k = 1, last = seq[seq.length - 1];
    while (k < seq.length && seq[seq.length - 1 - k].v === last.v) k++;
    if (k >= 2) items.push([k === 2 ? 'Pair' : k === 3 ? 'Pair royal' : 'Double pair royal', [0, 0, 2, 6, 12][k]]);
    for (var L = seq.length; L >= 3; L--) {
      var vs = seq.slice(-L).map(function (c) { return c.v; }).sort(function (a, b) { return a - b; }), ok = true;
      for (var i = 1; i < L; i++) if (vs[i] !== vs[i - 1] + 1) { ok = false; break; }
      if (ok) { items.push(['Run of ' + L, L]); break; }
    }
    return { total: items.reduce(function (t, x) { return t + x[1]; }, 0), items: items };
  }

  /* ---------- Core ---------- */
  var Core = {
    newGame: function () { return { scores: [0, 0], back: [0, 0], handNo: 0, dealer: Math.random() < 0.5 ? 0 : 1, log: [], best: 0, phase: 'start' }; },
    startHand: function (G) {
      G.handNo++;
      if (G.handNo > 1) G.dealer = 1 - G.dealer;
      var cards = T.shuffled(T.pack(), Math.random);
      G.hands = [sortHand(cards.slice(0, 6)), sortHand(cards.slice(6, 12))];
      G.stock = cards.slice(12);
      G.crib = []; G.discarded = [false, false]; G.starter = null;
      G.peg = { seq: [], count: 0, played: [[], []], left: null, last: -1, turn: 1 - G.dealer, gone: [false, false] };
      G.show = null; G.phase = 'discard'; G.events = [];
    },
    discard: function (G, seat, two) {
      if (G.phase !== 'discard' || G.discarded[seat] || two.length !== 2) return false;
      two.forEach(function (c) { G.hands[seat] = without(G.hands[seat], c); G.crib.push(c); });
      G.discarded[seat] = true;
      if (G.discarded[0] && G.discarded[1]) Core.cut(G);
      return true;
    },
    cut: function (G) {
      G.starter = G.stock[Math.floor(Math.random() * G.stock.length)];
      G.peg.left = [G.hands[0].slice(), G.hands[1].slice()];
      G.phase = 'peg';
      if (G.starter.rank === 'J') Core.add(G, G.dealer, 2, 'His heels');
    },
    add: function (G, seat, pts, why) {
      if (!pts || G.phase === 'over') return;
      G.back[seat] = G.scores[seat];
      G.scores[seat] = Math.min(WIN, G.scores[seat] + pts);
      G.events.push({ seat: seat, pts: pts, why: why });
      G.log.push({ hand: G.handNo, seat: seat, pts: pts, why: why });
      if (G.scores[seat] >= WIN) { G.phase = 'over'; G.winner = seat; }
    },
    canPlay: function (G, seat) { return G.peg.left[seat].some(function (c) { return G.peg.count + val(c) <= 31; }); },
    legal: function (G, seat) {
      if (G.phase !== 'peg' || G.peg.turn !== seat) return [];
      return G.peg.left[seat].filter(function (c) { return G.peg.count + val(c) <= 31; });
    },
    play: function (G, seat, card) {
      if (!Core.legal(G, seat).some(function (c) { return same(c, card); })) return false;
      var P = G.peg;
      P.left[seat] = without(P.left[seat], card);
      P.seq.push(card); P.played[seat].push(card); P.count += val(card); P.last = seat;
      P.lastPlay = { seat: seat, card: card };
      var sc = pegScore(P.seq, P.count);
      sc.items.forEach(function (it) { Core.add(G, seat, it[1], it[0] + ' (' + P.count + ')'); });
      if (G.phase === 'over') return true;
      P.turn = 1 - seat;
      Core.advance(G);
      return true;
    },
    // Moves the turn on: passes a player who cannot go, scores the go or last card, resets the count.
    advance: function (G) {
      var P = G.peg;
      for (var guard = 0; guard < 6 && G.phase === 'peg'; guard++) {
        var out = !P.left[0].length && !P.left[1].length;
        if (P.count === 31) { Core.resetCount(G); if (out) return Core.endPeg(G); continue; }
        if (out) {
          if (P.count > 0) Core.add(G, P.last, 1, 'Last card');
          return Core.endPeg(G);
        }
        if (Core.canPlay(G, P.turn)) return;
        if (Core.canPlay(G, 1 - P.turn)) { P.gone[P.turn] = true; P.turn = 1 - P.turn; return; }
        Core.add(G, P.last, 1, 'Go');
        Core.resetCount(G);
      }
    },
    resetCount: function (G) {
      var P = G.peg;
      P.oldSeq = (P.oldSeq || []).concat(P.seq);
      P.seq = []; P.count = 0; P.gone = [false, false];
      P.turn = P.left[1 - P.last].length ? 1 - P.last : P.last;
    },
    endPeg: function (G) {
      if (G.phase === 'over') return;
      G.phase = 'show';
      var nd = 1 - G.dealer;
      G.show = { step: 0, order: [{ who: nd, cards: G.hands[nd], crib: false }, { who: G.dealer, cards: G.hands[G.dealer], crib: false }, { who: G.dealer, cards: G.crib, crib: true }] };
    },
    // Counts the next hand in the show. Returns the score object.
    showNext: function (G) {
      var o = G.show.order[G.show.step], sc = scoreHand(o.cards, G.starter, o.crib);
      o.score = sc;
      sc.items.forEach(function (it) { Core.add(G, o.who, it[1], (o.crib ? 'Crib: ' : 'Hand: ') + it[0]); });
      if (o.who === 0 && !o.crib && sc.total > G.best) G.best = sc.total;
      G.show.step++;
      if (G.phase !== 'over' && G.show.step >= 3) G.phase = 'handover';
      return sc;
    }
  };

  /* ---------- Doc (the computer) ---------- */
  var Bot = {
    // Keeps the four cards with the best average show score over every possible starter, nudged by what the crib gives away.
    discard: function (G, seat) {
      var hand = G.hands[seat], mine = G.dealer === seat, best = null;
      var seen = {}; hand.forEach(function (c) { seen[c.rank + c.suit] = 1; });
      var starters = T.pack().filter(function (c) { return !seen[c.rank + c.suit]; });
      for (var a = 0; a < 6; a++) for (var b = a + 1; b < 6; b++) {
        var keep = hand.filter(function (c, i) { return i !== a && i !== b; }), toss = [hand[a], hand[b]];
        var total = 0;
        for (var s = 0; s < starters.length; s++) total += scoreHand(keep, starters[s], false).total;
        var ev = total / starters.length, cr = 0;
        if (val(toss[0]) + val(toss[1]) === 15) cr += 2;
        if (toss[0].v === toss[1].v) cr += 2;
        if (Math.abs(toss[0].v - toss[1].v) === 1) cr += 0.8;
        toss.forEach(function (c) { if (c.v === 5) cr += 1.5; });
        ev += mine ? cr : -cr;
        if (!best || ev > best.ev) best = { ev: ev, toss: toss };
      }
      return best.toss;
    },
    play: function (G, seat) {
      var L = Core.legal(G, seat), P = G.peg, best = null;
      L.forEach(function (c) {
        var seq = P.seq.concat([c]), count = P.count + val(c), pts = pegScore(seq, count).total, score = pts * 10;
        if (count === 5 || count === 21) score -= 6;                       // easy 15 or 31 for the reply
        if (count < 15 && count + 10 >= 15 && count !== 5) score -= 2;
        if (!P.seq.length && c.v === 5) score -= 5;                         // never lead a five
        if (!P.seq.length && val(c) < 5) score += 1;
        score += val(c) * 0.1 * (P.count > 15 ? 1 : -1);
        if (!best || score > best.score) best = { score: score, card: c };
      });
      return best && best.card;
    }
  };

  /* ---------- UI ---------- */
  var prefs = Object.assign({ quick: false }, T.load(PREFS_KEY) || {});
  var G = null, sel = [], timer = null, message = '';
  var anim = K.Animator($('felt')), firstPaint = true, fx = {}, deferred = 0, userAction = false;

  function save() { T.store(GAME_KEY, { G: G }); }
  function newGame() {
    clearTimeout(timer);
    G = Core.newGame(); Core.startHand(G); sel = []; message = ''; fx = { dealing: true };
    T.result(null);
    step();
  }
  function flushEvents() {
    if (!G.events.length) return;
    message = G.events.map(function (e) { return '<strong>' + NAMES[e.seat] + ' +' + e.pts + '</strong> ' + e.why; }).join(' · ');
    G.events = [];
  }
  function step() {
    clearTimeout(timer);
    if (G.phase === 'discard' && !G.discarded[1]) {
      var toss = Bot.discard(G, 1);
      Core.discard(G, 1, toss);
    }
    if (G.phase === 'peg' && G.peg.turn === 1) {
      flushEvents(); render();
      timer = setTimeout(function () {
        var c = Bot.play(G, 1);
        if (c) Core.play(G, 1, c);
        after();
      }, 700);
      return;
    }
    if (G.phase === 'show' && G.show.step < 3) {
      flushEvents(); render();
      timer = setTimeout(function () { Core.showNext(G); after(); }, G.show.step === 0 ? 900 : 2200);
      return;
    }
    flushEvents(); render();
  }
  function after() {
    if (G.phase === 'over') return finish();
    step();
  }
  function finish() {
    flushEvents();
    var won = G.winner === 0, loser = 1 - G.winner, skunk = G.scores[loser] < SKUNK;
    var st = T.stats(STATS_KEY);
    st.played++; if (won) st.wins++; if (won && skunk) st.skunks = (st.skunks || 0) + 1;
    if (G.best > (st.best || 0)) st.best = G.best;
    T.store(STATS_KEY, st);
    G.points = won ? 100 + (skunk ? 50 : 0) : 20;
    G.unlocked = App.award('cribbage', G.points);
    G.skunk = skunk;
    render();
  }

  function tapCard(i) {
    var card = G.hands[0][i];
    if (G.phase === 'discard' && !G.discarded[0]) {
      var k = sel.findIndex(function (c) { return same(c, card); });
      if (k >= 0) sel.splice(k, 1); else { if (sel.length >= 2) sel.shift(); sel.push(card); }
      return render();
    }
    if (G.phase !== 'peg' || G.peg.turn !== 0) return;
    var left = G.peg.left[0], c = left[i];
    if (!c) return;
    if (!Core.legal(G, 0).some(function (x) { return same(x, c); })) { message = 'That would take the count past 31.'; return render(); }
    if (prefs.quick || (sel.length && same(sel[0], c))) {
      sel = []; message = '';
      Core.play(G, 0, c);
      return after();
    }
    sel = [c]; render();
  }
  function act() {
    if (G.phase === 'discard' && sel.length === 2) {
      fx = { to: 'crib', toCards: sel.map(K.key) };
      Core.discard(G, 0, sel.slice()); sel = [];
      message = G.starter ? 'Starter: ' + G.starter.rank + K.SYM[G.starter.suit] + '.' : '';
      return step();
    }
    if (G.phase === 'handover') { Core.startHand(G); sel = []; message = ''; fx = { dealing: true }; return step(); }
  }

  /* ---------- deck boards: art, hole layout and pegs from crib-<deck>.js, loaded on demand ---------- */
  var boardState = {};
  function deckBoard() {
    var id = T.deck(), B = window.CRIB_BOARDS && window.CRIB_BOARDS[id];
    if (B) return B;
    if (!boardState[id]) {
      boardState[id] = 1;
      var el = document.createElement('script'); el.src = 'crib-' + id + '.js';
      el.onload = function () { render(); };
      el.onerror = function () { boardState[id] = 2; };
      document.head.appendChild(el);
    }
    return null;
  }
  function pegImg(B, lane, x, y, size, back) {
    return '<image href="' + B.pegs[lane] + '" x="' + (x - size / 2).toFixed(1) + '" y="' + (y - size / 2).toFixed(1) + '" width="' + size.toFixed(1) + '" height="' + size.toFixed(1) + '"' + (back ? ' opacity="0.8"' : '') + '></image>';
  }
  // Illustrated board: one SVG in the art's own coordinates; pegs grow on small screens so they stay visible.
  function artBoardSvg(B, cssW) {
    var k = cssW / B.w, out = '<image href="' + B.board + '" x="0" y="0" width="' + B.w + '" height="' + B.h + '"></image>' + (B.overlay || '');
    var r = Math.max(B.holeR, 1.6 / k), pegSize = Math.max(B.peg * 1.5, 19 / k);
    ['A', 'B'].forEach(function (lane) {
      var hs = B.holes[lane];
      for (var i = 0; i < hs.length; i++) out += '<circle cx="' + hs[i][0] + '" cy="' + hs[i][1] + '" r="' + r.toFixed(1) + '" fill="rgba(0,0,0,0.6)" stroke="rgba(255,255,255,0.3)" stroke-width="' + (r * 0.35).toFixed(1) + '"></circle>';
    });
    // Lane A = you, lane B = Doc. Score 0 sits in a start slot; back peg in the other start slot until it moves.
    [0, 1].forEach(function (seat) {
      var lane = seat === 0 ? 'A' : 'B', hs = B.holes[lane];
      var front = G.scores[seat] ? hs[G.scores[seat] + 1] : hs[1], back = G.back[seat] ? hs[G.back[seat] + 1] : hs[0];
      out += pegImg(B, lane, back[0], back[1], pegSize, true) + pegImg(B, lane, front[0], front[1], pegSize, false);
    });
    $('cboard').setAttribute('viewBox', '0 0 ' + B.w + ' ' + B.h);
    return out;
  }

  // The drawn board is laid out at its real pixel width so labels stay readable on a phone.
  function boardSvg(W) {
    var x0 = 36, x1 = W - 34, y = [16, 44], cols = ['var(--accent)', 'var(--muted)'], out = '';
    $('cboard').setAttribute('viewBox', '0 0 ' + W + ' 68');
    function px(n) { return x0 + (x1 - x0) * n / WIN; }
    for (var r = 0; r < 2; r++) {
      out += '<line x1="' + x0 + '" y1="' + y[r] + '" x2="' + x1 + '" y2="' + y[r] + '" stroke="var(--line)" stroke-width="8" stroke-linecap="round"></line>';
      for (var n = 5; n <= 120; n += (W < 600 ? 15 : 5)) out += '<line x1="' + px(n) + '" y1="' + (y[r] - (n % 30 ? 4 : 8)) + '" x2="' + px(n) + '" y2="' + (y[r] + (n % 30 ? 4 : 8)) + '" stroke="var(--muted)" stroke-width="' + (n % 30 ? 1 : 2) + '" opacity="0.7"></line>';
      out += '<line x1="' + px(SKUNK) + '" y1="' + (y[r] - 9) + '" x2="' + px(SKUNK) + '" y2="' + (y[r] + 9) + '" stroke="var(--warn)" stroke-width="1.5" stroke-dasharray="2 2"></line>';
      out += '<text x="0" y="' + (y[r] + 4) + '">' + NAMES[r] + '</text>';
      var PB = window.CRIB_BOARDS && window.CRIB_BOARDS[T.deck()];
      if (PB && PB.pegs) out += pegImg(PB, r ? 'B' : 'A', px(G.back[r]), y[r], 16, true) + pegImg(PB, r ? 'B' : 'A', px(G.scores[r]), y[r], 22, false);
      else {
        out += '<circle cx="' + px(G.back[r]) + '" cy="' + y[r] + '" r="5" fill="none" stroke="' + cols[r] + '" stroke-width="2"></circle>';
        out += '<circle cx="' + px(G.scores[r]) + '" cy="' + y[r] + '" r="7" fill="' + cols[r] + '"></circle>';
      }
      out += '<text x="' + (x1 + 7) + '" y="' + (y[r] + 4) + '" style="fill:var(--text)">' + G.scores[r] + '</text>';
    }
    out += '<text x="' + (px(SKUNK) - 16) + '" y="66">skunk</text><text x="' + (px(121) - 10) + '" y="66">121</text>';
    return out;
  }

  function cardBtn(c, i, x, y, W, H, opts) {
    return '<button type="button" class="hit' + (opts.sel ? ' sel' : '') + (opts.dim ? ' dim' : '') + '" data-i="' + i + '" data-key="' + K.key(c) + '" style="left:' + x + 'px;top:' + y + 'px;width:' + W + 'px;height:' + H + 'px;z-index:' + (10 + i) + '" aria-label="' + c.rank + ' of ' + K.SUIT_NAME[c.suit] + '">' + T.card(c, W) + '</button>';
  }
  function faceDiv(c, x, y, w, z, extra) {
    return '<div class="tcard" data-key="' + K.key(c) + '" style="left:' + Math.round(x) + 'px;top:' + Math.round(y) + 'px;z-index:' + (z || 5) + ';' + (extra || '') + '">' + T.card(c, w) + '</div>';
  }

  function render() {
    if (!G) return;
    clearTimeout(deferred);
    var wait = anim.wait();
    if (wait > 0 && !userAction) { deferred = setTimeout(render, wait + 15); return; }
    var felt = $('felt'), rm = T.room(felt, 360);
    var w = Math.min(rm.w, 980), h = Math.max(380, Math.min(rm.h, 720));
    var myCards = G.phase === 'peg' ? G.peg.left[0] : G.hands[0];
    var Gm = K.geometry(w, h, Math.max(4, myCards.length)), html = '';
    felt.style.width = w + 'px'; felt.style.height = h + 'px';
    var docCount = G.phase === 'peg' ? G.peg.left[1].length : G.phase === 'discard' ? G.hands[1].length : 0;
    html += K.badge(2, 'Doc' + (G.dealer === 1 ? ' · dealer' : ''), docCount, G.scores[1] + ' pts', Gm, (G.phase === 'peg' && G.peg.turn === 1));
    var tw = Gm.tw, th = Gm.th, midY = Math.round(Gm.cy - th / 2);
    // Starter (on the deck) at the left, crib at the right
    var sx = Math.max(4, Math.round(Gm.cx - tw * 2.6)), cx = Math.min(w - tw - 4, Math.round(Gm.cx + tw * 1.6));
    html += '<div style="position:absolute;left:' + sx + 'px;top:' + midY + 'px;z-index:2">' + T.back(tw) + '</div>';
    if (G.starter) html += faceDiv(G.starter, sx + 6, midY - 6, tw, 3);
    html += '<div class="pile-label" style="left:' + (sx - 10) + 'px;width:' + (tw + 20) + 'px;top:' + (midY + th + 4) + 'px">Starter</div>';
    var cribN = G.crib.length;
    html += '<div data-anchor="crib" style="position:absolute;left:' + cx + 'px;top:' + midY + 'px;width:' + tw + 'px;height:' + th + 'px;z-index:2">' +
      (cribN ? T.back(tw) : '<div class="slot" style="left:0;top:0;width:' + tw + 'px;height:' + th + 'px">' + '</div>') + '</div>';
    html += '<div class="pile-label" style="left:' + (cx - 14) + 'px;width:' + (tw + 28) + 'px;top:' + (midY + th + 4) + 'px">' + (G.dealer === 0 ? 'Your crib' : "Doc's crib") + (cribN ? ' · ' + cribN : '') + '</div>';
    // Middle: pegging sequence, or the hand being counted in the show
    if (G.phase === 'peg' || (G.phase === 'over' && !G.show)) {
      var seq = G.peg.seq, fan = Math.round(tw * 0.34), total = tw + fan * Math.max(0, seq.length - 1), px0 = Math.round(Gm.cx - total / 2);
      seq.forEach(function (c, i) { html += faceDiv(c, px0 + i * fan, midY, tw, 5 + i); });
      html += '<div class="count" style="left:' + Math.round(Gm.cx - 60) + 'px;width:120px;top:' + Math.max(Gm.topBand - 6, midY - Math.round(th * 0.55)) + 'px;font-size:' + Math.round(tw * 0.42) + 'px">' + G.peg.count + '<small>count</small></div>';
    } else if (G.show && G.show.step > 0) {
      var o = G.show.order[G.show.step - 1], cards = o.cards.concat([G.starter]), f2 = Math.round(tw * 0.5), tot = tw + f2 * 4, x2 = Math.round(Gm.cx - tot / 2);
      cards.forEach(function (c, i) { html += faceDiv(c, x2 + i * f2, midY, tw, 5 + i, i === 4 ? 'filter:brightness(0.92)' : ''); });
      var lines = o.score.items.map(function (it) { return '<li><span>' + it[0] + '</span><b>' + it[1] + '</b></li>'; }).join('') || '<li><span>Nineteen (nothing)</span><b>0</b></li>';
      html += '<div class="breakdown" style="top:' + (midY + th + 6) + 'px"><b>' + (o.crib ? (o.who === 0 ? 'Your crib' : "Doc's crib") : o.who === 0 ? 'Your hand' : "Doc's hand") + ': ' + o.score.total + '</b><ul>' + lines + '</ul></div>';
    }
    // Your hand
    var playable = Core.legal(G, 0), total2 = Gm.W + Gm.step * Math.max(0, myCards.length - 1), x0 = Math.round((w - total2) / 2);
    myCards.forEach(function (c, i) {
      var isSel = sel.some(function (x) { return same(x, c); });
      var dim = G.phase === 'peg' && G.peg.turn === 0 && !playable.some(function (x) { return same(x, c); });
      html += cardBtn(c, i, x0 + i * Gm.step, Gm.handTop - (isSel ? Gm.lift : 0), Gm.W, Gm.H, { sel: isSel, dim: dim });
    });
    // Animation cues: cards the bot plays come from its seat; discards fly to the crib; the deal comes from the middle.
    var docPlayed = {};
    if (G.peg && G.peg.played) G.peg.played[1].forEach(function (c) { docPlayed[K.key(c)] = 1; });
    var cue = fx;
    anim.before();
    felt.innerHTML = html;
    if (!firstPaint || cue.dealing) anim.after({
      from: function (k) { return docPlayed[k] ? 2 : cue.dealing ? 'deck' : null; },
      to: function (k) { return cue.toCards && cue.toCards.indexOf(k) >= 0 ? 'crib' : null; },
      delay: function (k, i) { return cue.dealing ? i * 50 : 0; }
    });
    firstPaint = false; fx = {};

    var bw = Math.round(Math.min(980, $('cboard').parentNode.clientWidth - 32)), DB = deckBoard();
    // Art boards are tall, so on short screens they are capped in height and centred.
    var artW = DB && DB.board ? Math.round(Math.min(bw, (window.innerHeight * (bw < 600 ? 0.24 : 0.28)) * DB.w / DB.h)) : 0;
    $('cboard').style.maxWidth = (artW || bw) + 'px';
    $('cboard').innerHTML = artW ? artBoardSvg(DB, artW) : boardSvg(bw);
    $('cboard').setAttribute('aria-label', 'Cribbage board: You ' + G.scores[0] + ', Doc ' + G.scores[1]);
    $('hud').innerHTML = '<span>You <b>' + G.scores[0] + '</b></span><span>Doc <b>' + G.scores[1] + '</b></span><span>Hand <b>' + G.handNo + '</b> · ' + (G.dealer === 0 ? 'your deal' : "Doc's deal") + '</span>' + (G.best ? '<span>Best hand <b>' + G.best + '</b></span>' : '');
    var btn = $('btn-act');
    if (G.phase === 'discard' && !G.discarded[0]) { btn.hidden = false; btn.disabled = sel.length !== 2; btn.textContent = sel.length === 2 ? 'To the crib' : 'Choose 2 for the crib'; }
    else if (G.phase === 'handover') { btn.hidden = false; btn.disabled = false; btn.textContent = 'Next hand'; }
    else btn.hidden = true;
    var hint = '';
    if (G.phase === 'discard') hint = 'Lay two cards in ' + (G.dealer === 0 ? '<strong>your</strong>' : "<strong>Doc's</strong>") + ' crib.';
    else if (G.phase === 'peg' && G.peg.turn === 0) hint = 'Your play. Count ' + G.peg.count + (G.peg.gone[1] ? ' · Doc says go' : '') + '.';
    else if (G.phase === 'peg') hint = 'Doc is playing…' + (G.peg.gone[0] ? ' (you said go)' : '');
    else if (G.phase === 'show') hint = 'Counting the hands…';
    $('msg').innerHTML = [message, hint].filter(Boolean).join('<br>');
    $('log').innerHTML = '<table class="scoretable"><thead><tr><th>Hand</th><th>Who</th><th>For</th><th>Pts</th></tr></thead><tbody>' +
      G.log.slice(-40).reverse().map(function (l) { return '<tr><td>' + l.hand + '</td><td>' + NAMES[l.seat] + '</td><td>' + l.why + '</td><td>' + l.pts + '</td></tr>'; }).join('') + '</tbody></table>';
    if (G.phase === 'over') T.result({ title: G.winner === 0 ? (G.skunk ? 'Skunked him' : 'You win') : (G.skunk ? 'Skunked' : 'Doc wins'),
      text: 'Final score: You ' + G.scores[0] + ', Doc ' + G.scores[1] + '.', points: G.points, unlocked: G.unlocked });
    else T.result(null);
    save();
  }

  /* ---------- events ---------- */
  $('felt').addEventListener('click', function (e) {
    userAction = true;
    try { var b = e.target.closest('.hit'); if (b) tapCard(+b.getAttribute('data-i')); } finally { userAction = false; }
  });
  $('btn-act').addEventListener('click', function () { userAction = true; try { act(); } finally { userAction = false; } });
  var confirmNew = 0;
  $('btn-new').addEventListener('click', function () {
    if (G && G.phase !== 'over' && (G.handNo > 1 || G.phase !== 'discard') && Date.now() - confirmNew > 2500) {
      confirmNew = Date.now(); message = '<strong>Tap New game again</strong> to abandon this game (it counts as a loss).'; return render();
    }
    if (G && G.phase !== 'over' && (G.handNo > 1 || G.phase !== 'discard')) { var st = T.stats(STATS_KEY); st.played++; T.store(STATS_KEY, st); }
    newGame();
  });
  $('btn-again').addEventListener('click', newGame);
  var qb = $('btn-quick');
  function syncQuick() { qb.textContent = 'Quick play ' + (prefs.quick ? 'on' : 'off'); qb.setAttribute('aria-pressed', String(prefs.quick)); qb.classList.toggle('on', prefs.quick); }
  qb.addEventListener('click', function () { prefs.quick = !prefs.quick; T.store(PREFS_KEY, prefs); syncQuick(); render(); });
  syncQuick();

  window.CribCore = Core; window.CribBot = Bot; window.CribScore = { hand: scoreHand, peg: pegScore };
  T.init({ render: render });
  var saved = T.load(GAME_KEY);
  if (saved && saved.G && saved.G.hands && saved.G.phase !== 'over') { G = saved.G; message = 'Welcome back.'; step(); }
  else newGame();
})();
