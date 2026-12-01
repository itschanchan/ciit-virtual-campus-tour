import floorService from '../services/floorService.js';
import statusService from '../services/statusService.js';

export const adminLocationsController = {
  listFloors: async (req, res) => {
    try {
      const adminId = req.user?.adminId || req.admin?.adminId;
      const floors = await floorService.getAllFloorsWithCustomizations(adminId);
      res.status(200).json({ floors });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  updateFloor: async (req, res) => {
    try {
      const adminId = req.user?.adminId || req.admin?.adminId;
      const { floorId } = req.params;
      const { customName, customTranscript, isEnabled } = req.body;

      if (customName === undefined && customTranscript === undefined && isEnabled === undefined) {
        return res.status(400).json({ error: 'At least one field (customName, customTranscript, or isEnabled) must be provided' });
      }

      const floor = await floorService.updateFloorCustomization(floorId, { customName, customTranscript, isEnabled }, adminId);
      res.status(200).json({ floor });
    } catch (error) {
      if (error.message === 'Invalid floor ID') {
        return res.status(404).json({ error: error.message });
      }
      res.status(500).json({ error: error.message });
    }
  },

  resetFloorTranscript: async (req, res) => {
    try {
      const adminId = req.user?.adminId || req.admin?.adminId;
      const { floorId } = req.params;

      const floor = await floorService.resetFloorTranscript(floorId, adminId);
      res.status(200).json({ floor });
    } catch (error) {
      if (error.message === 'Invalid floor ID') {
        return res.status(404).json({ error: error.message });
      }
      res.status(500).json({ error: error.message });
    }
  },

  getDefaultTranscript: async (req, res) => {
    try {
      const { floorId } = req.params;
      const result = await floorService.getDefaultTranscript(floorId);
      res.status(200).json(result);
    } catch (error) {
      if (error.message === 'Invalid floor ID' || error.message === 'No default transcript for this floor') {
        return res.status(404).json({ error: error.message });
      }
      res.status(500).json({ error: error.message });
    }
  },

  getBackendStatus: async (req, res) => {
    try {
      const status = await statusService.getBackendStatusService();
      res.status(200).json(status);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
};

export default adminLocationsController;