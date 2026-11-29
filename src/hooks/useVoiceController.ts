import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../db/database';
import { getTranslations } from '../i18n';
import { parseVoiceTranscript } from '../services/parser';
import { getSTTProvider, speakText } from '../services/speech';
import { useAppStore } from '../store/useAppStore';
import { calculateCustomerSummary, formatINR, isSameDay } from '../utils/balance';
import type { ParsedVoiceEntry } from '../types/ledger';

export function useVoiceController() {
  const navigate = useNavigate();
  const {
    settings,
    isOnline,
    setListening,
    setLiveTranscript,
    setPendingConfirmation,
    setVoiceAnswer,
    showToast,
    undoEntry,
  } = useAppStore();

  const [micBlocked, setMicBlocked] = useState(false);
  const latestTranscriptRef = useRef('');

  const handleParsedText = useCallback(
    async (transcript: string) => {
      const clean = transcript.trim();
      if (!clean) {
        speakText('Please say it again', settings.language, settings.voiceSpeed);
        showToast('Please say it again');
        return;
      }

      const [customers, priceList, dictionary, entries] = await Promise.all([
        db.customers.toArray(),
        db.priceItems.toArray(),
        db.dictionary.toArray(),
        db.entries.orderBy('createdAt').reverse().toArray(),
      ]);

      const result = await parseVoiceTranscript(clean, {
        language: settings.language,
        customers,
        priceList,
        dictionary,
        isOnline,
      });

      if (result.intent === 'command') {
        if (result.commandType === 'undo_last') {
          const latest = entries[0];
          if (latest) {
            await undoEntry(latest.id);
            speakText('Last entry undone', settings.language, settings.voiceSpeed);
          } else {
            showToast('No entry to undo');
          }
          return;
        }
        if (result.commandType === 'open_customers') {
          navigate('/customers');
          return;
        }
        if (result.commandType === 'open_reminders') {
          navigate('/reminders');
          return;
        }
        if (result.commandType === 'open_reports') {
          navigate('/reports');
          return;
        }
        if (result.commandType === 'open_home') {
          navigate('/');
          return;
        }
        if (result.commandType === 'remind_customer') {
          navigate('/reminders');
          if (result.customerName) {
            speakText(`Opening reminders for ${result.customerName}`, settings.language, settings.voiceSpeed);
          }
          return;
        }
      }

      if (result.intent === 'query') {
        const now = Date.now();
        const summaries = customers
          .map((c) => calculateCustomerSummary(c, entries.filter((e) => e.customerId === c.id), now))
          .sort((a, b) => b.balance - a.balance);

        let title = 'Voice Answer';
        let body = '';

        if (result.queryType === 'who_owes') {
          const owing = summaries.filter((s) => s.balance > 0);
          const total = owing.reduce((acc, s) => acc + s.balance, 0);
          const topList = owing
            .slice(0, 4)
            .map((s) => `${s.customer.name} ${formatINR(s.balance)}`)
            .join(', ');
          title = `${owing.length} customers owe ${formatINR(total)}`;
          body = topList || 'Nobody owes money right now.';
        } else if (result.queryType === 'customer_balance') {
          const target = summaries.find(
            (s) => s.customer.name.toLowerCase() === (result.customerName ?? '').toLowerCase(),
          );
          if (target) {
            title = `${target.customer.name} owes ${formatINR(target.balance)}`;
            body =
              target.overdueDays > 0
                ? `${target.overdueDays} days overdue. Paid ${formatINR(target.totalPaid)} of ${formatINR(target.totalCredit)}.`
                : 'Account is up to date.';
          } else {
            title = 'Customer not found';
            body = `Could not find ${result.customerName || 'that customer'} in your khata.`;
          }
        } else if (result.queryType === 'today_earnings') {
          let received = 0;
          let credit = 0;
          for (const e of entries) {
            if (isSameDay(e.createdAt, now)) {
              if (e.type === 'payment') received += e.amount;
              else credit += e.amount;
            }
          }
          title = `Received today: ${formatINR(received)}`;
          body = `Today credit sales: ${formatINR(credit)}.`;
        } else if (result.queryType === 'overdue_customers') {
          const overdue = summaries.filter((s) => s.balance > 0 && s.overdueDays >= 1);
          title = `${overdue.length} overdue customers`;
          body = overdue.map((s) => `${s.customer.name} (${s.overdueDays}d · ${formatINR(s.balance)})`).join(', ');
          navigate('/customers?filter=overdue');
        }

        setVoiceAnswer({ title, body });
        speakText(`${title}. ${body}`, settings.language, settings.voiceSpeed);
        return;
      }

      if (result.intent !== 'entry') return;

      // Entry intent -> open confirmation sheet
      const entry: ParsedVoiceEntry = result;
      setPendingConfirmation(entry);

      if (entry.followUpQuestion) {
        speakText(entry.followUpQuestion, settings.language, settings.voiceSpeed);
      } else {
        const itemsText = entry.items.map((i) => `${i.quantity} ${i.unit} ${i.name}`).join(' and ');
        const typeText = entry.type === 'payment' ? 'payment received' : 'on credit';
        const spokenSummary = `${entry.customerName}, ${itemsText ? itemsText + ', ' : ''}${entry.totalAmount} rupees, ${typeText}. Correct?`;
        speakText(spokenSummary, settings.language, settings.voiceSpeed);
      }
    },
    [isOnline, navigate, settings.language, settings.voiceSpeed, setPendingConfirmation, setVoiceAnswer, showToast, undoEntry],
  );

  const startListening = useCallback(() => {
    const stt = getSTTProvider();
    const t = getTranslations(settings.language);
    latestTranscriptRef.current = '';
    setLiveTranscript('', []);
    setMicBlocked(false);
    setListening(true);

    if (!stt.isSupported()) {
      // Keep listening overlay open so user can type or pick a quick voice phrase in Demo Mode
      return;
    }

    stt.start(t.speechLocale, {
      onInterim: (txt) => {
        latestTranscriptRef.current = txt;
        setLiveTranscript(txt, []);
      },
      onFinal: (txt) => {
        latestTranscriptRef.current = txt;
        setLiveTranscript(txt, []);
      },
      onError: (code) => {
        if (code === 'permission-denied') {
          setMicBlocked(true);
          setListening(false);
        } else if (code === 'no-speech') {
          speakText('Please say it again', settings.language, settings.voiceSpeed);
        }
      },
      onEnd: () => {
        // Handled on stop
      },
    });
  }, [settings.language, settings.voiceSpeed, setListening, setLiveTranscript]);

  const stopListening = useCallback(
    async (overrideTranscript?: string) => {
      const stt = getSTTProvider();
      stt.stop();
      setListening(false);
      const finalTxt = (overrideTranscript ?? latestTranscriptRef.current).trim();
      if (finalTxt) {
        await handleParsedText(finalTxt);
      }
    },
    [handleParsedText, setListening],
  );

  return {
    micBlocked,
    setMicBlocked,
    startListening,
    stopListening,
    handleParsedText,
  };
}
