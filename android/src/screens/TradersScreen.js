import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../config/api';

const TradersScreen = ({ navigation }) => {
  const [traders, setTraders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchTraders = useCallback(async () => {
    try {
      const res = await api.get('/trader/traders/');
      if (Array.isArray(res.data)) {
        setTraders(res.data);
      }
    } catch (err) {
      console.warn('Error fetching traders:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTraders();
  }, [fetchTraders]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchTraders();
  };

  const renderTrader = ({ item }) => {
    const username = item.cust?.user?.username || `Trader #${item.id}`;
    const initials = username.slice(0, 2).toUpperCase();
    const balance = Number(item.cust?.balance || 50000);
    const clientCount = item.clients ? item.clients.length : 0;
    const feePct = item.performance_fee_pct || 15;

    return (
      <View style={styles.card}>
        <View style={styles.topRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={styles.infoCol}>
            <View style={styles.nameRow}>
              <Text style={styles.username}>{username}</Text>
              {item.is_verified && (
                <Ionicons name="checkmark-circle" size={16} color="#38bdf8" />
              )}
            </View>
            <Text style={styles.location}>
              {item.cust?.add || 'Global Markets'} • {clientCount} Active Clients
            </Text>
          </View>
          <View style={styles.feeBadge}>
            <Text style={styles.feeBadgeText}>{feePct}% Fee</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Managed Capital</Text>
            <Text style={styles.statVal}>₹{balance.toLocaleString()}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Win Rate</Text>
            <Text style={[styles.statVal, { color: '#10b981' }]}>78.4%</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Custody Mode</Text>
            <Text style={[styles.statVal, { color: '#38bdf8' }]}>Non-Custodial</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.actionBtn}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('TraderDetail', { trader: item })}
        >
          <Text style={styles.actionBtnText}>Inspect Track Record & Allocate</Text>
          <Ionicons name="arrow-forward" size={16} color="#ffffff" />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Trading Desks</Text>
        <Text style={styles.subtitle}>
          Connect with verified quantitative traders & allocate capital securely
        </Text>
      </View>

      {loading ? (
        <View style={styles.centerLoading}>
          <ActivityIndicator size="large" color="#0284c7" />
          <Text style={styles.loadingText}>Fetching Verified Traders...</Text>
        </View>
      ) : (
        <FlatList
          data={traders}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderTrader}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#38bdf8"
              colors={['#38bdf8']}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="people-outline" size={48} color="#475569" />
              <Text style={styles.emptyText}>No registered traders found</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1120',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#f8fafc',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  infoCol: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  username: {
    fontSize: 16,
    fontWeight: '700',
    color: '#f8fafc',
  },
  location: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  feeBadge: {
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
  },
  feeBadgeText: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    justifyContent: 'space-between',
  },
  statBox: {
    flex: 1,
  },
  statLabel: {
    fontSize: 10,
    textTransform: 'uppercase',
    color: '#94a3b8',
    fontWeight: '700',
    marginBottom: 2,
  },
  statVal: {
    fontSize: 13,
    fontWeight: '800',
    color: '#f8fafc',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0284c7',
    height: 44,
    borderRadius: 12,
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  centerLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#94a3b8',
    marginTop: 12,
    fontSize: 13,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
  },
  emptyText: {
    color: '#64748b',
    marginTop: 12,
    fontSize: 14,
  },
});

export default TradersScreen;
