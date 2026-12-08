import React, { useCallback, useEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { HabitatEnvironment } from './HabitatEnvironment';
import { HabitatLighting } from './HabitatLighting';
import { HabitatStructure } from './HabitatStructure';
import { HabitatModules } from './HabitatModules';
import { HabitatCamera } from './HabitatCamera';
import { MeasurementTools } from './MeasurementTools';
import { VisualizationLayers } from './VisualizationLayers';
import { SimulationRenderer } from './SimulationRenderer';
import { useViewer3DStore } from '../../store/viewer3DStore';

const HIGH_DPR = [1, 2];
const CAMERA_CONFIG = { position: [18, 12, 18], fov: 44, near: 0.1, far: 250 };

function SceneBridge({ sceneGroupRef, onReady }) {
  const { gl, scene } = useThree();
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    onReadyRef.current?.({ gl, scene, rootGroup: sceneGroupRef.current });
  }, [gl, scene, sceneGroupRef]);

  useEffect(() => {
    return () => {
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose?.());
          } else {
            obj.material.dispose?.();
          }
        }
      });
    };
  }, [scene]);

  return null;
}

export const HabitatScene3D = React.memo(function HabitatScene3D({
  sceneData,
  selectedZoneIds = [],
  onSelectZone,
  onClearSelection,
  onCollisionWarning,
  onSceneReady,
}) {
  const habitatGroupRef = useRef(null);

  const cameraMode = useViewer3DStore((s) => s.cameraMode);
  const cameraResetNonce = useViewer3DStore((s) => s.cameraResetNonce);
  const focusZoneNonce = useViewer3DStore((s) => s.focusZoneNonce);
  const hideRoof = useViewer3DStore((s) => s.hideRoof);
  const hiddenWalls = useViewer3DStore((s) => s.hiddenWalls);
  const hiddenModuleIds = useViewer3DStore((s) => s.hiddenModuleIds);
  const isolatedModuleId = useViewer3DStore((s) => s.isolatedModuleId);
  const sectionPlaneY = useViewer3DStore((s) => s.sectionPlaneY);
  const xRayMode = useViewer3DStore((s) => s.xRayMode);
  const transparentExterior = useViewer3DStore((s) => s.transparentExterior);
  const explodedFactor = useViewer3DStore((s) => s.explodedFactor);
  const layers = useViewer3DStore((s) => s.layers);
  const activeTool = useViewer3DStore((s) => s.activeTool);
  const measurementPoints = useViewer3DStore((s) => s.measurementPoints);
  const measurementResults = useViewer3DStore((s) => s.measurementResults);
  const addMeasurementPoint = useViewer3DStore((s) => s.addMeasurementPoint);
  const qualityMode = useViewer3DStore((s) => s.qualityMode);
  const astronautConfig = useViewer3DStore((s) => s.astronautConfig);
  const crewSimData = useViewer3DStore((s) => s.crewSimData);
  const envSimData = useViewer3DStore((s) => s.envSimData);

  const handlePointerMissed = useCallback(() => {
    if (activeTool === 'select') onClearSelection?.();
  }, [activeTool, onClearSelection]);

  if (!sceneData) return null;
  const { hull, zones, destination } = sceneData;

  return (
    <Canvas
      shadows={qualityMode === 'high'}
      dpr={qualityMode === 'high' ? HIGH_DPR : 1}
      camera={CAMERA_CONFIG}
      gl={{
        preserveDrawingBuffer: true,
        localClippingEnabled: true,
        antialias: qualityMode === 'high',
      }}
      onPointerMissed={handlePointerMissed}
    >
      <SceneBridge sceneGroupRef={habitatGroupRef} onReady={onSceneReady} />

      <HabitatEnvironment hull={hull} destination={destination} qualityMode={qualityMode} />
      <HabitatLighting hull={hull} qualityMode={qualityMode} />

      <group ref={habitatGroupRef} name="HabitatDigitalTwinRoot">
        <HabitatStructure
          hull={hull}
          hideRoof={hideRoof}
          hiddenWalls={hiddenWalls}
          hiddenModuleIds={hiddenModuleIds}
          isolatedModuleId={isolatedModuleId}
          xRayMode={xRayMode}
          transparentExterior={transparentExterior}
          explodedFactor={explodedFactor}
          showStructure={layers.structure}
          sectionPlaneY={sectionPlaneY}
        />

        <HabitatModules
          zones={zones}
          hull={hull}
          selectedZoneIds={selectedZoneIds}
          onSelectZone={onSelectZone}
          showFurniture={layers.furniture}
          showBoundaries={layers.zoneBoundaries}
          showLabels={layers.labels}
          showWarnings={layers.engineeringWarnings}
          xRayMode={xRayMode}
          explodedFactor={explodedFactor}
        />

        <VisualizationLayers
          sceneData={sceneData}
          layers={layers}
          crewSimData={crewSimData}
          envSimData={envSimData}
          onSelectZone={onSelectZone}
        />

        <MeasurementTools
          hull={hull}
          zones={zones}
          selectedZoneIds={selectedZoneIds}
          activeTool={activeTool}
          measurementPoints={measurementPoints}
          measurementResults={measurementResults}
          showZoneDimensions={layers.zoneBoundaries}
          onAddPoint={addMeasurementPoint}
        />

        <SimulationRenderer
          sceneData={sceneData}
          crewSimData={crewSimData}
          envSimData={envSimData}
        />
      </group>

      <HabitatCamera
        cameraMode={cameraMode}
        hull={hull}
        zones={zones}
        selectedZoneIds={selectedZoneIds}
        resetNonce={cameraResetNonce}
        focusNonce={focusZoneNonce}
        astronautConfig={astronautConfig}
        onCollisionWarning={onCollisionWarning}
      />
    </Canvas>
  );
});
