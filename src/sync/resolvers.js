/**
 * (V6 Feature) A collection of common conflict resolution strategies for OfflineDBService.
 */

/**
 * Last-Write-Wins (Timestamp-based). The record with the highest timestamp wins.
 * Requires records to have a 'timestamp' field (or specified field).
 * @param {string} [timestampField] - The field to use for timestamp comparison.
 * @returns {(localRecord: any, remoteRecord: any) => any}
 */
export const timestampLWW =
  (timestampField = "timestamp") =>
  (/** @type {any} */ localRecord, /** @type {any} */ remoteRecord) => {
    const localTime = localRecord[timestampField] || 0;
    const remoteTime = remoteRecord[timestampField] || 0;

    if (localTime >= remoteTime) {
      return localRecord;
    } else {
      return remoteRecord;
    }
  };

/**
 * Version-based (Higher Version Wins). The record with the highest version wins.
 * This is the recommended default strategy.
 * @param {any} localRecord - The local record.
 * @param {any} remoteRecord - The remote record.
 * @returns {any} The winning record.
 */
export const higherVersionWins = (localRecord, remoteRecord) => {
  const localVersion = localRecord.version || 0;
  const remoteVersion = remoteRecord.version || 0;

  if (localVersion > remoteVersion) {
    return localRecord;
  } else {
    return remoteRecord;
  }
};

/**
 * Simple Merge Resolver. Attempts to merge fields, favoring remote data for conflicting fields.
 * @param {any} localRecord - The local record.
 * @param {any} remoteRecord - The remote record.
 * @returns {any} The merged record.
 */
export const simpleMergeRemoteWins = (localRecord, remoteRecord) => {
  const merged = { ...localRecord, ...remoteRecord };

  merged.version = remoteRecord.version;
  if (remoteRecord.timestamp) {
    merged.timestamp = remoteRecord.timestamp;
  }
  return merged;
};

/**
 * Manual Resolver (Placeholder). In a real application, this would trigger a UI prompt.
 * @param {any} localRecord - The local record.
 * @param {any} remoteRecord - The remote record.
 * @returns {Promise<any>} The resolved record.
 */
export const manualResolver = async (localRecord, remoteRecord) => {
  console.warn(
    "Manual conflict resolution required. Defaulting to local record.",
    { localRecord, remoteRecord },
  );

  return localRecord;
};
