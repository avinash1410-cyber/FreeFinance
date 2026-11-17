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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../config/api';
import { AuthContext } from '../context/AuthContext';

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
  const flatListRef = useRef(null);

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
        <View style={styles.headerTitleRow}>
          <Ionicons name="sparkles" size={20} color="#38bdf8" />
          <Text style={styles.headerTitle}>FreeFinance AI Copilot</Text>
        </View>
        <Text style={styles.headerSub}>
          {user ? `Logged in as @${user.username}` : 'Guest Mode • Sign in for private portfolio'}
        </Text>
      </View>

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
});

export default RAGCopilotScreen;
