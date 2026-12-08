import { getHabitatBounds } from '../../utils/geometry.js';
import { analyzeEvacuation } from '../evacuation/evacuationService.js';

/**
 * Converts a 2D HabitatLayout + Mission configuration into a synchronized 3D scene descriptor.
 */
export function build3DSceneData(layout, mission) {
  const bounds = getHabitatBounds(mission);
  const ceilingHeight = bounds.ceilingHeight || 3.5;
  const evacuation = analyzeEvacuation(layout, mission);

  const zones3D = (layout.zones || []).map((z) => {
    const centerX = z.x + z.width / 2;
    const centerZ = z.y + z.height / 2;
    const partitionHeight =
      z.type === 'corridor'
        ? 0.15
        : z.type === 'emergency_exit'
          ? 2.2
          : Math.min(ceilingHeight - 0.3, 2.4);

    return {
      zoneId: z.zoneId,
      type: z.type,
      name: z.name,
      x: Number(z.x.toFixed(2)),
      y: Number(z.y.toFixed(2)),
      width: Number(z.width.toFixed(2)),
      depth: Number(z.height.toFixed(2)),
      height: Number(partitionHeight.toFixed(2)),
      center: {
        x: Number(centerX.toFixed(2)),
        y: Number((partitionHeight / 2).toFixed(2)),
        z: Number(centerZ.toFixed(2)),
      },
      rotationY: -((z.rotation || 0) * Math.PI) / 180,
      color: z.color || '#00D9FF',
      noiseLevel: z.noiseLevel || 35,
      capacity: z.capacity || 0,
    };
  });

  return {
    layoutId: layout._id,
    layoutName: layout.layoutName,
    missionName: mission?.missionName || 'Custom Habitat',
    destination: mission?.destination || 'Custom',
    hull: {
      shape: bounds.shape,
      width: bounds.width,
      depth: bounds.height,
      height: ceilingHeight,
      radius: bounds.radius || bounds.width / 2,
      modules: bounds.modules || [],
    },
    zones: zones3D,
    evacuationRoutes: evacuation.routes.map((r) => ({
      ...r,
      waypoints3D: (r.waypoints || []).map((wp) => ({ x: wp.x, y: 0.35, z: wp.y })),
    })),
  };
}
