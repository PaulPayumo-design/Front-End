import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors } from '../theme';

export default function AuthChoiceScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome</Text>
      <Pressable style={styles.button} onPress={() => navigation.navigate('Login')}>
        <Text style={styles.buttonText}>Log in</Text>
      </Pressable>
      <Pressable style={[styles.button, { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.primary }]} onPress={() => navigation.navigate('Register')}>
        <Text style={{ color: colors.primary, fontWeight: '700' }}>Create an account</Text>
      </Pressable>
      <Pressable style={{ marginTop: 12 }} onPress={() => navigation.navigate('Admin Login')}>
        <Text style={{ color: '#666' }}>Admin login</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16, backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 16 },
  button: { backgroundColor: colors.primary, padding: 12, borderRadius: 8, alignItems: 'center', width: '80%', marginBottom: 12 },
  buttonText: { color: '#fff', fontWeight: '700' }
});
