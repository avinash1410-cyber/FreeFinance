import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Platform } from 'react-native';

// Screen imports
import MarketsScreen from '../screens/MarketsScreen';
import TradersScreen from '../screens/TradersScreen';
import PortfolioScreen from '../screens/PortfolioScreen';
import RAGCopilotScreen from '../screens/RAGCopilotScreen';
import WatchlistScreen from '../screens/WatchlistScreen';
import ProfileScreen from '../screens/ProfileScreen';
import StockDetailScreen from '../screens/StockDetailScreen';
import TraderDetailScreen from '../screens/TraderDetailScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      initialRouteName="Markets"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#0f172a',
          borderTopColor: '#1e293b',
          borderTopWidth: 1,
          height: Platform.OS === 'android' ? 62 : 82,
          paddingBottom: Platform.OS === 'android' ? 8 : 22,
          paddingTop: 6,
        },
        tabBarActiveTintColor: '#38bdf8',
        tabBarInactiveTintColor: '#64748b',
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '700',
        },
        tabBarIcon: ({ color, size, focused }) => {
          let iconName;
          if (route.name === 'Markets') {
            iconName = focused ? 'trending-up' : 'trending-up-outline';
          } else if (route.name === 'Traders') {
            iconName = focused ? 'people' : 'people-outline';
          } else if (route.name === 'Portfolio') {
            iconName = focused ? 'wallet' : 'wallet-outline';
          } else if (route.name === 'Copilot') {
            iconName = focused ? 'chatbubble-ellipses' : 'chatbubble-ellipses-outline';
          } else if (route.name === 'Watchlist') {
            iconName = focused ? 'star' : 'star-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={iconName} size={size || 22} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Markets" component={MarketsScreen} options={{ tabBarLabel: 'Markets' }} />
      <Tab.Screen name="Traders" component={TradersScreen} options={{ tabBarLabel: 'Traders' }} />
      <Tab.Screen name="Portfolio" component={PortfolioScreen} options={{ tabBarLabel: 'Portfolio' }} />
      <Tab.Screen name="Copilot" component={RAGCopilotScreen} options={{ tabBarLabel: 'Copilot' }} />
      <Tab.Screen name="Watchlist" component={WatchlistScreen} options={{ tabBarLabel: 'Watchlist' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarLabel: 'Profile' }} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="MainTabs"
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#0b1120' },
        animation: 'slide_from_right',
      }}
    >
      {/* Main Tab Container */}
      <Stack.Screen name="MainTabs" component={MainTabs} />

      {/* Direct accessible tab screens for cross-navigation */}
      <Stack.Screen name="Markets" component={MarketsScreen} />
      <Stack.Screen name="Traders" component={TradersScreen} />
      <Stack.Screen name="Portfolio" component={PortfolioScreen} />
      <Stack.Screen name="Copilot" component={RAGCopilotScreen} />
      <Stack.Screen name="Watchlist" component={WatchlistScreen} />

      {/* Detail & Action Screens */}
      <Stack.Screen 
        name="StockDetail" 
        component={StockDetailScreen} 
        options={{ animation: 'slide_from_bottom' }}
      />
      <Stack.Screen 
        name="TraderDetail" 
        component={TraderDetailScreen}
        options={{ animation: 'slide_from_bottom' }}
      />

      {/* Auth Modals */}
      <Stack.Screen 
        name="Login" 
        component={LoginScreen}
        options={{ animation: 'slide_from_bottom' }}
      />
      <Stack.Screen 
        name="Register" 
        component={RegisterScreen}
        options={{ animation: 'slide_from_bottom' }}
      />
    </Stack.Navigator>
  );
}
