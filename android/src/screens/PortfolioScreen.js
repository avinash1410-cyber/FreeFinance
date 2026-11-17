import React, { useState, useEffect, useCallback, useContext } from 'react';
import {
  View,
  Text,
  ScrollView,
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

const PortfolioScreen = ({ navigation }) => {
  const { user, customer, fetchCustomerProfile } = useContext(AuthContext);

  const [orders, setOrders] = useState([]);
  const [hiredTraders, setHiredTraders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');
  const [showDepositBox, setShowDepositBox] = useState(false);
  const [processingBalance, setProcessingBalance] = useState(false);

  const fetchPortfolioData = useCallback(async () => {
    if (!user) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      const [ordersRes, hiresRes] = await Promise.all([
        api.get('/account/my_stocks/'),
        api.get('/account/hires_list/'),
      ]);
      if (Array.isArray(ordersRes.data)) setOrders(ordersRes.data);
      if (Array.isArray(hiresRes.data)) setHiredTraders(hiresRes.data);
      await fetchCustomerProfile();
    } catch (err) {
      console.warn('Error fetching portfolio data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user, fetchCustomerProfile]);

  useEffect(() => {
    fetchPortfolioData();
  }, [fetchPortfolioData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchPortfolioData();
  };

  const handleDeposit = async () => {
    const val = parseInt(depositAmount, 10);
    if (!val || val <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid deposit amount.');
      return;
    }
    setProcessingBalance(true);
    try {
      await api.post('/account/addBalance/', { amount: val });
      Alert.alert('Deposit Successful', `₹${val.toLocaleString()} has been added to your wallet.`);
      setDepositAmount('');
      setShowDepositBox(false);
      await fetchPortfolioData();
    } catch (err) {
      Alert.alert('Deposit Error', 'Could not process balance deposit.');
    } finally {
      setProcessingBalance(false);
    }
  };

  const handleSettleAndRelease = (traderId, traderName) => {
    Alert.alert(
      'Release & Settle Funds',
      `Are you sure you want to release trader @${traderName}? Any open positions will be closed at market price, performance fees settled automatically, and remaining principal + profits returned directly to your wallet.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm Settlement',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await api.get(`/account/remove_trader/${traderId}/`);
              Alert.alert('Settlement Complete', res.data?.response || 'Funds safely settled into wallet.');
              fetchPortfolioData();
            } catch (err) {
              Alert.alert('Settlement Failed', err.response?.data?.response || 'Could not complete trader settlement.');
            }
          },
        },
      ]
    );
  };

  const liquidBalance = Number(customer?.balance || 0);

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.authEmpty}>
          <Ionicons name="lock-closed-outline" size={54} color="#64748b" />
          <Text style={styles.authTitle}>Sign In to View Portfolio</Text>
          <Text style={styles.authSub}>
            Inspect liquid wallet cash, track hired trading managers, and monitor active holdings.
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
        <Text style={styles.title}>Portfolio & Wallet</Text>
        <TouchableOpacity
          style={styles.dossierBtn}
          onPress={() =>
            navigation.navigate('Copilot', {
              initialQuery: 'What is my current portfolio valuation?',
            })
          }
        >
          <Ionicons name="sparkles" size={14} color="#38bdf8" />
          <Text style={styles.dossierBtnText}>Portfolio Copilot</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#38bdf8"
            colors={['#38bdf8']}
          />
        }
      >
        {/* Wallet Balance Hero Card */}
        <View style={styles.walletCard}>
          <View style={styles.walletHeader}>
            <Text style={styles.walletLabel}>Liquid Wallet Balance</Text>
            <TouchableOpacity
              style={styles.depositToggleBtn}
              onPress={() => setShowDepositBox(!showDepositBox)}
            >
              <Ionicons
                name={showDepositBox ? 'close' : 'add-circle-outline'}
                size={16}
                color="#10b981"
              />
              <Text style={styles.depositToggleText}>
                {showDepositBox ? 'Cancel' : 'Deposit Cash'}
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.walletAmount}>₹{liquidBalance.toLocaleString()}</Text>

          {showDepositBox && (
            <View style={styles.depositRow}>
              <TextInput
                style={styles.depositInput}
                keyboardType="numeric"
                placeholder="Deposit amount (₹)..."
                placeholderTextColor="#64748b"
                value={depositAmount}
                onChangeText={setDepositAmount}
              />
              <TouchableOpacity
                style={[styles.depositSubmitBtn, processingBalance && styles.btnDisabled]}
                disabled={processingBalance}
                onPress={handleDeposit}
              >
                {processingBalance ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.depositSubmitText}>Add Funds</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Hired Traders & Segregated Escrows Section */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="people-outline" size={16} color="#0284c7" /> Hired Traders & Escrows (
            {hiredTraders.length})
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator color="#0284c7" style={{ marginVertical: 20 }} />
        ) : hiredTraders.length > 0 ? (
          hiredTraders.map((trader) => {
            const tName = trader.cust?.user?.username || `Trader #${trader.id}`;
            const rel = trader.relationship || {};
            const allocated = Number(rel.allocated_capital || 0);
            const cash = Number(rel.available_cash || 0);
            const valuation = Number(rel.current_valuation || allocated);
            const pnl = Number(rel.profit_loss || 0);
            const pnlPct = Number(rel.profit_loss_pct || 0);
            const feePct = Number(rel.performance_fee_pct || 15);
            const isProfit = pnl >= 0;

            return (
              <View key={trader.id} style={styles.traderEscrowCard}>
                <View style={styles.traderCardHeader}>
                  <View style={styles.traderAvatar}>
                    <Text style={styles.traderAvatarText}>{tName.slice(0, 2).toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.traderUsername}>@{tName}</Text>
                    <Text style={styles.traderStatusText}>Trade-Only Delegated Manager</Text>
                  </View>
                  <View style={styles.feeTag}>
                    <Text style={styles.feeTagText}>{feePct}% Fee</Text>
                  </View>
                </View>

                {/* 2x2 Escrow Stats Grid */}
                <View style={styles.escrowGrid}>
                  <View style={styles.escrowBox}>
                    <Text style={styles.escrowLabel}>Locked Principal</Text>
                    <Text style={styles.escrowVal}>₹{allocated.toLocaleString()}</Text>
                  </View>
                  <View style={styles.escrowBox}>
                    <Text style={styles.escrowLabel}>Escrow Cash Pool</Text>
                    <Text style={[styles.escrowVal, { color: '#38bdf8' }]}>
                      ₹{cash.toLocaleString()}
                    </Text>
                  </View>
                  <View style={styles.escrowBox}>
                    <Text style={styles.escrowLabel}>Live Valuation</Text>
                    <Text style={styles.escrowVal}>₹{valuation.toLocaleString()}</Text>
                  </View>
                  <View style={styles.escrowBox}>
                    <Text style={styles.escrowLabel}>Net PnL</Text>
                    <Text style={[styles.escrowVal, { color: isProfit ? '#10b981' : '#ef4444' }]}>
                      {isProfit ? '+' : ''}₹{pnl.toLocaleString()} ({isProfit ? '+' : ''}
                      {pnlPct}%)
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.settleBtn}
                  onPress={() => handleSettleAndRelease(trader.id, tName)}
                >
                  <Ionicons name="exit-outline" size={14} color="#ef4444" />
                  <Text style={styles.settleBtnText}>Release & Settle Funds</Text>
                </TouchableOpacity>
              </View>
            );
          })
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No active delegated traders hired.</Text>
            <TouchableOpacity
              style={styles.exploreTradersBtn}
              onPress={() => navigation.navigate('Traders')}
            >
              <Text style={styles.exploreTradersText}>Browse Verified Traders →</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Executed Stock Positions */}
        <View style={[styles.sectionHeaderRow, { marginTop: 20 }]}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="trending-up-outline" size={16} color="#10b981" /> Executed Holdings &
            Positions ({orders.length})
          </Text>
        </View>

        {orders.length > 0 ? (
          orders.map((o) => (
            <View key={o.id} style={styles.orderCard}>
              <View style={styles.orderLeft}>
                <Text style={styles.orderStockName}>{o.stock?.name || 'Stock Position'}</Text>
                <Text style={styles.orderMeta}>
                  Qty: {o.quantity} shares • Executed @ ₹{o.orderPrice || 0}
                </Text>
              </View>
              <View style={styles.orderRight}>
                <Text style={styles.orderAmount}>₹{Number(o.amount || 0).toLocaleString()}</Text>
                <Text style={[styles.sideBadge, o.sell ? styles.sideSell : styles.sideBuy]}>
                  {o.sell ? 'SELL' : 'BUY'}
                </Text>
              </View>
            </View>
          ))
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No executed stock holdings recorded yet.</Text>
          </View>
        )}
      </ScrollView>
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
    paddingBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#f8fafc',
    letterSpacing: -0.5,
  },
  dossierBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
  },
  dossierBtnText: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  walletCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  walletHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  walletLabel: {
    fontSize: 11,
    textTransform: 'uppercase',
    color: '#94a3b8',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  depositToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  depositToggleText: {
    color: '#10b981',
    fontSize: 12,
    fontWeight: '700',
  },
  walletAmount: {
    fontSize: 32,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -1,
  },
  depositRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  depositInput: {
    flex: 1,
    backgroundColor: '#0f172a',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    color: '#f8fafc',
    paddingHorizontal: 12,
    height: 42,
    fontSize: 14,
  },
  depositSubmitBtn: {
    backgroundColor: '#10b981',
    borderRadius: 10,
    paddingHorizontal: 16,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  depositSubmitText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#f8fafc',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  traderEscrowCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  traderCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  traderAvatar: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  traderAvatarText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  traderUsername: {
    fontSize: 15,
    fontWeight: '700',
    color: '#f8fafc',
  },
  traderStatusText: {
    fontSize: 11,
    color: '#64748b',
  },
  feeTag: {
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  feeTagText: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '700',
  },
  escrowGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },
  escrowBox: {
    width: '50%',
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  escrowLabel: {
    fontSize: 10,
    textTransform: 'uppercase',
    color: '#94a3b8',
    fontWeight: '700',
  },
  escrowVal: {
    fontSize: 13,
    fontWeight: '800',
    color: '#f8fafc',
    marginTop: 2,
  },
  settleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  settleBtnText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: '#1e293b',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  emptyText: {
    color: '#64748b',
    fontSize: 13,
  },
  exploreTradersBtn: {
    marginTop: 10,
  },
  exploreTradersText: {
    color: '#10b981',
    fontSize: 13,
    fontWeight: '700',
  },
  orderCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  orderLeft: {
    flex: 1,
  },
  orderStockName: {
    color: '#f8fafc',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  orderMeta: {
    color: '#94a3b8',
    fontSize: 11,
  },
  orderRight: {
    alignItems: 'flex-end',
  },
  orderAmount: {
    color: '#f8fafc',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 2,
  },
  sideBadge: {
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  sideBuy: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    color: '#10b981',
  },
  sideSell: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    color: '#ef4444',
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
  btnDisabled: {
    opacity: 0.5,
  },
});

export default PortfolioScreen;
