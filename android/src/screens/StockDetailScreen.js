import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TextInput,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../config/api';
import { AuthContext } from '../context/AuthContext';

const StockDetailScreen = ({ route, navigation }) => {
  const { stock } = route.params;
  const { user, customer, fetchCustomerProfile } = useContext(AuthContext);

  const [financials, setFinancials] = useState(null);
  const [loading, setLoading] = useState(true);
  const [buyQuantity, setBuyQuantity] = useState('1');
  const [submittingOrder, setSubmittingOrder] = useState(false);

  useEffect(() => {
    const fetchScreenerData = async () => {
      try {
        // Query Screener structured data via RAG engine
        const res = await api.post('/rag/chat/', {
          query: `Financial results of ${stock.name} for the last 4 quarters`,
        });
        if (res.data?.response) {
          setFinancials(res.data.response);
        }
      } catch (err) {
        console.warn('Error fetching financial statement:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchScreenerData();
  }, [stock.name]);

  const handleBuyStock = async () => {
    if (!user) {
      Alert.alert('Sign In Required', 'Please log in to execute stock trades.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log In', onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }

    const qty = parseInt(buyQuantity, 10);
    if (!qty || qty <= 0) {
      Alert.alert('Invalid Quantity', 'Please enter at least 1 share.');
      return;
    }

    const totalCost = qty * Number(stock.price);
    const walletBalance = Number(customer?.balance || 0);

    if (walletBalance < totalCost) {
      Alert.alert(
        'Insufficient Balance',
        `Required: ₹${totalCost.toLocaleString()}, Wallet: ₹${walletBalance.toLocaleString()}. Please deposit funds first.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Go to Wallet', onPress: () => navigation.navigate('Portfolio') },
        ]
      );
      return;
    }

    setSubmittingOrder(true);
    try {
      const res = await api.post('/account/buy_stock/', {
        stock_id: stock.id,
        quantity: qty,
      });
      Alert.alert('Trade Executed', res.data?.response || `Successfully bought ${qty} shares of ${stock.name}!`);
      await fetchCustomerProfile();
      setBuyQuantity('1');
    } catch (err) {
      const msg = err.response?.data?.response || 'Could not complete buy order.';
      Alert.alert('Order Failed', msg);
    } finally {
      setSubmittingOrder(false);
    }
  };

  const pChange = stock.p_change !== undefined ? Number(stock.p_change) : 0;
  const isUp = pChange >= 0;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color="#f8fafc" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {stock.name}
        </Text>
        <TouchableOpacity
          style={styles.copilotHeaderBtn}
          onPress={() =>
            navigation.navigate('Copilot', {
              initialQuery: `Give me a full fundamental breakdown of ${stock.name}`,
            })
          }
        >
          <Ionicons name="sparkles" size={18} color="#38bdf8" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Price Hero */}
        <View style={styles.heroCard}>
          <Text style={styles.heroStockName}>{stock.name}</Text>
          <View style={styles.priceRow}>
            <Text style={styles.heroPrice}>₹{Number(stock.price).toLocaleString()}</Text>
            <View style={[styles.badge, isUp ? styles.badgeUp : styles.badgeDown]}>
              <Ionicons
                name={isUp ? 'trending-up' : 'trending-down'}
                size={14}
                color={isUp ? '#10b981' : '#ef4444'}
              />
              <Text style={[styles.badgeText, isUp ? styles.textUp : styles.textDown]}>
                {isUp ? '+' : ''}
                {pChange.toFixed(2)}%
              </Text>
            </View>
          </View>
          <Text style={styles.marketCapSub}>Market Capitalization: {stock.market_cap || 'N/A'}</Text>
        </View>

        {/* Quick Buy Order Widget */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            <Ionicons name="flash-outline" size={16} color="#10b981" /> Execute Spot Buy
          </Text>
          <Text style={styles.cardSub}>
            Available Wallet: ₹{Number(customer?.balance || 0).toLocaleString()}
          </Text>

          <View style={styles.orderRow}>
            <View style={styles.inputCol}>
              <Text style={styles.inputLabel}>Quantity (Shares)</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={buyQuantity}
                onChangeText={setBuyQuantity}
              />
            </View>

            <View style={styles.inputCol}>
              <Text style={styles.inputLabel}>Est. Total Value</Text>
              <Text style={styles.estCostText}>
                ₹{((parseInt(buyQuantity, 10) || 0) * Number(stock.price)).toLocaleString()}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.buyBtn, submittingOrder && styles.btnDisabled]}
            disabled={submittingOrder}
            onPress={handleBuyStock}
          >
            {submittingOrder ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.buyBtnText}>Confirm Buy Order</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Screener.in Structured P&L Section */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.cardTitle}>
              <Ionicons name="bar-chart-outline" size={16} color="#38bdf8" /> Screener.in Statements
            </Text>
            <View style={styles.verifiedTag}>
              <Text style={styles.verifiedTagText}>Audited XBRL</Text>
            </View>
          </View>

          <Text style={styles.cardSub}>
            Deterministic quarterly financial figures extracted directly from regulatory BSE/NSE filings.
          </Text>

          {loading ? (
            <View style={styles.innerLoading}>
              <ActivityIndicator size="small" color="#0284c7" />
              <Text style={styles.innerLoadingText}>Loading P&L Statements...</Text>
            </View>
          ) : financials ? (
            <View style={styles.financialsBox}>
              <Text style={styles.financialsText}>{financials}</Text>
            </View>
          ) : (
            <Text style={styles.emptyFinancialsText}>
              Financial statement data is currently syncing.
            </Text>
          )}
        </View>

        {/* AI Copilot Deep Dive Prompt */}
        <TouchableOpacity
          style={styles.aiActionCard}
          onPress={() =>
            navigation.navigate('Copilot', {
              initialQuery: `What are ${stock.name} capex plans and risks mentioned in the annual report?`,
            })
          }
        >
          <View style={styles.aiIconWrapper}>
            <Ionicons name="sparkles" size={24} color="#38bdf8" />
          </View>
          <View style={styles.aiTextWrapper}>
            <Text style={styles.aiTitle}>Annual Report Qualitative Analysis</Text>
            <Text style={styles.aiSub}>
              Search MD&A, capex plans, segment expansion & risks with page citations.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#64748b" />
        </TouchableOpacity>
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
  heroCard: {
    backgroundColor: '#1e293b',
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  heroStockName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#94a3b8',
    marginBottom: 8,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 6,
  },
  heroPrice: {
    fontSize: 32,
    fontWeight: '800',
    color: '#f8fafc',
    letterSpacing: -1,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeUp: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  badgeDown: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  textUp: {
    color: '#10b981',
  },
  textDown: {
    color: '#ef4444',
  },
  marketCapSub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
  },
  card: {
    backgroundColor: '#1e293b',
    padding: 18,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#f8fafc',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardSub: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 14,
    lineHeight: 16,
  },
  verifiedTag: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  verifiedTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#10b981',
  },
  orderRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  inputCol: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: '#0f172a',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    color: '#f8fafc',
    paddingHorizontal: 12,
    height: 44,
    fontSize: 15,
    fontWeight: '700',
  },
  estCostText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#38bdf8',
    height: 44,
    textAlignVertical: 'center',
    paddingTop: 10,
  },
  buyBtn: {
    backgroundColor: '#10b981',
    borderRadius: 12,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: {
    opacity: 0.5,
  },
  buyBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  financialsBox: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  financialsText: {
    color: '#cbd5e1',
    fontSize: 12,
    lineHeight: 18,
    fontFamily: 'monospace',
  },
  emptyFinancialsText: {
    color: '#64748b',
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 12,
  },
  innerLoading: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  innerLoadingText: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 8,
  },
  aiActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
  },
  aiIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  aiTextWrapper: {
    flex: 1,
    marginRight: 8,
  },
  aiTitle: {
    color: '#f8fafc',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  aiSub: {
    color: '#94a3b8',
    fontSize: 11,
    lineHeight: 15,
  },
});

export default StockDetailScreen;
