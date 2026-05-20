import 'react-native-gesture-handler';
import React, { useState } from 'react';
import { Alert } from 'react-native';
import { Provider, useSelector } from 'react-redux';
import { store } from './store/store';

import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import CategoryScreen from './screens/CategoryScreen';
import ProductListScreen from './screens/ProductListScreen';
import ProductDetailScreen from './screens/ProductDetailScreen';
import ShoppingCartScreen from './screens/ShoppingCartScreen';

import SplashScreen from './screens/SplashScreen';
import AuthScreen from './screens/AuthScreen';
import UserProfileScreen from './screens/UserProfileScreen';
import MyOrdersScreen from './screens/MyOrdersScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function ProductsStack({ isLoggedIn }) {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Category">
        {(props) => <CategoryScreen {...props} isLoggedIn={isLoggedIn} />}
      </Stack.Screen>
      <Stack.Screen name="ProductList" component={ProductListScreen} />
      <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
    </Stack.Navigator>
  );
}

function ProfileTabContent(props) {
  const {
    isLoggedIn,
    user,
    token,
    setIsLoggedIn,
    setUser,
    setToken,
    setNewOrdersCount,
  } = props;

  if (!isLoggedIn) {
    return (
      <AuthScreen
        {...props}
        setIsLoggedIn={setIsLoggedIn}
        setUser={setUser}
        setToken={setToken}
      />
    );
  }

  return (
    <UserProfileScreen
      {...props}
      isLoggedIn={isLoggedIn}
      user={user}
      token={token}
      setIsLoggedIn={setIsLoggedIn}
      setUser={setUser}
      setToken={setToken}
      setNewOrdersCount={setNewOrdersCount}
    />
  );
}

function ProtectedTabs({
  isLoggedIn,
  user,
  token,
  newOrdersCount,
  setNewOrdersCount,
  setIsLoggedIn,
  setUser,
  setToken,
}) {
  const cartItems = useSelector((state) => state.cart.items);
  const totalQuantity = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleProtectedPress = (e, screenName) => {
    if (!isLoggedIn) {
      e.preventDefault();
      Alert.alert('Login Required', `Please sign in to access ${screenName}.`);
    }
  };

  return (
    <Tab.Navigator
      initialRouteName="Profile"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#1e90ff',
        tabBarInactiveTintColor: 'gray',
        tabBarLabelStyle: {
          fontSize: 12,
          marginBottom: 3,
        },
        tabBarStyle: {
          height: 60,
          paddingTop: 5,
          paddingBottom: 5,
        },
        tabBarIcon: ({ color, size }) => {
          let iconName = 'ellipse';

          if (route.name === 'Products') iconName = 'home';
          if (route.name === 'My Cart') iconName = 'cart';
          if (route.name === 'My Orders') iconName = 'receipt';
          if (route.name === 'Profile') iconName = 'person';

          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="Products"
        listeners={{
          tabPress: (e) => handleProtectedPress(e, 'Products'),
        }}
      >
        {(props) => <ProductsStack {...props} isLoggedIn={isLoggedIn} />}
      </Tab.Screen>

      <Tab.Screen
        name="My Cart"
        options={{
          tabBarBadge: isLoggedIn && totalQuantity > 0 ? totalQuantity : undefined,
        }}
        listeners={{
          tabPress: (e) => handleProtectedPress(e, 'My Cart'),
        }}
      >
        {(props) => (
          <ShoppingCartScreen
            {...props}
            isLoggedIn={isLoggedIn}
            token={token}
            setNewOrdersCount={setNewOrdersCount}
          />
        )}
      </Tab.Screen>

      <Tab.Screen
        name="My Orders"
        options={{
          tabBarBadge: isLoggedIn && newOrdersCount > 0 ? newOrdersCount : undefined,
        }}
        listeners={{
          tabPress: (e) => handleProtectedPress(e, 'My Orders'),
        }}
      >
        {(props) => (
          <MyOrdersScreen
            {...props}
            token={token}
            isLoggedIn={isLoggedIn}
            setNewOrdersCount={setNewOrdersCount}
          />
        )}
      </Tab.Screen>

      <Tab.Screen name="Profile">
        {(props) => (
          <ProfileTabContent
            {...props}
            isLoggedIn={isLoggedIn}
            user={user}
            token={token}
            setIsLoggedIn={setIsLoggedIn}
            setUser={setUser}
            setToken={setToken}
            setNewOrdersCount={setNewOrdersCount}
          />
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [newOrdersCount, setNewOrdersCount] = useState(0);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="MainTabs">
        {(props) => (
          <ProtectedTabs
            {...props}
            isLoggedIn={isLoggedIn}
            user={user}
            token={token}
            newOrdersCount={newOrdersCount}
            setNewOrdersCount={setNewOrdersCount}
            setIsLoggedIn={setIsLoggedIn}
            setUser={setUser}
            setToken={setToken}
          />
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <NavigationContainer>
        <RootNavigator />
      </NavigationContainer>
    </Provider>
  );
}