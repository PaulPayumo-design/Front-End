import React, { useState, useEffect } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import FeedScreen from '../screens/FeedScreen';
import CreateItemScreen from '../screens/CreateItemScreen';
import ItemDetailScreen from '../screens/ItemDetailScreen';
import AdminLoginScreen from '../screens/AdminLoginScreen';
import AuthChoiceScreen from '../screens/AuthChoiceScreen';
import UserLoginScreen from '../screens/UserLoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import AdminChatScreen from '../screens/AdminChatScreen';
import AdminConversationsScreen from '../screens/AdminConversationsScreen';
import UserChatScreen from '../screens/UserChatScreen';
import { Pressable, Text, View, Modal } from 'react-native';
import { colors } from '../theme';
import AsyncStorage from '@react-native-async-storage/async-storage';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="Lost & Found"
        component={FeedScreen}
        options={({ navigation }) => ({
          headerRight: () => <AdminHeaderButton navigation={navigation} />,
        })}
      />
      <Stack.Screen name="New Item" component={CreateItemScreen} />
      <Stack.Screen name="Item Detail" component={ItemDetailScreen} />
  <Stack.Screen name="Admin Login" component={AdminLoginScreen} />
  <Stack.Screen name="Auth" component={AuthChoiceScreen} />
  <Stack.Screen name="Login" component={UserLoginScreen} />
  <Stack.Screen name="Register" component={RegisterScreen} />
  <Stack.Screen name="Admin Conversations" component={AdminConversationsScreen} />
  <Stack.Screen name="Admin Chat" component={AdminChatScreen} />
  <Stack.Screen name="User Chat" component={UserChatScreen} />
    </Stack.Navigator>
  );
}


function AdminHeaderButton({ navigation }) {
  const [token, setToken] = useState(null);
  const [showMenu, setShowMenu] = useState(false);
  const [userToken, setUserToken] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function read() {
      const t = await AsyncStorage.getItem('adminToken');
      const u = await AsyncStorage.getItem('authToken');
      if (mounted) {
        setToken(t);
        setUserToken(u);
      }
    }
    const iv = setInterval(read, 1500);
    read();
    return () => { mounted = false; clearInterval(iv); };
  }, []);

  const handleSignOut = async (which = 'admin') => {
    if (which === 'admin') {
      await AsyncStorage.removeItem('adminToken');
      setToken(null);
    } else {
      await AsyncStorage.removeItem('authToken');
      setUserToken(null);
    }
    setShowMenu(false);
    navigation.navigate('Lost & Found');
  };

  const handleMessages = () => {
    setShowMenu(false);
    navigation.navigate('Admin Conversations');
  };

  return (
    <View style={{ position: 'relative' }}>
      <Pressable
        onPress={() => {
          if (token) setShowMenu(s => !s);
          else if (userToken) setShowMenu(s => !s);
          else navigation.navigate('Login');
        }}
        style={{ paddingHorizontal: 12 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ color: colors.primary, fontWeight: '600', marginRight: 8 }}>
            {token ? 'Admin' : userToken ? 'User' : 'Log in'}
          </Text>
          {/* Small indicator showing admin token present */}
          {token && (
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#2ecc71', borderWidth: 1, borderColor: '#fff' }} />
          )}
        </View>
      </Pressable>

      {/* Modal dropdown so tapping outside closes it automatically */}
      <Modal visible={showMenu && (!!token || !!userToken)} transparent animationType="fade" onRequestClose={() => setShowMenu(false)}>
        <Pressable style={{ flex: 1 }} onPress={() => setShowMenu(false)}>
          <View />
        </Pressable>
        <View style={{ position: 'absolute', top: 48, right: 8 }} pointerEvents="box-none">
          <View style={{ backgroundColor: '#fff', borderRadius: 8, paddingVertical: 6, paddingHorizontal: 8, elevation: 6, shadowColor: '#000', shadowOpacity: 0.1 }}>
            {token && (
              <>
                <Pressable onPress={handleMessages} style={{ paddingVertical: 8, paddingHorizontal: 12 }}>
                  <Text style={{ color: colors.text, fontWeight: '600' }}>Messages</Text>
                </Pressable>
                <Pressable onPress={() => handleSignOut('admin')} style={{ paddingVertical: 8, paddingHorizontal: 12 }}>
                  <Text style={{ color: colors.danger, fontWeight: '600' }}>Sign out</Text>
                </Pressable>
              </>
            )}
            {!token && userToken && (
              <>
                <Pressable onPress={() => { setShowMenu(false); navigation.navigate('User Chat'); }} style={{ paddingVertical: 8, paddingHorizontal: 12 }}>
                  <Text style={{ color: colors.text, fontWeight: '600' }}>Message admin</Text>
                </Pressable>
                <Pressable onPress={() => handleSignOut('user')} style={{ paddingVertical: 8, paddingHorizontal: 12 }}>
                  <Text style={{ color: colors.danger, fontWeight: '600' }}>Sign out</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}
