import type { SectionId } from './portfolio';

export type SectionSpecies = 'largemouthBass' | 'northernPike' | 'channelCatfish' | 'walleye' | 'lakeSturgeon';
export type AmbientSpecies =
  | 'commonCarp'
  | 'smallmouthBass'
  | 'longnoseGar'
  | 'yellowPerch'
  | 'bluegill'
  | 'muskellunge'
  | 'lakeTrout'
  | 'kingSalmon';
export type Species = SectionSpecies | AmbientSpecies;

export interface SectionMeta {
  id: SectionId;
  species: SectionSpecies;
  speciesName: string;
  title: string;
  /** Short label used in the Fish caught list and hover label. */
  navLabel: string;
}

/** The exact fish → section mapping from the brief. Order = Fish caught list order. */
export const SECTIONS: SectionMeta[] = [
  { id: 'experience', species: 'largemouthBass', speciesName: 'Largemouth Bass', title: 'Experience', navLabel: 'Experience' },
  { id: 'projects', species: 'northernPike', speciesName: 'Northern Pike', title: 'Projects', navLabel: 'Projects' },
  { id: 'about', species: 'channelCatfish', speciesName: 'Channel Catfish', title: 'About Me', navLabel: 'About Me' },
  { id: 'contact', species: 'walleye', speciesName: 'Walleye', title: 'Contact', navLabel: 'Contact' },
  {
    id: 'resume',
    species: 'lakeSturgeon',
    speciesName: 'Lake Sturgeon',
    title: 'Resume · Portfolio · GitHub',
    navLabel: 'Resume',
  },
];

export const sectionById = (id: SectionId) => SECTIONS.find((s) => s.id === id)!;
export const sectionFishId = (id: SectionId) => `section:${id}`;

export const AMBIENT_NAMES: Record<AmbientSpecies, string> = {
  commonCarp: 'Common Carp',
  smallmouthBass: 'Smallmouth Bass',
  longnoseGar: 'Longnose Gar',
  yellowPerch: 'Yellow Perch',
  bluegill: 'Bluegill',
  muskellunge: 'Muskie',
  lakeTrout: 'Lake Trout',
  kingSalmon: 'King Salmon',
};

/** Background species, in the order of the Other fish to catch list. */
export const AMBIENT_SPECIES = Object.keys(AMBIENT_NAMES) as AmbientSpecies[];

/** One-line Ontario fish facts shown after an ambient catch-and-release. */
export const FISH_FACTS: Record<AmbientSpecies, string[]> = {
  commonCarp: [
    'Two pairs of barbels at the corners of the mouth set it apart from native suckers.',
    'Introduced to North America in the 1800s, and now found across southern Ontario.',
  ],
  smallmouthBass: [
    'Its upper jaw stops below the eye. A largemouth’s reaches past it.',
    'Prefers cool, clear, rocky water, just like the Canadian Shield.',
  ],
  longnoseGar: [
    'Can gulp air at the surface, so it survives in warm water low in oxygen.',
    'Its long, narrow snout is lined with needle-like teeth.',
  ],
  yellowPerch: [
    'Six to eight dark vertical bars over a golden body make it easy to spot.',
    'Travels in schools, so one perch usually means more nearby.',
  ],
  bluegill: [
    'Look for the dark blotch at the back of the dorsal fin and an all-dark ear flap.',
    'Nests in colonies, so where you find one bed you often find dozens.',
  ],
  muskellunge: [
    'Dark markings on a light body: the reverse of a pike’s light spots on dark.',
    'Known as the fish of ten thousand casts for how hard it is to hook.',
  ],
  lakeTrout: [
    'Not a true trout: it is a char, like the brook trout.',
    'Needs cold, oxygen-rich water, so it spends summer deep in Shield lakes.',
  ],
  kingSalmon: [
    'Also called chinook: the largest of the Pacific salmon.',
    'Stocked into the Great Lakes, where it runs up rivers to spawn each fall.',
  ],
};

export function catchDataLine(sectionId: SectionId, timeOfDay: string, count: number): string {
  const s = sectionById(sectionId);
  const when = timeOfDay === 'day' ? 'midday' : timeOfDay === 'dusk' ? 'dusk' : 'night';
  const tail: Record<SectionId, string> = {
    experience: `${count} ${count === 1 ? 'role' : 'roles'} on the line`,
    projects: `${count} ${count === 1 ? 'project' : 'projects'} landed`,
    about: count > 0 ? 'field notes inside' : 'notes still drying',
    contact: 'ready to reel in a reply',
    resume: 'the whole catch log',
  };
  return `Caught at ${when} · ${s.speciesName} · ${tail[sectionId]}`;
}
