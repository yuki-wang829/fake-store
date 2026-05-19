import React, { useState } from 'react';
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
  navigation,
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
  const [newName, setNewName] = useState(user?.name || '');
  const [newPassword, setNewPassword] = useState('');

  const handleSignOut = async () => {
    await AsyncStorage.removeItem('user');
    await AsyncStorage.removeItem('token');

    dispatch(clearCart());
    setIsLoggedIn(false);
    setUser(null);
    setToken(null);
    setNewOrdersCount(0);

    Alert.alert('Signed Out', 'You have signed out successfully.');
    navigation.replace('Auth');
  };

  const handleUpdate = async () => {
    if (!newName || !newPassword) {
      Alert.alert('Missing Information', 'Please enter name and password.');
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
          name: newName,
          password: newPassword,
        }),
      });

      const data = await response.json();

      if (data.status !== 'OK') {
        Alert.alert('Update Failed', data.message || 'Unknown error');
        return;
      }

      const updatedUser = {
        ...user,
        name: data.name || newName,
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

  if (!isLoggedIn || !user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>User Profile</Text>
          <Text style={styles.info}>Please sign in first.</Text>
          <TouchableOpacity
            style={styles.button}
            onPress={() => navigation.replace('Auth')}
          >
            <Text style={styles.buttonText}>Go to Sign In</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>User Profile</Text>

        <Text style={styles.label}>Name:</Text>
        <Text style={styles.info}>{user.name}</Text>

        <Text style={styles.label}>Email:</Text>
        <Text style={styles.info}>{user.email}</Text>

        {editing && (
          <>
            <TextInput
              style={styles.input}
              placeholder="New name"
              value={newName}
              onChangeText={setNewName}
            />
            <TextInput
              style={styles.input}
              placeholder="New password"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
            />
          </>
        )}

        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={styles.button}
            onPress={() => {
              if (editing) {
                handleUpdate();
              } else {
                setEditing(true);
              }
            }}
          >
            <Text style={styles.buttonText}>{editing ? 'Save' : 'Update'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.button} onPress={handleSignOut}>
            <Text style={styles.buttonText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#eaeaea',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  label: {
    fontWeight: 'bold',
    marginTop: 10,
  },
  info: {
    fontSize: 16,
    marginTop: 5,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
    backgroundColor: '#f8f8f8',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 25,
  },
  button: {
    flex: 1,
    backgroundColor: '#3f8bd8',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
});