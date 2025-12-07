import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native';
import { BASE_URL } from '../api/client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, spacing } from '../theme';

export default function AdminConversationsScreen({ navigation }) {
  const [conversations, setConversations] = useState([]);

  useEffect(() => { loadConversations(); }, []);

  async function loadConversations() {
    try {
      const adminToken = await AsyncStorage.getItem('adminToken');
      const userToken = await AsyncStorage.getItem('authToken');
      const token = adminToken || userToken;
      const headers = {};
      if (token) headers['Authorization'] = `Token ${token}`;
      const res = await fetch(`${BASE_URL}/api/items/conversations/`, { headers });
      if (!res.ok) throw new Error('Failed');
      const data = await res.json();
      // conversations already include last message and user_display
      setConversations(data);
    } catch (e) { console.warn(e.message); }
  }

  return (
    <View style={{flex:1, backgroundColor: colors.background}}>
      <FlatList
        data={conversations}
        keyExtractor={i => String(i.user)}
        renderItem={({item}) => (
          <Pressable style={styles.row} onPress={() => navigation.navigate('Admin Chat', { userId: item.user })}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{((item.user_display || item.user_name || 'U')[0] || 'U')?.toUpperCase()}</Text></View>
            <View style={{flex:1}}>
              <Text style={styles.name}>{item.user_display || item.user_name || 'User'}</Text>
              <Text numberOfLines={1} style={styles.preview}>{item.last_message}</Text>
            </View>
            <View style={{alignItems:'flex-end'}}>
              <Text style={styles.time}>{item.last_message_time ? new Date(item.last_message_time).toLocaleTimeString() : ''}</Text>
              {item.unread_count ? <Text style={{color: colors.primary, fontWeight:'700'}}>{item.unread_count}</Text> : null}
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection:'row', padding: spacing.md, alignItems:'center', borderBottomWidth:1, borderColor: colors.border },
  avatar: { width:44,height:44,borderRadius:22,backgroundColor:'#ddd',alignItems:'center',justifyContent:'center',marginRight:12 },
  avatarText: { fontWeight:'700', color:'#444' },
  name: { fontWeight:'700' },
  preview: { color: colors.textMuted },
  time: { color: colors.textMuted }
});
