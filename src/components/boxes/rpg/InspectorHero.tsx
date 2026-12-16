import { parsePixelArt } from '@/components/boxes/rpg/pixelArt';
import { PixelSprite } from '@/components/boxes/rpg/PixelSprite';

/** Mario's cut-out (same palette as the attic player sprite: red hoodie, white drawstrings), arm raised to hold an item. */
const HERO_ART = parsePixelArt(
  [
  '...KHKKHKKHKKHK.........',
  '..KHHHHHhHHHHHHK........',
  '..KHHhHHHHHhHHHK........',
  '.KHHHHHHHHHHHHHHK..KKKK.',
  '..KHHHhHHHHHHhHK..KSSSsK',
  '..KHHHHHHHHHHHHK..KSSSSK',
  '..KHHHSSSSSSSSK...KSSSSK',
  '..KHHHSSSSSKKSK...KsSSSK',
  '..KHHssSSSSKSSK..KRrrrK.',
  '...KSssSSSSSSsK.KRRRrrK.',
  '...KSSSSZZZZZSK.KRRrrK..',
  '...KssZZZZSSZZK.KRRrK...',
  '..KrssZZZZZZZZrKRRRrK...',
  '..KrssZZZZZZZZrRRRrK....',
  '..KrrrrrrrrrrrrRRrK.....',
  '.KRrrrrLTTLrrrRRRrK.....',
  '.KRRRRRLTTLRRRRRrrK.....',
  '.KRRRRRLTTLRRRRrrK......',
  'KRRRRRRLTTLRRRRrrK......',
  'KRRRRRRLTTLRRrrrrK......',
  'KRRRRRRLTTLRRrrrrK......',
  'KRRRRRRRTTRRRrrrrK......',
  'KRRRRRRRTTRRRrrrrK......',
  'KRRRRRRRRRRRRrrrrK......',
  'KrrRRRRRRRRRRrrrrK......',
  'KrrRRRRRRRRRRrrrrK......',
  'KrrRRRRRRRRRRrrrrK......',
  'KrrRRRRRRRRRRrrrrK......',
  'KrrRRRRRRRRRRrrrrK......',
  'KrrRRRRRRRRRRrrrrK......',
  'KrrRRRRRRRRRRrrrrK......',
  'KrrRRRRRRRRRRrrrrK......',
  ],
  { K: '#1a1210', H: '#1f1a17', h: '#3b302a', S: '#f1b98a', s: '#d18f63', Z: '#2a1f1a', R: '#c81e1e', r: '#8f1414', L: '#f5f5f4', T: '#374151' },
);

interface InspectorHeroProps {
  className?: string;
}

/** Decorative: the stage caption names what the character is inspecting. */
export function InspectorHero({ className }: InspectorHeroProps) {
  return <PixelSprite art={HERO_ART} className={className} />;
}
