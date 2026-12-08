import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Stage, Layer, Rect, Circle, Group, Text, Line, Transformer } from 'react-konva';
import { useEditorStore } from '../../store/editorStore';
import { ZONE_DEFINITIONS } from '../../constants/theme';
import {
  getHabitatBounds,
  snapValue,
  zonesIntersect,
} from '../../utils/habitatGeometry';

export const HabitatCanvas2D = React.memo(function HabitatCanvas2D({ stageRef, fitNonce = 0 }) {
  const containerRef = useRef(null);
  const transformerRef = useRef(null);
  const shapeRefs = useRef({});
  const didInitialFitRef = useRef(false);
  const [stageSize, setStageSize] = useState({ width: 800, height: 560 });

  const mission = useEditorStore((s) => s.mission);
  const zones = useEditorStore((s) => s.zones);
  const connections = useEditorStore((s) => s.connections);
  const layoutSettings = useEditorStore((s) => s.layoutSettings);
  const selectedZoneIds = useEditorStore((s) => s.selectedZoneIds);
  const zoom = useEditorStore((s) => s.zoom);
  const stagePos = useEditorStore((s) => s.stagePos);
  const validationResult = useEditorStore((s) => s.validationResult);
  const evacuationResult = useEditorStore((s) => s.evacuationResult);
  const showEvacuationOverlay = useEditorStore((s) => s.showEvacuationOverlay);
  const setZoom = useEditorStore((s) => s.setZoom);
  const setStagePos = useEditorStore((s) => s.setStagePos);
  const selectZone = useEditorStore((s) => s.selectZone);
  const clearSelection = useEditorStore((s) => s.clearSelection);
  const addZone = useEditorStore((s) => s.addZone);
  const updateZone = useEditorStore((s) => s.updateZone);

  const scale = layoutSettings.scalePxPerMeter || 50;
  const gridM = layoutSettings.gridSizeMeters || 0.5;
  const bounds = useMemo(() => getHabitatBounds(mission), [mission]);

  // Resize observer so Konva canvas fills available center area
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      setStageSize({
        width: Math.max(120, el.clientWidth),
        height: Math.max(180, el.clientHeight),
      });
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Attach Transformer to selected nodes
  useEffect(() => {
    const tr = transformerRef.current;
    if (!tr) return;
    const nodes = selectedZoneIds
      .map((id) => shapeRefs.current[id])
      .filter(Boolean);
    tr.nodes(nodes);
    tr.getLayer()?.batchDraw();
  }, [selectedZoneIds, zones]);

  // Index zones by ID for O(1) connection endpoint lookups
  const zoneById = useMemo(() => {
    const map = new Map();
    for (const z of zones) {
      map.set(z.zoneId, z);
    }
    return map;
  }, [zones]);

  // Detect live overlaps for immediate visual warning
  const overlappingIds = useMemo(() => {
    const set = new Set();
    for (let i = 0; i < zones.length; i++) {
      for (let j = i + 1; j < zones.length; j++) {
        if (zonesIntersect(zones[i], zones[j])) {
          set.add(zones[i].zoneId);
          set.add(zones[j].zoneId);
        }
      }
    }
    return set;
  }, [zones]);

  // Issue affected zone highlights from validation
  const flaggedZoneMap = useMemo(() => {
    const map = {};
    for (const issue of validationResult?.issues || []) {
      for (const zid of issue.affectedZones || []) {
        if (!map[zid] || issue.severity === 'critical') {
          map[zid] = issue.severity;
        }
      }
    }
    return map;
  }, [validationResult]);

  const handleWheel = (e) => {
    e.evt.preventDefault();
    const scaleBy = 1.08;
    const stage = e.target.getStage();
    const oldScale = zoom;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const mousePointTo = {
      x: (pointer.x - stagePos.x) / oldScale,
      y: (pointer.y - stagePos.y) / oldScale,
    };
    const nextZoom = Math.max(
      0.35,
      Math.min(2.8, e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy)
    );
    setZoom(nextZoom);
    setStagePos({
      x: pointer.x - mousePointTo.x * nextZoom,
      y: pointer.y - mousePointTo.y * nextZoom,
    });
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const zoneType = e.dataTransfer.getData('application/habitatx-zone');
    if (!zoneType) return;
    const rect = containerRef.current.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const meterX = (px - stagePos.x) / (zoom * scale);
    const meterY = (py - stagePos.y) / (zoom * scale);
    addZone(zoneType, { x: meterX, y: meterY });
  };

  const habWidthPx = bounds.width * scale;
  const habHeightPx = bounds.height * scale;

  // Fit habitat cleanly inside viewport when fitNonce increments or initially on narrow viewports
  useEffect(() => {
    const el = containerRef.current;
    if (!el || habWidthPx <= 0 || habHeightPx <= 0) return;

    const shouldFit =
      fitNonce > 0 || (!didInitialFitRef.current && el.clientWidth > 0 && el.clientWidth < habWidthPx + 64);
    if (!shouldFit) return;

    didInitialFitRef.current = true;
    const padX = el.clientWidth < 640 ? 28 : 64;
    const padY = el.clientHeight < 420 ? 52 : 76;
    const fitZoom = Math.max(
      0.35,
      Math.min(1.3, (el.clientWidth - padX) / habWidthPx, (el.clientHeight - padY) / habHeightPx)
    );
    const nextZoom = Number(fitZoom.toFixed(2));
    setZoom(nextZoom);
    setStagePos({
      x: Math.round((el.clientWidth - habWidthPx * nextZoom) / 2),
      y: Math.round((el.clientHeight - habHeightPx * nextZoom) / 2 + 12),
    });
  }, [fitNonce, habWidthPx, habHeightPx, setZoom, setStagePos]);

  // Grid lines inside bounding box
  const gridLines = useMemo(() => {
    if (!layoutSettings.showGrid) return [];
    const lines = [];
    for (let x = 0; x <= bounds.width + 0.001; x += gridM) {
      const isMajor = Math.abs(x % 1) < 0.01;
      lines.push({
        key: `vx-${x.toFixed(2)}`,
        points: [x * scale, 0, x * scale, habHeightPx],
        major: isMajor,
      });
    }
    for (let y = 0; y <= bounds.height + 0.001; y += gridM) {
      const isMajor = Math.abs(y % 1) < 0.01;
      lines.push({
        key: `hy-${y.toFixed(2)}`,
        points: [0, y * scale, habWidthPx, y * scale],
        major: isMajor,
      });
    }
    return lines;
  }, [layoutSettings.showGrid, bounds.width, bounds.height, gridM, scale, habWidthPx, habHeightPx]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="2D Habitat Layout Canvas"
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      className="relative min-w-0 flex-1 overflow-hidden bg-[#050505]"
    >
      {/* Canvas HUD */}
      <div className="pointer-events-none absolute left-2.5 top-2.5 z-10 flex max-w-[calc(100%-1.25rem)] flex-wrap items-center gap-x-2 gap-y-0.5 rounded border border-[#242424] bg-[#0A0A0A]/90 px-2 py-1 font-mono text-[10px] text-[#929292] sm:left-3 sm:top-3 sm:px-2.5">
        <span className="text-[#00D9FF]">{bounds.shape.toUpperCase()}</span>
        <span>|</span>
        <span>
          {bounds.width}m × {bounds.height}m × {bounds.ceilingHeight}m
        </span>
        <span className="hidden sm:inline">|</span>
        <span className="hidden sm:inline">1m = {scale}px</span>
        <span>|</span>
        <span>ZOOM {Math.round(zoom * 100)}%</span>
      </div>

      <Stage
        ref={stageRef}
        width={stageSize.width}
        height={stageSize.height}
        scaleX={zoom}
        scaleY={zoom}
        x={stagePos.x}
        y={stagePos.y}
        draggable
        onDragEnd={(e) => {
          if (e.target === e.target.getStage()) {
            setStagePos({ x: e.target.x(), y: e.target.y() });
          }
        }}
        onWheel={handleWheel}
        onMouseDown={(e) => {
          if (e.target === e.target.getStage()) {
            clearSelection();
          }
        }}
        onTouchStart={(e) => {
          if (e.target === e.target.getStage()) {
            clearSelection();
          }
        }}
      >
        <Layer>
          {/* Habitat Hull Floor */}
          {bounds.shape === 'Cylindrical' || bounds.shape === 'Circular' ? (
            <Circle
              x={(bounds.radius || bounds.width / 2) * scale}
              y={(bounds.radius || bounds.height / 2) * scale}
              radius={(bounds.radius || bounds.width / 2) * scale}
              fill="#0B0D10"
              stroke="#00D9FF"
              strokeWidth={2}
              listening={false}
            />
          ) : bounds.modules.length > 0 ? (
            bounds.modules.map((m) => (
              <Rect
                key={m.id}
                x={m.x * scale}
                y={m.y * scale}
                width={m.width * scale}
                height={m.height * scale}
                fill="#0B0D10"
                stroke="#00D9FF"
                strokeWidth={2}
                listening={false}
              />
            ))
          ) : (
            <Rect
              x={0}
              y={0}
              width={habWidthPx}
              height={habHeightPx}
              fill="#0B0D10"
              stroke="#00D9FF"
              strokeWidth={2}
              listening={false}
            />
          )}

          {/* Metric Grid */}
          {gridLines.map((gl) => (
            <Line
              key={gl.key}
              points={gl.points}
              stroke={gl.major ? '#1E242B' : '#121519'}
              strokeWidth={gl.major ? 1 : 0.6}
              listening={false}
            />
          ))}

          {/* Measurement Guides */}
          {layoutSettings.showMeasurements && (
            <Group listening={false}>
              <Line points={[0, -18, habWidthPx, -18]} stroke="#858585" strokeWidth={1} />
              <Text
                x={0}
                y={-32}
                width={habWidthPx}
                align="center"
                text={`${bounds.width.toFixed(1)} m`}
                fill="#929292"
                fontSize={11}
                fontFamily="JetBrains Mono, monospace"
              />
              <Line points={[-18, 0, -18, habHeightPx]} stroke="#858585" strokeWidth={1} />
              <Text
                x={-68}
                y={habHeightPx / 2 - 6}
                text={`${bounds.height.toFixed(1)} m`}
                fill="#929292"
                fontSize={11}
                fontFamily="JetBrains Mono, monospace"
              />
            </Group>
          )}

          {/* Functional Connections */}
          {layoutSettings.showConnections &&
            connections.map((conn) => {
              const from = zoneById.get(conn.fromZoneId);
              const to = zoneById.get(conn.toZoneId);
              if (!from || !to) return null;
              return (
                <Line
                  key={conn.id}
                  points={[
                    (from.x + from.width / 2) * scale,
                    (from.y + from.height / 2) * scale,
                    (to.x + to.width / 2) * scale,
                    (to.y + to.height / 2) * scale,
                  ]}
                  stroke="#00D9FF"
                  strokeWidth={1.5}
                  dash={[5, 4]}
                  opacity={0.55}
                  listening={false}
                />
              );
            })}

          {/* Zones */}
          {zones.map((zone) => {
            const def = ZONE_DEFINITIONS[zone.type] || ZONE_DEFINITIONS.work;
            const isSelected = selectedZoneIds.includes(zone.zoneId);
            const hasOverlap = overlappingIds.has(zone.zoneId);
            const issueSeverity = flaggedZoneMap[zone.zoneId];

            const strokeColor = hasOverlap || issueSeverity === 'critical'
              ? '#FF4D4D'
              : issueSeverity === 'warning'
                ? '#F5B942'
                : isSelected
                  ? '#F5F5F5'
                  : zone.color || def.color;

            const zx = zone.x * scale;
            const zy = zone.y * scale;
            const zw = zone.width * scale;
            const zh = zone.height * scale;

            return (
              <Group
                key={zone.zoneId}
                ref={(node) => {
                  if (node) shapeRefs.current[zone.zoneId] = node;
                  else delete shapeRefs.current[zone.zoneId];
                }}
                x={zx}
                y={zy}
                width={zw}
                height={zh}
                rotation={zone.rotation || 0}
                draggable
                onClick={(e) => {
                  e.cancelBubble = true;
                  selectZone(zone.zoneId, e.evt.shiftKey);
                }}
                onTap={(e) => {
                  e.cancelBubble = true;
                  selectZone(zone.zoneId, false);
                }}
                onDragEnd={(e) => {
                  const newX = snapValue(e.target.x() / scale, gridM, layoutSettings.snapToGrid);
                  const newY = snapValue(e.target.y() / scale, gridM, layoutSettings.snapToGrid);
                  updateZone(zone.zoneId, { x: newX, y: newY }, true);
                }}
                onTransformEnd={(e) => {
                  const node = e.target;
                  const scaleX = node.scaleX();
                  const scaleY = node.scaleY();
                  node.scaleX(1);
                  node.scaleY(1);
                  const nextW = Math.max(0.5, Number(((zw * scaleX) / scale).toFixed(2)));
                  const nextH = Math.max(0.5, Number(((zh * scaleY) / scale).toFixed(2)));
                  const nextX = Number((node.x() / scale).toFixed(2));
                  const nextY = Number((node.y() / scale).toFixed(2));
                  const nextRot = Math.round(node.rotation());
                  updateZone(
                    zone.zoneId,
                    { x: nextX, y: nextY, width: nextW, height: nextH, rotation: nextRot },
                    true
                  );
                }}
              >
                <Rect
                  width={zw}
                  height={zh}
                  fill={def.fill}
                  stroke={strokeColor}
                  strokeWidth={isSelected || hasOverlap ? 2.2 : 1.4}
                  cornerRadius={2}
                />
                <Text
                  x={5}
                  y={5}
                  width={Math.max(20, zw - 10)}
                  text={zone.name}
                  fill="#F5F5F5"
                  fontSize={11}
                  fontStyle="bold"
                  fontFamily="Inter, sans-serif"
                  ellipsis
                  wrap="none"
                  listening={false}
                />
                <Text
                  x={5}
                  y={20}
                  width={Math.max(20, zw - 10)}
                  text={`${zone.width.toFixed(1)}×${zone.height.toFixed(1)}m (${(
                    zone.width * zone.height
                  ).toFixed(1)}m²)`}
                  fill="#929292"
                  fontSize={10}
                  fontFamily="JetBrains Mono, monospace"
                  ellipsis
                  wrap="none"
                  listening={false}
                />
                {hasOverlap && (
                  <Text
                    x={5}
                    y={Math.max(34, zh - 16)}
                    text="OVERLAP"
                    fill="#FF4D4D"
                    fontSize={9}
                    fontStyle="bold"
                    fontFamily="JetBrains Mono, monospace"
                    listening={false}
                  />
                )}
              </Group>
            );
          })}

          {/* Evacuation Path Overlay */}
          {showEvacuationOverlay &&
            (evacuationResult?.routes || []).map((route, idx) => {
              if (!route.waypoints || route.waypoints.length < 2) return null;
              const pts = route.waypoints.flatMap((wp) => [wp.x * scale, wp.y * scale]);
              return (
                <Line
                  key={`evac-${idx}`}
                  points={pts}
                  stroke={route.reachable ? '#20C997' : '#FF4D4D'}
                  strokeWidth={2.5}
                  dash={[8, 4]}
                  listening={false}
                />
              );
            })}

          {/* Konva Transformer for resize & rotate */}
          <Transformer
            ref={transformerRef}
            rotateEnabled
            keepRatio={false}
            borderStroke="#00D9FF"
            anchorStroke="#00D9FF"
            anchorFill="#050505"
            anchorSize={7}
            boundBoxFunc={(oldBox, newBox) => {
              if (newBox.width < 0.5 * scale || newBox.height < 0.5 * scale) {
                return oldBox;
              }
              return newBox;
            }}
          />
        </Layer>
      </Stage>
    </div>
  );
});
