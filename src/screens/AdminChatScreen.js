import React, { useEffect, useState, useRef } from 'react';
import { View, Text, FlatList, TextInput, Pressable, StyleSheet, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { getAdminInfo } from '../storage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '../api/client';
import { colors, spacing } from '../theme';

// Small ErrorBoundary so render/runtime errors show something useful instead of a white screen
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error('ErrorBoundary caught', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <Text style={{ fontSize: 16, marginBottom: 12 }}>Something went wrong while loading the chat.</Text>
          <Text style={{ color: '#666', marginBottom: 12 }}>{String(this.state.error && this.state.error.message)}</Text>
          <Pressable onPress={() => { this.setState({ hasError: false, error: null }); }} style={{ padding: 12, backgroundColor: colors.primary, borderRadius: 8 }}>
            <Text style={{ color: '#fff', fontWeight: '600' }}>Try again</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

function AdminChatScreenInner({ navigation, route }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  // attachments removed: chat supports text-only messages
  const [adminInfo, setAdminInfo] = useState(null);
  const listRef = useRef(null);
  const userId = route?.params?.userId;

  function safeFormatTime(s) {
    try {
      if (!s) return '';
      const d = new Date(s);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleTimeString();
    } catch (e) { return ''; }
  }

  function safeFormatDate(s) {
    try {
      if (!s) return '';
      const d = new Date(s);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleDateString();
    } catch (e) { return ''; }
  }
  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable onPress={handleSignOut} style={{ paddingHorizontal: 12 }}>
          <Text style={{ color: colors.danger, fontWeight: '600' }}>Sign out</Text>
        </Pressable>
      ),
    });
    loadMessages();
    (async () => { const info = await getAdminInfo(); setAdminInfo(info); })();
    const iv = setInterval(loadMessages, 5000);
    return () => clearInterval(iv);
  }, []);

  async function loadMessages() {
    try {
      const url = userId ? `${BASE_URL}/api/items/messages/?user=${userId}` : `${BASE_URL}/api/items/messages/`;
      // include auth header if token present (admin or user token)
      const adminToken = await AsyncStorage.getItem('adminToken');
      const userToken = await AsyncStorage.getItem('authToken');
      const token = adminToken || userToken;
      const headers = {};
      if (token) headers['Authorization'] = `Token ${token}`;
      const res = await fetch(url, { headers });
      if (!res.ok) {
        // try to read body for debugging
        let errBody = null;
        try { errBody = await res.text(); } catch (e) {}
        throw new Error('Failed to load messages' + (errBody ? (': ' + errBody) : ''));
      }
      let data = null;
      try { data = await res.json(); } catch (e) { data = null; }
      // normalize responses: accept either an array or an object with `results` or `messages`
      let msgs = [];
      if (Array.isArray(data)) msgs = data;
      else if (data && Array.isArray(data.results)) msgs = data.results;
      else if (data && Array.isArray(data.messages)) msgs = data.messages;
      else msgs = [];
      setMessages(msgs);
      // when using inverted FlatList we don't need manual scroll; small timeout to ensure layout
      setTimeout(() => { try { listRef.current && listRef.current.scrollToOffset && listRef.current.scrollToOffset({ offset: 0, animated: true }); } catch (e) {} }, 120);
    } catch (e) {
      console.warn(e.message);
    }
  }

  async function handleSend() {
    // text-only messages only
    if (!text.trim()) return;
    setLoading(true);
    try {
      // prefer adminToken when present, otherwise use regular auth token
      const adminToken = await AsyncStorage.getItem('adminToken');
      const userToken = await AsyncStorage.getItem('authToken');
      const token = adminToken || userToken;
      const headers = {};
      if (token) headers['Authorization'] = `Token ${token}`;
      let payloadUser = userId;
      if (!payloadUser) {
        const latestUserMsg = [...messages].reverse().find(m => m.sender === 'user');
        if (latestUserMsg && latestUserMsg.user) payloadUser = latestUserMsg.user;
        else if (messages.length > 0 && messages[messages.length - 1].user) payloadUser = messages[messages.length - 1].user;
      }
      headers['Content-Type'] = 'application/json';
      const payload = { text };
      if (payloadUser) payload.user = payloadUser;
      console.log('[CHAT] Sending message', payload);
      const res = await fetch(`${BASE_URL}/api/items/messages/`, { method: 'POST', headers, body: JSON.stringify(payload) });
      const textBody = await res.text();
      let body = null;
      try { body = textBody ? JSON.parse(textBody) : null; } catch { body = textBody; }
      console.log('[CHAT] POST response', { status: res.status, body });
      if (!res.ok) {
        // Flatten validation errors like {field: [errs]} into a message
        let msg = 'Unknown error';
        if (body) {
          if (body.detail) msg = String(body.detail);
          else if (typeof body === 'object') {
            msg = Object.entries(body).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join('; ') : v}`).join('\n');
          } else {
            msg = String(body);
          }
        }
        Alert.alert('Send failed', msg);
        return;
      }
      setText('');
      loadMessages();
    } catch (e) {
      Alert.alert('Network error', e.message);
    } finally {
      setLoading(false);
    }
  }

  // Image attachments removed

  async function handleSignOut() {
    await AsyncStorage.removeItem('adminToken');
    Alert.alert('Signed out', 'Admin token removed');
    navigation.navigate('Lost & Found');
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.container}>
        <FlatList
          ref={listRef}
          data={(Array.isArray(messages) ? [...messages].reverse() : [])}
          inverted
          keyExtractor={(m, idx) => String(m?.id ?? idx)}
          renderItem={({ item, index }) => {
            try {
            const data = (Array.isArray(messages) ? [...messages].reverse() : []);
            const next = data[index+1];
            const showDate = !next || (safeFormatDate(item.created_at) && safeFormatDate(next?.created_at) && safeFormatDate(item.created_at) !== safeFormatDate(next.created_at));
            return (
              <>
              <View style={item.sender === 'admin' ? styles.rowRight : styles.rowLeft}>
                {item.sender !== 'admin' && (
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{((item.user_display || item.user_name || 'U')[0] || 'U')?.toUpperCase()}</Text>
                  </View>
                )}
                <View style={[styles.bubble, item.sender === 'admin' ? styles.bubbleRight : styles.bubbleLeft]}>
                  {item.sender !== 'admin' && <Text style={styles.name}>{item.user_display || item.user_name || 'User'}</Text>}
                  <Text style={[styles.msgText, item.sender === 'admin' ? styles.msgTextLight : styles.msgTextDark]}>{item.text}</Text>
                  <Text style={styles.msgTime}>{safeFormatTime(item.created_at)}</Text>
                </View>
                {item.sender === 'admin' && (
                  <View style={styles.avatarRight}>
                    <Text style={styles.avatarTextRight}>{(adminInfo && ((adminInfo.first_name && adminInfo.first_name[0]) || (adminInfo.username && adminInfo.username[0]))) || 'A'}</Text>
                  </View>
                )}
              </View>
              {showDate && (
                <View style={{ alignItems: 'center', marginVertical: 6 }}>
                  <View style={{ backgroundColor: '#eee', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 }}>
                    <Text style={{ color: '#666', fontSize: 12 }}>{safeFormatDate(item.created_at)}</Text>
                  </View>
                </View>
              )}
              </>
            );
            } catch (e) {
              console.warn('Render message failed', e);
              return (
                <View style={{ padding: 12 }}>
                  <Text>Unable to render message.</Text>
                </View>
              );
            }
          }}
          contentContainerStyle={{ padding: spacing.md, paddingBottom: 120 }}
        />

        <View style={styles.composerWrap}>
          <View style={styles.composer}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Type a message..."
              style={styles.input}
              placeholderTextColor="#9CA3AF"
            />
            <Pressable style={styles.sendBtn} onPress={handleSend} disabled={loading}>
              <Text style={styles.sendText}>{loading ? '...' : 'Send'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  rowLeft: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: spacing.md },
  rowRight: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'flex-end', marginBottom: spacing.md },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#EEF2FF', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  avatarRight: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
  avatarText: { color: colors.primaryDark, fontWeight: '700' },
  avatarTextRight: { color: '#fff', fontWeight: '700' },
  bubble: { maxWidth: '75%', padding: 12, borderRadius: 18, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  bubbleLeft: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 6 },
  bubbleRight: { backgroundColor: colors.primary, borderBottomRightRadius: 6 },
  name: { fontSize: 12, color: colors.textMuted, marginBottom: 6, fontWeight: '600' },
  msgText: { fontSize: 15, lineHeight: 20 },
  msgTextLight: { color: '#fff' },
  msgTextDark: { color: colors.text },
  msgTime: { fontSize: 11, color: '#9CA3AF', marginTop: 8, textAlign: 'right' },
  composerWrap: { padding: spacing.md, backgroundColor: 'transparent' },
  composer: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, padding: spacing.sm, borderRadius: 999, elevation: 3 },
  input: { flex: 1, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: 999, color: colors.text, fontSize: 15 },
  sendBtn: { backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, marginLeft: 8 },
  sendText: { color: '#fff', fontWeight: '700' },
});

// wrap the main chat screen in the ErrorBoundary to avoid white screens and show error details
export default function AdminChatScreen(props) {
  return (
    <ErrorBoundary>
      <AdminChatScreenInner {...props} />
    </ErrorBoundary>
  );
}
