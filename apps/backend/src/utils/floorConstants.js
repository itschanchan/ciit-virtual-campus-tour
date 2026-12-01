// Floor constants for Location Manager Admin Tool
// Shared between backend and frontend - defines the 13 fixed floors

export const FLOORS = [
  { id: 'LG', index: 0, displayName: 'Lower ground', defaultTranscriptFile: 'CIIT_Glitch_Virtual_Campus_Transcript_1.md' },
  { id: 'UG', index: 1, displayName: 'Upper ground', defaultTranscriptFile: 'CIIT_Glitch_Virtual_Campus_Transcript_3.md' },
  { id: '1F', index: 2, displayName: 'First Floor', defaultTranscriptFile: null },
  { id: '2F', index: 3, displayName: 'Second Floor', defaultTranscriptFile: null },
  { id: '3F', index: 4, displayName: 'Third Floor', defaultTranscriptFile: null },
  { id: '4F', index: 5, displayName: 'Fourth Floor', defaultTranscriptFile: 'CIIT_Glitch_Virtual_Campus_Transcript_4.md' },
  { id: '5F', index: 6, displayName: 'Fifth Floor', defaultTranscriptFile: 'CIIT_Glitch_Virtual_Campus_Transcript_5.md' },
  { id: '5M', index: 7, displayName: 'Fifth Floor Mezzanine', defaultTranscriptFile: 'CIIT_Glitch_Virtual_Campus_Transcript_6.md' },
  { id: '6F', index: 8, displayName: 'Sixth Floor', defaultTranscriptFile: 'CIIT_Glitch_Virtual_Campus_Transcript_7.md' },
  { id: '7F', index: 9, displayName: 'Seventh Floor', defaultTranscriptFile: 'CIIT_Glitch_Virtual_Campus_Transcript_8.md' },
  { id: '8F', index: 10, displayName: 'Eighth Floor', defaultTranscriptFile: 'CIIT_Glitch_Virtual_Campus_Transcript_9.md' },
  { id: '9F', index: 11, displayName: 'Ninth Floor', defaultTranscriptFile: 'CIIT_Glitch_Virtual_Campus_Transcript_10.md' },
  { id: '10F', index: 12, displayName: 'Tenth Floor', defaultTranscriptFile: null },
  { id: '11F', index: 13, displayName: 'Eleventh Floor', defaultTranscriptFile: null },
];

export const FLOOR_IDS = FLOORS.map(f => f.id);

export function getFloorById(floorId) {
  return FLOORS.find(f => f.id === floorId);
}

export function getFloorIndex(floorId) {
  const floor = FLOORS.find(f => f.id === floorId);
  return floor ? floor.index : -1;
}

export function isValidFloorId(floorId) {
  return FLOOR_IDS.includes(floorId);
}

export function getDefaultTranscriptFile(floorId) {
  const floor = getFloorById(floorId);
  return floor ? floor.defaultTranscriptFile : null;
}

export function getDisplayName(floorId) {
  const floor = getFloorById(floorId);
  return floor ? floor.displayName : floorId;
}