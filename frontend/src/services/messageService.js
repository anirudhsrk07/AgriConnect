import { isLiveMode } from '../config/env';
import { apiClient } from './apiClient';
import { readDemoDb, writeDemoDb } from './store';

export const messageService = {
  async fetchThreads(user) {
    if (!isLiveMode) {
      return this.getThreads(user);
    }
    if (!user) return [];
    const { data: relevant } = await apiClient.get('/messages');
    const threadMap = new Map();
    for (const msg of relevant || []) {
      const key = msg.threadId || `${msg.farmerId}__${msg.buyerId}`;
      if (!threadMap.has(key)) {
        threadMap.set(key, {
          threadKey: key,
          farmerId: msg.farmerId,
          farmerName: msg.farmerName,
          farmName: msg.farmName,
          buyerId: msg.buyerId,
          buyerName: msg.buyerName,
          productId: msg.productId,
          productName: msg.productName,
          messages: [],
          lastMessage: msg,
        });
      }
      const t = threadMap.get(key);
      t.messages.push(msg);
      t.lastMessage = msg;
    }
    return Array.from(threadMap.values()).sort(
      (a, b) => new Date(b.lastMessage.timestamp) - new Date(a.lastMessage.timestamp),
    );
  },

  async sendMessageAsync(payload) {
    if (!isLiveMode) {
      return this.sendMessage(payload);
    }
    const { data } = await apiClient.post('/messages', {
      recipientId: payload.recipientId || undefined,
      farmerId: payload.farmerId || undefined,
      buyerId: payload.buyerId || undefined,
      productId: payload.productId || undefined,
      text: payload.text,
    });
    return data;
  },

  getMessagesForUser(user) {
    const db = readDemoDb();
    if (!user) return [];
    if (user.role === 'farmer') {
      return db.messages.filter((m) => m.farmerId === (user.farmerId || 'farmer-1'));
    }
    if (user.role === 'admin') {
      return db.messages;
    }
    return db.messages.filter((m) => m.buyerId === user.id || m.buyerId === 'user-customer-1');
  },

  getThreads(user) {
    const msgs = this.getMessagesForUser(user);
    const map = new Map();
    for (const m of msgs) {
      const key = `${m.farmerId}__${m.buyerId}`;
      if (!map.has(key)) {
        map.set(key, {
          threadKey: key,
          farmerId: m.farmerId,
          farmerName: m.farmerName,
          farmName: m.farmName,
          buyerId: m.buyerId,
          buyerName: m.buyerName,
          productId: m.productId,
          productName: m.productName,
          messages: [],
        });
      }
      map.get(key).messages.push(m);
    }
    return Array.from(map.values()).map((t) => ({
      ...t,
      messages: t.messages.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp)),
      lastMessage: t.messages[t.messages.length - 1],
    }));
  },

  sendMessage({ farmerId, farmerName, farmName, buyerId, buyerName, productId, productName, senderRole, senderName, text }) {
    if (!text || !text.trim()) {
      throw new Error('Message text cannot be empty.');
    }
    const db = readDemoDb();
    const farmer = db.farmers.find((f) => f.id === farmerId);
    const msg = {
      id: `msg-${Date.now()}`,
      threadId: `${farmerId}__${buyerId}`,
      farmerId,
      farmerName: farmerName || farmer?.name || 'Karnataka Farmer',
      farmName: farmName || farmer?.farmName || 'Local Farm',
      buyerId: buyerId || 'user-customer-1',
      buyerName: buyerName || 'Buyer',
      productId: productId || '',
      productName: productName || 'General Produce Inquiry',
      senderRole,
      senderName,
      text: text.trim(),
      timestamp: new Date().toISOString(),
    };
    db.messages.push(msg);
    writeDemoDb(db);
    return msg;
  },
};
