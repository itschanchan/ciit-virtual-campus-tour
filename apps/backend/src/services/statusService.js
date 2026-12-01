import { getBackendStatus } from '../utils/dbHealthCheck.js';

async function getBackendStatusService() {
  return await getBackendStatus();
}

const statusService = { getBackendStatusService };

export default statusService;