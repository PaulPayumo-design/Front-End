import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { colors } from '../theme';
import { login } from '../api/client';
import { saveToken, saveAdminToken, saveAdminInfo } from '../storage';

export default function UserLoginScreen({ navigation }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [usernameError, setUsernameError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  function validate() {
    let ok = true;
    setUsernameError(''); setPasswordError('');
    if (!username || username.trim().length < 3) {
      setUsernameError('Username must be at least 3 characters');
      ok = false;
    }
    if (!password || password.length < 6) {
      setPasswordError('Password must be at least 6 characters');
      ok = false;
    }
    return ok;
  }

  const doLogin = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const res = await login(username, password);
      if (!res || !res.token) throw new Error('Login failed');
      if (res.is_admin) {
        await saveAdminToken(res.token);
        // save admin info for avatar
        if (res.user) {
          try { await saveAdminInfo(res.user); } catch {}
        }
      } else {
        await saveToken(res.token);
      }
      navigation.navigate('Lost & Found');
    } catch (e) {
      Alert.alert('Login failed', e.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Log in</Text>
  <TextInput placeholder="Username" value={username} onChangeText={(v) => { setUsername(v); if (usernameError) setUsernameError(''); }} style={styles.input} autoCapitalize="none" />
  {!!usernameError && <Text style={styles.error}>{usernameError}</Text>}
  <TextInput placeholder="Password" value={password} onChangeText={(v) => { setPassword(v); if (passwordError) setPasswordError(''); }} style={styles.input} secureTextEntry />
  {!!passwordError && <Text style={styles.error}>{passwordError}</Text>}
      <Pressable onPress={doLogin} style={styles.button} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Log in</Text>}
      </Pressable>
      <Pressable onPress={() => navigation.navigate('Register')} style={{ marginTop: 12 }}>
        <Text style={{ color: colors.primary }}>Create an account</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, justifyContent: 'center', backgroundColor: '#fff' },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 12, textAlign: 'center' },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 12, borderRadius: 8, marginBottom: 8 },
  button: { backgroundColor: colors.primary, padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontWeight: '700' }
  ,
  error: { color: 'crimson', marginBottom: 8 }
});
