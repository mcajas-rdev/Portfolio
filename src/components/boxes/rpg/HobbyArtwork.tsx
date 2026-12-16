import type { HobbyModelId } from '@/types/portfolio';
import { parsePixelArt, type PixelArt } from '@/components/boxes/rpg/pixelArt';
import { PixelSprite } from '@/components/boxes/rpg/PixelSprite';

/**
 * Hand-placed 24×24 pixel art for the four Box 4 inventory items (one palette per item).
 * Parsed once at module load into horizontal runs: each item renders as a few dozen <rect>s.
 */
const HOBBY_ART: Record<HobbyModelId, PixelArt> = {
  'friends-frame': parsePixelArt(
    [
    '........................',
    '..KKKKKKKKKKKKKKKKKKKK..',
    '.KHHHHHHHHHHHHHHHHHHHHK.',
    '.KHWWWWWWWWWWWWWWWWWWwK.',
    '.KHWWWWWWWWWWWWWWWWWWwK.',
    '.KHWWKKKKKKKKKKKKKKWWwK.',
    '.KHWWKBBBBBhBhBBBBKWWwK.',
    '.KHWWKBBBBBhhhBBBBKWWwK.',
    '.KHWWKBDDDDDhdddddKWWwK.',
    '.KHWWKBDDDDDBdddddKWWwK.',
    '.KHWWKBDSSSDBdSSSdKWWwK.',
    '.KHWWKBSKSKSBdKSKdKWWwK.',
    '.KHWWKBpSSSBBdSSpdKWWwK.',
    '.KHWWKBBKKKBBdKKKdKWWwK.',
    '.KHWWKbbbbbbbbbbbbKWWwK.',
    '.KHWWKRrrrrrRUuuuUKWWwK.',
    '.KHWWKRRLRLRRUUUUUKWWwK.',
    '.KHWWKRRRRRRRUUUUUKWWwK.',
    '.KHWWKKKKKKKKKKKKKKWWwK.',
    '.KHWWWWWWWWWWWWWWWWWWwK.',
    '.KHWWWWWWWWWWWWWWWWWWwK.',
    '.KHwwwwwwwwwwwwwwwwwwwK.',
    '..KKKKKKKKKKKKKKKKKKKK..',
    '........................',
    ],
    { K: '#2a1a12', H: '#d9a066', W: '#a0643a', w: '#6e3f22', B: '#fde6b8', b: '#f4c98a', D: '#1f1a17', d: '#6b3f24', S: '#f1b98a', p: '#f08a7a', R: '#c81e1e', r: '#8f1414', L: '#f5f5f4', U: '#2f6fb0', u: '#5b95d6', h: '#e11d48' },
  ),
  'dumbbell': parsePixelArt(
    [
    '........................',
    '........................',
    '........................',
    '........................',
    '...KKK............KKK...',
    '..KQPPK..........KQPPK..',
    '..KQ+pK..........KQ+pK..',
    '.KKQ+pK..........KQ+pKK.',
    'KQPQPpK..........KQPpPPK',
    'KQ+QPpCK........KCQPpQPK',
    'KQPQPpCKKKKKKKKKKCQPpQPK',
    'KQPQPpCMmMmMmMmMmCQPpQPK',
    'KQPQPpCmmmmmmmmmmCQPpQPK',
    'KQPQPpCKKKKKKKKKKCQPpQPK',
    'KQPQPpCK........KCQPpQPK',
    'KPPQPpK..........KQPpPPK',
    '.KKQPpK..........KQPpKK.',
    '..KQPpK..........KQPpK..',
    '..KQPPK..........KQPPK..',
    '...KKK............KKK...',
    '........................',
    '........................',
    '........................',
    '........................',
    ],
    { K: '#16181c', P: '#3f4650', Q: '#8a94a3', p: '#2a2f37', '+': '#e8edf3', C: '#a8a29e', M: '#b8bec8', m: '#6b7380' },
  ),
  'padel-racket': parsePixelArt(
    [
    '..........KKKK..........',
    '........KKRRRRKK........',
    '......KKRRRFFRRRKK......',
    '.....KRRFKFKFKFKRRK.....',
    '.....KRFFFFFFFFFFRK.....',
    '....KRRFKFKFKFKFKRRK....',
    '....KRFF+rFFFFFFFFRK....',
    '...KRRFKrrFKFKFKFFRRK...',
    '...KRRFFFFFFFFFFFFRRK...',
    '...KRRFFKFKFKFKFKFRRK...',
    '....KRFFFFFFFFFFFFRK....',
    '....KRRKFKFKFKFKFRRK....',
    '.....KRFFFFFFFFFFRK.....',
    '.....KRRKFKFKFKFRRK.....',
    '......KKRRRFFRRRKK......',
    '........KRRRRRRK........',
    '.........KRRRRK....KK...',
    '.........KGGGGK...KyYK..',
    '.........KggggK..K+YyYK.',
    '.........KGGGGK.KYYYYyYK',
    '.........KggggK.KYYYYyYK',
    '.........KGGGGK..KYYYYK.',
    '.........KggggK...KYYK..',
    '.........KRRRRK....KK...',
    ],
    { K: '#10241a', F: '#eef4f0', R: '#16a34a', r: '#4ade80', '+': '#ffffff', G: '#1f2937', g: '#e7e5e4', Y: '#facc15', y: '#fffbe6' },
  ),
  'retro-gamepad': parsePixelArt(
    [
    '..............KK........',
    '.............KccK.......',
    '............KcKK........',
    '...........KcK..........',
    '..........KccK..........',
    '..........KccK..........',
    '..........KccK..........',
    '..KKKKKKKKKccKKKKKKKKK..',
    '.K++++++++++++++++++++K.',
    'KBBBBBBBBBBBBBBBBBBBBBBK',
    'KBBBBDBBPPPPPPPPBBBrRBBK',
    'KBBBBDBBBLLLLLLPBBBRRBBK',
    'KBBDDdDDBPPPPPPPBrRBBBBK',
    'KBBBBDBBBssPPssPBRRBBBBK',
    'KBBBBDBBPPPPPPPPBBBBBBBK',
    'KBBBBBBBBBBBBBBBBBBBBBBK',
    'KbbbbbbbbbbbbbbbbbbbbbbK',
    'KBBBBBBbbbbbbbbbbBBBBBBK',
    'KBBBBBBKKKKKKKKKKBBBBBBK',
    'KBbbbbBK........KBbbbbBK',
    '.KKKKKK..........KKKKKK.',
    '........................',
    '........................',
    '........................',
    ],
    { K: '#1c1917', '+': '#f5f5f4', B: '#d6d3d1', b: '#a8a29e', P: '#44403c', L: '#78716c', D: '#1c1917', d: '#57534e', s: '#292524', R: '#dc2626', r: '#fca5a5', c: '#57534e' },
  ),
};

interface HobbyArtworkProps {
  model: HobbyModelId;
  className?: string;
}

/** Decorative item artwork; the surrounding control or caption carries the accessible name. */
export function HobbyArtwork({ model, className }: HobbyArtworkProps) {
  return <PixelSprite art={HOBBY_ART[model]} className={className} />;
}
