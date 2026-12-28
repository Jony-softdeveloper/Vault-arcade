// Classic script (no modules) so the game keeps working over file://
// 'X' is a block, '.' is a gap; 10 columns per row
const LEVELS = [
  {
    // Full wall
    speed: 360,
    rows: [
      'XXXXXXXXXX',
      'XXXXXXXXXX',
      'XXXXXXXXXX',
      'XXXXXXXXXX',
      'XXXXXXXXXX',
      'XXXXXXXXXX',
    ],
  },
  {
    // Pyramid
    speed: 400,
    rows: [
      '....XX....',
      '...XXXX...',
      '..XXXXXX..',
      '.XXXXXXXX.',
      'XXXXXXXXXX',
      'XXXXXXXXXX',
    ],
  },
  {
    // Checkerboard
    speed: 440,
    rows: [
      'X.X.X.X.X.',
      '.X.X.X.X.X',
      'X.X.X.X.X.',
      '.X.X.X.X.X',
      'X.X.X.X.X.',
      '.X.X.X.X.X',
      'X.X.X.X.X.',
      '.X.X.X.X.X',
    ],
  },
  {
    // Columns
    speed: 480,
    rows: [
      'XX.XXXX.XX',
      'XX.XXXX.XX',
      'XX.XXXX.XX',
      'XX.XXXX.XX',
      'XX.XXXX.XX',
      'XX.XXXX.XX',
      'XX.XXXX.XX',
    ],
  },
  {
    // Concentric frames
    speed: 520,
    rows: [
      'XXXXXXXXXX',
      'X........X',
      'X.XXXXXX.X',
      'X.X....X.X',
      'X.X....X.X',
      'X.XXXXXX.X',
      'X........X',
      'XXXXXXXXXX',
    ],
  },
];
