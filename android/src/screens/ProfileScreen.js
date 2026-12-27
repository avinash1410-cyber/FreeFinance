import React, { useState, useContext, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  SafeAreaView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { AuthContext } from '../context/AuthContext';
import api, { getApiBaseUrl, setApiBaseUrl } from '../config/api';

const GROQ_STORAGE_KEY = 'freefinance_groq_api_key';

const maskLocalKey = (key) => {
  if (!key) return '';
  const trimmed = key.trim();
  if (trimmed.length <= 8) return '****';
  return `${trimmed.slice(0, 4)}...${trimmed.slice(-4)}`;
};

const ProfileScreen = ({ navigation }) => {
  const { user, customer, logout } = useContext(AuthContext);

  const [apiUrl, setApiUrl] = useState(getApiBaseUrl());
  const [dossierSnippet, setDossierSnippet] = useState(null);
  const [groqKeyInput, setGroqKeyInput] = useState('');
  const [showGroqKey, setShowGroqKey] = useState(false);
  const [hasGroqKey, setHasGroqKey] = useState(false);
  const [groqKeyHint, setGroqKeyHint] = useState('');
  const [savingGroqKey, setSavingGroqKey] = useState(false);

  const loadGroqSettings = async () => {
    if (user) {
      try {
        const res = await api.get('/rag/settings/');
        if (res.data?.has_groq_api_key) {
          setHasGroqKey(true);
          setGroqKeyHint(res.data.groq_key_hint || '');
        } else {
          setHasGroqKey(false);
          setGroqKeyHint('');
        }
        return;
      } catch (err) {
        console.warn('Could not load Groq key status:', err);
      }
    }
    const saved = await AsyncStorage.getItem(GROQ_STORAGE_KEY);
    if (saved) {
      setHasGroqKey(true);
      setGroqKeyHint(maskLocalKey(saved));
    } else {
      setHasGroqKey(false);
      setGroqKeyHint('');
    }
  };

  useEffect(() => {
    loadGroqSettings();
    if (user) {
      api
        .get('/account/dossier/')
        .then((res) => {
          if (res.data?.dossier) {
            setDossierSnippet(JSON.stringify(res.data.dossier, null, 2));
          }
        })
        .catch(() => {});
    }
  }, [user]);

  const handleSaveGroqKey = async () => {
    const trimmed = groqKeyInput.trim();
    if (!trimmed.startsWith('gsk_') || trimmed.length < 20) {
      Alert.alert('Invalid Key', "Groq API keys must start with 'gsk_' and be valid.");
      return;
    }
    setSavingGroqKey(true);
    try {
      if (user) {
        const res = await api.post('/rag/settings/', { groq_api_key: trimmed });
        setHasGroqKey(true);
        setGroqKeyHint(res.data?.groq_key_hint || maskLocalKey(trimmed));
        setGroqKeyInput('');
        Alert.alert('Groq Key Saved', 'Encrypted and saved to your account.');
      } else {
        await AsyncStorage.setItem(GROQ_STORAGE_KEY, trimmed);
        setHasGroqKey(true);
        setGroqKeyHint(maskLocalKey(trimmed));
        setGroqKeyInput('');
        Alert.alert('Groq Key Saved', 'Saved locally on this device for guest mode.');
      }
    } catch (err) {
      Alert.alert('Save Failed', err.response?.data?.error || 'Could not save Groq API key.');
    } finally {
      setSavingGroqKey(false);
    }
  };

  const handleRemoveGroqKey = async () => {
    setSavingGroqKey(true);
    try {
      if (user) {
        await api.delete('/rag/settings/');
      } else {
        await AsyncStorage.removeItem(GROQ_STORAGE_KEY);
      }
      setHasGroqKey(false);
      setGroqKeyHint('');
      setGroqKeyInput('');
      Alert.alert('Removed', 'Groq API key removed.');
    } catch (err) {
      Alert.alert('Error', 'Could not remove Groq API key.');
    } finally {
      setSavingGroqKey(false);
    }
  };

  const handleSaveApiUrl = async () => {
    if (!apiUrl.trim()) return;
    await setApiBaseUrl(apiUrl.trim());
    Alert.alert('API Host Updated', `Backend base URL set to: ${apiUrl.trim()}`);
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Account & Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* User Card */}
        {user ? (
          <View style={styles.profileHero}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{user.username.slice(0, 2).toUpperCase()}</Text>
            </View>
            <Text style={styles.username}>@{user.username}</Text>
            <Text style={styles.email}>{customer?.user?.email || 'Verified Investor'}</Text>

            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Liquid Wallet</Text>
                <Text style={styles.statVal}>₹{Number(customer?.balance || 0).toLocaleString()}</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Broker Sync</Text>
                <Text style={[styles.statVal, { color: '#10b981' }]}>Upstox Active</Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.guestCard}>
            <Text style={styles.guestTitle}>Guest Mode</Text>
            <Text style={styles.guestSub}>Sign in to save watchlists, trade stocks, and hire traders.</Text>
            <TouchableOpacity style={styles.guestLoginBtn} onPress={() => navigation.navigate('Login')}>
              <Text style={styles.guestLoginText}>Sign In / Register</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Backend Host Configuration (Critical for Android Emulator & Physical Devices) */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            <Ionicons name="server-outline" size={16} color="#38bdf8" /> Backend Connection Host
          </Text>
          <Text style={styles.cardSub}>
            Configure host IP for Android emulator (10.0.2.2:8000), local Wi-Fi, or remote deployment.
          </Text>

          <View style={styles.hostInputRow}>
            <TextInput
              style={styles.hostInput}
              value={apiUrl}
              onChangeText={setApiUrl}
              autoCapitalize="none"
              placeholder="e.g. http://10.0.2.2:8000"
              placeholderTextColor="#64748b"
            />
            <TouchableOpacity style={styles.saveHostBtn} onPress={handleSaveApiUrl}>
              <Text style={styles.saveHostText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Per-User Groq API Key for RAG Copilot */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            <Ionicons name="key-outline" size={16} color={hasGroqKey ? '#10b981' : '#38bdf8'} /> Groq API Key (AI Copilot)
          </Text>
          <Text style={styles.cardSub}>
            {user
              ? 'Stored encrypted per user on the backend and used automatically by the RAG Copilot.'
              : 'Stored on this device for guest mode. Sign in to sync encrypted with your account.'}
          </Text>
          {hasGroqKey && (
            <View style={styles.activeKeyRow}>
              <Text style={styles.activeKeyBadge}>Active: {groqKeyHint}</Text>
              <TouchableOpacity onPress={handleRemoveGroqKey} disabled={savingGroqKey}>
                <Text style={styles.removeKeyLink}>Remove</Text>
              </TouchableOpacity>
            </View>
          )}
          <View style={styles.hostInputRow}>
            <View style={styles.secretInputWrap}>
              <TextInput
                style={styles.secretInput}
                value={groqKeyInput}
                onChangeText={setGroqKeyInput}
                autoCapitalize="none"
                autoCorrect={false}
                secureTextEntry={!showGroqKey}
                placeholder={hasGroqKey ? 'Replace gsk_... key' : 'Enter gsk_... key'}
                placeholderTextColor="#64748b"
              />
              <TouchableOpacity onPress={() => setShowGroqKey((p) => !p)} style={{ paddingHorizontal: 8 }}>
                <Ionicons
                  name={showGroqKey ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color="#94a3b8"
                />
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[styles.saveHostBtn, { backgroundColor: '#10b981' }, savingGroqKey && { opacity: 0.5 }]}
              onPress={handleSaveGroqKey}
              disabled={savingGroqKey}
            >
              <Text style={styles.saveHostText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* PostgreSQL JSONB Dossier Document Preview */}
        {dossierSnippet && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              <Ionicons name="document-text-outline" size={16} color="#10b981" /> Persistent NoSQL Dossier (JSONB)
            </Text>
            <Text style={styles.cardSub}>
              Live binary JSONB document synchronized in PostgreSQL 15 for fast AI copilot retrieval.
            </Text>
            <View style={styles.codeBox}>
              <Text style={styles.codeText} numberOfLines={12}>
                {dossierSnippet}
              </Text>
            </View>
          </View>
        )}

        {/* Security & Regulated Custody Info */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            <Ionicons name="shield-checkmark-outline" size={16} color="#38bdf8" /> Non-Custodial Architecture
          </Text>
          <Text style={styles.cardSub}>
            • FreeFinance holds client funds in segregated escrow sub-wallets.{'\n'}
            • Traders execute spot orders with zero withdrawal permissions.{'\n'}
            • Performance fees are computed on High-Water Mark net profit upon settlement.
          </Text>
        </View>

        {user && (
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={18} color="#ef4444" />
            <Text style={styles.logoutText}>Sign Out of FreeFinance</Text>
          </TouchableOpacity>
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
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  profileHero: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
  },
  username: {
    fontSize: 18,
    fontWeight: '800',
    color: '#f8fafc',
    marginBottom: 2,
  },
  email: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    width: '100%',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 12,
    justifyContent: 'space-between',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 10,
    textTransform: 'uppercase',
    color: '#94a3b8',
    fontWeight: '700',
    marginBottom: 2,
  },
  statVal: {
    fontSize: 14,
    fontWeight: '800',
    color: '#f8fafc',
  },
  guestCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  guestTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#f8fafc',
    marginBottom: 4,
  },
  guestSub: {
    fontSize: 12,
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 14,
  },
  guestLoginBtn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  guestLoginText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#f8fafc',
    marginBottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardSub: {
    fontSize: 12,
    color: '#94a3b8',
    lineHeight: 18,
    marginBottom: 10,
  },
  hostInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  hostInput: {
    flex: 1,
    backgroundColor: '#0f172a',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    color: '#f8fafc',
    paddingHorizontal: 12,
    height: 42,
    fontSize: 13,
  },
  saveHostBtn: {
    backgroundColor: '#0284c7',
    borderRadius: 10,
    paddingHorizontal: 16,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveHostText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  activeKeyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 10,
  },
  activeKeyBadge: {
    color: '#10b981',
    fontSize: 12,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  removeKeyLink: {
    color: '#f87171',
    fontSize: 12,
    fontWeight: '700',
  },
  secretInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    height: 42,
    paddingLeft: 12,
  },
  secretInput: {
    flex: 1,
    color: '#f8fafc',
    fontSize: 13,
    fontFamily: 'monospace',
  },
  codeBox: {
    backgroundColor: '#0f172a',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  codeText: {
    color: '#38bdf8',
    fontSize: 10,
    fontFamily: 'monospace',
    lineHeight: 14,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 12,
    height: 46,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
    marginTop: 6,
  },
  logoutText: {
    color: '#ef4444',
    fontSize: 14,
    fontWeight: '700',
  },
});

export default ProfileScreen;
