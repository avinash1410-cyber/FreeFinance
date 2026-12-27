import React, { useState, useRef, useEffect, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  Modal,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import api from '../config/api';
import { AuthContext } from '../context/AuthContext';

const GROQ_STORAGE_KEY = 'freefinance_groq_api_key';

const maskLocalKey = (key) => {
  if (!key) return '';
  const trimmed = key.trim();
  if (trimmed.length <= 8) return '****';
  return `${trimmed.slice(0, 4)}...${trimmed.slice(-4)}`;
};

const INITIAL_MESSAGES = [
  {
    id: '1',
    isUser: false,
    text: '### 👋 FreeFinance Screener & AI Copilot\n\nI can analyze **Quarterly P&L Statements, OPM %, ROCE, Debt/Borrowings**, perform **Sector Peer Comparisons**, inspect **Annual Report MD&A**, and query your **Personal Portfolio & Watchlists**.\n\nTap a quick chip below or ask anything!',
    sources: ['Screener Financial Database', 'Live Market Feed'],
  },
];

const PROMPT_CHIPS = [
  { label: '📊 ICICI P&L & OPM', query: 'Show quarterly sales and OPM of ICICI Bank' },
  { label: '🏢 Banking Sector Peers', query: 'Show peer comparison for banking stocks' },
  { label: '📑 Tata Motors Demerger', query: 'What are Tata Motors demerger plans in the annual report?' },
  { label: '💼 My Portfolio Value', query: 'What is my current portfolio valuation?' },
  { label: '📋 My Watchlist', query: 'What stocks are in my watchlist?' },
  { label: '🤝 Best Trader', query: 'Who is my best performing hired trader?' },
  { label: '🏆 Best Client', query: 'Who is my best client by profit?' },
];

const RAGCopilotScreen = ({ route }) => {
  const initialQuery = route?.params?.initialQuery;
  const { user } = useContext(AuthContext);

  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [groqKeyInput, setGroqKeyInput] = useState('');
  const [showKeyText, setShowKeyText] = useState(false);
  const [hasGroqKey, setHasGroqKey] = useState(false);
  const [groqKeyHint, setGroqKeyHint] = useState('');
  const [keyBusy, setKeyBusy] = useState(false);
  const flatListRef = useRef(null);

  const loadGroqStatus = async () => {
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
      } catch (e) {
        console.warn('Could not load RAG Groq settings:', e);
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
    loadGroqStatus();
  }, [user]);

  const handleSaveGroqKey = async () => {
    const trimmed = groqKeyInput.trim();
    if (!trimmed.startsWith('gsk_') || trimmed.length < 20) {
      Alert.alert('Invalid Key', "Groq API keys must start with 'gsk_' and be valid.");
      return;
    }
    setKeyBusy(true);
    try {
      if (user) {
        const res = await api.post('/rag/settings/', { groq_api_key: trimmed });
        setHasGroqKey(true);
        setGroqKeyHint(res.data?.groq_key_hint || maskLocalKey(trimmed));
        setGroqKeyInput('');
        setShowKeyModal(false);
        Alert.alert('Groq Key Saved', 'Your key is encrypted and linked to your account.');
      } else {
        await AsyncStorage.setItem(GROQ_STORAGE_KEY, trimmed);
        setHasGroqKey(true);
        setGroqKeyHint(maskLocalKey(trimmed));
        setGroqKeyInput('');
        setShowKeyModal(false);
        Alert.alert('Groq Key Saved', 'Saved on this device for guest mode.');
      }
    } catch (err) {
      Alert.alert('Save Failed', err.response?.data?.error || 'Could not save Groq API key.');
    } finally {
      setKeyBusy(false);
    }
  };

  const handleRemoveGroqKey = async () => {
    setKeyBusy(true);
    try {
      if (user) {
        await api.delete('/rag/settings/');
      } else {
        await AsyncStorage.removeItem(GROQ_STORAGE_KEY);
      }
      setHasGroqKey(false);
      setGroqKeyHint('');
      setGroqKeyInput('');
      setShowKeyModal(false);
      Alert.alert('Removed', 'Your Groq API key has been removed.');
    } catch (err) {
      Alert.alert('Error', 'Could not remove Groq API key.');
    } finally {
      setKeyBusy(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      handleSend(initialQuery);
    }
  }, [initialQuery]);

  const handleSend = async (queryText) => {
    const q = (queryText || input).trim();
    if (!q || loading) return;

    const userMsg = {
      id: String(Date.now()),
      isUser: true,
      text: q,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/rag/chat/', { query: q });
      const botMsg = {
        id: String(Date.now() + 1),
        isUser: false,
        text: res.data?.response || 'No response generated.',
        sources: res.data?.sources || [],
        llmUsed: Boolean(res.data?.llm_used),
        keySource: res.data?.key_source || 'none',
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      const errorMsg = {
        id: String(Date.now() + 1),
        isUser: false,
        text: '❌ Network error: Could not reach the financial copilot. Please verify your connection.',
        sources: ['Connection Error'],
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const renderMessage = ({ item }) => {
    return (
      <View style={[styles.msgContainer, item.isUser ? styles.msgRight : styles.msgLeft]}>
        {!item.isUser && (
          <View style={styles.botHeaderRow}>
            <View style={styles.botAvatar}>
              <Ionicons name="sparkles" size={12} color="#38bdf8" />
            </View>
            <Text style={styles.botTitle}>Screener Financial AI</Text>
            {item.llmUsed && (
              <View style={styles.llmBadge}>
                <Text style={styles.llmBadgeText}>
                  ⚡ Groq{item.keySource === 'user' || item.keySource === 'request' ? ' • Your Key' : ''}
                </Text>
              </View>
            )}
          </View>
        )}

        <View style={[styles.bubble, item.isUser ? styles.bubbleUser : styles.bubbleBot]}>
          <Text style={[styles.msgText, item.isUser ? styles.msgTextUser : styles.msgTextBot]}>
            {item.text}
          </Text>

          {item.sources && item.sources.length > 0 && !item.isUser && (
            <View style={styles.sourcesRow}>
              <Text style={styles.sourcesLabel}>Sources:</Text>
              {item.sources.map((src, idx) => (
                <View key={idx} style={styles.sourcePill}>
                  <Text style={styles.sourceText}>{src}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <View style={styles.headerTitleRow}>
              <Ionicons name="sparkles" size={20} color="#38bdf8" />
              <Text style={styles.headerTitle}>FreeFinance AI Copilot</Text>
            </View>
            <Text style={styles.headerSub}>
              {user ? `@${user.username}` : 'Guest Mode'}
              {hasGroqKey ? ` • Groq Key (${groqKeyHint})` : ' • Tap key icon to add Groq API key'}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.keyHeaderBtn, hasGroqKey && styles.keyHeaderBtnActive]}
            onPress={() => {
              loadGroqStatus();
              setShowKeyModal(true);
            }}
          >
            <Ionicons
              name="key-outline"
              size={18}
              color={hasGroqKey ? '#10b981' : '#94a3b8'}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Groq API Key Modal */}
      <Modal
        visible={showKeyModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowKeyModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Your Groq API Key</Text>
              <TouchableOpacity onPress={() => setShowKeyModal(false)}>
                <Ionicons name="close" size={22} color="#94a3b8" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSub}>
              {user
                ? 'Encrypted and stored per user in PostgreSQL. Used for AI synthesis and Text-to-SQL.'
                : 'Stored on this device for guest mode. Sign in to sync encrypted with your account.'}
            </Text>
            {hasGroqKey && (
              <View style={styles.activeKeyBanner}>
                <Ionicons name="checkmark-circle" size={16} color="#10b981" />
                <Text style={styles.activeKeyText}>Active key: {groqKeyHint}</Text>
              </View>
            )}
            <View style={styles.keyInputRow}>
              <TextInput
                style={styles.keyInput}
                placeholder={hasGroqKey ? 'Enter new gsk_... key to replace' : 'Enter gsk_... key'}
                placeholderTextColor="#64748b"
                autoCapitalize="none"
                autoCorrect={false}
                secureTextEntry={!showKeyText}
                value={groqKeyInput}
                onChangeText={setGroqKeyInput}
              />
              <TouchableOpacity
                style={styles.eyeBtn}
                onPress={() => setShowKeyText((p) => !p)}
              >
                <Ionicons
                  name={showKeyText ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color="#94a3b8"
                />
              </TouchableOpacity>
            </View>
            <View style={styles.modalActions}>
              {hasGroqKey && (
                <TouchableOpacity
                  style={styles.removeKeyBtn}
                  onPress={handleRemoveGroqKey}
                  disabled={keyBusy}
                >
                  <Text style={styles.removeKeyText}>Remove</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.saveKeyBtn, (keyBusy || !groqKeyInput.trim()) && styles.sendBtnDisabled]}
                onPress={handleSaveGroqKey}
                disabled={keyBusy || !groqKeyInput.trim()}
              >
                <Text style={styles.saveKeyText}>{keyBusy ? 'Saving...' : 'Save Key'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {/* Messages List */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.messagesList}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        />

        {/* Suggestion Chips */}
        <View style={styles.chipsContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {PROMPT_CHIPS.map((chip, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.chip}
                onPress={() => handleSend(chip.query)}
              >
                <Text style={styles.chipText}>{chip.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Input Bar */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.textInput}
            placeholder="Ask anything (e.g. 'Analyze Reliance', 'Who is best client?')..."
            placeholderTextColor="#64748b"
            value={input}
            onChangeText={setInput}
            onSubmitEditing={() => handleSend()}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
            disabled={!input.trim() || loading}
            onPress={() => handleSend()}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Ionicons name="send" size={16} color="#ffffff" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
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
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#f8fafc',
  },
  headerSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  messagesList: {
    padding: 16,
    paddingBottom: 20,
  },
  msgContainer: {
    marginBottom: 14,
    maxWidth: '88%',
  },
  msgLeft: {
    alignSelf: 'flex-start',
  },
  msgRight: {
    alignSelf: 'flex-end',
  },
  botHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  botAvatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  botTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#38bdf8',
  },
  bubble: {
    borderRadius: 16,
    padding: 14,
  },
  bubbleUser: {
    backgroundColor: '#0284c7',
    borderBottomRightRadius: 4,
  },
  bubbleBot: {
    backgroundColor: '#1e293b',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  msgText: {
    fontSize: 13,
    lineHeight: 19,
  },
  msgTextUser: {
    color: '#ffffff',
    fontWeight: '600',
  },
  msgTextBot: {
    color: '#f1f5f9',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  sourcesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  sourcesLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94a3b8',
  },
  sourcePill: {
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
  },
  sourceText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#38bdf8',
  },
  chipsContainer: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
  },
  chip: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  chipText: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '600',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#0f172a',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    gap: 10,
  },
  textInput: {
    flex: 1,
    backgroundColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
    color: '#f8fafc',
    fontSize: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  keyHeaderBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  keyHeaderBtnActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  llmBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  llmBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#10b981',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#f8fafc',
  },
  modalSub: {
    fontSize: 12,
    color: '#94a3b8',
    lineHeight: 18,
    marginBottom: 14,
  },
  activeKeyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 12,
  },
  activeKeyText: {
    fontSize: 12,
    color: '#10b981',
    fontWeight: '600',
  },
  keyInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 10,
    marginBottom: 16,
  },
  keyInput: {
    flex: 1,
    height: 44,
    color: '#f8fafc',
    fontSize: 13,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  eyeBtn: {
    padding: 6,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  saveKeyBtn: {
    backgroundColor: '#10b981',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  saveKeyText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  removeKeyBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  removeKeyText: {
    color: '#f87171',
    fontSize: 13,
    fontWeight: '700',
  },
});

export default RAGCopilotScreen;
