import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Rocket, Plus, Trash2, AlertCircle, Info } from 'lucide-react';
import { AppShell } from '../layouts/AppShell';
import { DESTINATION_OPTIONS, HABITAT_SHAPE_OPTIONS } from '../constants/theme';
import { calculateHabitatMetrics } from '../utils/habitatGeometry';
import { api } from '../services/api';

const DEFAULT_MODULES = [
  { id: 'mod_1', label: 'Core Hab Module', x: 0, y: 0, width: 10, height: 6 },
  { id: 'mod_2', label: 'Lab Annex', x: 10, y: 1, width: 6, height: 4 },
];

export function MissionConfigPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [missionName, setMissionName] = useState('');
  const [description, setDescription] = useState('');
  const [destination, setDestination] = useState('Moon');
  const [crewSize, setCrewSize] = useState(4);
  const [crewCapacity, setCrewCapacity] = useState(6);
  const [missionDuration, setMissionDuration] = useState(180);
  const [crewRolesText, setCrewRolesText] = useState(
    'Commander, Flight Engineer, Medical Officer, Science Specialist'
  );

  const [habitatShape, setHabitatShape] = useState('Rectangular');
  const [length, setLength] = useState(16);
  const [width, setWidth] = useState(10);
  const [diameter, setDiameter] = useState(12);
  const [height, setHeight] = useState(3.5);
  const [modules, setModules] = useState(DEFAULT_MODULES);

  // User-configured engineering assumptions
  const [minPersonalAreaPerCrew, setMinPersonalAreaPerCrew] = useState(4.5);
  const [requiredStorageCapacity, setRequiredStorageCapacity] = useState(12);
  const [requiredEmergencyExits, setRequiredEmergencyExits] = useState(2);
  const [exerciseAreaMin, setExerciseAreaMin] = useState(8);
  const [medicalAreaMin, setMedicalAreaMin] = useState(6);
  const [foodStorageMin, setFoodStorageMin] = useState(6);
  const [minCorridorWidth, setMinCorridorWidth] = useState(1.2);
  const [acousticSeparationMeters, setAcousticSeparationMeters] = useState(2.0);
  const [usableVolumeFactor, setUsableVolumeFactor] = useState(0.85);
  const [seedStarterZones, setSeedStarterZones] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/missions/${id}`)
      .then((res) => {
        const m = res.data.data;
        setMissionName(m.missionName || '');
        setDescription(m.description || '');
        setDestination(m.destination || 'Moon');
        setCrewSize(m.crewSize || 4);
        setCrewCapacity(m.crewCapacity || 6);
        setMissionDuration(m.missionDuration || 180);
        setCrewRolesText((m.crewRoles || []).join(', '));
        setHabitatShape(m.habitatShape || 'Rectangular');
        setLength(m.dimensions?.length || 16);
        setWidth(m.dimensions?.width || 10);
        setDiameter(m.dimensions?.diameter || 12);
        setHeight(m.dimensions?.height || 3.5);
        if (m.dimensions?.modules?.length) setModules(m.dimensions.modules);

        const req = m.engineeringRequirements || {};
        setMinPersonalAreaPerCrew(req.minPersonalAreaPerCrew ?? 4.5);
        setRequiredStorageCapacity(req.requiredStorageCapacity ?? 12);
        setRequiredEmergencyExits(req.requiredEmergencyExits ?? 2);
        setExerciseAreaMin(req.exerciseAreaMin ?? 8);
        setMedicalAreaMin(req.medicalAreaMin ?? 6);
        setFoodStorageMin(req.foodStorageMin ?? 6);
        setMinCorridorWidth(req.minCorridorWidth ?? 1.2);
        setAcousticSeparationMeters(req.acousticSeparationMeters ?? 2.0);
        setUsableVolumeFactor(req.usableVolumeFactor ?? 0.85);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to load mission details.');
      });
  }, [id, isEdit]);

  const metrics = useMemo(
    () =>
      calculateHabitatMetrics(
        habitatShape,
        {
          length: Number(length),
          width: Number(width),
          diameter: Number(diameter),
          height: Number(height),
          modules,
        },
        Number(usableVolumeFactor)
      ),
    [habitatShape, length, width, diameter, height, modules, usableVolumeFactor]
  );

  const addModule = () => {
    setModules((prev) => [
      ...prev,
      {
        id: `mod_${Date.now().toString(36)}`,
        label: `Module ${prev.length + 1}`,
        x: prev.length * 4,
        y: 0,
        width: 6,
        height: 4,
      },
    ]);
  };

  const updateModule = (idx, field, val) => {
    setModules((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, [field]: field === 'label' ? val : Number(val) } : m))
    );
  };

  const removeModule = (idx) => {
    if (modules.length <= 1) return;
    setModules((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (missionName.trim().length < 2) {
      setError('Mission name must be at least 2 characters.');
      return;
    }

    const payload = {
      missionName: missionName.trim(),
      description: description.trim(),
      destination,
      crewSize: Number(crewSize),
      crewCapacity: Number(crewCapacity),
      crewRoles: crewRolesText
        .split(',')
        .map((r) => r.trim())
        .filter(Boolean),
      missionDuration: Number(missionDuration),
      habitatShape,
      dimensions: {
        length: Number(length),
        width: Number(width),
        diameter: Number(diameter),
        height: Number(height),
        modules: habitatShape === 'Modular' || habitatShape === 'Custom' ? modules : [],
      },
      engineeringRequirements: {
        minPersonalAreaPerCrew: Number(minPersonalAreaPerCrew),
        requiredStorageCapacity: Number(requiredStorageCapacity),
        requiredEmergencyExits: Number(requiredEmergencyExits),
        exerciseAreaMin: Number(exerciseAreaMin),
        medicalAreaMin: Number(medicalAreaMin),
        foodStorageMin: Number(foodStorageMin),
        minCorridorWidth: Number(minCorridorWidth),
        acousticSeparationMeters: Number(acousticSeparationMeters),
        usableVolumeFactor: Number(usableVolumeFactor),
      },
      createInitialLayout: !isEdit,
      seedStarterZones,
    };

    setSubmitting(true);
    try {
      if (isEdit) {
        await api.put(`/missions/${id}`, payload);
        navigate('/missions');
      } else {
        const res = await api.post('/missions', payload);
        const layoutId = res.data.data.layout?._id;
        navigate(layoutId ? `/editor/${layoutId}` : '/missions');
      }
    } catch (err) {
      setError(
        err.response?.data?.details?.[0]?.message ||
          err.response?.data?.message ||
          'Failed to save mission configuration.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isCylindrical = habitatShape === 'Cylindrical' || habitatShape === 'Circular';
  const isModular = habitatShape === 'Modular' || habitatShape === 'Custom';

  return (
    <AppShell workspaceTitle={isEdit ? 'Edit Mission Configuration' : 'Configure New Mission'}>
      <form onSubmit={handleSubmit} className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-3 border-b border-[#242424] pb-4 sm:flex-row sm:items-center">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-[#00D9FF] uppercase">
              MISSION ENVELOPE &amp; HULL GEOMETRY
            </div>
            <h1 className="mt-1 font-display text-xl font-bold text-[#F5F5F5]">
              {isEdit ? 'Update Mission Parameters' : 'Mission Configuration Wizard'}
            </h1>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded border border-[#00D9FF] bg-[#00D9FF] px-4 py-2 text-xs font-semibold text-[#050505] hover:bg-[#00A6C7] disabled:opacity-50"
          >
            <Rocket className="h-3.5 w-3.5" />
            <span>
              {submitting
                ? 'Generating Workspace...'
                : isEdit
                  ? 'Save Mission Changes'
                  : 'Generate Habitat Workspace'}
            </span>
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded border border-[#FF4D4D]/40 bg-[#FF4D4D]/10 px-4 py-2.5 text-xs text-[#FF4D4D]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left 8 cols: Form Sections */}
          <div className="space-y-5 lg:col-span-8">
            {/* Mission Details */}
            <section className="rounded border border-[#242424] bg-[#101010] p-5 space-y-4">
              <div className="font-mono text-xs font-semibold uppercase text-[#00D9FF]">
                01 // Mission Details
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="missionName" className="block font-mono text-[11px] uppercase text-[#929292]">
                    Mission Name
                  </label>
                  <input
                    id="missionName"
                    type="text"
                    value={missionName}
                    onChange={(e) => setMissionName(e.target.value)}
                    placeholder="Artemis Surface Outpost Alpha"
                    className="mt-1.5 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="destination" className="block font-mono text-[11px] uppercase text-[#929292]">
                    Destination
                  </label>
                  <select
                    id="destination"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="mt-1.5 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
                  >
                    {DESTINATION_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="description" className="block font-mono text-[11px] uppercase text-[#929292]">
                  Mission Description
                </label>
                <textarea
                  id="description"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Long-duration lunar south pole pressurized habitation module..."
                  className="mt-1.5 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
                />
              </div>
            </section>

            {/* Crew Configuration */}
            <section className="rounded border border-[#242424] bg-[#101010] p-5 space-y-4">
              <div className="font-mono text-xs font-semibold uppercase text-[#00D9FF]">
                02 // Crew Configuration
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="crewSize" className="block font-mono text-[11px] uppercase text-[#929292]">
                    Crew Size
                  </label>
                  <input
                    id="crewSize"
                    type="number"
                    min={1}
                    max={100}
                    value={crewSize}
                    onChange={(e) => setCrewSize(e.target.value)}
                    className="mt-1.5 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="crewCapacity" className="block font-mono text-[11px] uppercase text-[#929292]">
                    Max Crew Capacity
                  </label>
                  <input
                    id="crewCapacity"
                    type="number"
                    min={1}
                    max={120}
                    value={crewCapacity}
                    onChange={(e) => setCrewCapacity(e.target.value)}
                    className="mt-1.5 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="missionDuration" className="block font-mono text-[11px] uppercase text-[#929292]">
                    Duration (Days)
                  </label>
                  <input
                    id="missionDuration"
                    type="number"
                    min={1}
                    max={3650}
                    value={missionDuration}
                    onChange={(e) => setMissionDuration(e.target.value)}
                    className="mt-1.5 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="crewRoles"
                  className="block font-mono text-[11px] uppercase text-[#929292]"
                >
                  Crew Roles (Comma-Separated, Optional)
                </label>
                <input
                  id="crewRoles"
                  type="text"
                  value={crewRolesText}
                  onChange={(e) => setCrewRolesText(e.target.value)}
                  className="mt-1.5 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 text-xs text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
                />
              </div>
            </section>

            {/* Habitat Shape & Dimensions */}
            <section className="rounded border border-[#242424] bg-[#101010] p-5 space-y-4">
              <div className="font-mono text-xs font-semibold uppercase text-[#00D9FF]">
                03 // Habitat Geometry (Metres)
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="habitatShape" className="block font-mono text-[11px] uppercase text-[#929292]">
                    Habitat Shape
                  </label>
                  <select
                    id="habitatShape"
                    value={habitatShape}
                    onChange={(e) => setHabitatShape(e.target.value)}
                    className="mt-1.5 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
                  >
                    {HABITAT_SHAPE_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="height" className="block font-mono text-[11px] uppercase text-[#929292]">
                    Ceiling Height (m)
                  </label>
                  <input
                    id="height"
                    type="number"
                    step="0.1"
                    min={2}
                    max={50}
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    className="mt-1.5 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
                  />
                </div>
              </div>

              {isCylindrical ? (
                <div>
                  <label htmlFor="diameter" className="block font-mono text-[11px] uppercase text-[#929292]">
                    Habitat Diameter (m)
                  </label>
                  <input
                    id="diameter"
                    type="number"
                    step="0.5"
                    min={3}
                    max={200}
                    value={diameter}
                    onChange={(e) => setDiameter(e.target.value)}
                    className="mt-1.5 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
                  />
                </div>
              ) : isModular ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase text-[#929292]">
                      Modular Segments (m)
                    </span>
                    <button
                      type="button"
                      onClick={addModule}
                      className="inline-flex items-center gap-1 rounded border border-[#242424] bg-[#151515] px-2 py-1 text-[11px] text-[#00D9FF]"
                    >
                      <Plus className="h-3 w-3" /> Add Module
                    </button>
                  </div>
                  <div className="space-y-2">
                    {modules.map((mod, idx) => (
                      <div
                        key={mod.id}
                        className="grid grid-cols-6 items-center gap-2 rounded border border-[#242424] bg-[#0A0A0A] p-2 text-xs"
                      >
                        <input
                          type="text"
                          aria-label={`Module ${idx + 1} label`}
                          value={mod.label}
                          onChange={(e) => updateModule(idx, 'label', e.target.value)}
                          className="col-span-2 rounded border border-[#242424] bg-[#101010] px-2 py-1 text-[#F5F5F5]"
                        />
                        <input
                          type="number"
                          aria-label={`Module ${idx + 1} X position (m)`}
                          value={mod.x}
                          onChange={(e) => updateModule(idx, 'x', e.target.value)}
                          title="X (m)"
                          className="rounded border border-[#242424] bg-[#101010] px-2 py-1 font-mono text-[#F5F5F5]"
                        />
                        <input
                          type="number"
                          aria-label={`Module ${idx + 1} Y position (m)`}
                          value={mod.y}
                          onChange={(e) => updateModule(idx, 'y', e.target.value)}
                          title="Y (m)"
                          className="rounded border border-[#242424] bg-[#101010] px-2 py-1 font-mono text-[#F5F5F5]"
                        />
                        <div className="flex gap-1">
                          <input
                            type="number"
                            aria-label={`Module ${idx + 1} width (m)`}
                            value={mod.width}
                            min={2}
                            onChange={(e) => updateModule(idx, 'width', e.target.value)}
                            title="Width (m)"
                            className="w-1/2 rounded border border-[#242424] bg-[#101010] px-1.5 py-1 font-mono text-[#F5F5F5]"
                          />
                          <input
                            type="number"
                            aria-label={`Module ${idx + 1} depth (m)`}
                            value={mod.height}
                            min={2}
                            onChange={(e) => updateModule(idx, 'height', e.target.value)}
                            title="Depth (m)"
                            className="w-1/2 rounded border border-[#242424] bg-[#101010] px-1.5 py-1 font-mono text-[#F5F5F5]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeModule(idx)}
                          aria-label={`Remove module ${mod.label || idx + 1}`}
                          className="justify-self-end text-[#858585] hover:text-[#FF4D4D]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="length" className="block font-mono text-[11px] uppercase text-[#929292]">
                      Length (m)
                    </label>
                    <input
                      id="length"
                      type="number"
                      step="0.5"
                      min={2}
                      max={200}
                      value={length}
                      onChange={(e) => setLength(e.target.value)}
                      className="mt-1.5 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="width" className="block font-mono text-[11px] uppercase text-[#929292]">
                      Width (m)
                    </label>
                    <input
                      id="width"
                      type="number"
                      step="0.5"
                      min={2}
                      max={200}
                      value={width}
                      onChange={(e) => setWidth(e.target.value)}
                      className="mt-1.5 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </section>

            {/* Engineering Assumptions */}
            <section className="rounded border border-[#242424] bg-[#101010] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="font-mono text-xs font-semibold uppercase text-[#00D9FF]">
                  04 // Configurable Engineering Assumptions
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#929292]">
                  <Info className="h-3 w-3 text-[#4D9DFF]" /> User-defined thresholds (not official NASA/ESA standards)
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  ['minPersonalArea', 'Min Personal Area / Crew (m²)', minPersonalAreaPerCrew, setMinPersonalAreaPerCrew, 0.5],
                  ['requiredStorage', 'Required Storage Area (m²)', requiredStorageCapacity, setRequiredStorageCapacity, 1],
                  ['requiredExits', 'Required Emergency Exits', requiredEmergencyExits, setRequiredEmergencyExits, 1],
                  ['exerciseMin', 'Min Exercise Area (m²)', exerciseAreaMin, setExerciseAreaMin, 1],
                  ['medicalMin', 'Min Medical Area (m²)', medicalAreaMin, setMedicalAreaMin, 1],
                  ['foodMin', 'Min Food/Galley Area (m²)', foodStorageMin, setFoodStorageMin, 1],
                  ['minCorridorWidth', 'Min Corridor Width (m)', minCorridorWidth, setMinCorridorWidth, 0.1],
                  ['acousticSeparation', 'Acoustic Separation (m)', acousticSeparationMeters, setAcousticSeparationMeters, 0.5],
                  ['usableVolumeFactor', 'Usable Volume Factor', usableVolumeFactor, setUsableVolumeFactor, 0.05],
                ].map(([fieldId, label, val, setter, step]) => (
                  <div key={fieldId}>
                    <label
                      htmlFor={`req-${fieldId}`}
                      className="block font-mono text-[10px] uppercase text-[#929292]"
                    >
                      {label}
                    </label>
                    <input
                      id={`req-${fieldId}`}
                      type="number"
                      step={step}
                      value={val}
                      onChange={(e) => setter(e.target.value)}
                      className="mt-1 w-full rounded border border-[#242424] bg-[#0A0A0A] px-2.5 py-1.5 font-mono text-xs text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              {!isEdit && (
                <label className="flex items-center gap-2 pt-1 text-xs text-[#929292]">
                  <input
                    type="checkbox"
                    checked={seedStarterZones}
                    onChange={(e) => setSeedStarterZones(e.target.checked)}
                    className="h-4 w-4 accent-[#00D9FF]"
                  />
                  <span>Initialize workspace with starter crew quarters, lab, corridor, and exit</span>
                </label>
              )}
            </section>
          </div>

          {/* Right 4 cols: Real-time Volume & Telemetry Summary */}
          <div className="space-y-4 lg:col-span-4">
            <div className="sticky top-20 rounded border border-[#242424] bg-[#101010] p-5 space-y-4">
              <div className="font-mono text-xs font-semibold uppercase text-[#00D9FF]">
                Calculated Envelope Telemetry
              </div>

              <div className="space-y-3 font-mono text-xs">
                <div className="flex items-center justify-between border-b border-[#242424] pb-2">
                  <span className="text-[#929292]">Total Floor Area</span>
                  <span className="text-sm font-bold text-[#F5F5F5]">{metrics.floorArea} m²</span>
                </div>
                <div className="flex items-center justify-between border-b border-[#242424] pb-2">
                  <span className="text-[#929292]">Internal Volume</span>
                  <span className="text-sm font-bold text-[#00D9FF]">{metrics.internalVolume} m³</span>
                </div>
                <div className="flex items-center justify-between border-b border-[#242424] pb-2">
                  <span className="text-[#929292]">Usable Volume</span>
                  <span className="text-sm font-bold text-[#20C997]">{metrics.usableVolume} m³</span>
                </div>
                <div className="flex items-center justify-between border-b border-[#242424] pb-2">
                  <span className="text-[#929292]">Available Volume</span>
                  <span className="text-sm font-bold text-[#F5F5F5]">{metrics.availableVolume} m³</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#929292]">Gross Volume / Crew</span>
                  <span className="text-sm font-bold text-[#4D9DFF]">
                    {(metrics.usableVolume / Math.max(1, Number(crewSize))).toFixed(1)} m³
                  </span>
                </div>
              </div>

              <div className="rounded border border-[#242424] bg-[#0A0A0A] p-3 text-[11px] text-[#929292]">
                <div className="font-mono text-[10px] uppercase text-[#858585]">FORMULA</div>
                <div className="mt-1 font-mono text-[#F5F5F5]">
                  {isCylindrical
                    ? 'V = π × (D / 2)² × H'
                    : isModular
                      ? 'V = Σ(wᵢ × dᵢ) × H'
                      : 'V = Length × Width × Height'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>
    </AppShell>
  );
}
