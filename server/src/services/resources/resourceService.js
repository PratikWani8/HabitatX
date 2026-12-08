/**
 * Configurable Mission Resource Planning Calculator.
 * Clearly separates gross metabolic/consumable demand from net resupply
 * after configured water and oxygen recycling efficiencies.
 */
export function calculateMissionResources(input = {}) {
  const crewSize = Math.max(1, Number(input.crewSize) || 4);
  const durationDays = Math.max(1, Number(input.missionDuration) || 180);
  const reservePercent = Math.max(0, Number(input.reservePercent ?? 20));

  const foodKgPerCrewDay = Number(input.foodKgPerCrewDay ?? 1.8);
  const waterLPerCrewDay = Number(input.waterLPerCrewDay ?? 4.5);
  const oxygenKgPerCrewDay = Number(input.oxygenKgPerCrewDay ?? 0.84);
  const medicalKgPerCrewDay = Number(input.medicalKgPerCrewDay ?? 0.15);
  const sparePartsKgPerDay = Number(input.sparePartsKgPerDay ?? 1.2);
  const wasteKgPerCrewDay = Number(input.wasteKgPerCrewDay ?? 1.4);

  const waterRecyclingEfficiency = Math.min(99, Math.max(0, Number(input.waterRecyclingEfficiency ?? 85)));
  const oxygenRecyclingEfficiency = Math.min(99, Math.max(0, Number(input.oxygenRecyclingEfficiency ?? 75)));

  const reserveFactor = 1 + reservePercent / 100;

  const computeRow = (key, label, unit, dailyGross, recyclingPct = 0, densityKgPerM3 = 650) => {
    const dailyNet = dailyGross * (1 - recyclingPct / 100);
    const totalGross = dailyGross * durationDays;
    const totalNet = dailyNet * durationDays;
    const reserveAmount = totalNet * (reservePercent / 100);
    const totalWithReserve = totalNet * reserveFactor;
    const storageVolumeM3 = totalWithReserve / densityKgPerM3;

    return {
      key,
      label,
      unit,
      recyclingEfficiencyPercent: recyclingPct,
      dailyGross: Number(dailyGross.toFixed(2)),
      dailyNetResupply: Number(dailyNet.toFixed(2)),
      totalGross: Number(totalGross.toFixed(2)),
      totalNetResupply: Number(totalNet.toFixed(2)),
      reserveRequirement: Number(reserveAmount.toFixed(2)),
      totalRequiredWithReserve: Number(totalWithReserve.toFixed(2)),
      estimatedStorageVolumeM3: Number(storageVolumeM3.toFixed(2)),
    };
  };

  const items = [
    computeRow('food', 'Food Provisions', 'kg', crewSize * foodKgPerCrewDay, 0, 500),
    computeRow('water', 'Potable & Hygiene Water', 'L', crewSize * waterLPerCrewDay, waterRecyclingEfficiency, 1000),
    computeRow('oxygen', 'Breathing Oxygen', 'kg', crewSize * oxygenKgPerCrewDay, oxygenRecyclingEfficiency, 1140),
    computeRow('medical', 'Medical Supplies', 'kg', crewSize * medicalKgPerCrewDay, 0, 400),
    computeRow('spares', 'Spare Parts & Maintenance', 'kg', sparePartsKgPerDay, 0, 750),
    computeRow('waste', 'Waste Containment Capacity', 'kg', crewSize * wasteKgPerCrewDay, 0, 550),
  ];

  const totalStorageVolumeM3 = Number(
    items.reduce((sum, i) => sum + i.estimatedStorageVolumeM3, 0).toFixed(2)
  );
  const totalNetMassKg = Number(
    items.reduce((sum, i) => sum + i.totalRequiredWithReserve, 0).toFixed(1)
  );

  return {
    assumptions: {
      crewSize,
      missionDuration: durationDays,
      reservePercent,
      waterRecyclingEfficiency,
      oxygenRecyclingEfficiency,
      foodKgPerCrewDay,
      waterLPerCrewDay,
      oxygenKgPerCrewDay,
      medicalKgPerCrewDay,
      sparePartsKgPerDay,
      wasteKgPerCrewDay,
    },
    items,
    summary: {
      totalNetMassKg,
      totalStorageVolumeM3,
    },
    disclaimer:
      'Planning estimate derived from user-configured consumption and recycling assumptions; not a certified spacecraft ECLSS flight calculation.',
  };
}
