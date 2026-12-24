import type { Pickup } from '../lib/audio/string';

export type PartId =
  | 'headstock' | 'tuners' | 'nut' | 'neck' | 'frets' | 'strings' | 'body'
  | 'pickups' | 'selector' | 'volume' | 'tone' | 'bridge' | 'jack';

export const PARTS: PartId[] = ['headstock', 'tuners', 'nut', 'neck', 'frets', 'strings', 'body', 'pickups', 'selector', 'volume', 'tone', 'bridge', 'jack'];

export interface PickupSpec {
  at: Pickup | 'middle';
  kind: 'single' | 'humbucker';
  y: number;
}

export interface Guitar {
  id: string;
  name: string;
  brand: string;
  year?: number;
  /** Nut to bridge. */
  scaleInches: number;
  frets: number;
  pickups: PickupSpec[];
  switchPositions: number;
  bridge: 'fixed' | 'tremolo' | 'stop' | 'plate';
  controls: { kind: 'volume' | 'tone'; x: number; y: number }[];
  selector: { x: number; y: number; style: 'blade' | 'toggle' };
  jack: { x: number; y: number };
  head: 'blade' | 'strat' | 'tele' | 'open-book' | 'arrow';
  inlay: 'shark' | 'dot' | 'block';
  /** Outlines and colours, drawn from the front with the headstock up. */
  body: string;
  guard?: string;
  paint: { body: [string, string]; edge: string; guard?: string; metal: string; board: string; head: string };
  /** Where the facts were checked. */
  source: string;
}

const NICKEL = '#c9c9cf';

export const guitars: Guitar[] = [
  {
    id: 'grg131dx', brand: 'Ibanez GIO', name: 'GRG131DX', scaleInches: 25.5, frets: 24, switchPositions: 5, bridge: 'fixed', head: 'blade', inlay: 'shark',
    pickups: [{ at: 'neck', kind: 'humbucker', y: 578 }, { at: 'bridge', kind: 'humbucker', y: 657 }],
    controls: [{ kind: 'volume', x: 246, y: 664 }, { kind: 'tone', x: 262, y: 716 }],
    selector: { x: 224, y: 724, style: 'blade' }, jack: { x: 298, y: 744 },
    body: 'M156 524C150 502 140 472 126 446 112 422 92 402 84 406 74 413 85 456 87 500 89 544 91 564 81 600 69 640 48 672 54 722 60 776 116 800 184 798 256 796 306 758 308 702 310 658 284 630 274 598 264 566 272 530 282 492 290 462 287 444 276 445 256 448 226 488 204 530Z',
    guard: 'M206 540C224 520 246 500 262 496 262 530 254 560 262 590 270 622 288 650 288 690 286 730 262 750 236 752 216 748 214 700 214 660Z',
    paint: { body: ['#2b2a2e', '#141316'], edge: '#4a4850', guard: '#1d1c20', metal: '#4b4a50', board: '#3a2430', head: '#1a191c' },
    source: 'https://www.ibanez.com/usa/products/detail/grg131dx_2y_03.html',
  },
  {
    id: 'stratocaster', brand: 'Fender', name: 'Stratocaster', year: 1954, scaleInches: 25.5, frets: 22, switchPositions: 5, bridge: 'tremolo', head: 'strat', inlay: 'dot',
    pickups: [{ at: 'neck', kind: 'single', y: 566 }, { at: 'middle', kind: 'single', y: 610 }, { at: 'bridge', kind: 'single', y: 658 }],
    controls: [{ kind: 'volume', x: 238, y: 664 }, { kind: 'tone', x: 258, y: 698 }, { kind: 'tone', x: 272, y: 734 }],
    selector: { x: 232, y: 630, style: 'blade' }, jack: { x: 252, y: 768 },
    body: 'M157 506C150 492 138 470 132 448 127 428 112 412 96 416 74 423 72 462 76 500 80 540 86 560 77 596 66 634 40 668 44 720 48 778 110 806 180 804 258 802 316 764 318 706 320 660 288 630 278 596 270 566 276 540 282 512 288 480 276 461 258 463 236 468 222 486 203 514Z',
    guard: 'M154 520C140 500 126 486 112 482 98 486 100 520 104 548 108 586 98 610 98 640 104 662 130 672 146 674L214 676C226 700 250 760 276 768 296 756 298 720 292 690 282 660 262 626 260 596 258 560 266 528 262 500 246 494 224 506 206 530Z',
    paint: { body: ['#c8402f', '#8d2318'], edge: '#e58a74', guard: '#ece7da', metal: NICKEL, board: '#4a2f22', head: '#d9b27c' },
    source: 'https://en.wikipedia.org/wiki/Fender_Stratocaster',
  },
  {
    id: 'les-paul', brand: 'Gibson', name: 'Les Paul', year: 1952, scaleInches: 24.75, frets: 22, switchPositions: 3, bridge: 'stop', head: 'open-book', inlay: 'block',
    pickups: [{ at: 'neck', kind: 'humbucker', y: 562 }, { at: 'bridge', kind: 'humbucker', y: 642 }],
    controls: [{ kind: 'volume', x: 250, y: 672 }, { kind: 'volume', x: 238, y: 722 }, { kind: 'tone', x: 288, y: 690 }, { kind: 'tone', x: 274, y: 742 }],
    selector: { x: 100, y: 486, style: 'toggle' }, jack: { x: 312, y: 736 },
    body: 'M157 474C150 456 128 447 104 451 74 458 62 490 70 526 76 552 85 560 79 586 70 616 42 640 42 700 42 762 104 802 180 802 256 802 318 762 318 700 318 640 288 616 282 586 278 562 290 548 296 524 302 496 286 478 268 484 252 490 248 512 230 516 214 518 205 508 203 490Z',
    guard: 'M210 540 238 530C250 540 250 560 244 580L262 640C258 654 242 658 214 656Z',
    paint: { body: ['#e0922f', '#7a2415'], edge: '#ead9ae', guard: '#e8dcb8', metal: NICKEL, board: '#3b241b', head: '#17130f' },
    source: 'https://en.wikipedia.org/wiki/Gibson_Les_Paul',
  },
  {
    id: 'telecaster', brand: 'Fender', name: 'Telecaster', year: 1950, scaleInches: 25.5, frets: 22, switchPositions: 3, bridge: 'plate', head: 'tele', inlay: 'dot',
    pickups: [{ at: 'neck', kind: 'single', y: 566 }, { at: 'bridge', kind: 'single', y: 660 }],
    controls: [{ kind: 'volume', x: 262, y: 676 }, { kind: 'tone', x: 262, y: 722 }],
    selector: { x: 262, y: 630, style: 'blade' }, jack: { x: 304, y: 750 },
    body: 'M157 484C150 468 140 461 118 461 84 461 62 478 64 512 66 548 83 560 77 596 70 630 44 652 44 708 44 766 96 800 180 800 262 800 318 766 318 704 318 652 290 632 284 598 280 570 294 552 294 526 294 498 274 488 256 496 238 504 236 524 220 526 208 526 203 514 203 500Z',
    guard: 'M156 500C142 484 110 478 90 488 78 510 92 540 100 566 104 590 96 616 92 636 104 650 126 646 140 642L236 640C244 620 246 590 246 562 242 548 226 546 206 546L156 546Z',
    paint: { body: ['#e6c98d', '#c69c52'], edge: '#f3e3ba', guard: '#1d1b1c', metal: NICKEL, board: '#d9b27c', head: '#d9b27c' },
    source: 'https://en.wikipedia.org/wiki/Fender_Telecaster',
  },
  {
    id: 'sg', brand: 'Gibson', name: 'SG', year: 1961, scaleInches: 24.75, frets: 22, switchPositions: 3, bridge: 'stop', head: 'open-book', inlay: 'block',
    pickups: [{ at: 'neck', kind: 'humbucker', y: 566 }, { at: 'bridge', kind: 'humbucker', y: 642 }],
    controls: [{ kind: 'volume', x: 250, y: 672 }, { kind: 'volume', x: 238, y: 722 }, { kind: 'tone', x: 288, y: 690 }, { kind: 'tone', x: 274, y: 742 }],
    selector: { x: 292, y: 652, style: 'toggle' }, jack: { x: 236, y: 766 },
    body: 'M157 534C146 512 128 486 104 472 88 462 76 466 78 484 80 520 92 548 85 584 76 618 44 642 44 702 44 764 104 800 180 800 256 800 316 764 316 702 316 642 284 618 276 584 268 548 280 522 284 490 286 470 274 466 258 476 232 490 214 514 203 536Z',
    guard: 'M148 548C136 530 122 520 108 516 108 550 112 580 104 610 112 632 132 640 148 660L212 660C232 640 246 634 252 616 250 580 252 550 252 520 236 528 222 540 210 548Z',
    paint: { body: ['#8f2a1d', '#571510'], edge: '#b8584a', guard: '#151314', metal: NICKEL, board: '#3b241b', head: '#17130f' },
    source: 'https://en.wikipedia.org/wiki/Gibson_SG',
  },
  {
    id: 'flying-v', brand: 'Gibson', name: 'Flying V', year: 1958, scaleInches: 24.75, frets: 22, switchPositions: 3, bridge: 'stop', head: 'arrow', inlay: 'dot',
    pickups: [{ at: 'neck', kind: 'humbucker', y: 566 }, { at: 'bridge', kind: 'humbucker', y: 638 }],
    controls: [{ kind: 'volume', x: 236, y: 690 }, { kind: 'volume', x: 254, y: 736 }, { kind: 'tone', x: 272, y: 782 }],
    selector: { x: 222, y: 650, style: 'toggle' }, jack: { x: 290, y: 818 },
    body: 'M157 522 146 544C130 590 70 740 44 812 38 830 52 846 72 840L112 828C126 824 132 816 137 802L168 730C173 718 187 718 192 730L223 802C228 816 234 824 248 828L288 840C308 846 322 830 316 812 290 740 230 590 214 544L203 522Z',
    guard: 'M206 540 218 566C236 620 270 710 296 790 286 806 268 806 258 796L212 690Z',
    paint: { body: ['#d9a458', '#a86c2a'], edge: '#f0cf93', guard: '#f0ebdd', metal: '#d8b565', board: '#4a2f22', head: '#c08a42' },
    source: 'https://en.wikipedia.org/wiki/Flying_V',
  },
];

export const guitarById = (id: string) => guitars.find((guitar) => guitar.id === id) ?? guitars[0];
