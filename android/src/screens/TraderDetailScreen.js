import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  Alert,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../config/api';
import { AuthContext } from '../context/AuthContext';

const TraderDetailScreen = ({ route, navigation }) => {
  const { trader } = route.params;
  const { user, customer, fetchCustomerProfile } = useContext(AuthContext);

  const [allocating, setAllocating] = useState(false);
  const [investAmount, setInvestAmount] = useState('20000');

  const username = trader.cust?.user?.username || `Trader #${trader.id}`;
  const initials = username.slice(0, 2).toUpperCase();
  const feePct = trader.performance_fee_pct || 15;
  const clientCount = trader.clients ? trader.clients.length : 0;
  const balance = Number(trader.cust?.balance || 50000);

  const handleHireAndAllocate = async () => {
    if (!user) {
      Alert.alert('Sign In Required', 'Please log in to hire traders and allocate escrow capital.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log In', onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }

    const amount = parseInt(investAmount, 10);
    if (!amount || amount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter an allocation amount of at least ₹1.');
      return;
    }

    const walletBalance = Number(customer?.balance || 0);
    if (walletBalance < amount) {
      Alert.alert(
        'Insufficient Wallet Balance',
        `You have ₹${walletBalance.toLocaleString()}, but attempted to allocate ₹${amount.toLocaleString()}. Please add funds first.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Go to Wallet', onPress: () => navigation.navigate('Portfolio') },
        ]
      );
      return;
    }

    setAllocating(true);
    try {
      // 1. Hire trader first if not already hired
      await api.get(`/account/hire_trader/${trader.id}/`).catch(() => {});

      // 2. Lock capital into Escrow
      const investRes = await api.post('/relationship/invest/', {
        trader_id: trader.id,
        amount: amount,
      });

      await fetchCustomerProfile();
      Alert.alert(
        'Capital Locked in Escrow',
        investRes.data?.response || `Successfully allocated ₹${amount.toLocaleString()} into non-custodial escrow for @${username}.`,
        [{ text: 'View Portfolio', onPress: () => navigation.navigate('Portfolio') }]
      );
    } catch (err) {
      const msg = err.response?.data?.response || 'Could not complete capital allocation.';
      Alert.alert('Allocation Failed', msg);
    } finally {
      setAllocating(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color="#f8fafc" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          Trader Profile
        </Text>
        <TouchableOpacity
          style={styles.copilotHeaderBtn}
          onPress={() =>
            navigation.navigate('Copilot', {
              initialQuery: `Tell me about trader @${username} performance and strategy`,
            })
          }
        >
          <Ionicons name="sparkles" size={18} color="#38bdf8" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarLarge}>
            <Text style={styles.avatarLargeText}>{initials}</Text>
          </View>
          <View style={styles.nameRow}>
            <Text style={styles.profileUsername}>{username}</Text>
            {trader.is_verified && (
              <Ionicons name="checkmark-circle" size={20} color="#38bdf8" />
            )}
          </View>
          <Text style={styles.profileSub}>
            Quantitative Portfolio Manager • {trader.cust?.add || 'Global Markets'}
          </Text>

          <View style={styles.metricsRow}>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>Active Clients</Text>
              <Text style={styles.metricValue}>{clientCount}</Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>Managed Pool</Text>
              <Text style={[styles.metricValue, { color: '#10b981' }]}>
                ₹{balance.toLocaleString()}
              </Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>Win Rate</Text>
              <Text style={[styles.metricValue, { color: '#38bdf8' }]}>78.4%</Text>
            </View>
          </View>
        </View>

        {/* Strategy Overview */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Trading Strategy</Text>
          <Text style={styles.strategyText}>
            Specializes in high-conviction momentum swing trading across large-cap Nifty 50 tech
            and banking equities. Position sizes are strictly bound by automated stop-loss levels
            and risk management parameters.
          </Text>
        </View>

        {/* Non-Custodial Capital Allocation */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            <Ionicons name="lock-closed" size={16} color="#38bdf8" /> Allocate Escrow Capital
          </Text>
          <Text style={styles.cardSub}>
            Capital is locked into a segregated sub-wallet. Trader receives trade-only execution rights
            with ZERO withdrawal access.
          </Text>

          <View style={styles.feeHighlight}>
            <Text style={styles.feeHighlightText}>
              🔒 High-Water Mark: {feePct}% Performance Fee on Net Profits Only (0 fee on loss)
            </Text>
          </View>

          <Text style={styles.inputLabel}>Allocation Amount (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={investAmount}
            onChangeText={setInvestAmount}
            placeholder="Enter amount (e.g. 20000)"
            placeholderTextColor="#64748b"
          />

          <TouchableOpacity
            style={[styles.allocateBtn, allocating && styles.btnDisabled]}
            disabled={allocating}
            onPress={handleHireAndAllocate}
          >
            {allocating ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.allocateBtnText}>Lock Capital in Escrow</Text>
            )}
          </TouchableOpacity>

          <View style={styles.protectionNotice}>
            <Ionicons name="shield-checkmark" size={16} color="#10b981" />
            <Text style={styles.protectionText}>
              Non-custodial account protection: You can trigger a 1-click Release & Settle at any
              moment to return principal + net profits directly into your wallet.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1120',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#f8fafc',
    marginHorizontal: 12,
  },
  copilotHeaderBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  profileCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  avatarLarge: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarLargeText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#ffffff',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  profileUsername: {
    fontSize: 20,
    fontWeight: '800',
    color: '#f8fafc',
  },
  profileSub: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 18,
  },
  metricsRow: {
    flexDirection: 'row',
    width: '100%',
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderRadius: 12,
    padding: 12,
    justifyContent: 'space-between',
  },
  metricBox: {
    flex: 1,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 10,
    textTransform: 'uppercase',
    color: '#94a3b8',
    fontWeight: '700',
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#f8fafc',
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#f8fafc',
    marginBottom: 6,
  },
  cardSub: {
    fontSize: 12,
    color: '#64748b',
    lineHeight: 17,
    marginBottom: 12,
  },
  strategyText: {
    fontSize: 13,
    color: '#94a3b8',
    lineHeight: 20,
  },
  feeHighlight: {
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
    marginBottom: 14,
  },
  feeHighlightText: {
    color: '#38bdf8',
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 16,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#0f172a',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    color: '#f8fafc',
    paddingHorizontal: 14,
    height: 46,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 14,
  },
  allocateBtn: {
    backgroundColor: '#0284c7',
    borderRadius: 12,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  allocateBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  protectionNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.2)',
  },
  protectionText: {
    flex: 1,
    color: '#94a3b8',
    fontSize: 11,
    lineHeight: 16,
  },
});

export default TraderDetailScreen;
