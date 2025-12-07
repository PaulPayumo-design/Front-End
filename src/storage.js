import AsyncStorage from '@react-native-async-storage/async-storage';

export async function saveToken(token) {
  try { await AsyncStorage.setItem('authToken', token); } catch {}
}

export async function getToken() {
  try { return await AsyncStorage.getItem('authToken'); } catch { return null; }
}

export async function clearToken() {
  try { await AsyncStorage.removeItem('authToken'); } catch {}
}

export async function saveAdminToken(token) {
  try { await AsyncStorage.setItem('adminToken', token); } catch {}
}

export async function getAdminToken() {
  try { return await AsyncStorage.getItem('adminToken'); } catch { return null; }
}

export async function clearAdminToken() {
  try { await AsyncStorage.removeItem('adminToken'); } catch {}
}

export async function saveAdminInfo(info) {
  try { await AsyncStorage.setItem('adminInfo', JSON.stringify(info)); } catch {}
}

export async function getAdminInfo() {
  try { const v = await AsyncStorage.getItem('adminInfo'); return v ? JSON.parse(v) : null; } catch { return null; }
}

export async function clearAdminInfo() {
  try { await AsyncStorage.removeItem('adminInfo'); } catch {}
}
