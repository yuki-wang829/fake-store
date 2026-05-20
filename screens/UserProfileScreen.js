import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  TextInput,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDispatch } from 'react-redux';
import { clearCart } from '../store/cartSlice';

const BASE_URL = 'http://127.0.0.1:3000';

export default function UserProfileScreen({
  isLoggedIn,
  user,
  token,
  setIsLoggedIn,
  setUser,
  setToken,
  setNewOrdersCount,
}) {
  const dispatch = useDispatch();

  const [editing, setEditing] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    setNewName(user?.name && user.name !== 'NAN' ? user.name : '');
  }, [user]);

  const safeUserName =
    user?.name && user.name !== 'NAN' && user.name !== 'NaN'
      ? user.name
      : 'User';

  const handleSignOut = async () => {
    await AsyncStorage.removeItem('user');
    await AsyncStorage.removeItem('token');

    dispatch(clearCart());
    setIsLoggedIn(false);
    setUser(null);
    setToken(null);
    setNewOrdersCount(0);

    Alert.alert('Signed Out', 'You have signed out successfully.');
  };

  const handleConfirmUpdate = async () => {
    if (!newName.trim() || !newPassword.trim()) {
      Alert.alert('Missing Information', 'Please enter new name and new password.');
      return;
    }

    try {
      const response = await fetch(`${BASE_URL}/users/update`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newName.trim(),
          password: newPassword.trim(),
        }),
      });

      const data = await response.json();

      if (data.status !== 'OK') {
        Alert.alert('Update Failed', data.message || 'Unknown error');
        return;
      }

      const updatedUser = {
        ...user,
        name: newName.trim(),
      };

      setUser(updatedUser);
      await AsyncStorage.setItem('user', JSON.stringify(updatedUser));

      setEditing(false);
      setNewPassword('');

      Alert.alert('Success', data.message || 'Profile updated successfully.');
    } catch (error) {
      Alert.alert('Network Error', 'Could not connect to the local server.');
    }
  };

  const handleCancelUpdate = () => {
    setEditing(false);
    setNewName(user?.name && user.name !== 'NAN' ? user.name : '');
    setNewPassword('');
  };

  if (!isLoggedIn || !user) {
    return null;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>User Profile</Text>
      </View>

      {!editing ? (
        <View style={styles.profileBox}>
          <Text style={styles.label}>User Name:</Text>
          <Text style={styles.value}>{safeUserName}</Text>

          <Text style={styles.label}>Email:</Text>
          <Text style={styles.value}>{user.email}</Text>

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => setEditing(true)}
            >
              <Text style={styles.actionButtonText}>Update</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleSignOut}
            >
              <Text style={styles.actionButtonText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.editBox}>
          <TextInput
            style={styles.input}
            placeholder="New User Name"
            value={newName}
            onChangeText={setNewName}
          />

          <TextInput
            style={styles.input}
            placeholder="New Password"
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry
          />

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleConfirmUpdate}
            >
              <Text style={styles.actionButtonText}>Confirm</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleCancelUpdate}
            >
              <Text style={styles.actionButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#eaeaea',
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  header: {
    backgroundColor: '#2eb7e8',
    paddingVertical: 12,
    borderRadius: 4,
    alignItems: 'center',
    borderWidth: 1,
    marginBottom: 20,
  },
  headerText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  profileBox: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderRadius: 8,
    padding: 20,
  },
  editBox: {
    backgroundColor: '#6d63d9',
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
  },
  label: {
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 10,
  },
  value: {
    fontSize: 16,
    marginTop: 5,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 4,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#2f86d9',
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1f5fa8',
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
});