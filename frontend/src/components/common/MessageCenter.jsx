import { useEffect, useMemo, useState } from 'react';
import { MessageSquare, Send, Sprout, User } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { messageService } from '../../services/messageService';
import { formatDateTimeShort } from '../../utils/formatters';
import { EmptyState, ErrorState } from './StatePrimitives';

export default function MessageCenter({ role = 'customer' }) {
  const { user, dataVersion, refreshData, notify } = useApp();
  void dataVersion;

  const effectiveUser = useMemo(
    () =>
      user ||
      (role === 'farmer'
        ? { id: 'user-farmer-1', role: 'farmer', farmerId: 'farmer-1', name: 'Manjunath Reddy' }
        : { id: 'user-customer-1', role: 'customer', name: 'Ananya Deshpande' }),
    [user, role],
  );

  const loadKey = `${effectiveUser?.id || 'guest'}:${effectiveUser?.farmerId || ''}:${dataVersion}`;
  const [loadState, setLoadState] = useState({ key: null, threads: [], error: '' });
  const [selectedKey, setSelectedKey] = useState(null);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    let active = true;
    messageService
      .fetchThreads(effectiveUser)
      .then((list) => {
        if (active) setLoadState({ key: loadKey, threads: list || [], error: '' });
      })
      .catch((err) => {
        if (active) {
          setLoadState({
            key: loadKey,
            threads: [],
            error: err.message || 'Unable to load direct messages.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [loadKey, effectiveUser]);

  const loading = loadState.key !== loadKey;
  const threads = loadState.threads;
  const error = loadState.error;

  const activeThread = threads.find((t) => t.threadKey === selectedKey) || threads[0] || null;

  const handleSend = async (e) => {
    e.preventDefault();
    if (!draft.trim() || !activeThread) return;
    try {
      await messageService.sendMessageAsync({
        recipientId: role === 'farmer' ? activeThread.buyerId : undefined,
        farmerId: activeThread.farmerId,
        farmerName: activeThread.farmerName,
        farmName: activeThread.farmName,
        buyerId: activeThread.buyerId,
        buyerName: activeThread.buyerName,
        productId: activeThread.productId,
        productName: activeThread.productName,
        senderRole: role,
        senderName: effectiveUser.name,
        text: draft,
      });
      setDraft('');
      refreshData();
      notify('Message sent.');
    } catch (err) {
      notify(err.message || 'Unable to send message.', 'error');
    }
  };

  if (loading) {
    return <div className="h-72 rounded-3xl agri-skeleton-pulse" aria-busy="true" />;
  }

  if (error) {
    return <ErrorState title="Messages Unavailable" message={error} />;
  }

  if (!threads.length) {
    return (
      <EmptyState
        icon={MessageSquare}
        title="No messages yet"
        description={
          role === 'farmer'
            ? 'Direct inquiries from buyers about your produce listings will appear here.'
            : 'Use the "Contact Farmer" button on any product or nearby farm card to start a direct conversation.'
        }
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 rounded-2xl border border-[#E2DACB] bg-white overflow-hidden min-h-[480px]">
      {/* Thread List */}
      <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#EFE9DC] bg-[#FAF8F3]">
        <div className="border-b border-[#EFE9DC] px-4 py-3.5">
          <h3 className="text-sm font-bold text-[#1B4332]">
            Active Conversations ({threads.length})
          </h3>
        </div>
        <ul className="divide-y divide-[#EFE9DC]">
          {threads.map((t) => {
            const isSelected = activeThread?.threadKey === t.threadKey;
            const counterpart = role === 'farmer' ? t.buyerName : `${t.farmerName} (${t.farmName})`;
            return (
              <li key={t.threadKey}>
                <button
                  type="button"
                  onClick={() => setSelectedKey(t.threadKey)}
                  className={`w-full text-left px-4 py-3.5 transition-colors ${
                    isSelected ? 'bg-[#D8F3DC]/70' : 'hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-[#1E2923] truncate">
                      {counterpart}
                    </span>
                    <span className="text-[11px] text-[#526258] shrink-0">
                      {formatDateTimeShort(t.lastMessage?.timestamp)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-[#2D6A4F] truncate">
                    {t.productName}
                  </p>
                  <p className="mt-1 text-xs text-[#526258] line-clamp-1">
                    {t.lastMessage?.text}
                  </p>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Chat Pane */}
      {activeThread && (
        <div className="lg:col-span-8 flex flex-col">
          <div className="flex items-center justify-between gap-3 border-b border-[#EFE9DC] px-5 py-3.5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF7F0] text-[#1B4332]">
                {role === 'farmer' ? (
                  <User className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Sprout className="h-5 w-5" aria-hidden="true" />
                )}
              </span>
              <div>
                <h3 className="text-sm font-bold text-[#1E2923]">
                  {role === 'farmer'
                    ? activeThread.buyerName
                    : `${activeThread.farmerName} · ${activeThread.farmName}`}
                </h3>
                <p className="text-xs text-[#2D6A4F]">Topic: {activeThread.productName}</p>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#FAF8F3]/40 max-h-[380px]">
            {activeThread.messages.map((msg) => {
              const isMine = msg.senderRole === role;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      isMine
                        ? 'bg-[#1B4332] text-white rounded-br-xs'
                        : 'bg-white border border-[#E2DACB] text-[#1E2923] rounded-bl-xs'
                    }`}
                  >
                    <p>{msg.text}</p>
                  </div>
                  <span className="mt-1 text-[11px] text-[#526258]">
                    {msg.senderName} · {formatDateTimeShort(msg.timestamp)}
                  </span>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleSend}
            className="flex items-center gap-2.5 border-t border-[#EFE9DC] bg-white p-4"
          >
            <label htmlFor="chat-reply" className="visually-hidden">
              Write a reply message
            </label>
            <input
              id="chat-reply"
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.isComposing) return;
              }}
              placeholder="Write a message about lot quality, grading, or pickup time..."
              className="flex-1 rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] px-4 py-2.5 text-sm text-[#1E2923] placeholder:text-[#78877D]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2D6A4F] transition-colors"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Send
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
