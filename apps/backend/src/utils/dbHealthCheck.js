import mongoose from 'mongoose';
import AnalyticsEvent from '../../models/AnalyticsEvents.js';

export function getMongoDBStatus() {
  const readyState = mongoose.connection.readyState;
  switch (readyState) {
    case 0:
      return 'disconnected';
    case 1:
      return 'connected';
    case 2:
      return 'connecting';
    case 3:
      return 'disconnecting';
    default:
      return 'error';
  }
}

export async function checkAnalyticsIndexes() {
  try {
    const indexes = await AnalyticsEvent.collection.getIndexes();
    const indexNames = Object.keys(indexes);
    
    // Check for required indexes - AnalyticsEvent has unique eventId index
    const hasEventIdIndex = indexNames.some(name => name.includes('eventId'));
    
    return hasEventIdIndex ? 'ensured' : 'missing';
  } catch (error) {
    return 'error';
  }
}

export function getAPIStatus() {
  return 'running';
}

export async function getBackendStatus() {
  const mongodb = getMongoDBStatus();
  const analyticsIndexes = await checkAnalyticsIndexes();
  const api = getAPIStatus();
  
  return {
    mongodb,
    analyticsIndexes,
    api,
    checkedAt: new Date().toISOString(),
  };
}