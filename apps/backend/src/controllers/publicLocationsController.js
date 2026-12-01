import floorService from '../services/floorService.js';

export const publicLocationsController = {
  listFloorStates: async (req, res) => {
    try {
      const floors = await floorService.getFloorStates();
      res.status(200).json({ floors });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
};

export default publicLocationsController;
