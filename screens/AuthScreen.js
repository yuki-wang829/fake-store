import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
  SafeAreaView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDispatch } from 'react-redux';
import { setCart } from '../store/cartSlice';

const BASE_URL = 'http://127.0.0.1:3000';

export default function AuthScreen({ setIsLoggedIn, setUser, setToken }) {
  const dispatch = useDispatch();

  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const clearForm = () => {
    setName('');
    setEmail('');
    setPassword('');
  };

  const saveLoginState = async (userData, tokenValue) => {
    await AsyncStorage.setItem('user', JSON.stringify(userData));
    await AsyncStorage.setItem('token', tokenValue);
  };

  const loadServerCart = async (tokenValue) => {
    try {
      const response = await fetch(`${BASE_URL}/cart`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${tokenValue}`,
        },
      });

      const data = await response.json();

      if (data.status !== 'OK' || !Array.isArray(data.items)) {
        dispatch(setCart([]));
        return;
      }

      const enrichedItems = await Promise.all(
        data.items.map(async (item) => {
          try {
            const productRes = await fetch(`https://fakestoreapi.com/products/${item.id}`);
            const productData = await productRes.json();

            return {
              ...productData,
              quantity: item.count,
            };
          } catch (error) {
            return {
              id: item.id,
              title: `Product ${item.id}`,
              image: '',
              price: item.price,
              quantity: item.count,
            };
          }
        })
      );

      dispatch(setCart(enrichedItems));
    } catch (error) {
      dispatch(setCart([]));
    }
  };

  const handleSubmit = async () => {
    if (!email || !password || (isSignUp && !name)) {
      Alert.alert('Missing Information', 'Please fill in all required fields.');
      return;
    }

    const endpoint = isSignUp ? '/users/signup' : '/users/signin';
    const payload = isSignUp ? { name, email, password } : { email, password };

    try {
      const response = await fetch(`${BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (data.status !== 'OK') {
        Alert.alert(isSignUp ? 'Sign Up Failed' : 'Sign In Failed', data.message || 'Unknown error');
        return;
      }

      const safeName =
        data.name && data.name !== 'NAN' && data.name !== 'NaN'
          ? data.name
          : isSignUp
          ? name
          : 'User';

      const userData = {
        id: data.id,
        name: safeName,
        email: data.email || email,
      };

      await saveLoginState(userData, data.token);

      setUser(userData);
      setToken(data.token);
      setIsLoggedIn(true);

      await loadServerCart(data.token);

      Alert.alert('Success', isSignUp ? 'Sign up successful' : 'Sign in successful');
    } catch (error) {
      Alert.alert('Network Error', 'Could not connect to the local server.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.authBox}>
        <Text style={styles.title}>
          {isSignUp
            ? 'Sign up a new user'
            : 'Sign in with email and password'}
        </Text>

        {isSignUp && (
          <TextInput
            style={styles.input}
            placeholder="Name"
            placeholderTextColor="#666"
            value={name}
            onChangeText={setName}
          />
        )}

        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor="#666"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#666"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.smallButton} onPress={clearForm}>
            <Text style={styles.buttonText}>Clear</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.smallButton} onPress={handleSubmit}>
            <Text style={styles.buttonText}>
              {isSignUp ? 'Sign Up' : 'Sign In'}
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={() => setIsSignUp(!isSignUp)}>
          <Text style={styles.toggleText}>
            {isSignUp
              ? 'Switch to sign in'
              : 'Switch to sign up a new user'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f2f2f2',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  authBox: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#6f79d8',
    borderRadius: 8,
    padding: 18,
    borderWidth: 1,
  },
  title: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 10,
    fontSize: 13,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 6,
    marginBottom: 12,
  },
  smallButton: {
    flex: 1,
    backgroundColor: '#2f86d9',
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1f5fa8',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  toggleText: {
    color: '#fff',
    fontSize: 11,
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
});