import React, { useEffect } from 'react';
import AdminChatScreen from './AdminChatScreen';

export default function UserChatScreen(props) {
  useEffect(() => {
    // Set a friendlier header title for users
    if (props.navigation) {
      props.navigation.setOptions({ title: 'Contact Admin' });
    }
  }, []);
  // Reuse AdminChatScreen for message loading/sending; backend will filter messages to the user.
  return <AdminChatScreen {...props} />;
}
