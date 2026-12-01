import FloorCustomization from '../models/FloorCustomization.js';
import { loadDefaultTranscript } from '../utils/transcriptLoader.js';
import { FLOORS, getFloorById, getDefaultTranscriptFile, getDisplayName } from '../utils/floorConstants.js';

async function getEffectiveTranscript(floorId) {
  const floor = getFloorById(floorId);
  if (!floor) {
    throw new Error('Invalid floor ID');
  }

  const customizations = await FloorCustomization.find({}).lean();
  const customizationMap = new Map(customizations.map(c => [c.floorId, c]));
  const customization = customizationMap.get(floorId);

  const defaultTranscriptFile = floor.defaultTranscriptFile;
  const customTranscript = customization?.customTranscript ?? null;

  let effectiveTranscript = '';
  if (customTranscript !== null && customTranscript !== undefined) {
    effectiveTranscript = customTranscript;
  } else if (defaultTranscriptFile) {
    effectiveTranscript = await loadDefaultTranscript(defaultTranscriptFile);
  }

  return {
    floorId,
    transcript: effectiveTranscript,
    sourceFile: defaultTranscriptFile,
    hasCustomTranscript: customTranscript !== null && customTranscript !== undefined,
  };
}

async function getAllFloorsWithCustomizations(adminId) {
  const customizations = await FloorCustomization.find({}).lean();
  const customizationMap = new Map(customizations.map(c => [c.floorId, c]));

  const floorPromises = FLOORS.map(async (floor) => {
    const customization = customizationMap.get(floor.id);
    const defaultTranscriptFile = floor.defaultTranscriptFile;
    const customTranscript = customization?.customTranscript ?? null;
    
    let effectiveTranscript = '';
    if (customTranscript !== null && customTranscript !== undefined) {
      effectiveTranscript = customTranscript;
    } else if (defaultTranscriptFile) {
      effectiveTranscript = await loadDefaultTranscript(defaultTranscriptFile);
    }

    return {
      id: floor.id,
      index: floor.index,
      displayName: floor.displayName,
      customName: customization?.customName ?? null,
      effectiveName: customization?.customName ?? floor.displayName,
      defaultTranscriptFile,
      customTranscript,
      effectiveTranscript,
      hasDefaultTranscript: !!defaultTranscriptFile,
      hasCustomTranscript: customTranscript !== null && customTranscript !== undefined,
      isEnabled: customization?.isEnabled ?? true,
    };
  });

  return Promise.all(floorPromises);
}

async function updateFloorCustomization(floorId, { customName, customTranscript, isEnabled }, adminId) {
  const floor = getFloorById(floorId);
  if (!floor) {
    throw new Error('Invalid floor ID');
  }

  const updateData = {
    floorId,
    updatedBy: adminId,
  };

  if (customName !== undefined) {
    updateData.customName = customName?.trim() || null;
  }

  if (customTranscript !== undefined) {
    updateData.customTranscript = customTranscript;
  }

  if (isEnabled !== undefined) {
    updateData.isEnabled = Boolean(isEnabled);
  }

  const customization = await FloorCustomization.findOneAndUpdate(
    { floorId },
    { $set: updateData },
    { new: true, upsert: true, runValidators: true }
  ).lean();

  const defaultTranscriptFile = floor.defaultTranscriptFile;
  let effectiveTranscript = '';
  if (customization.customTranscript !== null && customization.customTranscript !== undefined) {
    effectiveTranscript = customization.customTranscript;
  } else if (defaultTranscriptFile) {
    effectiveTranscript = await loadDefaultTranscript(defaultTranscriptFile);
  }

  return {
    id: floor.id,
    index: floor.index,
    displayName: floor.displayName,
    customName: customization.customName,
    effectiveName: customization.customName ?? floor.displayName,
    defaultTranscriptFile,
    customTranscript: customization.customTranscript,
    effectiveTranscript,
    hasDefaultTranscript: !!defaultTranscriptFile,
    hasCustomTranscript: customization.customTranscript !== null && customization.customTranscript !== undefined,
    isEnabled: customization.isEnabled ?? true,
  };
}

async function resetFloorTranscript(floorId, adminId) {
  const floor = getFloorById(floorId);
  if (!floor) {
    throw new Error('Invalid floor ID');
  }

  const customization = await FloorCustomization.findOneAndUpdate(
    { floorId },
    { $unset: { customTranscript: '' }, $set: { updatedBy: adminId } },
    { new: true, runValidators: true }
  ).lean();

  const defaultTranscriptFile = floor.defaultTranscriptFile;
  let effectiveTranscript = '';
  if (defaultTranscriptFile) {
    effectiveTranscript = await loadDefaultTranscript(defaultTranscriptFile);
  }

  return {
    id: floor.id,
    index: floor.index,
    displayName: floor.displayName,
    customName: customization?.customName ?? null,
    effectiveName: customization?.customName ?? floor.displayName,
    defaultTranscriptFile,
    customTranscript: null,
    effectiveTranscript,
    hasDefaultTranscript: !!defaultTranscriptFile,
    hasCustomTranscript: false,
    isEnabled: customization?.isEnabled ?? true,
  };
}

async function getDefaultTranscript(floorId) {
  const floor = getFloorById(floorId);
  if (!floor) {
    throw new Error('Invalid floor ID');
  }

  const defaultTranscriptFile = floor.defaultTranscriptFile;
  if (!defaultTranscriptFile) {
    throw new Error('No default transcript for this floor');
  }

  const transcript = await loadDefaultTranscript(defaultTranscriptFile);
  return {
    floorId,
    transcript,
    sourceFile: defaultTranscriptFile,
  };
}

async function getFloorStates() {
  const customizations = await FloorCustomization.find({})
    .select('floorId isEnabled')
    .lean();
  const customizationMap = new Map(customizations.map(c => [c.floorId, c]));

  return FLOORS.map(floor => ({
    id: floor.id,
    isEnabled: customizationMap.get(floor.id)?.isEnabled ?? true,
  }));
}

const floorService = {
  getAllFloorsWithCustomizations,
  updateFloorCustomization,
  resetFloorTranscript,
  getDefaultTranscript,
  getEffectiveTranscript,
  getFloorStates,
};

export default floorService;