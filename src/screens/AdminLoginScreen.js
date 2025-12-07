import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, spacing } from '../theme';
import { BASE_URL } from '../api/client';

export default function AdminLoginScreen({ navigation }) {
  const [username, setUsername] = useState('Admin');
  const [password, setPassword] = useState('Admin123');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/api/items/admin_login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
        // include credentials so browser session cookie (if any) is accepted
        credentials: 'include',
      });
      const body = await res.json();
      if (!res.ok) {
        Alert.alert('Login failed', body.detail || 'Unknown error');
        return;
      }
      const token = body.token;
  await AsyncStorage.setItem('adminToken', token);
  Alert.alert('Logged in', 'Admin token saved to device.');
  // Redirect back to homepage (Lost & Found) after login
  navigation.navigate('Lost & Found');
    } catch (e) {
      Alert.alert('Network error', e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Admin Login</Text>
      <TextInput value={username} onChangeText={setUsername} style={styles.input} placeholder="Username" />
      <TextInput value={password} onChangeText={setPassword} style={styles.input} placeholder="Password" secureTextEntry />
      <Pressable style={styles.button} onPress={handleLogin} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? 'Signing in...' : 'Sign in'}</Text>
      </Pressable>
      <Text style={styles.note}>Note: this app uses a fixed admin username/password for demo.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.md, backgroundColor: colors.background },
  title: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  input: { backgroundColor: '#fff', padding: spacing.md, borderRadius: 8, marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.border },
  button: { backgroundColor: colors.primary, padding: spacing.md, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
  note: { marginTop: spacing.md, color: colors.textMuted, fontSize: 12 },
});
