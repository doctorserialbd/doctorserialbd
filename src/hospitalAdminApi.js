import { getFunctions, httpsCallable } from 'firebase/functions';
import { app } from './firebase';

const functions = getFunctions(app, 'asia-south1');
const createHospitalAdminCall = httpsCallable(functions, 'createHospitalAdmin');

/** Create a hospital and its Hospital Admin account through the protected backend. */
export async function createHospitalAdminAccount(hospital) {
  const result = await createHospitalAdminCall({
    name: hospital.name,
    englishName: hospital.englishName || '',
    whatsapp: hospital.whatsapp || '',
    adminEmail: hospital.adminEmail,
    adminPassword: hospital.adminPassword,
  });
  return result.data;
}
