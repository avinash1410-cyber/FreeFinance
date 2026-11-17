import React, { useState, useEffect, useCallback, useContext } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TextInput,
  RefreshControl,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../config/api';
import { AuthContext } from '../context/AuthContext';

const WatchlistScreen = ({ navigation }) => {
  const { user } = useContext(AuthContext);

  const [watchlists, setWatchlists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [newWatchlistName, setNewWatchlistName] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const fetchWatchlists = useCallback(async () => {
    if (!user) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      const res = await api.get('/account/my_watchlist/');
      if (Array.isArray(res.data)) {
        setWatchlists(res.data);
      }
    } catch (err) {
      console.warn('Error fetching watchlists:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    fetchWatchlists();
  }, [fetchWatchlists]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchWatchlists();
  };

  const handleCreateWatchlist = async () => {
    if (!newWatchlistName.trim()) {
      Alert.alert('Empty Name', 'Please enter a name for your watchlist.');
      return;
    }
    try {
      await api.post('/account/create_watchlist/', { name: newWatchlistName.trim() });
      setNewWatchlistName('');
      setShowCreateModal(false);
      fetchWatchlists();
    } catch (err) {
      Alert.alert('Error', 'Could not create watchlist.');
    }
  };

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.authEmpty}>
          <Ionicons name="list-outline" size={54} color="#64748b" />
          <Text style={styles.authTitle}>Sign In for Watchlists</Text>
          <Text style={styles.authSub}>
            Organize high-conviction growth equities, track live prices, and customize screens.
          </Text>
          <TouchableOpacity
            style={styles.loginBtn}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.loginBtnText}>Sign In / Register</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Watchlists</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => setShowCreateModal(!showCreateModal)}
        >
          <Ionicons name={showCreateModal ? 'close' : 'add'} size={20} color="#ffffff" />
          <Text style={styles.addBtnText}>{showCreateModal ? 'Cancel' : 'New List'}</Text>
        </TouchableOpacity>
      </View>

      {showCreateModal && (
        <View style={styles.createCard}>
          <Text style={styles.createTitle}>Create New Custom Watchlist</Text>
          <View style={styles.createRow}>
            <TextInput
              style={styles.createInput}
              placeholder="e.g. Nifty Titans, EV Growth..."
              placeholderTextColor="#64748b"
              value={newWatchlistName}
              onChangeText={setNewWatchlistName}
            />
            <TouchableOpacity style={styles.createConfirmBtn} onPress={handleCreateWatchlist}>
              <Text style={styles.createConfirmText}>Create</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {loading ? (
        <View style={styles.centerLoading}>
          <ActivityIndicator size="large" color="#0284c7" />
        </View>
      ) : (
        <FlatList
          data={watchlists}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#38bdf8"
              colors={['#38bdf8']}
            />
          }
          renderItem={({ item }) => (
            <View style={styles.watchlistCard}>
              <View style={styles.cardHeader}>
                <View style={styles.nameRow}>
                  <Ionicons name="folder-outline" size={18} color="#38bdf8" />
                  <Text style={styles.watchlistName}>{item.name}</Text>
                </View>
                <Text style={styles.stockCountBadge}>
                  {item.stock ? item.stock.length : 0} Equities
                </Text>
              </View>

              {item.stock && item.stock.length > 0 ? (
                item.stock.map((s) => (
                  <TouchableOpacity
                    key={s.id}
                    style={styles.stockRow}
                    onPress={() => navigation.navigate('StockDetail', { stock: s })}
                  >
                    <View>
                      <Text style={styles.stockTitle}>{s.name}</Text>
                      <Text style={styles.stockCap}>{s.market_cap || 'N/A'}</Text>
                    </View>
                    <Text style={styles.stockPrice}>₹{Number(s.price || 0).toLocaleString()}</Text>
                  </TouchableOpacity>
                ))
              ) : (
                <Text style={styles.emptyStocksText}>
                  No equities added to this watchlist yet. Add stocks from the Markets tab.
                </Text>
              )}
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="bookmark-outline" size={48} color="#475569" />
              <Text style={styles.emptyText}>No watchlists created yet.</Text>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0284c7',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  addBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  createCard: {
    backgroundColor: '#1e293b',
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
  },
  createTitle: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  createRow: {
    flexDirection: 'row',
    gap: 8,
  },
  createInput: {
    flex: 1,
    backgroundColor: '#0f172a',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    color: '#f8fafc',
    paddingHorizontal: 12,
    height: 40,
    fontSize: 13,
  },
  createConfirmBtn: {
    backgroundColor: '#10b981',
    borderRadius: 10,
    paddingHorizontal: 16,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createConfirmText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  watchlistCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  watchlistName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#f8fafc',
  },
  stockCountBadge: {
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    color: '#38bdf8',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    fontSize: 11,
    fontWeight: '700',
  },
  stockRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.04)',
  },
  stockTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#f8fafc',
    marginBottom: 2,
  },
  stockCap: {
    fontSize: 11,
    color: '#94a3b8',
  },
  stockPrice: {
    fontSize: 15,
    fontWeight: '700',
    color: '#f8fafc',
  },
  emptyStocksText: {
    color: '#64748b',
    fontSize: 12,
    paddingVertical: 8,
  },
  centerLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  authEmpty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  authTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#f8fafc',
    marginTop: 16,
    marginBottom: 8,
  },
  authSub: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  loginBtn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  loginBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});

export default WatchlistScreen;
