// src/services/sync/resolvers.js

/**
 * (V6 Feature) A collection of common conflict resolution strategies for OfflineDBService.
 */

/**
 * Last-Write-Wins (Timestamp-based). The record with the highest timestamp wins.
 * Requires records to have a 'timestamp' field (or specified field).
 */
export const timestampLWW = (timestampField = 'timestamp') => (localRecord, remoteRecord) => {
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
 */
export const higherVersionWins = (localRecord, remoteRecord) => {
    const localVersion = localRecord.version || 0;
    const remoteVersion = remoteRecord.version || 0;

    if (localVersion > remoteVersion) {
        return localRecord;
    } else {
        // If versions are equal or remote is higher, remote wins.
        return remoteRecord;
    }
};

/**
 * Simple Merge Resolver. Attempts to merge fields, favoring remote data for conflicting fields.
 */
export const simpleMergeRemoteWins = (localRecord, remoteRecord) => {
    const merged = { ...localRecord, ...remoteRecord };

    // Ensure metadata like version is correctly updated from the winning record (remote)
    merged.version = remoteRecord.version;
    if (remoteRecord.timestamp) {
        merged.timestamp = remoteRecord.timestamp;
    }
    return merged;
};

/**
 * Manual Resolver (Placeholder). In a real application, this would trigger a UI prompt.
 */
export const manualResolver = async (localRecord, remoteRecord) => {
    console.warn('Manual conflict resolution required. Defaulting to local record.', { localRecord, remoteRecord });
    // const userChoice = await promptUserForResolution(localRecord, remoteRecord);
    // return userChoice;
    return localRecord;
};
