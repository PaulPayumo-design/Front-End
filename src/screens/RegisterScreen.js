import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { colors } from '../theme';
import { register } from '../api/client';
import { saveToken, saveAdminToken, saveAdminInfo } from '../storage';

export default function RegisterScreen({ navigation }) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState('unspecified');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [fullNameError, setFullNameError] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  function validate() {
    let ok = true;
    setFullNameError(''); setUsernameError(''); setPasswordError('');
    // reuse fullNameError variable for first/last validation message
    if (!firstName || firstName.trim().length < 1) { setFullNameError('Please enter your first name'); ok = false; }
    if (!lastName || lastName.trim().length < 1) { setFullNameError('Please enter your last name'); ok = false; }
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { setFullNameError('Please enter a valid email address'); ok = false; }
    if (!username || username.trim().length < 3) { setUsernameError('Username must be at least 3 characters'); ok = false; }
    if (!password || password.length < 6) { setPasswordError('Password must be at least 6 characters'); ok = false; }
    // simple password rule: must contain a digit
    if (password && !/\d/.test(password)) { setPasswordError('Password must include at least one number'); ok = false; }
    return ok;
  }

  const doRegister = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const res = await register(username, password, firstName, lastName, email, gender);
      const token = res.token;
      if (!token) throw new Error('No token returned');
      if (res.is_admin) {
        await saveAdminToken(token);
        if (res.user) {
          try { await saveAdminInfo(res.user); } catch {}
        }
      } else {
        await saveToken(token);
      }
      // After registration go back to home
      navigation.navigate('Lost & Found');
    } catch (e) {
      Alert.alert('Registration failed', e.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create an account</Text>
      <TextInput placeholder="First name" value={firstName} onChangeText={(v) => { setFirstName(v); if (fullNameError) setFullNameError(''); }} style={styles.input} />
      <TextInput placeholder="Last name" value={lastName} onChangeText={(v) => { setLastName(v); if (fullNameError) setFullNameError(''); }} style={styles.input} />
      {!!fullNameError && <Text style={styles.error}>{fullNameError}</Text>}
      <TextInput placeholder="Email address" value={email} onChangeText={(v) => { setEmail(v); if (fullNameError) setFullNameError(''); }} style={styles.input} keyboardType="email-address" autoCapitalize="none" />
      <View style={{ flexDirection: 'row', marginBottom: 8 }}>
        <Pressable onPress={() => setGender('male')} style={{ padding: 8, marginRight: 8, backgroundColor: gender === 'male' ? colors.primary : '#eee', borderRadius: 6 }}>
          <Text style={{ color: gender === 'male' ? '#fff' : '#000' }}>Male</Text>
        </Pressable>
        <Pressable onPress={() => setGender('female')} style={{ padding: 8, marginRight: 8, backgroundColor: gender === 'female' ? colors.primary : '#eee', borderRadius: 6 }}>
          <Text style={{ color: gender === 'female' ? '#fff' : '#000' }}>Female</Text>
        </Pressable>
        <Pressable onPress={() => setGender('other')} style={{ padding: 8, backgroundColor: gender === 'other' ? colors.primary : '#eee', borderRadius: 6 }}>
          <Text style={{ color: gender === 'other' ? '#fff' : '#000' }}>Other</Text>
        </Pressable>
      </View>
      <TextInput placeholder="Username" value={username} onChangeText={(v) => { setUsername(v); if (usernameError) setUsernameError(''); }} style={styles.input} autoCapitalize="none" />
      {!!usernameError && <Text style={styles.error}>{usernameError}</Text>}
      <TextInput placeholder="Password" value={password} onChangeText={(v) => { setPassword(v); if (passwordError) setPasswordError(''); }} style={styles.input} secureTextEntry />
      {!!passwordError && <Text style={styles.error}>{passwordError}</Text>}

      <Pressable onPress={doRegister} style={styles.button} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Create account</Text>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff', justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 12, textAlign: 'center' },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 12, borderRadius: 8, marginBottom: 8 },
  button: { backgroundColor: colors.primary, padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontWeight: '700' },
  link: { marginTop: 12, alignItems: 'center' }
  ,
  error: { color: 'crimson', marginBottom: 8 }
});
