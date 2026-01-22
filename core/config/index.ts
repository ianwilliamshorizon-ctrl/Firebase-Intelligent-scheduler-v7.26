import { firebaseConfig as prodConfig, COLLECTION_NAME as prodCollectionName } from './firebaseConfig';
import { firebaseConfig as uatConfig } from './firebaseConfig.uat';

const isUAT = process.env.REACT_APP_ENVIRONMENT === 'uat';

export const firebaseConfig = isUAT ? uatConfig : prodConfig;

// Assuming the collection name is the same for both environments, we can export one.
// If they were different, we could use the isUAT flag to export the correct one.
export const COLLECTION_NAME = prodCollectionName;
