/* art.js: pixel sprites (character, ghost child, item icons) drawn from text grids. */
(function () {
  function R() { return Array.prototype.join.call(arguments, ''); }

  var PLAYER_PAL = {
    h: '#2b1b2a', H: '#4a3248', s: '#f6e1d9', e: '#3a2a50', b: '#3b4fc4', w: '#f1eef8',
    n: '#222a64', N: '#141838', k: '#241618', x: '#f4f2fa', p: '#e8a0a8'
  };

  var HEAD_BODY = [
    '................',
    '....hhhhhhhh....',
    '...hhhhhhhhhh...',
    '..hhhhhhhhhhhh..',
    R('.bb', 'hhHhhhhHhhh', '..'),
    R('.bb', 'hhhhhhhhhhhh', '.'),
    R('..', 'hhhhhhhhhhhh', '..'),
    R('..hh', 'ss', 'hhhh', 'ss', 'hh..'),
    R('..hh', 'ssssssss', 'hh..'),
    R('..hh', 'seessees', 'hh..'),
    R('..hh', 'seessees', 'hh..'),
    R('..hh', 'spssssps', 'hh..'),
    R('..hh', 'ssssssss', 'hh..'),
    R('..hhhh', '.ss.', 'hhhh..'),
    R('.hhh', 'wwwwwwww', 'hhh.'),
    R('.hh', 'wwwwnnwwww', 'hh.'),
    R('.hh', 'wwwwwwwwww', 'hh.'),
    R('.h', 'ss', 'wwwwwwww', 'ss', 'h.'),
    R('.h', 'ss', 'wwwwwwww', 'ss', 'h.'),
    R('.h', 'ss', 'NNNNNNNN', 'ss', 'h.'),
    R('.h', 'ss', 'nnnnnnnn', 'ss', 'h.'),
    R('..h', 'nnnnnnnnnn', 'h..'),
    R('..', 'nnNnnNnnNnnn', '..'),
    R('.', 'nnnNnnNnnNnnnn', '.'),
    R('.', 'nnnnnnnnnnnnnn', '.')
  ];
  var LEGS = {
    idle: ['.....ss..ss.....', '.....ss..ss.....', '.....xx..xx.....', '.....xx..xx.....', '....kkk..kkk....'],
    walkA: ['....ss....ss....', '...ss.....ss....', '...xx.....xx....', '...xx.....kkk...', '..kkk...........'],
    walkB: ['....ss....ss....', '....ss.....ss...', '....xx.....xx...', '...kkk.....xx...', '...........kkk..']
  };

  var GHOST_PAL = { h: '#15151c', s: '#cdd8e2', e: '#05050a', w: '#e8ecf4' };
  var GHOST = [
    '...hhhhhh...', '..hhhhhhhh..', '.hhhhhhhhhh.',
    R('.hh', 'ssssss', 'hh.'), R('.hh', 'sesses', 'hh.'), R('.hh', 'sesses', 'hh.'), R('.hh', 'ssssss', 'hh.'),
    R('..hh', 'ssss', 'hh..'), R('...', 'wwwwww', '...'), R('..', 'wwwwwwww', '..'),
    R('.s', 'wwwwwwww', 's.'), R('.s', 'wwwwwwww', 's.'), R('.s', 'wwwwwwww', 's.'),
    R('..', 'wwwwwwww', '..'), R('.', 'wwwwwwwwww', '.'), R('.', 'wwwwwwwwww', '.'),
    'wwwwwwwwwwww', 'wwwwwwwwwwww', 'w.ww.ww.ww.w', '....ss..ss..'
  ];

  var ICON_PAL = {
    o: '#e8782e', y: '#f0cf5a', w: '#ece4d0', W: '#bdb59f', b: '#b08a3a', r: '#a8352f', n: '#5a3d27',
    p: '#e9c9b8', h: '#241a24', e: '#241a24', d: '#2f3039'
  };
  var ICONS = {
    candle: [
      '................', '.......oo.......', '......oyyo......', '......oyyo......', '.......oo.......',
      '.......ww.......', '......wwwW......', '......wwwW......', '......wwwW......', '......wwwW......',
      '......wwwW......', '......wwwW......', '....bbbbbbbb....', '....bbbbbbbb....', '.....bbbbbb.....', '................'
    ],
    matches: [
      '................', '................', '................', '................',
      '..nnnnnnnnnnnn..', '..nrrrrrrrrrrn..', '..nrrrrrrrrrrn..', '..nnnnnnnnnnnn..',
      '..nyyyyyyyyyyn..', R('..n', 'yyyooyyyyy', 'n..'), '..nyyyyyyyyyyn..', '..nnnnnnnnnnnn..',
      '................', '................', '................', '................'
    ],
    doll: [
      '................', '.....hhhhhh.....', '....hhhhhhhh....', '....hpppppph....', R('....h', 'peppep', 'h....'),
      '....hpppppph....', '.....pppppp.....', '...rrrrrrrrrr...', R('..p', 'rrrrrrrrrr', 'p..'), R('..p', 'rrrrrrrrrr', 'p..'),
      '...rrrrrrrrrr...', '...rrrrrrrrrr...', '....rrrrrrrr....', '....rr....rr....', '....pp....pp....', '................'
    ],
    key: [
      '................', '................', '................', '.....yyyyyy.....', '....yy....yy....',
      '....y......y....', '....yy....yy....', '.....yyyyyy.....', '.......yy.......', '.......yy.......',
      '.......yyyy.....', '.......yy.......', '.......yyyy.....', '.......yy.......', '................', '................'
    ],
    photo: [
      '................', '................', '................',
      R('..', 'wwwwwwwwwwww', '..'), R('..', 'wddddddddddw', '..'), R('..', 'wddppddppddw', '..'), R('..', 'wddppddppddw', '..'),
      R('..', 'wddwwddwwddw', '..'), R('..', 'wddwwddwwddw', '..'), R('..', 'wddddddddddw', '..'), R('..', 'wwwwwwwwwwww', '..'),
      '................', '................', '................', '................', '................'
    ]
  };

  G.buildArt = function () {
    var p = G.sprites = {};
    p.player = {};
    ['idle', 'walkA', 'walkB'].forEach(function (k) {
      p.player[k] = G.makeSprite(HEAD_BODY.concat(LEGS[k]), PLAYER_PAL);
    });
    p.ghost = G.makeSprite(GHOST, GHOST_PAL);
    G.icons = {};
    Object.keys(ICONS).forEach(function (k) { G.icons[k] = G.makeSprite(ICONS[k], ICON_PAL); });
    Object.keys(G.items).forEach(function (id) { G.items[id].icon = G.icons[id]; });
  };
})();
