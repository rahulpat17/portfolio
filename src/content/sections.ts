import type { SectionId } from './portfolio';

export type SectionSpecies = 'largemouthBass' | 'northernPike' | 'channelCatfish' | 'walleye' | 'lakeSturgeon';
export type AmbientSpecies = 'commonCarp' | 'blackCrappie' | 'bluegill' | 'smallmouthBass' | 'yellowPerch' | 'pumpkinseed';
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
  blackCrappie: 'Black Crappie',
  bluegill: 'Bluegill',
  smallmouthBass: 'Smallmouth Bass',
  yellowPerch: 'Yellow Perch',
  pumpkinseed: 'Pumpkinseed',
};

/** One-line Ontario fish facts shown after an ambient catch-and-release. */
export const FISH_FACTS: Record<AmbientSpecies, string[]> = {
  pumpkinseed: [
    'Often mistaken for bluegill; look for the red spot on the ear flap.',
    'Males fan out round nests in the shallows and guard the eggs.',
  ],
  bluegill: [
    'Look for the dark blotch at the back of the dorsal fin and an all-dark ear flap.',
    'Nests in colonies, so where you find one bed you often find dozens.',
  ],
  blackCrappie: [
    'Count the dorsal spines: black crappie usually have 7 or 8, white crappie 5 or 6.',
    'Most active at dawn and dusk, often suspended near submerged brush.',
  ],
  yellowPerch: [
    'Six to eight dark vertical bars over a golden body make it easy to spot.',
    'Travels in schools, so one perch usually means more nearby.',
  ],
  smallmouthBass: [
    'Its upper jaw stops below the eye. A largemouth’s reaches past it.',
    'Prefers cool, clear, rocky water, just like the Canadian Shield.',
  ],
  commonCarp: [
    'Two pairs of barbels at the corners of the mouth set it apart from native suckers.',
    'Introduced to North America in the 1800s, and now found across southern Ontario.',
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
