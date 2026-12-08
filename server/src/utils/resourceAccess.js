import { HabitatLayout } from '../models/HabitatLayout.js';
import { Mission } from '../models/Mission.js';
import { AppError } from './apiResponse.js';

export function assertOwnership(doc, userId, notFoundMessage = 'Resource not found') {
  if (!doc) {
    throw new AppError(notFoundMessage, 404);
  }
  if (doc.userId.toString() !== userId.toString()) {
    throw new AppError('Access denied', 403);
  }
  return doc;
}

export async function findOwnedMission(missionId, userId, { lean = false } = {}) {
  const query = Mission.findById(missionId);
  if (lean) query.lean();
  const mission = await query;
  return assertOwnership(mission, userId, 'Mission not found');
}

export async function findOwnedLayout(
  layoutId,
  userId,
  { lean = false, excludeVersionHistory = true, populateMission = false } = {}
) {
  const query = HabitatLayout.findById(layoutId);
  if (excludeVersionHistory) {
    query.select('-versionHistory');
  }
  if (populateMission) {
    query.populate('missionId');
  }
  if (lean) {
    query.lean();
  }
  const layout = await query;
  return assertOwnership(layout, userId, 'Habitat layout not found');
}

export async function findOwnedLayoutAndMission(
  layoutId,
  userId,
  { lean = false, excludeVersionHistory = true, requireMission = true } = {}
) {
  const layout = await findOwnedLayout(layoutId, userId, { lean, excludeVersionHistory });
  const missionQuery = Mission.findById(layout.missionId);
  if (lean) missionQuery.lean();
  const mission = await missionQuery;
  if (requireMission && !mission) {
    throw new AppError('Parent mission not found', 404);
  }
  return { layout, mission };
}
