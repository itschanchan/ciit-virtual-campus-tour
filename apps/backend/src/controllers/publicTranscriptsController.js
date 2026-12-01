import floorService from '../services/floorService.js';

export const publicTranscriptsController = {
  getTranscript: async (req, res) => {
    try {
      const { floorId } = req.params;
      const result = await floorService.getEffectiveTranscript(floorId);
      res.status(200).json(result);
    } catch (error) {
      if (error.message === 'Invalid floor ID') {
        return res.status(404).json({ error: error.message });
      }
      res.status(500).json({ error: error.message });
    }
  },

  getAllTranscripts: async (req, res) => {
    try {
      const floors = await floorService.getAllFloorsWithCustomizations(null);
      const transcripts = floors
        .filter((floor) => floor.hasDefaultTranscript)
        .map((floor) => ({
          floorId: floor.id,
          transcript: floor.effectiveTranscript,
          sourceFile: floor.defaultTranscriptFile,
          hasCustomTranscript: floor.hasCustomTranscript,
        }));
      res.status(200).json({ transcripts });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
};

export default publicTranscriptsController;