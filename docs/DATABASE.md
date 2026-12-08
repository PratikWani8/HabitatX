# HabitatX MongoDB Database Schema Documentation

Database Engine: MongoDB (via Mongoose ODM)

## Collections & Models

### 1. `users` (`User`)
- `name`: String (required)
- `email`: String (unique, lowercase, indexed)
- `password`: String (bcrypt-hashed, `select: false`)
- `profileImage`: String
- `organization`: String
- `preferences`: `{ defaultScalePxPerMeter, preferredUnits, aiLanguage, autosaveEnabled }`
- `createdAt`, `updatedAt`

### 2. `missions` (`Mission`)
- `userId`: ObjectId -> `User` (indexed)
- `missionName`, `description`, `destination` (`Low Earth Orbit | Moon | Mars | Deep Space | Custom`)
- `crewSize`, `crewCapacity`, `crewRoles`, `missionDuration` (days)
- `habitatShape` (`Rectangular | Cylindrical | Circular | Modular | Custom`)
- `dimensions`: `{ length, width, diameter, height, modules[] }`
- `calculatedMetrics`: `{ floorArea, internalVolume, usableVolume, availableVolume }`
- `engineeringRequirements`: `{ minPersonalAreaPerCrew, requiredStorageCapacity, requiredEmergencyExits, exerciseAreaMin, medicalAreaMin, foodStorageMin, minCorridorWidth, acousticSeparationMeters, usableVolumeFactor }`
- `resourceAssumptions`: `{ foodKgPerCrewDay, waterLPerCrewDay, oxygenKgPerCrewDay, medicalKgPerCrewDay, sparePartsKgPerDay, wasteKgPerCrewDay, reservePercent, waterRecyclingEfficiency, oxygenRecyclingEfficiency }`
- Index: `{ userId: 1, createdAt: -1 }`

### 3. `habitatlayouts` (`HabitatLayout`)
- `userId`: ObjectId -> `User` (indexed)
- `missionId`: ObjectId -> `Mission` (indexed)
- `layoutName`: String
- `zones`: Embedded `[ZoneSchema]` (`zoneId, type, name, x, y, width, height, rotation, floor, area, volume, capacity, noiseLevel, priority, color, customProperties`)
- `corridors`, `exits`, `connections`
- `layoutSettings`: `{ scalePxPerMeter, gridSizeMeters, snapToGrid, showGrid, showConnections, showMeasurements }`
- `totalArea`, `occupiedArea`, `unusedArea`, `totalVolume`
- `score`: `{ overall, spaceEfficiency, safety, zoneSeparation, accessibility, crewComfort, missionRequirements }`
- `validationSummary`: `{ criticalCount, warningCount, infoCount, passedCount, lastValidatedAt }`
- `version`, `versionHistory[]`
- Index: `{ userId: 1, updatedAt: -1 }`

### 4. `validations` (`Validation`)
- `layoutId`: ObjectId -> `HabitatLayout` (indexed)
- `missionId`: ObjectId -> `Mission`
- `userId`: ObjectId -> `User` (indexed)
- `overallScore`, `categoryScores`, `metrics`, `issues[]`, `passedChecks[]`, `evacuationAnalysis`
- Index: `{ layoutId: 1, createdAt: -1 }`

### 5. `comparisons` (`Comparison`)
- `userId`: ObjectId -> `User` (indexed)
- `comparisonName`: String
- `layoutIds`: `[ObjectId -> HabitatLayout]`
- `notes`: String

### 6. `reports` (`Report`)
- `userId`: ObjectId -> `User` (indexed)
- `missionId`: ObjectId -> `Mission`
- `layoutId`: ObjectId -> `HabitatLayout`
- `reportType`: `full | validation | resources | evacuation`
- `reportMetadata`: `{ title, generatedBy, overallScore, snapshot }`
